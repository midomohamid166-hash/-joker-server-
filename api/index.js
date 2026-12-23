
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const path = (req.url || '/').split('?')[0];
  const route = path.replace('/api/index.js', '') || '/';

  let data = req.body || {};

  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { data = {}; }
  }

  if ((!data || Object.keys(data).length === 0) &&
      req.method === 'POST') {
    let raw = '';
    try {
      for await (const chunk of req) raw += chunk;
      if (raw) data = JSON.parse(raw);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON' });
    }
  }

  if (route === '/' || route === '/health' ||
      route === '/api/health') {
    return res.json({
      ok: true,
      server: 'Joker AI',
      gemini: !!process.env.GEMINI_API_KEY,
      groq: !!process.env.GROQ_API_KEY
    });
  }

  if (route === '/chat' && req.method === 'GET') {
    return res.json([]);
  }

  if (route === '/points' && req.method === 'GET') {
    return res.json({ points: 0 });
  }

  if (
    (route === '/ai/chat' || route === '/chat/ai') &&
    req.method === 'POST'
  ) {
    const message = String(data.message || data.text || '').trim();

    if (!message) {
      return res.status(400).json({ error: 'اكتب رسالتك أولاً' });
    }

    const systemPrompt =
      'أنت جوكر، مساعد ذكاء اصطناعي ذكي وودود. ' +
      'تحدث باللغة العربية باللهجة المصرية عندما يناسب المستخدم. ' +
      'ساعد في البرمجة وصناعة التطبيقات والألعاب، ولا تدّعِ تنفيذ شيء لم تنفذه.';

    // Gemini first
    if (process.env.GEMINI_API_KEY) {
      try {
        const response = await fetch(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=' +
          process.env.GEMINI_API_KEY,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: systemPrompt }]
              },
              contents: [{
                role: 'user',
                parts: [{ text: message }]
              }]
            })
          }
        );

        const result = await response.json();

        if (response.ok) {
          const reply =
            result.candidates?.[0]?.content?.parts
              ?.map(p => p.text || '').join('');

          if (reply) {
            return res.json({
              ok: true,
              provider: 'Gemini',
              reply
            });
          }
        }
      } catch (error) {
        console.error('Gemini error:', error.message);
      }
    }

    // Groq fallback
    if (process.env.GROQ_API_KEY) {
      try {
        const response = await fetch(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + process.env.GROQ_API_KEY,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              model: 'llama-3.3-70b-versatile',
              messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: message }
              ],
              temperature: 0.7
            })
          }
        );

        const result = await response.json();

        if (response.ok) {
          const reply = result.choices?.[0]?.message?.content;

          if (reply) {
            return res.json({
              ok: true,
              provider: 'Groq',
              reply
            });
          }
        }
      } catch (error) {
        console.error('Groq error:', error.message);
      }
    }

    return res.status(503).json({
      ok: false,
      error: 'خدمات الذكاء الاصطناعي غير متاحة. راجع مفاتيح API.'
    });
  }

  return res.status(404).json({ error: 'Not found' });
};
