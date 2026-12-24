
const SYSTEM_PROMPT =
  'أنت جوكر، مساعد ذكاء اصطناعي ذكي وودود. تحدث بالعربية باللهجة المصرية. ساعد في البرمجة وصناعة التطبيقات والألعاب.';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      server: 'Joker AI',
      chat: 'ready'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    let data = req.body || {};

    if (typeof data === 'string') {
      data = JSON.parse(data);
    }

    const message = String(
      data.message || data.text || data.prompt || ''
    ).trim();

    if (!message) {
      return res.status(400).json({
        ok: false,
        error: 'اكتب رسالتك أولاً'
      });
    }

    const geminiKeys = [
      process.env.GEMINI_API_KEY_1,
      process.env.GEMINI_API_KEY_2,
      process.env.GEMINI_API_KEY_3,
      process.env.GEMINI_API_KEY_4,
      process.env.GEMINI_API_KEY_5
    ].filter(Boolean);

    const groqKeys = [
      process.env.GROQ_API_KEY_6,
      process.env.GROQ_API_KEY_7,
      process.env.GROQ_API_KEY_8,
      process.env.GROQ_API_KEY_9,
      process.env.GROQ_API_KEY_10
    ].filter(Boolean);

    for (const key of geminiKeys) {
      try {
        const response = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
            encodeURIComponent(key),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: SYSTEM_PROMPT }]
              },
              contents: [
                { role: 'user', parts: [{ text: message }] }
              ]
            })
          }
        );

        const result = await response.json();
        const reply = result.candidates?.[0]?.content?.parts
          ?.map(part => part.text || '')
          .join('');

        if (response.ok && reply) {
          return res.status(200).json({
            ok: true,
            provider: 'Gemini',
            reply,
            text: reply
          });
        }
      } catch (error) {
        console.error('Gemini error:', error.message);
      }
    }

    for (const key of groqKeys) {
      try {
        const response = await fetch(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + key,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: 'llama-3.3-70b-versatile',
              messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: message }
              ]
            })
          }
        );

        const result = await response.json();
        const reply = result.choices?.[0]?.message?.content;

        if (response.ok && reply) {
          return res.status(200).json({
            ok: true,
            provider: 'Groq',
            reply,
            text: reply
          });
        }
      } catch (error) {
        console.error('Groq error:', error.message);
      }
    }

    return res.status(503).json({
      ok: false,
      error: 'لم يستجب Gemini أو Groq. راجع إعدادات المفاتيح.'
    });

  } catch (error) {
    console.error('Server error:', error);

    return res.status(500).json({
      ok: false,
      error: 'حصل خطأ داخل السيرفر.'
    });
  }
};
