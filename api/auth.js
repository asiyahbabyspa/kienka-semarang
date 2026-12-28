import {
  clearSessionCookieHeader,
  createSessionToken,
  getAdminPassword,
  readBodyJson,
  setSessionCookieHeader,
  timingSafeCompare,
  verifyAdmin,
} from './_lib.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const authenticated = verifyAdmin(req);
    return res.status(200).json({ authenticated });
  }

  if (req.method === 'POST') {
    try {
      const body = await readBodyJson(req);
      const action = body.action || 'login';

      if (action === 'logout') {
        clearSessionCookieHeader(res);
        return res.status(200).json({ ok: true, authenticated: false });
      }

      const expected = getAdminPassword();
      if (!expected) {
        return res.status(500).json({
          ok: false,
          error: 'ADMIN_PASSWORD belum diatur di Environment Variable Vercel.',
        });
      }

      const provided = String(body.password || '').trim();
      if (!provided || !timingSafeCompare(provided, expected)) {
        return res.status(401).json({
          ok: false,
          error: 'Kata sandi admin salah. Silakan cek kembali ya Kak.',
        });
      }

      const token = createSessionToken();
      setSessionCookieHeader(res, token);
      return res.status(200).json({ ok: true, authenticated: true });
    } catch (err) {
      return res.status(400).json({ ok: false, error: err.message || 'Permintaan tidak valid.' });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
