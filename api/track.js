import {
  ANALYTICS_BLOB_PATH,
  getWibDateKey,
  readBlobJson,
  readBodyJson,
  verifyAdmin,
  writeBlobJson,
} from './_lib.js';

function emptyAnalytics() {
  return { updatedAt: new Date().toISOString(), days: {} };
}

function pruneOldDays(daysObj, keepDays = 60) {
  const keys = Object.keys(daysObj).sort();
  if (keys.length <= keepDays) return daysObj;
  const trimmed = {};
  for (const k of keys.slice(-keepDays)) {
    trimmed[k] = daysObj[k];
  }
  return trimmed;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    if (!verifyAdmin(req)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    try {
      const data = await readBlobJson(ANALYTICS_BLOB_PATH, emptyAnalytics);
      return res.status(200).json({ ok: true, todayWib: getWibDateKey(), analytics: data });
    } catch (err) {
      return res.status(200).json({ ok: true, todayWib: getWibDateKey(), analytics: emptyAnalytics() });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = await readBodyJson(req);
      const event = body.event === 'click' ? 'click' : 'view';
      const target = String(body.target || (event === 'view' ? 'PAGE' : 'LINK'))
        .replace(/[^a-zA-Z0-9 _:-]/g, '')
        .slice(0, 60);
      const source = String(body.source || 'IG-BIO')
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 24) || 'IG-BIO';

      if (!process.env.BLOB_READ_WRITE_TOKEN) {
        return res.status(200).json({ ok: true, stored: false });
      }

      const data = await readBlobJson(ANALYTICS_BLOB_PATH, emptyAnalytics);
      const dayKey = getWibDateKey();
      if (!data.days || typeof data.days !== 'object') data.days = {};
      if (!data.days[dayKey]) {
        data.days[dayKey] = { views: 0, clicks: 0, targets: {}, sources: {} };
      }

      const bucket = data.days[dayKey];
      if (event === 'view') {
        bucket.views = (bucket.views || 0) + 1;
        bucket.sources[source] = (bucket.sources[source] || 0) + 1;
      } else {
        bucket.clicks = (bucket.clicks || 0) + 1;
        bucket.targets[target] = (bucket.targets[target] || 0) + 1;
      }

      data.days = pruneOldDays(data.days, 60);
      data.updatedAt = new Date().toISOString();
      await writeBlobJson(ANALYTICS_BLOB_PATH, data);
      return res.status(200).json({ ok: true, stored: true });
    } catch {
      return res.status(200).json({ ok: false });
    }
  }

  if (req.method === 'DELETE') {
    if (!verifyAdmin(req)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }
    try {
      await writeBlobJson(ANALYTICS_BLOB_PATH, emptyAnalytics());
      return res.status(200).json({ ok: true });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
