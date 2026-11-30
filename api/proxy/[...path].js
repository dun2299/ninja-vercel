// Vercel Serverless Function: chuyển tiếp /api/proxy/* -> https://naruto.id.vn/*
const TARGET = 'https://naruto.id.vn';

module.exports = async (req, res) => {
  const path = req.url.replace(/^\/api\/proxy/, '') || '/';
  const headers = {
    'Content-Type': 'application/json',
    'Accept': '*/*',
    'Origin': TARGET,
    'Referer': TARGET + '/game/',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
  };
  for (const h of ['x-api-key', 'x-client-version', 'x-session-token'])
    if (req.headers[h]) headers[h] = req.headers[h];

  const hasBody = !['GET', 'HEAD'].includes(req.method);
  const body = hasBody
    ? (typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}))
    : undefined;

  try {
    const r = await fetch(TARGET + path, { method: req.method, headers, body });
    res.status(r.status);
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    res.send(await r.text());
  } catch (e) {
    res.status(502).send('proxy error: ' + e.message);
  }
};
