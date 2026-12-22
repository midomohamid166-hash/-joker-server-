let messages = [];
let points = 0;
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  let body = '';
  if (req.method === 'POST') {
    for await (const c of req) body += c;
  }
  let data = {};
  try { data = body ? JSON.parse(body) : {}; } catch(e) {}
  if (req.url === '/' || req.url === '/api') return res.json({ ok: true });
  if (req.url === '/chat' && req.method === 'GET') return res.json(messages);
  if (req.url === '/chat' && req.method === 'POST') {
    messages.push({ text: data.text || '', user: data.user || 'anon', time: Date.now() });
    if (messages.length > 100) messages.shift();
    return res.json({ ok: true });
  }
  if (req.url === '/points' && req.method === 'GET') return res.json({ points });
  if (req.url === '/points' && req.method === 'POST') {
    points += data.amount || 1;
    return res.json({ points });
  }
  return res.status(404).json({ error: 'not found' });
};
