(() => {
  const WA_NUMBER = '6285117317117';
  const STORE_ADDRESS = 'Kienka Store Semarang, Jl. MH Thamrin No. 57, Miroto, Kec. Semarang Tengah, Kota Semarang, Jawa Tengah 50134';

  // Detect referral source from URL (?src=STORY / ?src=ADS / default IG-BIO)
  const params = new URLSearchParams(window.location.search);
  const rawSrc = (params.get('src') || params.get('utm_source') || 'IG-BIO')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
  const sourceCode = rawSrc || 'IG-BIO';

  function buildWaUrl(baseMsg, intentCode) {
    const tag = intentCode ? `${sourceCode}-${intentCode}` : sourceCode;
    const finalMsg = `${baseMsg}\n(Ref: ${tag})`;
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(finalMsg)}`;
  }

  // Hydrate all WA links with clean source-tagged prefilled messages
  document.querySelectorAll('.js-wa-link').forEach((link) => {
    const msg = link.dataset.msg || 'Halo Minki Kienka Semarang! Boleh bantu info koleksi yang ready hari ini ya Kak?';
    const intent = link.dataset.intent || 'WA';
    link.href = buildWaUrl(msg, intent);
  });

  // Toast helper
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2600);
  }

  // Copy text helper with resilient fallback for in-app browsers (IG/TikTok WebView)
  async function copyText(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      } catch {
        // Fall through to execCommand fallback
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

  // 1-Tap Copy Address
  const btnCopyAddress = document.getElementById('btnCopyAddress');
  if (btnCopyAddress) {
    btnCopyAddress.addEventListener('click', () => {
      copyText(STORE_ADDRESS, 'Alamat Gerai Thamrin 57 disalin!');
    });
  }

  // Native Share / Copy Bio Link
  const btnShare = document.getElementById('btnShare');
  if (btnShare) {
    btnShare.addEventListener('click', async () => {
      const shareData = {
        title: 'Kienka Store Semarang',
        text: 'Link resmi Kienka Store Semarang — Admin WA, Grup Kienka Mates Semarang, & Google Maps Gerai Thamrin 57',
        url: window.location.origin + window.location.pathname,
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          // User cancelled share sheet
          return;
        }
      }
      copyText(shareData.url, 'Link Bio Kienka Semarang disalin!');
    });
  }

  // Modal helpers
  const qrModal = document.getElementById('qrModal');
  const lookModal = document.getElementById('lookModal');
  const lookModalImg = document.getElementById('lookModalImg');
  const lookModalTitle = document.getElementById('lookModalTitle');
  const lookModalWa = document.getElementById('lookModalWa');

  function openModal(modal) {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    [qrModal, lookModal].forEach((m) => {
      if (m) m.hidden = true;
    });
    document.body.style.overflow = '';
  }

  const btnOpenQr = document.getElementById('btnOpenQr');
  if (btnOpenQr) {
    btnOpenQr.addEventListener('click', () => openModal(qrModal));
  }

  document.querySelectorAll('.look-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const img = btn.dataset.img || '';
      const title = btn.dataset.title || 'Koleksi Kienka Semarang';
      const waMsg = btn.dataset.wa || 'Halo Minki! Saya mau tanya stok koleksi ini di Kienka Semarang ya Kak.';
      if (lookModalImg) {
        lookModalImg.src = img;
        lookModalImg.alt = title;
      }
      if (lookModalTitle) lookModalTitle.textContent = title;
      if (lookModalWa) lookModalWa.href = buildWaUrl(waMsg, 'LOOKBOOK');
      openModal(lookModal);
    });
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  [qrModal, lookModal].forEach((modal) => {
    if (!modal) return;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeAllModals();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });
})();
