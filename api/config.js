import {
  CONFIG_BLOB_PATH,
  checkGuardrails,
  loadDefaultConfig,
  readBlobJson,
  readBodyJson,
  verifyAdmin,
  writeBlobJson,
} from './_lib.js';

function sanitizeConfig(input, fallback) {
  const cfg = input && typeof input === 'object' ? input : {};
  const p = cfg.profile && typeof cfg.profile === 'object' ? cfg.profile : {};
  const fp = fallback.profile;

  const cleanWa = String(p.whatsappNumber ?? fp.whatsappNumber).replace(/[^0-9]/g, '') || fp.whatsappNumber;

  return {
    updatedAt: new Date().toISOString(),
    profile: {
      badge: String(p.badge ?? fp.badge).slice(0, 60),
      titleMain: String(p.titleMain ?? fp.titleMain).slice(0, 60),
      titleItalic: String(p.titleItalic ?? fp.titleItalic).slice(0, 40),
      handle: String(p.handle ?? fp.handle).slice(0, 40),
      bio: String(p.bio ?? fp.bio).slice(0, 320),
      trustChips: Array.isArray(p.trustChips)
        ? p.trustChips.map((x) => String(x).trim()).filter(Boolean).slice(0, 6)
        : fp.trustChips,
      heroImage: String(p.heroImage ?? fp.heroImage).slice(0, 500),
      heroCaptionLeft: String(p.heroCaptionLeft ?? fp.heroCaptionLeft).slice(0, 60),
      heroCaptionRight: String(p.heroCaptionRight ?? fp.heroCaptionRight).slice(0, 40),
      whatsappNumber: cleanWa,
      whatsappDisplay: String(p.whatsappDisplay ?? fp.whatsappDisplay).slice(0, 30),
      storeAddress: String(p.storeAddress ?? fp.storeAddress).slice(0, 220),
      openingHours: String(p.openingHours ?? '').slice(0, 90),
      footerBrand: String(p.footerBrand ?? fp.footerBrand).slice(0, 60),
      footerNote: String(p.footerNote ?? fp.footerNote).slice(0, 200),
    },
    announcement: {
      enabled: Boolean(cfg.announcement?.enabled),
      badge: String(cfg.announcement?.badge ?? 'INFO GERAI').slice(0, 28),
      text: String(cfg.announcement?.text ?? '').slice(0, 180),
      url: String(cfg.announcement?.url ?? '').slice(0, 500),
    },
    links: Array.isArray(cfg.links)
      ? cfg.links.slice(0, 24).map((l, idx) => ({
          id: String(l.id || `link-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `link-${idx + 1}`,
          active: l.active !== false,
          theme: ['berry', 'mint', 'sky', 'butter', 'rose'].includes(l.theme) ? l.theme : 'rose',
          icon: ['whatsapp', 'group', 'pin', 'bag', 'sparkles', 'link', 'calendar', 'gift'].includes(l.icon) ? l.icon : 'link',
          kicker: String(l.kicker || '').slice(0, 60),
          title: String(l.title || 'Tautan Baru').slice(0, 100),
          subtitle: String(l.subtitle || '').slice(0, 220),
          type: l.type === 'whatsapp' ? 'whatsapp' : 'url',
          url: String(l.url || '').slice(0, 600),
          waMessage: String(l.waMessage || '').slice(0, 400),
          intentCode: String(l.intentCode || `BTN${idx + 1}`).toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24),
          quickTopics: Array.isArray(l.quickTopics)
            ? l.quickTopics.slice(0, 6).map((t) => ({
                label: String(t.label || '').trim().slice(0, 36),
                intent: String(t.intent || 'TOPIC').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24),
                msg: String(t.msg || '').trim().slice(0, 300),
              })).filter((t) => t.label)
            : [],
          subNote: String(l.subNote || '').slice(0, 90),
          subAction: ['', 'qr', 'copy-address'].includes(l.subAction) ? l.subAction : '',
          qrImage: String(l.qrImage || '').slice(0, 500),
          qrTitle: String(l.qrTitle || '').slice(0, 80),
          qrDesc: String(l.qrDesc || '').slice(0, 200),
        }))
      : fallback.links,
    lookbook: {
      enabled: cfg.lookbook?.enabled !== false,
      eyebrow: String(cfg.lookbook?.eyebrow ?? fallback.lookbook.eyebrow).slice(0, 40),
      heading: String(cfg.lookbook?.heading ?? fallback.lookbook.heading).slice(0, 80),
      items: Array.isArray(cfg.lookbook?.items)
        ? cfg.lookbook.items.slice(0, 12).map((item, idx) => ({
            id: String(item.id || `look-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40),
            active: item.active !== false,
            label: String(item.label || `Koleksi ${idx + 1}`).slice(0, 32),
            title: String(item.title || `Koleksi Kienka ${idx + 1}`).slice(0, 80),
            image: String(item.image || '').slice(0, 500),
            waMessage: String(item.waMessage || '').slice(0, 360),
          }))
        : fallback.lookbook.items,
    },
    socials: Array.isArray(cfg.socials)
      ? cfg.socials.slice(0, 8).map((s, idx) => ({
          id: String(s.id || `soc-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24),
          active: s.active !== false,
          platform: ['instagram', 'threads', 'facebook', 'tiktok', 'youtube', 'globe'].includes(s.platform) ? s.platform : 'globe',
          label: String(s.label || 'Media Sosial').slice(0, 30),
          url: String(s.url || '').slice(0, 500),
        }))
      : fallback.socials,
    collab: {
      enabled: cfg.collab?.enabled !== false,
      prefix: String(cfg.collab?.prefix ?? fallback.collab.prefix).slice(0, 60),
      cta: String(cfg.collab?.cta ?? fallback.collab.cta).slice(0, 60),
      waMessage: String(cfg.collab?.waMessage ?? fallback.collab.waMessage).slice(0, 360),
    },
  };
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      const fresh = req.query?.fresh === '1';
      if (fresh) {
        res.setHeader('Cache-Control', 'no-store');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=60');
      }
      const config = await readBlobJson(CONFIG_BLOB_PATH, loadDefaultConfig);
      return res.status(200).json(config);
    } catch (err) {
      const fallback = await loadDefaultConfig();
      return res.status(200).json(fallback);
    }
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    res.setHeader('Cache-Control', 'no-store');
    if (!verifyAdmin(req)) {
      return res.status(401).json({ ok: false, error: 'Sesi admin belum aktif. Silakan login dulu.' });
    }
    try {
      const body = await readBodyJson(req);
      const fallback = await loadDefaultConfig();
      const nextConfig = body.reset === true ? { ...fallback, updatedAt: new Date().toISOString() } : sanitizeConfig(body, fallback);

      const guard = checkGuardrails(nextConfig);
      if (!guard.ok) {
        const list = guard.violations.map((v) => `${v.term} (${v.field})`).join(', ');
        return res.status(422).json({
          ok: false,
          error: `Terdeteksi kata yang melanggar pagar aturan JB Raya / Kienka: ${list}. Hapus istilah tersebut sebelum menyimpan.`,
          violations: guard.violations,
        });
      }

      await writeBlobJson(CONFIG_BLOB_PATH, nextConfig);
      return res.status(200).json({ ok: true, config: nextConfig });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message || 'Gagal menyimpan pengaturan.' });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
