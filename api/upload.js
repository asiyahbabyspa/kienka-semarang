import { put } from '@vercel/blob';
import { readBodyJson, verifyAdmin } from './_lib.js';

const ALLOWED_MIME = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  if (!verifyAdmin(req)) {
    return res.status(401).json({ ok: false, error: 'Sesi admin belum aktif. Silakan login dulu.' });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(500).json({ ok: false, error: 'Vercel Blob belum terhubung.' });
  }

  try {
    const body = await readBodyJson(req);
    const dataUrl = String(body.dataUrl || '');
    const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      return res.status(400).json({
        ok: false,
        error: 'Format gambar harus JPG, PNG, atau WebP.',
      });
    }

    const mime = match[1];
    const ext = ALLOWED_MIME[mime];
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 2.5 * 1024 * 1024) {
      return res.status(413).json({
        ok: false,
        error: 'Ukuran gambar terlalu besar (maksimal 2.5 MB).',
      });
    }

    const rawName = String(body.filename || 'foto')
      .toLowerCase()
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9-_]+/g, '-')
      .slice(0, 40) || 'foto';

    const pathname = `uploads/${Date.now()}-${rawName}.${ext}`;
    const blob = await put(pathname, buf, {
      access: 'public',
      contentType: mime,
      addRandomSuffix: true,
    });

    return res.status(200).json({ ok: true, url: blob.url, size: buf.length });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'Gagal mengunggah gambar.' });
  }
}
