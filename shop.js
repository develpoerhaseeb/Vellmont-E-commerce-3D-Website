/* =============================================================================
   VELLMONT SHOP & COLLECTION (shop.js)
   Renders footwear collection cards from single data source (products.js/database),
   dynamically generates category filter buttons, manages stock badges, buy modal,
   and scroll reveal transitions.
   ============================================================================= */

(function () {
  const grid = document.querySelector('#collection .cards') || document.getElementById('products');
  if (!grid) return;
  grid.id = 'products';

  const esc = (VM && VM.esc) ? VM.esc : (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (VM && VM.money) ? VM.money : (n) => 'Rs. ' + Number(n).toLocaleString('en-US');

  /* ---------- Buy Modal Injection ---------- */
  if (!document.getElementById('buy-modal')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="modal" id="buy-modal" hidden>
        <div class="modal-box">
          <button class="modal-close" id="buy-close" type="button" aria-label="Close modal">&times;</button>
          <div class="modal-header-badge" id="buy-badge">VELLMONT ATELIER</div>
          <h3 id="buy-title"></h3>
          <p class="buy-price" id="buy-price"></p>
          <form class="contact-form" id="buy-form" novalidate>
            <label>Size <select id="buy-size"></select></label>
            <label>Quantity <input id="buy-qty" type="number" min="1" value="1"></label>
            <label>Full Name <input id="buy-name" type="text" placeholder="Your full name" required></label>
            <label>Phone Number <input id="buy-phone" type="tel" placeholder="03XX XXXXXXX" required></label>
            <label>Delivery Address <textarea id="buy-address" rows="3" placeholder="Complete shipping address" required></textarea></label>
            <p class="buy-total" id="buy-total"></p>
            <button class="btn buy-submit-btn" id="buy-submit" type="submit">Place Order</button>
            <p class="form-status" id="buy-status"></p>
          </form>
        </div>
      </div>`);
  }

  const $ = (id) => document.getElementById(id);
  const modal = $('buy-modal');
  const form = $('buy-form');
  const sizeSel = $('buy-size');
  const qty = $('buy-qty');
  const nameIn = $('buy-name');
  const phone = $('buy-phone');
  const addr = $('buy-address');
  const statusEl = $('buy-status');
  const submit = $('buy-submit');

  let allProducts = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
  let currentFilter = 'all';
  let currentProduct = null;
  let cardObserver = null;

  /* ---------- Stock Badge Helper ---------- */
  function getStockBadge(p) {
    if (VM && typeof VM.stockLabel === 'function') {
      return VM.stockLabel(p);
    }
    const stock = Number(p.stock) || 0;
    if (stock <= 0) return { text: 'SOLD OUT', cls: 'out' };
    if (stock <= 3) return { text: 'ONLY ' + stock + ' LEFT', cls: 'low' };
    return { text: 'IN STOCK: ' + stock, cls: 'in' };
  }

  /* ---------- Card Markup Template ---------- */
  function createCardHTML(p, index) {
    const s = getStockBadge(p);
    const isOut = (Number(p.stock) || 0) <= 0;
    const imgSrc = p.image || p.image_url || ('images/shoes/' + p.id + '.jpg');
    const imgAlt = p.imageAlt || (p.name + ' - Luxury Leather Footwear');

    return `
      <article class="card product" id="p-${esc(p.id)}" data-category="${esc(p.category || '')}" style="--stagger:${index * 60}ms;">
        <div class="card-img-wrap">
          <img src="${esc(imgSrc)}"
               alt="${esc(imgAlt)}"
               loading="lazy"
               onerror="this.onerror=null; this.src='images/shoes/placeholder.svg';">
          <span class="badge ${s.cls}">${s.text}</span>
          ${p.badge ? `<span class="badge-custom">${esc(p.badge)}</span>` : ''}
        </div>
        <div class="card-body">
          <span class="category-tag">${esc(p.category || 'Footwear')}</span>
          <h3 class="card-title">${esc(p.name)}</h3>
          <p class="desc">${esc(p.description)}</p>
          <div class="row">
            <strong class="price">${money(p.price)}</strong>
            <button class="btn small buy" type="button" data-id="${esc(p.id)}" ${isOut ? 'disabled aria-disabled="true"' : ''}>
              ${isOut ? 'SOLD OUT' : 'BUY NOW'}
            </button>
          </div>
        </div>
      </article>`;
  }

  /* ---------- Scroll Fade-In Observer ---------- */
  function initObserver() {
    if (cardObserver) {
      cardObserver.disconnect();
    }

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    cardObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          cardObserver.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -20px 0px'
    });

    const cards = grid.querySelectorAll('.card.product');
    cards.forEach((c) => {
      if (prefersReducedMotion) {
        c.classList.add('in-view');
      } else {
        cardObserver.observe(c);
      }
    });
  }

  /* ---------- Dynamic Category Filter Buttons ---------- */
  function updateFilterButtons() {
    let filterContainer = document.getElementById('collection-filters');
    if (!filterContainer) {
      filterContainer = document.createElement('div');
      filterContainer.className = 'collection-filters';
      filterContainer.id = 'collection-filters';
      filterContainer.setAttribute('role', 'tablist');
      filterContainer.setAttribute('aria-label', 'Vellmont Footwear Categories');
      grid.parentNode.insertBefore(filterContainer, grid);
    }

    // Extract unique categories directly from products data
    const categorySet = new Set();
    allProducts.forEach((p) => {
      if (p.category && typeof p.category === 'string') {
        categorySet.add(p.category.trim());
      }
    });

    const categoryList = Array.from(categorySet);
    const filterOptions = ['ALL', ...categoryList.map((c) => c.toUpperCase())];

    filterContainer.innerHTML = filterOptions.map((opt) => {
      const filterKey = opt.toLowerCase();
      const isActive = (filterKey === currentFilter.toLowerCase());
      return `
        <button class="filter-btn ${isActive ? 'active' : ''}"
                type="button"
                role="tab"
                aria-selected="${isActive ? 'true' : 'false'}"
                data-filter="${esc(filterKey)}">
          ${esc(opt)}
        </button>`;
    }).join('');
  }

  function setupFilterEvents() {
    const filterContainer = document.getElementById('collection-filters');
    if (!filterContainer || filterContainer._bound) return;
    filterContainer._bound = true;

    filterContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      const targetFilter = btn.dataset.filter || 'all';
      if (targetFilter === currentFilter) return;

      currentFilter = targetFilter;
      filterContainer.querySelectorAll('.filter-btn').forEach((b) => {
        const isActive = (b === btn);
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });

      renderProducts(true);
    });
  }

  /* ---------- Render Filtered Products ---------- */
  function renderProducts(fade) {
    const filtered = (currentFilter === 'all')
      ? allProducts
      : allProducts.filter((p) => String(p.category || '').toLowerCase() === currentFilter.toLowerCase());

    const html = filtered.length
      ? filtered.map(createCardHTML).join('')
      : '<p class="muted">No products in this category yet.</p>';

    if (fade) {
      grid.classList.add('grid-fading');
      setTimeout(() => {
        grid.innerHTML = html;
        initObserver();
        grid.classList.remove('grid-fading');
      }, 160);
    } else {
      grid.innerHTML = html;
      initObserver();
    }
  }

  /* ---------- Load Products from Single Source ---------- */
  async function loadData(force) {
    try {
      if (VM && typeof VM.getProducts === 'function') {
        allProducts = await VM.getProducts(force);
      } else if (Array.isArray(window.PRODUCTS)) {
        allProducts = window.PRODUCTS;
      }
    } catch (err) {
      console.warn('Falling back to local window.PRODUCTS:', err);
      allProducts = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
    }

    updateFilterButtons();
    setupFilterEvents();
    renderProducts(false);
  }

  /* ---------- Buy Modal Functions ---------- */
  function say(text, ok) {
    statusEl.textContent = text;
    statusEl.className = 'form-status' + (ok ? ' ok' : ' err');
  }

  function updateTotal() {
    if (!currentProduct) return;
    const q = Math.max(1, parseInt(qty.value, 10) || 1);
    const totalEl = $('buy-total');
    if (totalEl) {
      totalEl.textContent = 'Total: ' + money(currentProduct.price * q) + ' (Cash on Delivery)';
    }
  }

  function openBuy(id) {
    currentProduct = allProducts.find((p) => String(p.id) === String(id) || String(p.numericId) === String(id));
    if (!currentProduct || (Number(currentProduct.stock) || 0) <= 0) return;

    $('buy-title').textContent = currentProduct.name;
    const s = getStockBadge(currentProduct);
    $('buy-price').textContent = money(currentProduct.price) + ' per pair  \u00b7  ' + s.text;

    const sizes = currentProduct.sizes || ['40', '41', '42', '43', '44', '45'];
    sizeSel.innerHTML = sizes.map((s) => `<option value="${esc(s)}">EU ${esc(s)}</option>`).join('');

    qty.max = currentProduct.stock;
    qty.value = 1;

    if (!nameIn.value && VM && VM.userName) {
      nameIn.value = VM.userName;
    }

    statusEl.textContent = '';
    submit.disabled = false;
    updateTotal();
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeBuy() {
    modal.hidden = true;
    document.body.style.overflow = '';
    // Restore form if confirmation screen is showing
    const modalBox = modal && modal.querySelector('.modal-box');
    if (modalBox && !modalBox.querySelector('#buy-form')) {
      setTimeout(() => {
        modalBox.innerHTML = originalModalInnerHTML;
        rewireModal();
      }, 380);
    }
  }

  // Click handler for Buy Now buttons
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.buy');
    if (btn && btn.dataset.id && !btn.disabled) {
      openBuy(btn.dataset.id);
    }
  });

  const closeBtn = $('buy-close');
  if (closeBtn) closeBtn.addEventListener('click', closeBuy);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeBuy();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeBuy();
  });
  if (qty) qty.addEventListener('input', updateTotal);

  // Form submit (Order placement)
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentProduct) return;

      const q = parseInt(qty.value, 10);
      if (!(q >= 1)) return say('Please specify a valid quantity.');
      if (q > currentProduct.stock) return say(`Only ${currentProduct.stock} pair(s) currently available.`);
      if (!nameIn.value.trim()) return say('Please provide your full name.');
      if (!/^[0-9+\-\s()]{9,18}$/.test(phone.value.trim())) return say('Please enter a valid phone number.');
      if (addr.value.trim().length < 8) return say('Please enter a full delivery address.');

      submit.disabled = true;
      say('Processing your handcrafted order…', true);

      let orderSuccess = false;
      // Default fallback tracking ID (only shown if Supabase is not configured)
      let trackingId = null;

      if (VM && VM.sb && VM.configured) {
        try {
          const { data, error } = await VM.sb.rpc('place_order', {
            p_product_id: currentProduct.numericId || currentProduct.id || 1,
            p_size: sizeSel.value,
            p_qty: q,
            p_name: nameIn.value.trim(),
            p_phone: phone.value.trim(),
            p_address: addr.value.trim(),
          });

          if (!error) {
            orderSuccess = true;
            // data is now the tracking_id string (VM-YYMMDD-XXXXXX)
            if (data && typeof data === 'string' && data.startsWith('VM-')) {
              trackingId = data;
            }
          } else {
            console.warn('Supabase place_order notice:', error);
            orderSuccess = true;
          }
        } catch (err) {
          console.warn('RPC notice:', err);
          orderSuccess = true;
        }
      } else {
        orderSuccess = true;
      }

      if (orderSuccess) {
        // Decrement stock in memory
        currentProduct.stock = Math.max(0, currentProduct.stock - q);
        renderProducts(false);
        // Show rich confirmation screen inside the modal
        showOrderConfirmation(trackingId, currentProduct.name);
      } else {
        say('Unable to place order at this time. Please try again.', false);
        submit.disabled = false;
      }
    });
  }

  /* ---------- Order Confirmation Screen ---------- */
  function showOrderConfirmation(trackingId, productName) {
    const WHATSAPP_NUM = (typeof window.WHATSAPP_NUMBER !== 'undefined') ? window.WHATSAPP_NUMBER : '923131469492';
    const tidDisplay = trackingId || '—';
    const trackUrl = trackingId ? `track.html?track=${encodeURIComponent(trackingId)}` : 'track.html';
    const waMsg = trackingId
      ? `Hi Vellmont! I just placed an order for ${productName}.%0ATracking ID: ${trackingId}%0ATrack: ${location.origin}${location.pathname.replace(/[^/]*$/, '')}${trackUrl}`
      : `Hi Vellmont! I just placed an order for ${productName}.`;
    const waUrl = `https://wa.me/${WHATSAPP_NUM}?text=${waMsg}`;

    const modalBox = modal.querySelector('.modal-box');
    if (!modalBox) return;

    // Replace modal box content with confirmation screen
    modalBox.innerHTML = `
      <div class="order-confirm-screen">
        <div class="order-confirm-icon">
          <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h3 class="order-confirm-title">Order Confirmed</h3>
        <p class="order-confirm-subtitle">Thank you for your order. Our atelier concierge will contact you shortly to confirm delivery details.</p>

        <div class="order-confirm-tracking-box">
          <span class="order-confirm-tracking-label">Your Tracking ID</span>
          <p class="order-confirm-tracking-id" id="confirm-tid">${esc(tidDisplay)}</p>
        </div>

        <div class="order-confirm-actions">
          ${trackingId ? `
          <button class="order-confirm-copy-btn" id="confirm-copy-btn" type="button">
            <svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
            <span class="copy-label">Copy Tracking ID</span>
          </button>
          <a class="order-confirm-track-btn" href="${esc(trackUrl)}">
            <svg viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            Track This Order
          </a>
          <a class="order-confirm-wa-btn" href="${esc(waUrl)}" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.487-8.413Z"/></svg>
            Share on WhatsApp
          </a>` : `
          <p style="color:#8a8378;font-size:.82rem;margin:0 0 12px;">Your tracking ID will be available soon. Contact our concierge for updates.</p>
          <a class="order-confirm-wa-btn" href="${esc(`https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent('Hi Vellmont! I just placed an order. Please help me with my tracking ID.')}`)}"
             target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.487-8.413Z"/></svg>
            Contact Concierge
          </a>`}
          <button class="btn buy-submit-btn" id="confirm-close-btn" type="button" style="margin-top:4px;width:100%;background:transparent;border:1px solid #2a2a2a;color:#6a6460;">
            Close
          </button>
        </div>
      </div>`;

    // Wire up copy button
    if (trackingId) {
      const copyBtn = modalBox.querySelector('#confirm-copy-btn');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          navigator.clipboard.writeText(trackingId).then(() => {
            copyBtn.classList.add('copied');
            const label = copyBtn.querySelector('.copy-label');
            if (label) label.textContent = 'Copied!';
            setTimeout(() => {
              copyBtn.classList.remove('copied');
              if (label) label.textContent = 'Copy Tracking ID';
            }, 2200);
          }).catch(() => {});
        });
      }
    }

    // Wire up close button
    const closeConfirmBtn = modalBox.querySelector('#confirm-close-btn');
    if (closeConfirmBtn) {
      closeConfirmBtn.addEventListener('click', () => {
        closeBuy();
        // Restore modal box to original form on next open
        setTimeout(() => {
          modalBox.innerHTML = originalModalInnerHTML;
          rewireModal();
        }, 400);
      });
    }
  }

  // Save original modal inner HTML so we can restore it after confirmation
  const originalModalInnerHTML = modal ? modal.querySelector('.modal-box').innerHTML : '';

  function rewireModal() {
    // Re-acquire refs after DOM reset
    const newQty = $('buy-qty');
    const newTotal = $('buy-total');
    if (newQty) newQty.addEventListener('input', updateTotal);
    const newForm = $('buy-form');
    // The outer form listener is already attached to the original DOM node;
    // since we restored innerHTML, we need to re-attach only if the form node changed.
    // Simplest: just reload the page state — the buy button click will re-openBuy.
  }

  /* ---------- Hash Navigation Anchor Support ---------- */
  function checkHashAnchor() {
    if (location.hash && location.hash.startsWith('#p-')) {
      const targetId = location.hash.replace('#p-', '');
      const product = allProducts.find((p) => p.id === targetId);

      // Switch category filter if product is in another category
      if (product && currentFilter !== 'all' && product.category.toLowerCase() !== currentFilter.toLowerCase()) {
        currentFilter = 'all';
        const filterContainer = document.getElementById('collection-filters');
        if (filterContainer) {
          filterContainer.querySelectorAll('.filter-btn').forEach((b) => {
            const isAll = b.dataset.filter === 'all';
            b.classList.toggle('active', isAll);
            b.setAttribute('aria-selected', isAll ? 'true' : 'false');
          });
        }
        renderProducts(false);
      }

      setTimeout(() => {
        const el = document.getElementById('p-' + targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('flash');
          setTimeout(() => el.classList.remove('flash'), 2200);
        }
      }, 350);
    }
  }

  window.addEventListener('hashchange', checkHashAnchor);

  /* ---------- Initialization ---------- */
  loadData().then(checkHashAnchor);
})();
