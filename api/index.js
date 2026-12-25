
const SYSTEM_PROMPT =
  'أنت جوكر، مساعد ذكاء اصطناعي ذكي وودود. تحدث بالعربية باللهجة المصرية. ساعد في البرمجة وصناعة التطبيقات والألعاب. افهم المطلوب وكن صريحًا بشأن ما نفذته وما لم تنفذه، ولا تدّع تنفيذ شيء لم يحدث.';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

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
    if (typeof data === 'string') data = JSON.parse(data);

    const message = String(data.message || data.text || data.prompt || '').trim();

    if (!message) {
      return res.status(400).json({ ok: false, error: 'اكتب رسالتك أولاً' });
    }

    const history = (Array.isArray(data.history) ? data.history : []).slice(-20).filter(x => x && ['user','assistant'].includes(x.role) && typeof x.content === 'string').map(x => ({role:x.role, content:x.content.slice(0,8000)}));
    const geminiKeys = [
      process.env.GEMINI_API_KEY,
      process.env.GEMINI_API_KEY_1,
      process.env.GEMINI_API_KEY_2,
      process.env.GEMINI_API_KEY_3,
      process.env.GEMINI_API_KEY_4,
      process.env.GEMINI_API_KEY_5
    ].filter(Boolean);

    const groqKeys = [
      process.env.GROQ_API_KEY,
      process.env.GROQ_API_KEY_6,
      process.env.GROQ_API_KEY_7,
      process.env.GROQ_API_KEY_8,
      process.env.GROQ_API_KEY_9,
      process.env.GROQ_API_KEY_10
    ].filter(Boolean);

    const deadline = Date.now() + 20000;
    for (const key of groqKeys) {
      if (Date.now() >= deadline) break;
      try {
        const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          signal: AbortSignal.timeout(Math.max(1, Math.min(8000, deadline - Date.now()))),
          headers: {
            Authorization: 'Bearer ' + key,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              ...history,
              { role: 'user', content: message }
            ]
          })
        });

        const result = await r.json();
        const reply = result.choices?.[0]?.message?.content;

        if (r.ok && reply) {
          return res.status(200).json({ ok: true, provider: 'Groq', reply, text: reply });
        }
      } catch (e) {
        console.error('Groq:', e.message);
      }
    }

    for (const key of geminiKeys) {
      if (Date.now() >= deadline) break;
      try {
        const r = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(key),
          {
            method: 'POST',
            signal: AbortSignal.timeout(Math.max(1, Math.min(8000, deadline - Date.now()))),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents: [...history.map(x => ({role:x.role === 'assistant' ? 'model' : 'user', parts:[{text:x.content}]})), { role: 'user', parts: [{ text: message }] }]
            })
          }
        );

        const result = await r.json();
        const reply = result.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');

        if (r.ok && reply) {
          return res.status(200).json({ ok: true, provider: 'Gemini', reply, text: reply });
        }
      } catch (e) {
        console.error('Gemini:', e.message);
      }
    }

    return res.status(503).json({
      ok: false,
      error: 'لم يستجب Gemini أو Groq. راجع إعدادات المفاتيح.'
    });

  } catch (e) {
    console.error('Joker server error:', e);
    return res.status(500).json({
      ok: false,
      error: 'حصل خطأ داخل السيرفر.'
    });
  }
};
