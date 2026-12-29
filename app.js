(() => {
  const DEFAULT_WA = '6285117317117';
  const DEFAULT_ADDRESS = 'Kienka Store Semarang, Jl. MH Thamrin No. 57, Miroto, Kec. Semarang Tengah, Kota Semarang, Jawa Tengah 50134';

  const params = new URLSearchParams(window.location.search);
  const rawSrc = (params.get('src') || params.get('utm_source') || 'IG-BIO')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
  const sourceCode = rawSrc || 'IG-BIO';

  let currentConfig = null;
  let activeCategory = 'all';

  const ICONS = {
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.95L0 24l6.33-1.66a11.87 11.87 0 0 0 5.73 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.42ZM12.07 21.8h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.76.99 1-3.66-.23-.38a9.84 9.84 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 6.99c0 5.46-4.44 9.9-9.89 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>',
    group: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>',
    sparkles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"></path><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"></path></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>',
  };

  const SOCIAL_ICONS = {
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94"></path></svg>',
    facebook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"></path></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4"></rect><polygon points="10 9 15 12 10 15 10 9" fill="currentColor"></polygon></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>',
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInlineBold(str) {
    return esc(str).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function formatSubtitle(str) {
    return esc(str).replace(/(\d{4}-\d{4}-\d{3,5})/g, '<strong class="nowrap">$1</strong>');
  }

  function getWaNumber() {
    return (currentConfig?.profile?.whatsappNumber || DEFAULT_WA).replace(/[^0-9]/g, '') || DEFAULT_WA;
  }

  function buildWaUrl(baseMsg, intentCode) {
    const tag = intentCode ? `${sourceCode}-${intentCode}` : sourceCode;
    const finalMsg = `${baseMsg}\n(Ref: ${tag})`;
    return `https://wa.me/${getWaNumber()}?text=${encodeURIComponent(finalMsg)}`;
  }

  function safeHref(url) {
    const u = String(url || '').trim();
    if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
    return '#';
  }

  function trackEvent(event, target) {
    if (params.get('preview') === '1') return;
    const payload = JSON.stringify({ event, target, source: sourceCode });
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon('/api/track', blob);
      } else {
        fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
      }
    } catch {
      // Ignore tracking errors
    }
  }

  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  async function copyText(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      } catch {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      showToast(ok ? successMsg : 'Silakan salin alamat di kartu Google Maps ya Kak');
    } catch {
      showToast('Silakan salin alamat di kartu Google Maps ya Kak');
    }
  }

  // Modals
  const qrModal = document.getElementById('qrModal');
  const qrModalTitle = document.getElementById('qrModalTitle');
  const qrModalDesc = document.getElementById('qrModalDesc');
  const qrModalImg = document.getElementById('qrModalImg');
  const qrModalLink = document.getElementById('qrModalLink');

  const prodModal = document.getElementById('productModal');
  const prodCarousel = document.getElementById('prodCarousel');
  const prodCarouselTrack = document.getElementById('prodCarouselTrack');
  const carouselPrev = document.getElementById('carouselPrev');
  const carouselNext = document.getElementById('carouselNext');
  const carouselCounter = document.getElementById('carouselCounter');
  const carouselDots = document.getElementById('carouselDots');
  const prodModalImg = document.getElementById('prodModalImg');
  const prodModalBadges = document.getElementById('prodModalBadges');
  const prodModalTitle = document.getElementById('prodModalTitle');
  const prodModalSizes = document.getElementById('prodModalSizes');
  const prodModalPrice = document.getElementById('prodModalPrice');
  const prodModalDesc = document.getElementById('prodModalDesc');
  const prodWaFields = document.getElementById('prodWaFields');
  const prodColorInput = document.getElementById('prodColorInput');
  const prodSizeInput = document.getElementById('prodSizeInput');
  const prodModalWa = document.getElementById('prodModalWa');

  let carouselImages = [];
  let carouselIndex = 0;

  function renderCarouselSlide(idx) {
    const total = carouselImages.length;
    if (!total || !prodCarouselTrack) return;
    carouselIndex = ((idx % total) + total) % total;
    prodCarouselTrack.style.transform = `translateX(-${carouselIndex * 100}%)`;
    if (carouselCounter) carouselCounter.textContent = `${carouselIndex + 1} / ${total}`;
    if (carouselDots) {
      carouselDots.querySelectorAll('.carousel-dot').forEach((dot, i) => {
        dot.classList.toggle('is-active', i === carouselIndex);
      });
    }
  }

  function setupProductCarousel(imgs, altText) {
    const clean = (Array.isArray(imgs) ? imgs : [])
      .map((u) => String(u || '').trim())
      .filter(Boolean);
    carouselImages = clean.length ? [...new Set(clean)] : ['./assets/gerai-kienka-semarang.jpg'];
    carouselIndex = 0;

    if (prodCarouselTrack) {
      prodCarouselTrack.innerHTML = carouselImages
        .map((src, i) => `<img src="${esc(src)}" alt="${esc(altText)}${carouselImages.length > 1 ? ` — Foto ${i + 1}` : ''}" />`)
        .join('');
    }
    const multi = carouselImages.length > 1;
    if (carouselPrev) carouselPrev.hidden = !multi;
    if (carouselNext) carouselNext.hidden = !multi;
    if (carouselCounter) carouselCounter.hidden = !multi;
    if (carouselDots) {
      carouselDots.hidden = !multi;
      carouselDots.innerHTML = multi
        ? carouselImages
            .map((_, i) => `<button type="button" class="carousel-dot ${i === 0 ? 'is-active' : ''}" data-idx="${i}" aria-label="Lihat foto ${i + 1}"></button>`)
            .join('')
        : '';
      carouselDots.querySelectorAll('.carousel-dot').forEach((dot) => {
        dot.addEventListener('click', () => renderCarouselSlide(Number(dot.dataset.idx)));
      });
    }
    renderCarouselSlide(0);
  }

  carouselPrev?.addEventListener('click', () => renderCarouselSlide(carouselIndex - 1));
  carouselNext?.addEventListener('click', () => renderCarouselSlide(carouselIndex + 1));

  // Touch swipe support for product photo carousel
  let touchStartX = 0;
  prodCarousel?.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0]?.screenX || 0;
  }, { passive: true });
  prodCarousel?.addEventListener('touchend', (e) => {
    if (carouselImages.length <= 1) return;
    const dx = (e.changedTouches[0]?.screenX || 0) - touchStartX;
    if (Math.abs(dx) > 40) {
      renderCarouselSlide(dx < 0 ? carouselIndex + 1 : carouselIndex - 1);
    }
  }, { passive: true });

  let activeModalItemName = '';
  let activeModalIntent = 'KATALOG';

  function updateProdModalWaHref() {
    if (!prodModalWa || !activeModalItemName) return;
    const color = (prodColorInput?.value || '').trim();
    const size = (prodSizeInput?.value || '').trim();
    const colorText = color || 'warna apa saja yang ready';
    const sizeText = size || 'ukuran apa saja yang ready';
    const msg = `Halo Minki Kienka Semarang! Saya tertarik dengan ${activeModalItemName}.\nMau tanya ketersediaan di Gerai Thamrin 57 hari ini:\n• Warna: ${colorText}\n• Ukuran: ${sizeText}`;
    prodModalWa.href = buildWaUrl(msg, activeModalIntent);
  }

  prodColorInput?.addEventListener('input', updateProdModalWaHref);
  prodSizeInput?.addEventListener('input', updateProdModalWaHref);

  const sizeModal = document.getElementById('sizeModal');
  const sizeModalTitle = document.getElementById('sizeModalTitle');
  const sizeModalDesc = document.getElementById('sizeModalDesc');
  const sizeModalImg = document.getElementById('sizeModalImg');

  function openModal(modal) {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    [qrModal, prodModal, sizeModal].forEach((m) => {
      if (m) m.hidden = true;
    });
    document.body.style.overflow = '';
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeAllModals));
  [qrModal, prodModal, sizeModal].forEach((modal) => {
    if (!modal) return;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeAllModals();
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
    if (prodModal && !prodModal.hidden && carouselImages.length > 1) {
      if (e.key === 'ArrowRight') renderCarouselSlide(carouselIndex + 1);
      if (e.key === 'ArrowLeft') renderCarouselSlide(carouselIndex - 1);
    }
  });

  // Share button
  const btnShare = document.getElementById('btnShare');
  if (btnShare) {
    btnShare.addEventListener('click', async () => {
      trackEvent('click', 'share-bio');
      const title = currentConfig
        ? `${currentConfig.profile.titleMain} ${currentConfig.profile.titleItalic}`.trim()
        : 'Kienka Store Semarang';
      const shareData = {
        title,
        text: `Link resmi ${title} — Admin WA, Promo Saat Ini, Katalog Produk & Google Maps Gerai Thamrin 57`,
        url: window.location.origin + window.location.pathname,
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          return;
        }
      }
      copyText(shareData.url, 'Link Bio Kienka Semarang disalin!');
    });
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-track]');
    if (a) {
      trackEvent('click', a.dataset.track);
    }
  });

  function renderCatalogGrid(catalog) {
    const pillsEl = document.getElementById('categoryPills');
    const gridEl = document.getElementById('catalogGrid');
    if (!pillsEl || !gridEl) return;

    const cats = (catalog.categories || []).filter((c) => c.active !== false);
    const products = (catalog.products || []).filter((p) => p.active !== false);
    const catMap = Object.fromEntries(cats.map((c) => [c.id, c]));

    const counts = {};
    for (const p of products) counts[p.category] = (counts[p.category] || 0) + 1;

    pillsEl.innerHTML = [
      `<button type="button" class="cat-pill ${activeCategory === 'all' ? 'is-active' : ''}" data-cat="all" role="tab" aria-selected="${activeCategory === 'all'}">Semua <span class="cat-count">(${products.length})</span></button>`,
      ...cats.map((c) => {
        const cnt = counts[c.id] || 0;
        const isAct = activeCategory === c.id;
        return `<button type="button" class="cat-pill ${isAct ? 'is-active' : ''}" data-cat="${esc(c.id)}" role="tab" aria-selected="${isAct}">${esc(c.name)}${cnt ? ` <span class="cat-count">(${cnt})</span>` : ''}</button>`;
      }),
    ].join('');

    pillsEl.querySelectorAll('.cat-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        if (activeCategory !== 'all') {
          trackEvent('click', `kategori:${activeCategory}`);
        }
        renderCatalogGrid(catalog);
      });
    });

    // Per-Category Size Guide Bar
    const sizeBar = document.getElementById('categorySizeBar');
    if (sizeBar) {
      const catInfo = catMap[activeCategory];
      if (activeCategory === 'all') {
        sizeBar.hidden = false;
        sizeBar.innerHTML = `<div class="cat-size-text"><strong>Panduan Size Resmi</strong>Pilih kategori atau buka acuan size chart resmi Kienka:</div><div class="cat-size-actions"><button type="button" class="cat-size-btn" id="btnOpenAtasanSize">Atasan</button><button type="button" class="cat-size-btn" id="btnOpenBawahanSize">Bawahan</button></div>`;
        sizeBar.querySelector('#btnOpenAtasanSize')?.addEventListener('click', () => {
          trackEvent('click', 'size-chart:atasan');
          if (sizeModalTitle) sizeModalTitle.textContent = 'Size Chart • Atasan (S–L)';
          if (sizeModalDesc) sizeModalDesc.textContent = 'Acuan resmi Meica Tartan Shirt: S (LD 100 cm), M (LD 110 cm), L (LD 120 cm), P. Baju 70 cm, P. Tangan 50 cm, toleransi 1–2 cm.';
          if (sizeModalImg) sizeModalImg.src = './assets/sizechart-atasan.jpg';
          openModal(sizeModal);
        });
        sizeBar.querySelector('#btnOpenBawahanSize')?.addEventListener('click', () => {
          trackEvent('click', 'size-chart:bawahan');
          if (sizeModalTitle) sizeModalTitle.textContent = 'Size Chart • Bawahan (S–XXL)';
          if (sizeModalDesc) sizeModalDesc.textContent = 'Acuan resmi Aiko Pants (Morganth Twill, sedikit melar, P. 102 cm): S (LP 74), M (LP 80), L (LP 86), XL (LP 92), XXL (LP 100).';
          if (sizeModalImg) sizeModalImg.src = './assets/sizechart-bawahan.jpg';
          openModal(sizeModal);
        });
      } else if (catInfo && (catInfo.sizeInfo || catInfo.sizeChartImage)) {
        sizeBar.hidden = false;
        sizeBar.innerHTML = `<div class="cat-size-text"><strong>Info Size • ${esc(catInfo.name)}</strong>${esc(catInfo.sizeInfo || 'Tanyakan detail ukuran ke Minki sebelum mampir.')}</div>${catInfo.sizeChartImage ? `<button type="button" class="cat-size-btn" id="btnOpenCatSize">Lihat Chart</button>` : ''}`;
        sizeBar.querySelector('#btnOpenCatSize')?.addEventListener('click', () => {
          trackEvent('click', `size-chart:${catInfo.id}`);
          if (sizeModalTitle) sizeModalTitle.textContent = `Size Chart • ${catInfo.name}`;
          if (sizeModalDesc) sizeModalDesc.textContent = catInfo.sizeInfo || '';
          if (sizeModalImg) sizeModalImg.src = catInfo.sizeChartImage;
          openModal(sizeModal);
        });
      } else {
        sizeBar.hidden = true;
      }
    }

    const filtered = activeCategory === 'all'
      ? products
      : products.filter((p) => p.category === activeCategory);

    if (filtered.length === 0) {
      const catInfo = catMap[activeCategory];
      const catName = catInfo ? catInfo.name : 'Koleksi Ini';
      const catDesc = catInfo?.desc ? ` (${catInfo.desc})` : '';
      const waHref = buildWaUrl(
        `Halo Minki Kienka Semarang! Boleh info pilihan kategori ${catName}${catDesc} yang ready di Gerai Thamrin 57 hari ini? Sekalian info Warna apa saja & Ukuran apa yang tersedia ya Kak.`,
        `CAT-${activeCategory.toUpperCase().slice(0, 12)}`
      );
      gridEl.innerHTML = `<div class="cat-empty-box">
        <h4>Koleksi ${esc(catName)} di Gerai Thamrin 57</h4>
        <p>${esc(catInfo?.desc ? `${catInfo.desc} — ` : '')}Stok model &amp; warna kategori ini terus berganti di gerai. Tanyakan foto &amp; ketersediaan hari ini langsung ke Minki ya Kak!</p>
        <a class="promo-cta" data-track="kategori-wa:${esc(activeCategory)}" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer">Tanya Stok ${esc(catName)} via WA &#8599;</a>
      </div>`;
      return;
    }

    gridEl.innerHTML = filtered.map((prod) => {
      const catName = catMap[prod.category]?.name || prod.category;
      return `<button type="button" class="prod-card" data-prod-id="${esc(prod.id)}">
        <div class="prod-img-wrap">
          <img src="${esc(prod.image || './assets/gerai-kienka-semarang.jpg')}" alt="${esc(prod.name)}" loading="lazy" />
          ${prod.tag ? `<span class="prod-tag">${esc(prod.tag)}</span>` : ''}
        </div>
        <div class="prod-info">
          <span class="prod-cat">${esc(catName)}</span>
          <span class="prod-name">${esc(prod.name)}</span>
          <div class="prod-meta-row">
            ${prod.price ? `<span class="prod-price">${esc(prod.price)}</span>` : `<span class="prod-status">${esc(prod.status || 'Cek Stok Gerai')}</span>`}
          </div>
        </div>
      </button>`;
    }).join('');

    gridEl.querySelectorAll('.prod-card').forEach((card) => {
      card.addEventListener('click', () => {
        const prod = products.find((x) => x.id === card.dataset.prodId);
        if (!prod) return;
        const catName = catMap[prod.category]?.name || prod.category;
        trackEvent('click', `produk:${prod.name}`);

        const galleryList = [
          prod.image,
          ...(Array.isArray(prod.images) ? prod.images : []),
        ].filter(Boolean);
        setupProductCarousel(galleryList, prod.name);
        if (prodModalBadges) {
          prodModalBadges.innerHTML = [
            `<span class="kicker-tag tag-rose">${esc(catName)}</span>`,
            prod.tag ? `<span class="kicker-tag tag-butter">${esc(prod.tag)}</span>` : '',
            prod.status ? `<span class="kicker-tag tag-mint">${esc(prod.status)}</span>` : '',
          ].filter(Boolean).join('');
        }
        if (prodModalTitle) prodModalTitle.textContent = prod.name;
        if (prodModalSizes) {
          if (prod.sizes) {
            prodModalSizes.textContent = `Size: ${prod.sizes}`;
            prodModalSizes.hidden = false;
          } else {
            prodModalSizes.hidden = true;
          }
        }
        if (prodModalPrice) {
          if (prod.price) {
            prodModalPrice.textContent = prod.price;
            prodModalPrice.hidden = false;
          } else {
            prodModalPrice.hidden = true;
          }
        }
        if (prodModalDesc) {
          prodModalDesc.textContent = prod.summary || 'Stok warna & ukuran di rak Gerai Thamrin 57 diperbarui setiap pagi. Tanyakan ke Minki sebelum berkunjung ya Kak.';
        }
        if (prodWaFields) prodWaFields.hidden = false;
        if (prodColorInput) prodColorInput.value = '';
        if (prodSizeInput) prodSizeInput.value = '';
        activeModalItemName = prod.name;
        activeModalIntent = 'KATALOG';
        if (prodModalWa) {
          prodModalWa.dataset.track = `produk-wa:${prod.name}`;
          updateProdModalWaHref();
        }
        openModal(prodModal);
      });
    });
  }

  function renderPage(cfg) {
    currentConfig = cfg;
    const p = cfg.profile || {};

    const badgeEl = document.getElementById('storeBadgeText');
    if (badgeEl) badgeEl.textContent = p.badge || 'OFFICIAL STORE SEMARANG';

    const titleEl = document.getElementById('brandTitle');
    if (titleEl) titleEl.innerHTML = `${esc(p.titleMain || 'Kienka Store')} <em>${esc(p.titleItalic || 'Semarang')}</em>`;

    const handleEl = document.getElementById('brandHandle');
    if (handleEl) handleEl.textContent = p.handle || '@kienka.semarang';

    const hoursEl = document.getElementById('openingHoursPill');
    if (hoursEl) {
      if (p.openingHours && p.openingHours.trim()) {
        hoursEl.innerHTML = `&#128339; ${esc(p.openingHours.trim())}`;
        hoursEl.hidden = false;
      } else {
        hoursEl.hidden = true;
      }
    }

    const bioEl = document.getElementById('brandBio');
    if (bioEl && p.bio) bioEl.innerHTML = formatInlineBold(p.bio);

    const chipsEl = document.getElementById('trustChips');
    if (chipsEl && Array.isArray(p.trustChips)) {
      chipsEl.innerHTML = p.trustChips.map((c) => `<span>${esc(c)}</span>`).join('');
    }

    // Announcement
    const annSlot = document.getElementById('announcementSlot');
    if (annSlot) {
      const ann = cfg.announcement || {};
      if (ann.enabled && ann.text) {
        const tag = ann.url ? 'a' : 'div';
        const extra = ann.url ? `href="${esc(safeHref(ann.url))}" target="_blank" rel="noopener noreferrer" data-track="announcement"` : '';
        annSlot.innerHTML = `<${tag} class="announcement-banner" ${extra}>
          <span class="announcement-badge">${esc(ann.badge || 'INFO GERAI')}</span>
          <span class="announcement-text">${esc(ann.text)}</span>
          ${ann.url ? '<span aria-hidden="true">&#8599;</span>' : ''}
        </${tag}>`;
        annSlot.hidden = false;
      } else {
        annSlot.hidden = true;
        annSlot.innerHTML = '';
      }
    }

    // Hero polaroid
    const heroPolaroid = document.getElementById('heroPolaroid');
    const heroImg = document.getElementById('heroImg');
    if (heroPolaroid && heroImg) {
      if (p.heroImage) {
        heroImg.src = p.heroImage;
        heroPolaroid.hidden = false;
      } else {
        heroPolaroid.hidden = true;
      }
    }
    const capLeft = document.getElementById('heroCapLeft');
    const capRight = document.getElementById('heroCapRight');
    if (capLeft) capLeft.textContent = p.heroCaptionLeft || '';
    if (capRight) capRight.textContent = p.heroCaptionRight || '';

    // Links
    const linksContainer = document.getElementById('linksContainer');
    if (linksContainer && Array.isArray(cfg.links)) {
      const activeLinks = cfg.links.filter((l) => l.active !== false);
      linksContainer.innerHTML = activeLinks.map((l) => {
        const theme = ['berry', 'mint', 'sky', 'butter', 'rose'].includes(l.theme) ? l.theme : 'rose';
        const tagClass = theme === 'berry' ? 'tag-light' : `tag-${theme}`;
        const href = l.type === 'whatsapp'
          ? buildWaUrl(l.waMessage || 'Halo Minki Kienka Semarang!', l.intentCode || l.id)
          : safeHref(l.url);
        const iconSvg = ICONS[l.icon] || ICONS.link;
        const trackKey = l.id || l.title;

        let topicsHtml = '';
        if (Array.isArray(l.quickTopics) && l.quickTopics.length > 0 && theme === 'berry') {
          topicsHtml = `<div class="quick-topics" aria-label="Pilih topik chat cepat">${l.quickTopics
            .map((t) => {
              const tHref = buildWaUrl(t.msg || 'Halo Minki!', t.intent || 'TOPIC');
              return `<a class="topic-pill" data-track="topic:${esc(t.intent || t.label)}" href="${esc(tHref)}" target="_blank" rel="noopener noreferrer">${esc(t.label)}</a>`;
            })
            .join('')}</div>`;
        }

        let subBarHtml = '';
        if (l.subAction === 'qr') {
          subBarHtml = `<div class="card-sub-bar">
            <span class="sub-note">${esc(l.subNote || 'Scan QR langsung')}</span>
            <button type="button" class="mini-btn js-open-qr" data-link-id="${esc(l.id)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect><path d="M14 14h3v3h-3zM20 14v3h-3M14 20h6"></path></svg>
              Lihat QR Grup
            </button>
          </div>`;
        } else if (l.subAction === 'copy-address') {
          subBarHtml = `<div class="card-sub-bar">
            <span class="sub-note">${esc(l.subNote || 'Bisa fitting langsung di lokasi')}</span>
            <button type="button" class="mini-btn js-copy-addr">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
              Salin Alamat
            </button>
          </div>`;
        } else if (l.subNote) {
          subBarHtml = `<div class="card-sub-bar"><span class="sub-note">${esc(l.subNote)}</span></div>`;
        }

        return `<div class="action-card card-${theme}">
          <a class="card-main-link" data-track="${esc(trackKey)}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">
            <div class="card-icon icon-${theme}" aria-hidden="true">${iconSvg}</div>
            <div class="card-body">
              ${l.kicker ? `<div class="card-kicker-row"><span class="kicker-tag ${tagClass}">${esc(l.kicker)}</span></div>` : ''}
              <h2>${esc(l.title)}</h2>
              ${l.subtitle ? `<p>${formatSubtitle(l.subtitle)}</p>` : ''}
            </div>
            <span class="card-arrow" aria-hidden="true">&#8599;</span>
          </a>
          ${topicsHtml}
          ${subBarHtml}
        </div>`;
      }).join('');

      linksContainer.querySelectorAll('.js-open-qr').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = activeLinks.find((x) => x.id === btn.dataset.linkId);
          if (!item) return;
          trackEvent('click', `qr-open:${item.id}`);
          if (qrModalTitle) qrModalTitle.textContent = item.qrTitle || item.title;
          if (qrModalDesc) qrModalDesc.textContent = item.qrDesc || 'Scan QR Code ini langsung dari kamera HP.';
          if (qrModalImg) qrModalImg.src = item.qrImage || './assets/qr-grup-wa.png';
          if (qrModalLink) qrModalLink.href = safeHref(item.url);
          openModal(qrModal);
        });
      });

      linksContainer.querySelectorAll('.js-copy-addr').forEach((btn) => {
        btn.addEventListener('click', () => {
          trackEvent('click', 'copy-address');
          const addr = p.storeAddress ? `Kienka Store Semarang, ${p.storeAddress}` : DEFAULT_ADDRESS;
          copyText(addr, 'Alamat Gerai Thamrin 57 disalin!');
        });
      });
    }

    // PROMO SAAT INI
    const promoSec = document.getElementById('promoSection');
    const promoList = document.getElementById('promoList');
    const navPromo = document.getElementById('navPromoLink');
    const promos = cfg.promos || {};
    const activePromos = (promos.items || []).filter((pr) => pr.active !== false);
    if (promoSec && promoList) {
      if (promos.enabled !== false && activePromos.length > 0) {
        promoSec.hidden = false;
        if (navPromo) navPromo.hidden = false;
        const pe = document.getElementById('promoEyebrow');
        const ph = document.getElementById('promoHeading');
        if (pe) pe.textContent = promos.eyebrow || 'PROMO SAAT INI';
        if (ph) ph.textContent = promos.heading || 'Penawaran Resmi Gerai Semarang';

        promoList.innerHTML = activePromos.map((pr) => {
          const href = pr.ctaType === 'url'
            ? safeHref(pr.ctaUrl)
            : buildWaUrl(pr.waMessage || `Halo Minki Kienka Semarang! Saya mau tanya detail promo "${pr.title}" ya Kak.`, 'PROMO');
          return `<div class="promo-card">
            ${pr.image ? `<div class="promo-media">
              <img src="${esc(pr.image)}" alt="${esc(pr.title)}" loading="lazy" />
              ${pr.badge ? `<span class="promo-badge-float">${esc(pr.badge)}</span>` : ''}
            </div>` : ''}
            <div class="promo-body">
              ${!pr.image && pr.badge ? `<div style="margin-bottom:6px"><span class="kicker-tag tag-rose">${esc(pr.badge)}</span></div>` : ''}
              <h4>${esc(pr.title)}</h4>
              ${pr.description ? `<p>${esc(pr.description)}</p>` : ''}
              <a class="promo-cta" data-track="promo:${esc(pr.id || pr.title)}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(pr.ctaLabel || 'Tanya Promo via WA')} &#8599;</a>
            </div>
          </div>`;
        }).join('');
      } else {
        promoSec.hidden = true;
        if (navPromo) navPromo.hidden = true;
      }
    }

    // PILIHAN KATALOG PRODUK
    const catSec = document.getElementById('catalogSection');
    const navCat = document.getElementById('navCatalogLink');
    const catalog = cfg.catalog || {};
    if (catSec) {
      if (catalog.enabled !== false && ((catalog.categories || []).length > 0 || (catalog.products || []).length > 0)) {
        catSec.hidden = false;
        if (navCat) navCat.hidden = false;
        const ce = document.getElementById('catalogEyebrow');
        const ch = document.getElementById('catalogHeading');
        const cn = document.getElementById('catalogNote');
        if (ce) ce.textContent = catalog.eyebrow || 'PILIHAN KATALOG PRODUK';
        if (ch) ch.textContent = catalog.heading || 'Jelajahi Kategori & Koleksi Kienka';
        if (cn) cn.textContent = catalog.note || '';
        renderCatalogGrid(catalog);
      } else {
        catSec.hidden = true;
        if (navCat) navCat.hidden = true;
      }
    }

    // Optional Lookbook
    const lbSec = document.getElementById('lookbookSection');
    const lbGrid = document.getElementById('lookbookGrid');
    const lb = cfg.lookbook || {};
    if (lbSec && lbGrid) {
      const items = (lb.items || []).filter((i) => i.active !== false && i.image);
      if (lb.enabled === true && items.length > 0) {
        lbSec.hidden = false;
        const eb = document.getElementById('lookbookEyebrow');
        const hd = document.getElementById('lookbookHeading');
        if (eb) eb.textContent = lb.eyebrow || 'GALERI SUASANA';
        if (hd) hd.textContent = lb.heading || 'Inspirasi Padu Padan';

        lbGrid.innerHTML = items.map((item) => `
          <button type="button" class="look-item" data-id="${esc(item.id)}">
            <img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" />
            <span class="look-label">${esc(item.label)}</span>
          </button>
        `).join('');

        lbGrid.querySelectorAll('.look-item').forEach((btn) => {
          btn.addEventListener('click', () => {
            const item = items.find((x) => x.id === btn.dataset.id);
            if (!item) return;
            trackEvent('click', `lookbook:${item.label}`);
            setupProductCarousel([item.image], item.title);
            if (prodModalBadges) prodModalBadges.innerHTML = `<span class="kicker-tag tag-rose">${esc(item.label)}</span>`;
            if (prodModalTitle) prodModalTitle.textContent = item.title;
            if (prodModalPrice) prodModalPrice.hidden = true;
            if (prodModalDesc) prodModalDesc.textContent = 'Stok warna & ukuran di rak Gerai Thamrin 57 diperbarui setiap pagi. Tanyakan langsung ke Minki sebelum berkunjung ya Kak.';
            if (prodWaFields) prodWaFields.hidden = false;
            if (prodColorInput) prodColorInput.value = '';
            if (prodSizeInput) prodSizeInput.value = '';
            activeModalItemName = item.title;
            activeModalIntent = 'LOOKBOOK';
            if (prodModalWa) {
              prodModalWa.dataset.track = `lookbook-wa:${item.label}`;
              updateProdModalWaHref();
            }
            openModal(prodModal);
          });
        });
      } else {
        lbSec.hidden = true;
      }
    }

    // Social row
    const socialRow = document.getElementById('socialRow');
    if (socialRow && Array.isArray(cfg.socials)) {
      const activeSocials = cfg.socials.filter((s) => s.active !== false && s.url);
      socialRow.style.gridTemplateColumns = `repeat(${Math.min(Math.max(activeSocials.length, 1), 3)}, 1fr)`;
      socialRow.innerHTML = activeSocials.map((s) => `
        <a class="social-pill" data-track="social:${esc(s.platform || s.label)}" href="${esc(safeHref(s.url))}" target="_blank" rel="noopener noreferrer">
          ${SOCIAL_ICONS[s.platform] || SOCIAL_ICONS.globe}
          ${esc(s.label)}
        </a>
      `).join('');
    }

    // Collab link
    const collabLink = document.getElementById('collabLink');
    const col = cfg.collab || {};
    if (collabLink) {
      if (col.enabled !== false && col.cta) {
        collabLink.hidden = false;
        collabLink.href = buildWaUrl(col.waMessage || 'Halo Tim Kienka Semarang! Saya ingin tanya info kolaborasi.', 'KREATOR-SMG');
        collabLink.innerHTML = `<span>${esc(col.prefix || '')} <strong>${esc(col.cta)}</strong></span><span aria-hidden="true">&#8594;</span>`;
      } else {
        collabLink.hidden = true;
      }
    }

    // Footer
    const fb = document.getElementById('footerBrand');
    const fa = document.getElementById('footerAddress');
    const fn = document.getElementById('footerNote');
    if (fb) fb.textContent = p.footerBrand || 'KIENKA STORE SEMARANG';
    if (fa) fa.textContent = `${p.storeAddress || ''} • Admin WA: ${p.whatsappDisplay || '0851-1731-7117'}`;
    if (fn) fn.textContent = p.footerNote || '';
  }

  async function init() {
    let cfg = null;
    try {
      const resp = await fetch('/api/config', { cache: 'no-store' });
      if (resp.ok) cfg = await resp.json();
    } catch {
      // Local static fallback
    }
    if (!cfg) {
      try {
        const resp = await fetch('./data/default-config.json');
        if (resp.ok) cfg = await resp.json();
      } catch {
        // Keep static SSR HTML
      }
    }
    if (cfg) renderPage(cfg);
    trackEvent('view', 'PAGE');
  }

  init();
})();
