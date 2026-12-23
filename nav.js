/* =============================================================================
   VELLMONT LUXURY HEADER & PROFILE DRAWER (nav.js)
   - Minimalist two-line hamburger icon morphing to "X"
   - Slide-in Profile Panel (User data, Personal Info edit/save, Menu, Logout)
   - Guest state ("Welcome to Vellmont" with Login & Register)
   - Expanding search bar with animated gold underline and keyboard navigation
   - Mutual exclusivity (Search closes Profile, Profile closes Search)
   ============================================================================= */

(function () {
  const nav = document.getElementById('site-nav');
  if (!nav) return;
  const esc = VM.esc;

  const onHome = !!document.getElementById('top');
  const base = onHome ? '' : 'index.html';
  const onContact = location.pathname.toLowerCase().includes('contact');

  // 1. Render Header
  nav.innerHTML = `
    <a class="logo" href="${base}#top" aria-label="Vellmont Home">VELLMONT</a>
    <nav class="nav-links" id="nav-links" aria-label="Main navigation">
      <a href="${base}#top" data-sec="top">Premium</a>
      <a href="${base}#collection" data-sec="collection">Collection</a>
      <a href="${base}#story" data-sec="story">Heritage</a>
      <a href="contact.html" class="${onContact ? 'active' : ''}">Contact</a>
      <a href="track.html" class="${location.pathname.toLowerCase().includes('track') ? 'active' : ''}">Track Order</a>
    </nav>
    <div class="nav-right">
      <div class="search" id="search">
        <button class="search-btn" id="search-btn" type="button" aria-label="Search footwear" aria-expanded="false">
          <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        </button>
        <div class="search-box">
          <input id="search-input" type="search" placeholder="Search luxury footwear..." autocomplete="off" aria-label="Search luxury footwear">
          <button type="button" class="search-clear-btn" id="search-clear" aria-label="Clear search input">&times;</button>
          <div class="search-underline"></div>
        </div>
        <div class="search-results" id="search-results" role="listbox" aria-label="Search suggestions"></div>
      </div>
      <button class="menu-toggle-btn" id="menu-toggle-btn" type="button" aria-label="Toggle profile menu" aria-expanded="false" aria-controls="profile-panel">
        <span class="menu-line line-1"></span>
        <span class="menu-line line-2"></span>
      </button>
    </div>`;

  // 2. Ensure Profile Panel & Overlay exist in DOM
  let overlay = document.getElementById('profile-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'profile-overlay';
    overlay.className = 'profile-overlay';
    document.body.appendChild(overlay);
  }

  let panel = document.getElementById('profile-panel');
  if (!panel) {
    panel = document.createElement('aside');
    panel.id = 'profile-panel';
    panel.className = 'profile-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Client Profile');
    document.body.appendChild(panel);
  }

  // 3. Ensure Notification Toast / Modal Container for placeholder clicks
  let noticeModal = document.getElementById('profile-notice-modal');
  if (!noticeModal) {
    noticeModal = document.createElement('div');
    noticeModal.id = 'profile-notice-modal';
    noticeModal.className = 'modal';
    noticeModal.hidden = true;
    noticeModal.innerHTML = `
      <div class="modal-box" style="max-width:380px; text-align:center;">
        <button class="modal-close" id="profile-notice-close" type="button" aria-label="Close">&times;</button>
        <h3 id="profile-notice-title" style="font-size:1.4rem; margin-bottom:10px;"></h3>
        <p id="profile-notice-desc" style="opacity:0.85; font-size:0.92rem; line-height:1.6; margin-bottom:20px;"></p>
        <button class="btn small" id="profile-notice-action" type="button" style="width:100%; margin:0;">Explore Vellmont</button>
      </div>`;
    document.body.appendChild(noticeModal);

    const closeNotice = () => { noticeModal.hidden = true; };
    noticeModal.querySelector('#profile-notice-close').addEventListener('click', closeNotice);
    noticeModal.querySelector('#profile-notice-action').addEventListener('click', () => {
      closeNotice();
      closeProfile();
      const col = document.getElementById('collection');
      if (col) {
        col.scrollIntoView({ behavior: 'smooth' });
      } else {
        location.href = `${base}#collection`;
      }
    });
    noticeModal.addEventListener('click', (e) => { if (e.target === noticeModal) closeNotice(); });
  }

  function showClientNotice(title, desc) {
    document.getElementById('profile-notice-title').textContent = title;
    document.getElementById('profile-notice-desc').textContent = desc;
    noticeModal.hidden = false;
  }

  // 4. State Management
  let currentUser = null;
  let currentSession = null;
  const menuBtn = document.getElementById('menu-toggle-btn');
  const navLinks = document.getElementById('nav-links');

  function openProfile() {
    closeSearch();
    panel.classList.add('open');
    overlay.classList.add('open');
    menuBtn.classList.add('open');
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    // Focus first interactive element in panel
    setTimeout(() => {
      const firstFocusable = panel.querySelector('button, [href], input, [tabindex="0"]');
      if (firstFocusable) firstFocusable.focus();
    }, 100);
  }

  function closeProfile() {
    panel.classList.remove('open');
    overlay.classList.remove('open');
    menuBtn.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  menuBtn.addEventListener('click', () => {
    panel.classList.contains('open') ? closeProfile() : openProfile();
  });

  overlay.addEventListener('click', closeProfile);

  // Focus trap inside profile panel
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      const focusables = panel.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]');
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // 5. Render Logged-in Profile Panel Content
  function getInitials(name) {
    if (!name) return 'V';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }

  function getUserStoredInfo(userId) {
    const defaultData = {
      name: VM.userName || 'Client',
      street: 'TODO: add house/street address',
      city: 'Lahore',
      postalCode: '54000',
      phone: '923131469492',
    };
    try {
      const stored = localStorage.getItem('vellmont_profile_' + userId);
      if (stored) {
        return { ...defaultData, ...JSON.parse(stored) };
      }
    } catch (err) {
      console.warn('Storage error:', err);
    }
    return defaultData;
  }

  function saveUserStoredInfo(userId, data) {
    try {
      localStorage.setItem('vellmont_profile_' + userId, JSON.stringify(data));
    } catch (err) {
      console.warn('Storage save error:', err);
    }
  }

  function renderUserPanel(user, fullName) {
    currentUser = user;
    const email = user.email || 'client@vellmont.com';
    const initials = getInitials(fullName);
    const info = getUserStoredInfo(user.id);

    panel.innerHTML = `
      <div class="drawer-header">
        <h2 class="drawer-title">Client Concierge</h2>
        <button class="drawer-close-btn" id="drawer-close-btn" type="button" aria-label="Close profile panel">&times;</button>
      </div>

      <!-- User Identity -->
      <div class="user-identity-card">
        <div class="avatar-wrap">
          <div class="user-avatar" id="user-avatar-initials">${esc(initials)}</div>
          <button class="avatar-upload-badge" type="button" title="Upload avatar photo (Coming soon)" aria-label="Upload avatar">
            <svg viewBox="0 0 24 24"><path d="M12 9a3 3 0 100 6 3 3 0 000-6zm-7-2h2.2l1.6-2h6.4l1.6 2H21a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2z"/></svg>
          </button>
        </div>
        <div class="user-meta">
          <h3 class="user-name" id="user-display-name">${esc(fullName)}</h3>
          <p class="user-email">${esc(email)}</p>
          <span class="client-badge">Vellmont Connoisseur</span>
        </div>
      </div>

      <!-- Personal Info Section -->
      <div class="personal-info-card" id="personal-info-card">
        <div class="section-header-row">
          <h4 class="section-heading">Personal Info</h4>
          <button class="btn-text-edit" id="btn-edit-info" type="button">Edit</button>
        </div>

        <!-- Read-only view -->
        <div class="info-fields-grid" id="info-view-block">
          <div class="info-field-row">
            <span class="info-field-label">Name</span>
            <span class="info-field-val" id="val-name">${esc(info.name)}</span>
          </div>
          <div class="info-field-row">
            <span class="info-field-label">Address</span>
            <span class="info-field-val ${info.street.includes('TODO') ? 'placeholder' : ''}" id="val-street">${esc(info.street)}</span>
          </div>
          <div class="info-field-row">
            <span class="info-field-label">City</span>
            <span class="info-field-val" id="val-city">${esc(info.city)}</span>
          </div>
          <div class="info-field-row">
            <span class="info-field-label">Postal</span>
            <span class="info-field-val" id="val-postal">${esc(info.postalCode)}</span>
          </div>
          <div class="info-field-row">
            <span class="info-field-label">Phone</span>
            <span class="info-field-val" id="val-phone">${esc(info.phone)}</span>
          </div>
        </div>

        <!-- Editable Form -->
        <form class="info-edit-form" id="info-edit-form" style="display:none;" novalidate>
          <label>Full Name
            <input type="text" id="input-name" required value="${esc(info.name)}">
          </label>
          <label>House / Street Address
            <input type="text" id="input-street" placeholder="e.g. House 14, Street 3" value="${esc(info.street.includes('TODO') ? '' : info.street)}">
          </label>
          <label>City
            <input type="text" id="input-city" placeholder="City" value="${esc(info.city)}">
          </label>
          <label>Postal Code
            <input type="text" id="input-postal" placeholder="e.g. 54000" value="${esc(info.postalCode)}">
          </label>
          <label>Phone Number
            <input type="tel" id="input-phone" placeholder="e.g. 923131469492" value="${esc(info.phone)}">
          </label>
          <div class="info-edit-actions">
            <button class="btn-save" type="submit">Save</button>
            <button class="btn-cancel" id="btn-cancel-edit" type="button">Cancel</button>
          </div>
          <div class="edit-status-msg" id="edit-status-msg"></div>
        </form>
      </div>

      <!-- Menu Links -->
      <ul class="drawer-menu-list">
        <li>
          <a class="drawer-menu-item" id="drawer-my-orders-btn" data-menu="orders" role="button" tabindex="0">
            <svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
            <span>My Orders</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" data-menu="wishlist" role="button" tabindex="0">
            <svg viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
            <span>Wishlist</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" data-menu="addresses" role="button" tabindex="0">
            <svg viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>Saved Addresses</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" data-menu="payments" role="button" tabindex="0">
            <svg viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
            <span>Payment Methods</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" data-menu="notifications" role="button" tabindex="0">
            <svg viewBox="0 0 24 24"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>
            <span>Notifications</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" href="contact.html">
            <svg viewBox="0 0 24 24"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>
            <span>Help & Support</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" data-menu="settings" role="button" tabindex="0">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
            <span>Settings</span>
          </a>
        </li>
      </ul>

      <!-- Logout Section with Confirmation -->
      <div class="drawer-logout-wrap">
        <div id="logout-normal-view">
          <button class="btn-logout-outline" id="btn-logout" type="button">
            <svg style="width:16px;height:16px;stroke:currentColor;fill:none;" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Log Out</span>
          </button>
        </div>
        <div class="logout-confirm-box" id="logout-confirm-box" style="display:none;">
          <p>Are you sure you want to log out?</p>
          <div class="confirm-btns-row">
            <button class="btn-confirm-yes" id="btn-confirm-logout" type="button">Yes, Log Out</button>
            <button class="btn-confirm-no" id="btn-cancel-logout" type="button">Cancel</button>
          </div>
        </div>
      </div>`;

    // Wire up events in panel
    panel.querySelector('#drawer-close-btn').addEventListener('click', closeProfile);

    // Personal info edit toggles
    const viewBlock = panel.querySelector('#info-view-block');
    const editForm = panel.querySelector('#info-edit-form');
    const btnEdit = panel.querySelector('#btn-edit-info');
    const btnCancel = panel.querySelector('#btn-cancel-edit');
    const statusMsg = panel.querySelector('#edit-status-msg');

    btnEdit.addEventListener('click', () => {
      viewBlock.style.display = 'none';
      editForm.style.display = 'flex';
      btnEdit.style.display = 'none';
      statusMsg.textContent = '';
      panel.querySelector('#input-name').focus();
    });

    btnCancel.addEventListener('click', () => {
      editForm.style.display = 'none';
      viewBlock.style.display = 'flex';
      btnEdit.style.display = 'inline-block';
      statusMsg.textContent = '';
    });

    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newName = panel.querySelector('#input-name').value.trim();
      const newStreet = panel.querySelector('#input-street').value.trim();
      const newCity = panel.querySelector('#input-city').value.trim();
      const newPostal = panel.querySelector('#input-postal').value.trim();
      const newPhone = panel.querySelector('#input-phone').value.trim();

      if (!newName) {
        statusMsg.textContent = 'Please enter your full name.';
        statusMsg.className = 'edit-status-msg err';
        return;
      }

      if (newPhone && !/^[0-9+\-\s]{8,15}$/.test(newPhone)) {
        statusMsg.textContent = 'Please enter a valid phone number.';
        statusMsg.className = 'edit-status-msg err';
        return;
      }

      const updated = {
        name: newName,
        street: newStreet || 'TODO: add house/street address',
        city: newCity || 'Lahore',
        postalCode: newPostal || '54000',
        phone: newPhone || '923131469492',
      };

      saveUserStoredInfo(user.id, updated);
      VM.userName = newName;

      // Sync with Supabase user metadata if available
      try {
        if (VM.sb && VM.sb.auth) {
          await VM.sb.auth.updateUser({
            data: { full_name: newName, phone: updated.phone, address: updated.street }
          });
        }
      } catch (err) {
        console.warn('Metadata update error:', err);
      }

      // Update UI
      panel.querySelector('#val-name').textContent = updated.name;
      panel.querySelector('#val-street').textContent = updated.street;
      panel.querySelector('#val-street').className = 'info-field-val' + (updated.street.includes('TODO') ? ' placeholder' : '');
      panel.querySelector('#val-city').textContent = updated.city;
      panel.querySelector('#val-postal').textContent = updated.postalCode;
      panel.querySelector('#val-phone').textContent = updated.phone;

      panel.querySelector('#user-display-name').textContent = updated.name;
      panel.querySelector('#user-avatar-initials').textContent = getInitials(updated.name);

      statusMsg.textContent = 'Profile updated successfully.';
      statusMsg.className = 'edit-status-msg ok';

      setTimeout(() => {
        editForm.style.display = 'none';
        viewBlock.style.display = 'flex';
        btnEdit.style.display = 'inline-block';
        statusMsg.textContent = '';
      }, 900);
    });

    // Menu Item Actions
    panel.querySelectorAll('.drawer-menu-item[data-menu]').forEach((item) => {
      item.addEventListener('click', () => {
        const type = item.dataset.menu;
        if (type === 'orders') {
          showMyOrders();
        } else if (type === 'wishlist') {
          showClientNotice('Wishlist', 'Your curated selection of favorite silhouettes is currently empty. Explore the Vellmont collection to add signature styles.');
        } else if (type === 'addresses') {
          btnEdit.click();
        } else if (type === 'payments') {
          showClientNotice('Payment Methods', 'Vellmont currently supports Cash on Delivery nationwide across Pakistan, as well as Visa & Mastercard via courier verification.');
        } else if (type === 'notifications') {
          showClientNotice('Notifications', 'All your collection releases and order notifications are up to date. No new alerts at this time.');
        } else if (type === 'settings') {
          showClientNotice('Settings', 'Account preferences are configured for VIP Concierge access and standard PKR pricing.');
        }
      });
    });

    /* ---- My Orders Panel ---- */
    function humanStatus(key) {
      const map = {
        placed: 'Order Placed', confirmed: 'Confirmed', packed: 'Packed',
        shipped: 'Shipped', out_for_delivery: 'Out for Delivery',
        delivered: 'Delivered', cancelled: 'Cancelled',
      };
      return map[key] || key;
    }

    function formatOrderDate(iso) {
      if (!iso) return '';
      return new Date(iso).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    async function showMyOrders() {
      // Replace personal info card area with orders list; keep header and logout
      const infoCard = panel.querySelector('#personal-info-card');
      const menuList = panel.querySelector('.drawer-menu-list');
      if (!infoCard || !menuList) return;

      // Inject orders wrapper
      infoCard.innerHTML = `
        <div class="panel-orders-wrap">
          <div class="panel-orders-header">
            <h4 class="panel-orders-title">My Orders</h4>
            <button class="panel-back-btn" id="panel-orders-back" type="button">← Back</button>
          </div>
          <div class="panel-orders-loading" id="panel-orders-body">
            <div class="panel-orders-spinner"></div>
            <p>Loading your orders…</p>
          </div>
        </div>`;

      menuList.style.display = 'none';

      // Back button
      panel.querySelector('#panel-orders-back').addEventListener('click', () => {
        menuList.style.display = '';
        // Restore info card to read-only view
        infoCard.innerHTML = `
          <div class="section-header-row">
            <h4 class="section-heading">Personal Info</h4>
            <button class="btn-text-edit" id="btn-edit-info" type="button">Edit</button>
          </div>
          <div class="info-fields-grid" id="info-view-block">
            <div class="info-field-row"><span class="info-field-label">Name</span><span class="info-field-val">${esc(getUserStoredInfo(user.id).name)}</span></div>
            <div class="info-field-row"><span class="info-field-label">City</span><span class="info-field-val">${esc(getUserStoredInfo(user.id).city)}</span></div>
          </div>`;
        // Re-wire edit button (minimal)
        const newEditBtn = infoCard.querySelector('#btn-edit-info');
        if (newEditBtn) newEditBtn.addEventListener('click', () => btnEdit.click());
      });

      // Fetch orders
      try {
        const { data, error } = await VM.sb.rpc('get_my_orders');
        const body = panel.querySelector('#panel-orders-body');
        if (!body) return;

        if (error) throw error;
        const orders = Array.isArray(data) ? data : [];

        if (orders.length === 0) {
          body.innerHTML = `
            <div class="panel-orders-empty">
              <svg viewBox="0 0 24 24"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
              <p>No orders yet. Explore the collection and place your first bespoke order.</p>
              <a href="index.html#collection" class="panel-track-link">Browse Collection</a>
            </div>`;
          return;
        }

        body.innerHTML = orders.map((o) => {
          const tid = o.tracking_id || '—';
          const trackHref = o.tracking_id ? `track.html?track=${encodeURIComponent(o.tracking_id)}` : 'track.html';
          const statusKey = (o.status || 'placed').replace(/ /g, '_').toLowerCase();
          return `
            <div class="panel-order-card">
              <div class="panel-order-top">
                <p class="panel-order-name">${esc(o.product_name)}</p>
                <span class="panel-order-status panel-status-${esc(statusKey)}">${esc(humanStatus(o.status))}</span>
              </div>
              <div class="panel-order-meta">
                <span>EU ${esc(o.size)}</span>
                <span>×${esc(String(o.qty))}</span>
                <span>Rs. ${Number(o.total).toLocaleString('en-US')}</span>
                <span>${esc(formatOrderDate(o.created_at))}</span>
              </div>
              <div class="panel-order-tracking">
                <span class="panel-order-tid">${esc(tid)}</span>
                <a class="panel-track-link" href="${esc(trackHref)}">Track →</a>
              </div>
            </div>`;
        }).join('');

      } catch (err) {
        console.error('[nav.js] get_my_orders error:', err);
        const body = panel.querySelector('#panel-orders-body');
        if (body) body.innerHTML = '<p style="font-size:.82rem;color:#e07070;padding:12px 0;">Unable to load orders. Please try again.</p>';
      }
    }

    // Logout flow
    const logoutBtn = panel.querySelector('#btn-logout');
    const normalView = panel.querySelector('#logout-normal-view');
    const confirmBox = panel.querySelector('#logout-confirm-box');
    const confirmYes = panel.querySelector('#btn-confirm-logout');
    const confirmNo = panel.querySelector('#btn-cancel-logout');

    logoutBtn.addEventListener('click', () => {
      normalView.style.display = 'none';
      confirmBox.style.display = 'block';
    });

    confirmNo.addEventListener('click', () => {
      confirmBox.style.display = 'none';
      normalView.style.display = 'block';
    });

    confirmYes.addEventListener('click', async () => {
      confirmYes.disabled = true;
      confirmYes.textContent = 'Logging out...';
      try {
        await VM.sb.auth.signOut();
      } catch (err) {
        console.error(err);
      }
      location.href = 'signin.html';
    });
  }

  // 6. Render Guest State (Not Logged In)
  function renderGuestPanel() {
    currentUser = null;
    panel.innerHTML = `
      <div class="drawer-header">
        <h2 class="drawer-title">Account</h2>
        <button class="drawer-close-btn" id="drawer-close-btn" type="button" aria-label="Close profile panel">&times;</button>
      </div>

      <div class="guest-state-wrap">
        <div class="guest-logo">VELLMONT</div>
        <h3 class="guest-heading">Welcome to Vellmont</h3>
        <p class="guest-lead">Sign in to access your bespoke orders, saved delivery addresses, and personal profile.</p>

        <div class="guest-actions">
          <a href="signin.html" class="guest-btn primary">Sign In</a>
          <a href="signin.html?mode=register" class="guest-btn outline">Create Account</a>
        </div>
      </div>

      <ul class="drawer-menu-list" style="margin-top:auto;">
        <li>
          <a class="drawer-menu-item" href="size-guide.html">
            <svg viewBox="0 0 24 24"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
            <span>Size Guide</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" href="faq.html">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <span>Client FAQs</span>
          </a>
        </li>
        <li>
          <a class="drawer-menu-item" href="contact.html">
            <svg viewBox="0 0 24 24"><path d="M3 18v-6a9 9 0 0118 0v6"/><path d="M21 19a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3zM3 19a2 2 0 002 2h1a2 2 0 002-2v-3a2 2 0 00-2-2H3z"/></svg>
            <span>Concierge & Contact</span>
          </a>
        </li>
      </ul>`;

    panel.querySelector('#drawer-close-btn').addEventListener('click', closeProfile);
  }

  // 7. Check Authentication State
  VM.ready = (async () => {
    try {
      const { data } = await VM.sb.auth.getSession();
      const session = data && data.session;
      currentSession = session;
      document.documentElement.style.visibility = '';

      if (!session) {
        renderGuestPanel();
        return null;
      }

      const u = session.user;
      const full = (u.user_metadata && u.user_metadata.full_name) || (u.email || '').split('@')[0];
      VM.userName = full;
      renderUserPanel(u, full);
      return session;
    } catch (err) {
      console.error(err);
      document.documentElement.style.visibility = '';
      renderGuestPanel();
      return null;
    }
  })();

  // 8. Sticky Nav on Scroll
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 9. Active Section Intersection Observer (Home page)
  if (onHome && 'IntersectionObserver' in window) {
    const links = [...nav.querySelectorAll('[data-sec]')];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((l) => l.classList.toggle('active', l.dataset.sec === e.target.id));
        }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    ['top', 'collection', 'story'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
  }

  // 10. Search Bar (Expanding Animation + Live Suggestions + Keyboard Nav)
  const searchBox = document.getElementById('search');
  const searchBtn = document.getElementById('search-btn');
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const searchResults = document.getElementById('search-results');

  let selectedSuggestionIndex = -1;

  function openSearch() {
    closeProfile();
    searchBox.classList.add('open');
    searchBtn.setAttribute('aria-expanded', 'true');
    navLinks.classList.add('fade');
    searchInput.focus();
  }

  function closeSearch() {
    searchBox.classList.remove('open');
    searchBtn.setAttribute('aria-expanded', 'false');
    navLinks.classList.remove('fade');
    searchInput.value = '';
    searchClear.classList.remove('visible');
    searchResults.innerHTML = '';
    selectedSuggestionIndex = -1;
  }

  searchBtn.addEventListener('click', () => {
    searchBox.classList.contains('open') ? closeSearch() : openSearch();
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchClear.classList.remove('visible');
    searchResults.innerHTML = '';
    selectedSuggestionIndex = -1;
    searchInput.focus();
  });

  document.addEventListener('click', (e) => {
    if (!searchBox.contains(e.target) && searchBox.classList.contains('open')) {
      closeSearch();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (panel.classList.contains('open')) {
        closeProfile();
      } else if (searchBox.classList.contains('open')) {
        closeSearch();
      }
    }
    const tag = document.activeElement && document.activeElement.tagName;
    if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
      e.preventDefault();
      openSearch();
    }
  });

  async function runSearch() {
    const q = searchInput.value.trim().toLowerCase();
    searchClear.classList.toggle('visible', q.length > 0);

    if (!q) {
      searchResults.innerHTML = '';
      selectedSuggestionIndex = -1;
      return;
    }

    let list;
    try {
      list = await VM.getProducts();
    } catch (err) {
      searchResults.innerHTML = '<div class="sr-empty">Search currently unavailable.</div>';
      return;
    }

    const hits = list
      .filter((p) => (p.name + ' ' + (p.description || '')).toLowerCase().includes(q))
      .slice(0, 6);

    selectedSuggestionIndex = -1;

    searchResults.innerHTML = hits.length
      ? hits.map((p, idx) => `
          <a class="sr" href="${base}#p-${p.id}" data-id="${p.id}" data-index="${idx}" role="option" aria-selected="false">
            <img src="${esc(p.image || p.image_url || 'images/shoes/placeholder.svg')}" alt="${esc(p.imageAlt || p.name)}" onerror="this.onerror=null; this.src='images/shoes/placeholder.svg';">
            <span class="sr-name">${esc(p.name)}</span>
            <span class="sr-meta">${VM.money(p.price)} &middot; ${VM.stockLabel(p).text}</span>
          </a>`).join('')
      : '<div class="sr-empty">No footwear found matching query.</div>';
  }

  let searchTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(runSearch, 140);
  });

  // Keyboard navigation for search suggestions (ArrowDown, ArrowUp, Enter)
  searchInput.addEventListener('keydown', (e) => {
    const items = searchResults.querySelectorAll('.sr');
    if (!items.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedSuggestionIndex++;
      if (selectedSuggestionIndex >= items.length) selectedSuggestionIndex = 0;
      updateSuggestionSelection(items);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedSuggestionIndex--;
      if (selectedSuggestionIndex < 0) selectedSuggestionIndex = items.length - 1;
      updateSuggestionSelection(items);
    } else if (e.key === 'Enter') {
      if (selectedSuggestionIndex >= 0 && items[selectedSuggestionIndex]) {
        e.preventDefault();
        items[selectedSuggestionIndex].click();
      } else if (items[0]) {
        e.preventDefault();
        items[0].click();
      }
    }
  });

  function updateSuggestionSelection(items) {
    items.forEach((item, idx) => {
      const isSelected = idx === selectedSuggestionIndex;
      item.classList.toggle('selected', isSelected);
      item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      if (isSelected) {
        item.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  searchResults.addEventListener('click', (e) => {
    const a = e.target.closest('.sr');
    if (!a) return;
    const el = document.getElementById('p-' + a.dataset.id);
    if (el) {
      e.preventDefault();
      closeSearch();
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 2000);
    }
  });
})();
