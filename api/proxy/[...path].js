// Vercel Serverless Function: /api/proxy/<path>  ->  https://TARGET/<path>
const TARGET = 'naruto.id.vn';   // <-- host API của game

// Header thêm vào request gửi lên game (bỏ comment nếu server kiểm tra Origin/User-Agent).
const EXTRA_HEADERS = {
  'Origin': 'https://naruto.id.vn',
  'Referer': 'https://naruto.id.vn/game/',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
};

// Giữ nguyên body gốc (không để Vercel tự parse JSON)
module.exports.config = { api: { bodyParser: false } };

const SKIP = /^(host|origin|referer|connection|content-length|accept-encoding|transfer-encoding|x-forwarded-.*|x-vercel-.*|x-real-ip|forwarded)$/i;

module.exports = async function handler(req, res) {
  const upstreamPath = req.url.replace(/^\/api\/proxy/, '') || '/';

  // Kiểm tra function đã deploy: mở /api/proxy/__ping
  if (upstreamPath.startsWith('/__ping')) {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ ok: true, target: TARGET, sawUrl: req.url }));
  }

  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (!SKIP.test(k)) headers[k] = v;
  }
  Object.assign(headers, EXTRA_HEADERS);

  let body;
  if (!['GET', 'HEAD'].includes(req.method)) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    body = Buffer.concat(chunks);
  }

  try {
    const r = await fetch('https://' + TARGET + upstreamPath, { method: req.method, headers, body });
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = r.status;
    res.setHeader('x-proxy-upstream', 'https://' + TARGET + upstreamPath);
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    res.end(buf);
  } catch (e) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('502 Bad Gateway: ' + e.message);
  }
};
// config phải gắn sau khi gán module.exports
module.exports.config = { api: { bodyParser: false } };
