const SYSTEM_PROMPT =
  'أنت جوكر، مساعد ذكاء اصطناعي ذكي وودود. تحدث بالعربية باللهجة المصرية عندما يناسب المستخدم. ساعد في البرمجة وصناعة التطبيقات والألعاب. لا تدّعِ تنفيذ شيء لم تنفذه.';

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const rawPath = (req.url || '/').split('?')[0];
  let path = rawPath.replace('/api/index.js', '');
  if (path.startsWith('/api/')) path = path.slice(4);
  if (!path) path = '/';

  let data = req.body || {};
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { data = {}; }
  }

  if (req.method === 'POST' && Object.keys(data).length === 0) {
    let raw = '';
    try {
      for await (const chunk of req) raw += chunk;
      if (raw) data = JSON.parse(raw);
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON' });
    }
  }

  const geminiKeys = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY_4,
    process.env.GEMINI_API_KEY_5,
  ].filter(Boolean);

  const groqKeys = [
    process.env.GROQ_API_KEY_6,
    process.env.GROQ_API_KEY_7,
    process.env.GROQ_API_KEY_8,
    process.env.GROQ_API_KEY_9,
    process.env.GROQ_API_KEY_10,
  ].filter(Boolean);

  if (path === '/' || path === '/health') {
    return res.status(200).json({
      ok: true,
      server: 'Joker AI',
      geminiKeys: geminiKeys.length,
      groqKeys: groqKeys.length
    });
  }

  if (path === '/chat' && req.method === 'GET') {
    return res.status(200).json([]);
  }

  if (path === '/points' && req.method === 'GET') {
    return res.status(200).json({ points: 0 });
  }

  if (['/chat', '/ai/chat', '/chat/ai'].includes(path) && req.method === 'POST') {
    const message = String(data.message || data.text || data.prompt || '').trim();

    if (!message) {
      return res.status(400).json({ ok: false, error: 'اكتب رسالتك أولاً' });
    }

    for (const key of geminiKeys) {
      try {
        const response = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' + encodeURIComponent(key),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents: [{ role: 'user', parts: [{ text: message }] }]
            })
          }
        );

        const result = await response.json();
        const reply = result.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');

        if (response.ok && reply) {
          return res.status(200).json({
            ok: true,
            provider: 'Gemini',
            reply,
            text: reply
          });
        }
      } catch (error) {
        console.error('Gemini request failed');
      }
    }

    for (const key of groqKeys) {
      try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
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
            ],
            temperature: 0.7
          })
        });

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
        console.error('Groq request failed');
      }
    }

    return res.status(503).json({
      ok: false,
      error: 'لم أستطع الاتصال بخدمات الذكاء الاصطناعي. راجع المفاتيح.'
    });
  }

  return res.status(404).json({ ok: false, error: 'Not found' });
};
