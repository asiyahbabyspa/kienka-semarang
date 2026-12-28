(() => {
  const $ = (id) => document.getElementById(id);

  let savedSnapshot = null;
  let draft = null;
  let analyticsData = { todayWib: '', analytics: { days: {} } };
  let activeTab = 'analytics';
  let analyticsRange = '7';
  let isDirty = false;
  let uploadCallback = null;

  const FORBIDDEN_RULES = [
    { label: 'Shopee', regex: /\bshopee\b/i },
    { label: 'Tokopedia', regex: /\btokopedia\b/i },
    { label: 'TikTok Shop', regex: /\btiktok\s*shop\b/i },
    { label: 'Lazada', regex: /\blazada\b/i },
    { label: 'Blibli', regex: /\bblibli\b/i },
    { label: 'Bukalapak', regex: /\bbukalapak\b/i },
    { label: 'WARNALokal', regex: /warnalokal/i },
    { label: 'EOS', regex: /\beos\b/i },
    { label: '21 Desember / 21 Des', regex: /\b21\s*des(ember)?\b/i },
  ];

  const THEMES = [
    { v: 'berry', label: 'Berry (Utama Gelap)' },
    { v: 'mint', label: 'Mint (Komunitas / WA)' },
    { v: 'sky', label: 'Sky Blue (Lokasi / Info)' },
    { v: 'butter', label: 'Butter Cream (Concierge)' },
    { v: 'rose', label: 'Soft Rose (Kienka Pink)' },
  ];

  const ICONS = [
    { v: 'whatsapp', label: 'WhatsApp' },
    { v: 'group', label: 'Komunitas / Grup' },
    { v: 'pin', label: 'Lokasi / Maps' },
    { v: 'bag', label: 'Tas Belanja' },
    { v: 'sparkles', label: 'Bintang / New Arrival' },
    { v: 'calendar', label: 'Kalender / Acara' },
    { v: 'gift', label: 'Hadiah / Promo' },
    { v: 'link', label: 'Tautan Umum' },
  ];

  const PLATFORMS = [
    { v: 'instagram', label: 'Instagram' },
    { v: 'threads', label: 'Threads' },
    { v: 'facebook', label: 'Facebook' },
    { v: 'tiktok', label: 'TikTok' },
    { v: 'youtube', label: 'YouTube' },
    { v: 'globe', label: 'Website Lain' },
  ];

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Toast
  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2800);
  }

  function showGlobalError(msg) {
    const el = $('globalError');
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = '';
    } else {
      el.hidden = false;
      el.textContent = msg;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function setDirty(flag) {
    isDirty = flag;
    const bar = $('saveBar');
    if (bar) bar.hidden = !flag;
  }

  function scanGuardrails(obj) {
    const violations = [];
    function walk(node, path) {
      if (typeof node === 'string') {
        if (/^(https?:\/\/|data:|\.?\/assets\/)/i.test(node.trim())) {
          for (const r of FORBIDDEN_RULES.slice(0, 6)) {
            if (r.regex.test(node)) violations.push(`${r.label} (${path})`);
          }
          return;
        }
        for (const r of FORBIDDEN_RULES) {
          if (r.regex.test(node)) violations.push(`${r.label} (${path})`);
        }
      } else if (Array.isArray(node)) {
        node.forEach((v, i) => walk(v, `${path}[${i}]`));
      } else if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
      }
    }
    walk(obj, '');
    return violations;
  }

  async function copyText(text, msg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(msg);
    }
  }

  // Client-side resize before uploading to Vercel Blob
  function resizeImageToDataUrl(file, maxW = 1080, keepPng = false) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('File bukan gambar valid.'));
        img.onload = () => {
          const scale = Math.min(1, maxW / img.width);
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const mime = keepPng && file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          resolve(canvas.toDataURL(mime, 0.85));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function triggerImageUpload({ maxW = 1080, keepPng = false, onUploaded }) {
    uploadCallback = { maxW, keepPng, onUploaded };
    const inp = $('hiddenFileInput');
    inp.value = '';
    inp.click();
  }

  $('hiddenFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file || !uploadCallback) return;
    const { maxW, keepPng, onUploaded } = uploadCallback;
    uploadCallback = null;
    try {
      showToast('Mengompres & mengunggah foto...');
      const dataUrl = await resizeImageToDataUrl(file, maxW, keepPng);
      const resp = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const res = await resp.json();
      if (!resp.ok || !res.ok) throw new Error(res.error || 'Upload gagal');
      onUploaded(res.url);
      setDirty(true);
      renderTab();
      showToast('Foto terunggah! Jangan lupa klik Simpan & Tayangkan Live.');
    } catch (err) {
      showGlobalError(err.message);
    }
  });

  // Auth flow
  async function checkAuth() {
    try {
      const resp = await fetch('/api/auth', { cache: 'no-store' });
      const data = await resp.json();
      if (data.authenticated) {
        await enterApp();
      } else {
        showLogin();
      }
    } catch {
      showLogin();
    }
  }

  function showLogin() {
    $('loginView').hidden = false;
    $('appView').hidden = true;
    $('tabNav').hidden = true;
    $('headerActions').hidden = true;
    setDirty(false);
  }

  async function enterApp() {
    $('loginView').hidden = true;
    $('appView').hidden = false;
    $('tabNav').hidden = false;
    $('headerActions').hidden = false;
    await loadAllData();
  }

  async function loadAllData() {
    showGlobalError('');
    $('tabContent').innerHTML = '<div class="panel"><p class="muted">Memuat data konfigurasi &amp; analitik...</p></div>';
    try {
      const [cfgRes, trackRes] = await Promise.all([
        fetch('/api/config?fresh=1', { cache: 'no-store' }),
        fetch('/api/track', { cache: 'no-store' }),
      ]);
      if (trackRes.status === 401) {
        showLogin();
        return;
      }
      const cfg = await cfgRes.json();
      savedSnapshot = clone(cfg);
      draft = clone(cfg);
      if (trackRes.ok) {
        analyticsData = await trackRes.json();
      }
      setDirty(false);
      renderTab();
    } catch (err) {
      showGlobalError('Gagal memuat data: ' + err.message);
    }
  }

  $('btnTogglePass').addEventListener('click', () => {
    const inp = $('loginPassword');
    const isPass = inp.type === 'password';
    inp.type = isPass ? 'text' : 'password';
    $('btnTogglePass').textContent = isPass ? 'Sembunyi' : 'Lihat';
  });

  $('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = $('loginError');
    const btn = $('btnLoginSubmit');
    errEl.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Memeriksa sandi...';
    try {
      const resp = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', password: $('loginPassword').value }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Kata sandi salah');
      }
      $('loginPassword').value = '';
      await enterApp();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Masuk ke Panel Admin';
    }
  });

  $('btnLogout').addEventListener('click', async () => {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'logout' }),
    });
    showLogin();
    showToast('Anda sudah keluar dari Panel Admin.');
  });

  // Tabs
  $('tabNav').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    activeTab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderTab();
  });

  // Save & Discard
  $('btnDiscard').addEventListener('click', () => {
    draft = clone(savedSnapshot);
    setDirty(false);
    showGlobalError('');
    renderTab();
    showToast('Perubahan dibatalkan.');
  });

  async function saveDraft(extraBody = null) {
    const btn = $('btnSaveAll');
    showGlobalError('');
    if (!extraBody) {
      const violations = scanGuardrails(draft);
      if (violations.length > 0) {
        showGlobalError(`Gagal simpan — ditemukan kata melanggar pagar aturan JB Raya: ${violations.join(', ')}`);
        return;
      }
    }
    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    try {
      const resp = await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(extraBody || draft),
      });
      const data = await resp.json();
      if (resp.status === 401) {
        showLogin();
        return;
      }
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || 'Gagal menyimpan perubahan');
      }
      savedSnapshot = clone(data.config);
      draft = clone(data.config);
      setDirty(false);
      renderTab();
      showToast('Tersimpan! Perubahan langsung tayang di Web Link Bio.');
    } catch (err) {
      showGlobalError(err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Simpan & Tayangkan Live';
    }
  }

  $('btnSaveAll').addEventListener('click', () => saveDraft());

  // ---------- TAB RENDERERS ----------
  function renderTab() {
    if (!draft) return;
    const container = $('tabContent');
    if (activeTab === 'analytics') renderAnalytics(container);
    else if (activeTab === 'links') renderLinks(container);
    else if (activeTab === 'profile') renderProfile(container);
    else if (activeTab === 'lookbook') renderLookbook(container);
    else if (activeTab === 'socials') renderSocials(container);
    else if (activeTab === 'system') renderSystem(container);
  }

  // 1. ANALYTICS & UTM
  function aggregateAnalytics(range) {
    const daysObj = analyticsData?.analytics?.days || {};
    const allKeys = Object.keys(daysObj).sort();
    let selectedKeys = allKeys;
    if (range !== 'all') {
      const n = Number(range);
      const todayStr = analyticsData.todayWib || new Date().toISOString().slice(0, 10);
      const base = new Date(todayStr + 'T00:00:00Z');
      selectedKeys = [];
      for (let i = n - 1; i >= 0; i--) {
        const d = new Date(base.getTime() - i * 86400000);
        selectedKeys.push(d.toISOString().slice(0, 10));
      }
    }

    let views = 0;
    let clicks = 0;
    const targets = {};
    const sources = {};
    const series = [];

    for (const k of selectedKeys) {
      const b = daysObj[k] || { views: 0, clicks: 0, targets: {}, sources: {} };
      views += b.views || 0;
      clicks += b.clicks || 0;
      series.push({ day: k, views: b.views || 0, clicks: b.clicks || 0 });
      for (const [tk, tv] of Object.entries(b.targets || {})) targets[tk] = (targets[tk] || 0) + tv;
      for (const [sk, sv] of Object.entries(b.sources || {})) sources[sk] = (sources[sk] || 0) + sv;
    }

    const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) + '%' : '0%';
    const topSrcEntries = Object.entries(sources).sort((a, b) => b[1] - a[1]);
    const topSource = topSrcEntries[0] ? `${topSrcEntries[0][0]} (${topSrcEntries[0][1]})` : 'Belum ada';

    return { views, clicks, ctr, topSource, targets, sources, series };
  }

  function renderBarsHtml(obj, emptyText) {
    const entries = Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 10);
    if (!entries.length) return `<p class="muted">${esc(emptyText)}</p>`;
    const max = Math.max(...entries.map((e) => e[1]), 1);
    return entries
      .map(([k, v]) => `
        <div class="bar-row">
          <span class="bar-label" title="${esc(k)}">${esc(k)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, Math.round((v / max) * 100))}%"></div></div>
          <span class="bar-val">${v}</span>
        </div>
      `)
      .join('');
  }

  function renderAnalytics(el) {
    const m = aggregateAnalytics(analyticsRange);
    const maxSeries = Math.max(...m.series.map((s) => Math.max(s.views, s.clicks)), 1);
    const baseUrl = window.location.origin;

    const utmPresets = [
      { name: 'Bio Instagram (@kienka.semarang)', src: 'IG-BIO' },
      { name: 'Stiker Link IG Story', src: 'STORY' },
      { name: 'Bio & Post Facebook', src: 'FB' },
      { name: 'Iklan Meta Ads', src: 'ADS' },
      { name: 'Scan QR / Meja Kasir Gerai', src: 'QR-GERAI' },
      { name: 'Bio Threads', src: 'THREADS' },
    ];

    const dailyHtml = m.series.slice(-14).map((s) => {
      const vh = Math.round((s.views / maxSeries) * 100);
      const ch = Math.round((s.clicks / maxSeries) * 100);
      return `<div class="day-col" title="${s.day}: ${s.views} kunjungan, ${s.clicks} klik">
        <div class="day-bars">
          <div class="day-bar-v" style="height:${Math.max(2, vh)}%"></div>
          <div class="day-bar-c" style="height:${Math.max(2, ch)}%"></div>
        </div>
        <span class="day-lbl">${s.day.slice(5)}</span>
      </div>`;
    }).join('');

    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Ringkasan Kunjungan &amp; Klik Link Bio</h2>
            <p>Terakhir diperbarui: ${draft.updatedAt ? new Date(draft.updatedAt).toLocaleString('id-ID') : '-'}</p>
          </div>
          <div class="item-controls">
            <select id="rangeSelect" style="width:auto">
              <option value="1" ${analyticsRange === '1' ? 'selected' : ''}>Hari Ini (WIB)</option>
              <option value="7" ${analyticsRange === '7' ? 'selected' : ''}>7 Hari Terakhir</option>
              <option value="30" ${analyticsRange === '30' ? 'selected' : ''}>30 Hari Terakhir</option>
              <option value="all" ${analyticsRange === 'all' ? 'selected' : ''}>Semua Data</option>
            </select>
            <button type="button" class="btn btn-outline btn-sm" id="btnRefreshStats">Muat Ulang</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card" style="--accent:#9D426C">
            <div class="kpi-label">Kunjungan Halaman</div>
            <div class="kpi-val">${m.views.toLocaleString('id-ID')}</div>
            <div class="kpi-sub">Total halaman dibuka</div>
          </div>
          <div class="kpi-card" style="--accent:#1E7A50">
            <div class="kpi-label">Total Klik Tombol</div>
            <div class="kpi-val">${m.clicks.toLocaleString('id-ID')}</div>
            <div class="kpi-sub">WA, Grup, Maps, Lookbook</div>
          </div>
          <div class="kpi-card" style="--accent:#1F5F99">
            <div class="kpi-label">Rasio Klik (CTR)</div>
            <div class="kpi-val">${m.ctr}</div>
            <div class="kpi-sub">Klik dibagi kunjungan</div>
          </div>
          <div class="kpi-card" style="--accent:#996515">
            <div class="kpi-label">Sumber Terbanyak</div>
            <div class="kpi-val" style="font-size:18px;margin-top:8px">${esc(m.topSource)}</div>
            <div class="kpi-sub">Dari parameter ?src=</div>
          </div>
        </div>

        <div class="grid-2">
          <div>
            <h3 style="font-size:14px;margin-bottom:8px">Tombol Paling Banyak Diklik</h3>
            ${renderBarsHtml(m.targets, 'Belum ada klik tercatat di periode ini.')}
          </div>
          <div>
            <h3 style="font-size:14px;margin-bottom:8px">Asal Kunjungan (?src=...)</h3>
            ${renderBarsHtml(m.sources, 'Belum ada kunjungan tercatat di periode ini.')}
          </div>
        </div>

        <div style="margin-top:18px;padding-top:14px;border-top:1px dashed var(--line)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
            <h3 style="font-size:14px">Tren Harian (Kunjungan vs Klik)</h3>
            <span class="muted" style="font-size:11.5px"><span style="display:inline-block;width:10px;height:10px;background:#E2B8CB;border-radius:3px"></span> Kunjungan &nbsp; <span style="display:inline-block;width:10px;height:10px;background:#9D426C;border-radius:3px"></span> Klik</span>
          </div>
          <div class="daily-chart">${dailyHtml || '<p class="muted">Belum ada data harian.</p>'}</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Generator Link Pelacakan (UTM Sumber)</h2>
            <p>Pasang link berbeda di tiap kanal agar CS &amp; Admin tahu chat WA masuk berasal dari Bio IG, Story, FB, atau Iklan.</p>
          </div>
        </div>
        <div class="utm-list">
          ${utmPresets.map((u) => {
            const full = `${baseUrl}/?src=${u.src}`;
            return `<div class="utm-item">
              <div>
                <strong style="font-size:12.5px">${esc(u.name)}</strong>
                <code>${esc(full)}</code>
              </div>
              <button type="button" class="btn btn-outline btn-sm js-copy-utm" data-url="${esc(full)}">Salin</button>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;

    $('rangeSelect').addEventListener('change', (e) => {
      analyticsRange = e.target.value;
      renderTab();
    });
    $('btnRefreshStats').addEventListener('click', loadAllData);
    el.querySelectorAll('.js-copy-utm').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.url, 'Link UTM disalin!'));
    });
  }

  // 2. LINKS CRUD
  function renderLinks(el) {
    const links = draft.links || [];
    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Kelola Daftar Tombol Link (${links.length})</h2>
            <p>Atur urutan, warna, teks, pesan WA otomatis, atau matikan tombol sementara tanpa menghapus.</p>
          </div>
          <div class="item-controls">
            <button type="button" class="btn btn-primary btn-sm" id="btnAddWaLink">+ Tombol Chat WA</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnAddUrlLink">+ Tombol URL Biasa</button>
          </div>
        </div>

        <div id="linksEditorList">
          ${links.map((l, idx) => renderLinkCard(l, idx, links.length)).join('')}
        </div>
      </div>
    `;

    $('btnAddWaLink').addEventListener('click', () => {
      draft.links.push({
        id: `wa-${Date.now().toString(36)}`,
        active: true,
        theme: 'rose',
        icon: 'whatsapp',
        kicker: 'CHAT ADMIN',
        title: 'Tanya Koleksi & Promo Resmi',
        subtitle: 'Hubungi Minki untuk cek stok warna & size hari ini.',
        type: 'whatsapp',
        url: '',
        waMessage: 'Halo Minki Kienka Semarang! Saya mau tanya info koleksi yang ready hari ini ya Kak.',
        intentCode: `WA${draft.links.length + 1}`,
        quickTopics: [],
        subNote: '',
        subAction: '',
        qrImage: '',
        qrTitle: '',
        qrDesc: '',
      });
      setDirty(true);
      renderTab();
    });

    $('btnAddUrlLink').addEventListener('click', () => {
      draft.links.push({
        id: `link-${Date.now().toString(36)}`,
        active: true,
        theme: 'sky',
        icon: 'link',
        kicker: 'TAUTAN RESMI',
        title: 'Tautan Baru Kienka Semarang',
        subtitle: 'Keterangan singkat tujuan link ini.',
        type: 'url',
        url: 'https://',
        waMessage: '',
        intentCode: `LINK${draft.links.length + 1}`,
        quickTopics: [],
        subNote: '',
        subAction: '',
        qrImage: '',
        qrTitle: '',
        qrDesc: '',
      });
      setDirty(true);
      renderTab();
    });

    // Bind events per card
    el.querySelectorAll('.js-link-card').forEach((card) => {
      const idx = Number(card.dataset.idx);
      const item = draft.links[idx];

      card.querySelectorAll('[data-field]').forEach((inp) => {
        const field = inp.dataset.field;
        const ev = inp.type === 'checkbox' || inp.tagName === 'SELECT' ? 'change' : 'input';
        inp.addEventListener(ev, () => {
          item[field] = inp.type === 'checkbox' ? inp.checked : inp.value;
          setDirty(true);
          if (field === 'type' || field === 'subAction' || field === 'theme' || field === 'active') {
            renderTab();
          }
        });
      });

      card.querySelector('.js-move-up')?.addEventListener('click', () => {
        if (idx <= 0) return;
        [draft.links[idx - 1], draft.links[idx]] = [draft.links[idx], draft.links[idx - 1]];
        setDirty(true);
        renderTab();
      });

      card.querySelector('.js-move-down')?.addEventListener('click', () => {
        if (idx >= draft.links.length - 1) return;
        [draft.links[idx + 1], draft.links[idx]] = [draft.links[idx], draft.links[idx + 1]];
        setDirty(true);
        renderTab();
      });

      card.querySelector('.js-del-link')?.addEventListener('click', () => {
        if (!confirm(`Hapus tombol "${item.title}"?`)) return;
        draft.links.splice(idx, 1);
        setDirty(true);
        renderTab();
      });

      card.querySelector('.js-upload-qr')?.addEventListener('click', () => {
        triggerImageUpload({
          maxW: 900,
          keepPng: true,
          onUploaded: (url) => {
            item.qrImage = url;
          },
        });
      });

      card.querySelector('.js-add-topic')?.addEventListener('click', () => {
        if (!Array.isArray(item.quickTopics)) item.quickTopics = [];
        item.quickTopics.push({ label: 'Topik Baru', intent: 'TOPIK', msg: 'Halo Minki Kienka Semarang! ' });
        setDirty(true);
        renderTab();
      });

      card.querySelectorAll('.js-topic-row').forEach((row) => {
        const ti = Number(row.dataset.tidx);
        row.querySelectorAll('[data-tfield]').forEach((tinp) => {
          tinp.addEventListener('input', () => {
            item.quickTopics[ti][tinp.dataset.tfield] = tinp.value;
            setDirty(true);
          });
        });
        row.querySelector('.js-del-topic')?.addEventListener('click', () => {
          item.quickTopics.splice(ti, 1);
          setDirty(true);
          renderTab();
        });
      });
    });
  }

  function renderLinkCard(l, idx, total) {
    const topicsHtml = l.theme === 'berry'
      ? `<div class="topics-box">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-size:12.5px">Pintasan Topik Cepat (khusus kartu utama Berry)</strong>
            <button type="button" class="btn btn-outline btn-sm js-add-topic">+ Topik</button>
          </div>
          ${(l.quickTopics || []).map((t, ti) => `
            <div class="topic-row js-topic-row" data-tidx="${ti}">
              <input type="text" data-tfield="label" value="${esc(t.label)}" placeholder="Label tombol" />
              <input type="text" data-tfield="intent" value="${esc(t.intent)}" placeholder="Kode ref" />
              <input type="text" data-tfield="msg" value="${esc(t.msg)}" placeholder="Isi pesan WA" />
              <button type="button" class="btn btn-danger btn-sm js-del-topic">&times;</button>
            </div>
          `).join('')}
        </div>`
      : '';

    const qrEditorHtml = l.subAction === 'qr'
      ? `<div class="topics-box">
          <strong style="font-size:12.5px;display:block;margin-bottom:8px">Pengaturan Popup QR Code</strong>
          <div class="img-upload-row" style="margin-bottom:10px">
            <img class="img-thumb img-thumb-qr" src="${esc(l.qrImage || './assets/qr-grup-wa.png')}" alt="QR" />
            <div style="flex:1;min-width:200px">
              <button type="button" class="btn btn-outline btn-sm js-upload-qr">Upload Gambar QR Baru</button>
              <input type="text" data-field="qrImage" value="${esc(l.qrImage || '')}" placeholder="./assets/qr-grup-wa.png" style="margin-top:6px" />
            </div>
          </div>
          <div class="grid-2">
            <label class="field"><span>Judul Popup QR</span><input type="text" data-field="qrTitle" value="${esc(l.qrTitle || '')}" /></label>
            <label class="field"><span>Keterangan Popup QR</span><input type="text" data-field="qrDesc" value="${esc(l.qrDesc || '')}" /></label>
          </div>
        </div>`
      : '';

    return `
      <div class="item-card js-link-card ${l.active === false ? 'is-inactive' : ''}" data-idx="${idx}">
        <div class="item-card-top">
          <div class="item-badge-row">
            <span class="swatch swatch-${esc(l.theme)}"></span>
            <strong>#${idx + 1} ${esc(l.title)}</strong>
            <span class="pill-tag">${l.type === 'whatsapp' ? 'Chat WA' : 'URL Link'}</span>
            ${l.active === false ? '<span class="pill-tag" style="background:#eee;color:#666">Nonaktif</span>' : ''}
          </div>
          <div class="item-controls">
            <label class="toggle-row"><input type="checkbox" data-field="active" ${l.active !== false ? 'checked' : ''} /> Aktif</label>
            <button type="button" class="btn btn-outline btn-sm js-move-up" ${idx === 0 ? 'disabled' : ''}>&#8593;</button>
            <button type="button" class="btn btn-outline btn-sm js-move-down" ${idx === total - 1 ? 'disabled' : ''}>&#8595;</button>
            <button type="button" class="btn btn-danger btn-sm js-del-link">Hapus</button>
          </div>
        </div>

        <div class="grid-3">
          <label class="field">
            <span>Judul Tombol</span>
            <input type="text" data-field="title" value="${esc(l.title)}" />
          </label>
          <label class="field">
            <span>Label Atas (Kicker)</span>
            <input type="text" data-field="kicker" value="${esc(l.kicker || '')}" placeholder="MIS. RESPON CEPAT ADMIN" />
          </label>
          <label class="field">
            <span>Tipe Aksi</span>
            <select data-field="type">
              <option value="whatsapp" ${l.type === 'whatsapp' ? 'selected' : ''}>Chat WhatsApp Otomatis</option>
              <option value="url" ${l.type === 'url' ? 'selected' : ''}>Buka URL Eksternal</option>
            </select>
          </label>
        </div>

        <div class="grid-3" style="margin-top:10px">
          <label class="field">
            <span>Tema Warna Kartu</span>
            <select data-field="theme">
              ${THEMES.map((t) => `<option value="${t.v}" ${l.theme === t.v ? 'selected' : ''}>${t.label}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>Ikon</span>
            <select data-field="icon">
              ${ICONS.map((ic) => `<option value="${ic.v}" ${l.icon === ic.v ? 'selected' : ''}>${ic.label}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>Kode Ref Analitik</span>
            <input type="text" data-field="intentCode" value="${esc(l.intentCode || '')}" placeholder="CEK-STOK" />
          </label>
        </div>

        <div style="margin-top:10px">
          <label class="field">
            <span>Deskripsi Singkat</span>
            <input type="text" data-field="subtitle" value="${esc(l.subtitle || '')}" />
          </label>
        </div>

        <div style="margin-top:10px">
          ${l.type === 'whatsapp'
            ? `<label class="field">
                <span>Pesan WhatsApp Otomatis</span>
                <textarea data-field="waMessage">${esc(l.waMessage || '')}</textarea>
              </label>`
            : `<label class="field">
                <span>URL Tujuan (https://...)</span>
                <input type="url" data-field="url" value="${esc(l.url || '')}" placeholder="https://..." />
              </label>`}
        </div>

        <div class="grid-2" style="margin-top:10px">
          <label class="field">
            <span>Catatan Bar Bawah (Opsional)</span>
            <input type="text" data-field="subNote" value="${esc(l.subNote || '')}" placeholder="Mis. Gratis & khusus info resmi" />
          </label>
          <label class="field">
            <span>Tombol Tambahan di Bar Bawah</span>
            <select data-field="subAction">
              <option value="" ${!l.subAction ? 'selected' : ''}>Tidak Ada</option>
              <option value="qr" ${l.subAction === 'qr' ? 'selected' : ''}>Popup Lihat QR Code</option>
              <option value="copy-address" ${l.subAction === 'copy-address' ? 'selected' : ''}>Tombol Salin Alamat Gerai</option>
            </select>
          </label>
        </div>

        ${topicsHtml}
        ${qrEditorHtml}
      </div>
    `;
  }

  // 3. PROFILE, HOURS, HERO & ANNOUNCEMENT
  function renderProfile(el) {
    const p = draft.profile;
    const ann = draft.announcement || { enabled: false, badge: 'INFO GERAI', text: '', url: '' };
    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Banner Pengumuman Atas (Opsional)</h2>
            <p>Nyalakan saat ada info khusus gerai (mis. jadwal acara komunitas, restock koleksi baru, atau info jam libur).</p>
          </div>
          <label class="toggle-row"><input type="checkbox" id="annEnabled" ${ann.enabled ? 'checked' : ''} /> Tampilkan Banner</label>
        </div>
        <div class="grid-3">
          <label class="field"><span>Label Kecil</span><input type="text" id="annBadge" value="${esc(ann.badge || 'INFO GERAI')}" /></label>
          <label class="field"><span>Teks Pengumuman</span><input type="text" id="annText" value="${esc(ann.text || '')}" placeholder="Mis. Koleksi terbaru sudah tersedia di Gerai Thamrin 57!" /></label>
          <label class="field"><span>Link Tujuan (Opsional)</span><input type="url" id="annUrl" value="${esc(ann.url || '')}" placeholder="https://..." /></label>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Identitas, Jam Buka &amp; Kontak Gerai</h2>
            <p>Nomor WA &amp; alamat di sini otomatis dipakai di seluruh tombol WhatsApp dan tombol Salin Alamat.</p>
          </div>
        </div>

        <div class="grid-3">
          <label class="field"><span>Badge Atas</span><input type="text" data-p="badge" value="${esc(p.badge)}" /></label>
          <label class="field"><span>Judul Utama</span><input type="text" data-p="titleMain" value="${esc(p.titleMain)}" /></label>
          <label class="field"><span>Judul Miring (Aksen)</span><input type="text" data-p="titleItalic" value="${esc(p.titleItalic)}" /></label>
        </div>

        <div class="grid-3" style="margin-top:12px">
          <label class="field"><span>Handle Akun</span><input type="text" data-p="handle" value="${esc(p.handle)}" /></label>
          <label class="field">
            <span>Nomor WA Admin (Format 628...)</span>
            <input type="text" data-p="whatsappNumber" value="${esc(p.whatsappNumber)}" />
          </label>
          <label class="field">
            <span>Tampilan Nomor WA</span>
            <input type="text" data-p="whatsappDisplay" value="${esc(p.whatsappDisplay)}" />
          </label>
        </div>

        <div class="grid-2" style="margin-top:12px">
          <label class="field">
            <span>Jam Buka Reguler (Kosongkan jika belum ditetapkan)</span>
            <input type="text" data-p="openingHours" value="${esc(p.openingHours || '')}" placeholder="Mis. Buka Setiap Hari • 09.00 – 21.00 WIB" />
            <small>Jika diisi, otomatis tampil sebagai badge hijau di bawah handle akun.</small>
          </label>
          <label class="field">
            <span>Chips Keunggulan (pisahkan dengan koma)</span>
            <input type="text" id="trustChipsInput" value="${esc((p.trustChips || []).join(', '))}" />
          </label>
        </div>

        <div style="margin-top:12px">
          <label class="field">
            <span>Bio Singkat (gunakan **teks** untuk cetak tebal)</span>
            <textarea data-p="bio">${esc(p.bio)}</textarea>
          </label>
        </div>

        <div style="margin-top:12px">
          <label class="field">
            <span>Alamat Lengkap Gerai</span>
            <input type="text" data-p="storeAddress" value="${esc(p.storeAddress)}" />
          </label>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Foto Utama Polaroid Gerai &amp; Footer</h2>
            <p>Unggah foto suasana gerai terbaru langsung dari HP atau laptop.</p>
          </div>
        </div>
        <div class="img-upload-row" style="margin-bottom:14px">
          <img class="img-thumb" style="width:120px;height:90px" src="${esc(p.heroImage || './assets/gerai-kienka-semarang.jpg')}" alt="Foto gerai" />
          <div style="flex:1;min-width:220px">
            <button type="button" class="btn btn-primary btn-sm" id="btnUploadHero">Upload Foto Gerai Baru</button>
            <input type="text" data-p="heroImage" value="${esc(p.heroImage || '')}" placeholder="./assets/gerai-kienka-semarang.jpg" style="margin-top:8px" />
          </div>
        </div>
        <div class="grid-2">
          <label class="field"><span>Caption Kiri Polaroid</span><input type="text" data-p="heroCaptionLeft" value="${esc(p.heroCaptionLeft || '')}" /></label>
          <label class="field"><span>Caption Kanan Polaroid</span><input type="text" data-p="heroCaptionRight" value="${esc(p.heroCaptionRight || '')}" /></label>
        </div>
        <div class="grid-2" style="margin-top:12px">
          <label class="field"><span>Nama Brand Footer</span><input type="text" data-p="footerBrand" value="${esc(p.footerBrand || '')}" /></label>
          <label class="field"><span>Catatan Footer</span><input type="text" data-p="footerNote" value="${esc(p.footerNote || '')}" /></label>
        </div>
      </div>
    `;

    $('annEnabled').addEventListener('change', (e) => { draft.announcement.enabled = e.target.checked; setDirty(true); });
    $('annBadge').addEventListener('input', (e) => { draft.announcement.badge = e.target.value; setDirty(true); });
    $('annText').addEventListener('input', (e) => { draft.announcement.text = e.target.value; setDirty(true); });
    $('annUrl').addEventListener('input', (e) => { draft.announcement.url = e.target.value; setDirty(true); });

    el.querySelectorAll('[data-p]').forEach((inp) => {
      inp.addEventListener('input', () => {
        draft.profile[inp.dataset.p] = inp.value;
        setDirty(true);
      });
    });

    $('trustChipsInput').addEventListener('input', (e) => {
      draft.profile.trustChips = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
      setDirty(true);
    });

    $('btnUploadHero').addEventListener('click', () => {
      triggerImageUpload({
        maxW: 1200,
        keepPng: false,
        onUploaded: (url) => { draft.profile.heroImage = url; },
      });
    });
  }

  // 4. LOOKBOOK
  function renderLookbook(el) {
    const lb = draft.lookbook || { enabled: true, eyebrow: 'INSPIRASI GAYA', heading: 'Intip Pilihan Koleksi di Gerai', items: [] };
    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Galeri Mini Lookbook Koleksi (${(lb.items || []).length})</h2>
            <p>Pengunjung bisa tap foto koleksi lalu langsung diarahkan tanya stok ke Admin WA.</p>
          </div>
          <div class="item-controls">
            <label class="toggle-row"><input type="checkbox" id="lbEnabled" ${lb.enabled !== false ? 'checked' : ''} /> Tampilkan Lookbook</label>
            <button type="button" class="btn btn-primary btn-sm" id="btnAddLook">+ Tambah Foto Koleksi</button>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:14px">
          <label class="field"><span>Label Kecil</span><input type="text" id="lbEyebrow" value="${esc(lb.eyebrow || '')}" /></label>
          <label class="field"><span>Judul Galeri</span><input type="text" id="lbHeading" value="${esc(lb.heading || '')}" /></label>
        </div>

        ${(lb.items || []).map((item, idx) => `
          <div class="item-card js-look-card ${item.active === false ? 'is-inactive' : ''}" data-idx="${idx}">
            <div class="item-card-top">
              <strong>#${idx + 1} ${esc(item.title || item.label)}</strong>
              <div class="item-controls">
                <label class="toggle-row"><input type="checkbox" data-lf="active" ${item.active !== false ? 'checked' : ''} /> Aktif</label>
                <button type="button" class="btn btn-outline btn-sm js-l-up" ${idx === 0 ? 'disabled' : ''}>&#8593;</button>
                <button type="button" class="btn btn-outline btn-sm js-l-down" ${idx === lb.items.length - 1 ? 'disabled' : ''}>&#8595;</button>
                <button type="button" class="btn btn-danger btn-sm js-l-del">Hapus</button>
              </div>
            </div>
            <div class="img-upload-row" style="margin-bottom:10px">
              <img class="img-thumb" src="${esc(item.image || './assets/koleksi-01.jpg')}" alt="" />
              <div style="flex:1;min-width:200px">
                <button type="button" class="btn btn-outline btn-sm js-l-upload">Upload Foto Baru</button>
                <input type="text" data-lf="image" value="${esc(item.image || '')}" style="margin-top:6px" placeholder="./assets/koleksi-01.jpg" />
              </div>
            </div>
            <div class="grid-2">
              <label class="field"><span>Label Singkat di Foto</span><input type="text" data-lf="label" value="${esc(item.label || '')}" /></label>
              <label class="field"><span>Judul Koleksi di Popup</span><input type="text" data-lf="title" value="${esc(item.title || '')}" /></label>
            </div>
            <label class="field" style="margin-top:10px">
              <span>Pesan WA Saat Pengunjung Tanya Stok</span>
              <textarea data-lf="waMessage">${esc(item.waMessage || '')}</textarea>
            </label>
          </div>
        `).join('')}
      </div>
    `;

    $('lbEnabled').addEventListener('change', (e) => { draft.lookbook.enabled = e.target.checked; setDirty(true); });
    $('lbEyebrow').addEventListener('input', (e) => { draft.lookbook.eyebrow = e.target.value; setDirty(true); });
    $('lbHeading').addEventListener('input', (e) => { draft.lookbook.heading = e.target.value; setDirty(true); });
    $('btnAddLook').addEventListener('click', () => {
      draft.lookbook.items.push({
        id: `look-${Date.now().toString(36)}`,
        active: true,
        label: 'New Arrival',
        title: 'Koleksi Terbaru Kienka',
        image: './assets/koleksi-01.jpg',
        waMessage: 'Halo Minki! Saya mau tanya stok koleksi terbaru ini di Kienka Semarang ya Kak.',
      });
      setDirty(true);
      renderTab();
    });

    el.querySelectorAll('.js-look-card').forEach((card) => {
      const idx = Number(card.dataset.idx);
      const item = draft.lookbook.items[idx];
      card.querySelectorAll('[data-lf]').forEach((inp) => {
        const f = inp.dataset.lf;
        inp.addEventListener(inp.type === 'checkbox' ? 'change' : 'input', () => {
          item[f] = inp.type === 'checkbox' ? inp.checked : inp.value;
          setDirty(true);
          if (f === 'active') renderTab();
        });
      });
      card.querySelector('.js-l-up')?.addEventListener('click', () => {
        if (idx <= 0) return;
        [draft.lookbook.items[idx - 1], draft.lookbook.items[idx]] = [draft.lookbook.items[idx], draft.lookbook.items[idx - 1]];
        setDirty(true);
        renderTab();
      });
      card.querySelector('.js-l-down')?.addEventListener('click', () => {
        if (idx >= draft.lookbook.items.length - 1) return;
        [draft.lookbook.items[idx + 1], draft.lookbook.items[idx]] = [draft.lookbook.items[idx], draft.lookbook.items[idx + 1]];
        setDirty(true);
        renderTab();
      });
      card.querySelector('.js-l-del')?.addEventListener('click', () => {
        draft.lookbook.items.splice(idx, 1);
        setDirty(true);
        renderTab();
      });
      card.querySelector('.js-l-upload')?.addEventListener('click', () => {
        triggerImageUpload({
          maxW: 900,
          keepPng: false,
          onUploaded: (url) => { item.image = url; },
        });
      });
    });
  }

  // 5. SOCIALS & COLLAB
  function renderSocials(el) {
    const socials = draft.socials || [];
    const col = draft.collab || { enabled: true, prefix: '', cta: '', waMessage: '' };
    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Tautan Media Sosial Resmi</h2>
            <p>Tampil sebagai baris tombol cepat di bagian bawah halaman Link Bio.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btnAddSocial">+ Tambah Kanal</button>
        </div>

        ${socials.map((s, idx) => `
          <div class="item-card js-soc-card ${s.active === false ? 'is-inactive' : ''}" data-idx="${idx}">
            <div class="grid-3" style="align-items:end">
              <label class="field">
                <span>Platform</span>
                <select data-sf="platform">
                  ${PLATFORMS.map((pl) => `<option value="${pl.v}" ${s.platform === pl.v ? 'selected' : ''}>${pl.label}</option>`).join('')}
                </select>
              </label>
              <label class="field"><span>Label Tombol</span><input type="text" data-sf="label" value="${esc(s.label)}" /></label>
              <div class="item-controls" style="justify-content:flex-end">
                <label class="toggle-row"><input type="checkbox" data-sf="active" ${s.active !== false ? 'checked' : ''} /> Aktif</label>
                <button type="button" class="btn btn-danger btn-sm js-s-del">Hapus</button>
              </div>
            </div>
            <label class="field" style="margin-top:8px"><span>URL Akun (https://...)</span><input type="url" data-sf="url" value="${esc(s.url)}" /></label>
          </div>
        `).join('')}
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Blok Kolaborasi Kreator Lokal Semarang</h2>
            <p>Jalur undangan kreator lokal untuk visit Gerai Thamrin 57.</p>
          </div>
          <label class="toggle-row"><input type="checkbox" id="colEnabled" ${col.enabled !== false ? 'checked' : ''} /> Aktifkan Blok</label>
        </div>
        <div class="grid-2">
          <label class="field"><span>Kalimat Pembuka</span><input type="text" id="colPrefix" value="${esc(col.prefix || '')}" /></label>
          <label class="field"><span>Teks Ajakan (Tebal)</span><input type="text" id="colCta" value="${esc(col.cta || '')}" /></label>
        </div>
        <label class="field" style="margin-top:10px">
          <span>Pesan WhatsApp Kolaborasi</span>
          <textarea id="colWa">${esc(col.waMessage || '')}</textarea>
        </label>
      </div>
    `;

    $('btnAddSocial').addEventListener('click', () => {
      draft.socials.push({ id: `soc-${Date.now().toString(36)}`, active: true, platform: 'tiktok', label: 'TikTok', url: 'https://' });
      setDirty(true);
      renderTab();
    });

    el.querySelectorAll('.js-soc-card').forEach((card) => {
      const idx = Number(card.dataset.idx);
      const item = draft.socials[idx];
      card.querySelectorAll('[data-sf]').forEach((inp) => {
        const f = inp.dataset.sf;
        inp.addEventListener(inp.type === 'checkbox' || inp.tagName === 'SELECT' ? 'change' : 'input', () => {
          item[f] = inp.type === 'checkbox' ? inp.checked : inp.value;
          setDirty(true);
          if (f === 'active') renderTab();
        });
      });
      card.querySelector('.js-s-del')?.addEventListener('click', () => {
        draft.socials.splice(idx, 1);
        setDirty(true);
        renderTab();
      });
    });

    $('colEnabled').addEventListener('change', (e) => { draft.collab.enabled = e.target.checked; setDirty(true); });
    $('colPrefix').addEventListener('input', (e) => { draft.collab.prefix = e.target.value; setDirty(true); });
    $('colCta').addEventListener('input', (e) => { draft.collab.cta = e.target.value; setDirty(true); });
    $('colWa').addEventListener('input', (e) => { draft.collab.waMessage = e.target.value; setDirty(true); });
  }

  // 6. GUARDRAILS & BACKUP
  function renderSystem(el) {
    const violations = scanGuardrails(draft);
    el.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Pemeriksa Pagar Aturan JB Raya / Kienka</h2>
            <p>Sistem otomatis mencegah penyebutan nama marketplace, istilah internal (EOS), atau tanggal terlarang tayang ke publik.</p>
          </div>
        </div>
        ${violations.length === 0
          ? '<div class="alert-ok">&#10004; Semua teks &amp; tautan saat ini 100% patuh pagar aturan publik JB Raya &amp; Kienka Store Semarang.</div>'
          : `<div class="alert-error">Ditemukan pelanggaran pagar aturan: ${esc(violations.join(', '))}</div>`}
        <p class="muted">Daftar kata yang diblokir otomatis di server saat menyimpan: <strong>Shopee, Tokopedia, TikTok Shop, Lazada, Blibli, Bukalapak, WARNALokal, EOS, 21 Desember / 21 Des</strong>.</p>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Backup, Pemulihan &amp; Reset Data</h2>
            <p>Unduh cadangan konfigurasi JSON atau kembalikan tampilan ke pengaturan awal.</p>
          </div>
        </div>
        <div class="item-controls">
          <button type="button" class="btn btn-outline" id="btnExportJson">Unduh Backup JSON</button>
          <button type="button" class="btn btn-outline" id="btnImportJson">Impor File JSON</button>
          <button type="button" class="btn btn-danger" id="btnResetDefault">Reset ke Pengaturan Awal</button>
          <button type="button" class="btn btn-danger" id="btnResetAnalytics">Reset Data Analitik</button>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <div>
            <h2>Keamanan &amp; Cara Ganti Kata Sandi Admin</h2>
            <p>Kata sandi disimpan aman di Environment Variable Vercel (tidak pernah tertulis di kode GitHub).</p>
          </div>
        </div>
        <p class="muted">Untuk mengganti kata sandi admin kapan saja: buka dashboard Vercel proyek <strong>kienka-semarang</strong> &rarr; <strong>Settings</strong> &rarr; <strong>Environment Variables</strong> &rarr; ubah nilai <code>ADMIN_PASSWORD</code> lalu klik Redeploy.</p>
      </div>
    `;

    $('btnExportJson').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kienka-semarang-linkbio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('File backup JSON diunduh.');
    });

    $('btnImportJson').addEventListener('click', () => {
      const inp = $('hiddenJsonInput');
      inp.value = '';
      inp.click();
    });

    $('btnResetDefault').addEventListener('click', () => {
      if (!confirm('Kembalikan seluruh teks & tombol Link Bio ke pengaturan awal bawaan?')) return;
      saveDraft({ reset: true });
    });

    $('btnResetAnalytics').addEventListener('click', async () => {
      if (!confirm('Hapus seluruh statistik kunjungan & klik yang tercatat?')) return;
      const resp = await fetch('/api/track', { method: 'DELETE' });
      if (resp.ok) {
        await loadAllData();
        showToast('Statistik analitik sudah direset.');
      }
    });
  }

  $('hiddenJsonInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const txt = await file.text();
      const parsed = JSON.parse(txt);
      if (!parsed.profile || !Array.isArray(parsed.links)) {
        throw new Error('Struktur file JSON tidak cocok dengan format Link Bio Kienka.');
      }
      draft = parsed;
      setDirty(true);
      renderTab();
      showToast('File backup dimuat ke draft. Klik Simpan & Tayangkan Live untuk menerapkan.');
    } catch (err) {
      showGlobalError(err.message);
    }
  });

  window.addEventListener('beforeunload', (e) => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  checkAuth();
})();
