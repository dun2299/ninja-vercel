// Vercel Serverless Function. vercel.json rewrite: /api/proxy/<path>  ->  /api/proxy?p=<path>
// Chuyển tiếp sang https://TARGET/<path>
const TARGET = 'naruto.id.vn';   // <-- host API của game

// Header thêm vào request gửi lên game (comment lại nếu không cần).
const EXTRA_HEADERS = {
  'Origin': 'https://naruto.id.vn',
  'Referer': 'https://naruto.id.vn/game/',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36',
};

const SKIP = /^(host|origin|referer|connection|content-length|accept-encoding|transfer-encoding|x-forwarded-.*|x-vercel-.*|x-real-ip|forwarded)$/i;

async function handler(req, res) {
  // Lấy đường dẫn thật: ưu tiên ?p=..., nếu không có thì bỏ tiền tố /api/proxy
  const u = new URL(req.url, 'http://local');
  let p = u.searchParams.get('p');
  if (p === null) p = u.pathname.replace(/^\/api\/proxy\/?/, '');
  u.searchParams.delete('p');
  let upstreamPath = '/' + p.replace(/^\/+/, '');
  const qs = u.searchParams.toString();
  if (qs) upstreamPath += '?' + qs;

  // Kiểm tra function đã chạy: mở /api/proxy/__ping
  if (upstreamPath.startsWith('/__ping')) {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ ok: true, target: TARGET, upstreamPath }));
  }

  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) if (!SKIP.test(k)) headers[k] = v;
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
    res.setHeader('Content-Type', r.headers.get('content-type') || 'application/json');
    res.setHeader('x-proxy-upstream', 'https://' + TARGET + upstreamPath);
    res.end(buf);
  } catch (e) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('502 Bad Gateway: ' + e.message);
  }
}

module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
