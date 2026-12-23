/* =============================================================================
   VELLMONT — track.js
   Order Tracking Page Logic
   - Reads ?track=VM-... URL param on load
   - Calls get_order_by_tracking() and get_order_history_by_tracking() RPCs
   - Renders status chip, meta grid, animated timeline
   - Copy, Track, WhatsApp share buttons
   ============================================================================= */

(function () {
  'use strict';

  /* ── Supabase ready guard ──────────────────────────────────────────────────── */
  if (!window.VM || !window.VM.sb) {
    console.error('[track.js] VM.sb not found. Ensure config.js and db.js are loaded first.');
    return;
  }

  const sb = VM.sb;
  const esc = VM.esc;
  const WHATSAPP_NUMBER = (typeof window.WHATSAPP_NUMBER !== 'undefined') ? window.WHATSAPP_NUMBER : '923131469492';

  /* ── Ordered status pipeline ───────────────────────────────────────────────── */
  const STATUS_PIPELINE = [
    { key: 'placed',           label: 'Order Placed' },
    { key: 'confirmed',        label: 'Confirmed' },
    { key: 'packed',           label: 'Packed' },
    { key: 'shipped',          label: 'Shipped' },
    { key: 'out_for_delivery', label: 'Out for Delivery' },
    { key: 'delivered',        label: 'Delivered' },
  ];
  const CANCELLED_STATUS = { key: 'cancelled', label: 'Cancelled' };

  /* ── DOM refs ──────────────────────────────────────────────────────────────── */
  const $ = (id) => document.getElementById(id);

  const heroSection   = $('track-hero');
  const loadingSection = $('track-loading');
  const notFoundSection = $('track-not-found');
  const resultSection = $('track-result');

  const trackForm    = $('track-form');
  const trackInput   = $('track-input');
  const trackSubmit  = $('track-submit');
  const trackError   = $('track-error');

  /* ── Helpers ───────────────────────────────────────────────────────────────── */
  function showSection(which) {
    // which: 'hero' | 'loading' | 'notfound' | 'result'
    heroSection.hidden    = (which !== 'hero');
    loadingSection.hidden = (which !== 'loading');
    notFoundSection.hidden = (which !== 'notfound');
    resultSection.hidden  = (which !== 'result');
  }

  function setError(msg) {
    trackError.textContent = msg || '';
  }

  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function formatDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString('en-PK', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true,
    });
  }

  function statusClass(key) {
    return key.replace(/_/g, '_'); // same — used for CSS class suffix
  }

  function humanStatus(key) {
    const found = STATUS_PIPELINE.find((s) => s.key === key);
    if (found) return found.label;
    if (key === 'cancelled') return 'Cancelled';
    return key;
  }

  /* ── Normalise tracking ID input ───────────────────────────────────────────── */
  function normaliseId(raw) {
    return (raw || '').trim().toUpperCase().replace(/\s+/g, '');
  }

  /* ── Auto-uppercase input as user types ────────────────────────────────────── */
  trackInput.addEventListener('input', () => {
    const pos = trackInput.selectionStart;
    const val = trackInput.value.toUpperCase();
    trackInput.value = val;
    try { trackInput.setSelectionRange(pos, pos); } catch (_) {}
    setError('');
  });

  /* ── Copy to clipboard helper ─────────────────────────────────────────────── */
  function copyToClipboard(text, btn, originalLabel) {
    navigator.clipboard.writeText(text).then(() => {
      btn.classList.add('copied');
      const label = btn.querySelector('.copy-label') || btn;
      const prev = originalLabel || label.textContent;
      label.textContent = 'Copied!';
      setTimeout(() => {
        btn.classList.remove('copied');
        label.textContent = prev;
      }, 2000);
    }).catch(() => {
      // Fallback for browsers without clipboard API
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    });
  }

  /* ── WhatsApp URL builder ─────────────────────────────────────────────────── */
  function buildWATrackUrl(trackingId) {
    const pageUrl = `${location.origin}${location.pathname}?track=${encodeURIComponent(trackingId)}`;
    const msg = `Hi Vellmont! I am tracking my order.\nTracking ID: ${trackingId}\n${pageUrl}`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  /* ── Update URL without reload ────────────────────────────────────────────── */
  function updateUrl(trackingId) {
    const url = new URL(location.href);
    if (trackingId) {
      url.searchParams.set('track', trackingId);
    } else {
      url.searchParams.delete('track');
    }
    history.replaceState(null, '', url.toString());
  }

  /* ── Render result panel ──────────────────────────────────────────────────── */
  function renderResult(order, history) {
    const isCancelled = order.status === 'cancelled';

    // --- Header ---
    $('res-tracking-id').textContent = order.tracking_id || '';
    $('res-status-label').textContent = humanStatus(order.status);

    const dot = $('res-status-dot');
    dot.className = 'track-status-dot ' + statusClass(order.status);

    // --- Meta grid ---
    $('res-product-name').textContent = order.product_name || '—';
    $('res-size').textContent = 'EU ' + (order.size || '—');
    $('res-qty').textContent = order.qty || '1';
    $('res-date').textContent = formatDate(order.created_at);

    const deliveryItem = $('meta-delivery');
    if (order.estimated_delivery) {
      $('res-delivery').textContent = formatDate(order.estimated_delivery);
      deliveryItem.hidden = false;
    }

    const courierItem = $('meta-courier');
    const courierNoItem = $('meta-courier-no');
    if (order.courier_name) {
      $('res-courier').textContent = order.courier_name;
      courierItem.hidden = false;
    }
    if (order.courier_tracking_no) {
      $('res-courier-no').textContent = order.courier_tracking_no;
      courierNoItem.hidden = false;
    }

    // --- Timeline ---
    renderTimeline(order, history, isCancelled);

    // --- Action buttons ---
    const copyBtn = $('track-copy-btn');
    copyBtn.onclick = () => copyToClipboard(order.tracking_id, copyBtn, 'Copy');

    const waShare = $('track-wa-share');
    waShare.href = buildWATrackUrl(order.tracking_id);

    const notFoundWaHelp = $('track-wa-help');
    if (notFoundWaHelp) {
      notFoundWaHelp.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello Vellmont, I need help tracking my order.')}`;
    }

    showSection('result');

    // Animate timeline items in after paint
    requestAnimationFrame(() => {
      document.querySelectorAll('.track-timeline-item').forEach((el, i) => {
        setTimeout(() => el.classList.add('tl-visible'), 80 + i * 90);
      });
    });
  }

  function renderTimeline(order, history, isCancelled) {
    const timeline = $('track-timeline');
    timeline.innerHTML = '';

    // Build a map of status → history entry (first occurrence)
    const historyMap = {};
    (history || []).forEach((h) => {
      if (!historyMap[h.status]) historyMap[h.status] = h;
    });

    // Determine current step index
    const currentStatus = order.status;
    const currentPipelineIdx = STATUS_PIPELINE.findIndex((s) => s.key === currentStatus);

    if (isCancelled) {
      // Show steps up to the last done status, then Cancelled
      const doneStatuses = (history || []).map((h) => h.status).filter((s) => s !== 'cancelled');
      const lastDoneKey = doneStatuses[doneStatuses.length - 1] || null;
      const lastDoneIdx = STATUS_PIPELINE.findIndex((s) => s.key === lastDoneKey);

      STATUS_PIPELINE.forEach((step, idx) => {
        if (idx > lastDoneIdx + 1) return; // Skip future steps
        const isDone = idx <= lastDoneIdx;
        const histEntry = historyMap[step.key];
        appendTimelineStep(timeline, step.label, isDone ? 'done' : 'future', histEntry);
      });

      // Cancelled step
      const cancelEntry = historyMap['cancelled'];
      appendTimelineStep(timeline, 'Cancelled', 'cancelled', cancelEntry);
      return;
    }

    STATUS_PIPELINE.forEach((step, idx) => {
      let cls;
      if (idx < currentPipelineIdx) cls = 'done';
      else if (idx === currentPipelineIdx) cls = 'current';
      else cls = 'future';

      const histEntry = historyMap[step.key];
      appendTimelineStep(timeline, step.label, cls, histEntry);
    });
  }

  function appendTimelineStep(container, label, cls, histEntry) {
    const li = document.createElement('div');
    li.className = `track-timeline-item tl-${cls}`;
    li.setAttribute('role', 'listitem');

    const statusEl = document.createElement('p');
    statusEl.className = 'track-tl-status';
    statusEl.textContent = label;
    li.appendChild(statusEl);

    if (histEntry && histEntry.note) {
      const noteEl = document.createElement('p');
      noteEl.className = 'track-tl-note';
      noteEl.textContent = histEntry.note;
      li.appendChild(noteEl);
    }

    if (histEntry && histEntry.created_at) {
      const timeEl = document.createElement('p');
      timeEl.className = 'track-tl-time';
      timeEl.textContent = formatDateTime(histEntry.created_at);
      li.appendChild(timeEl);
    } else if (cls === 'future') {
      const timeEl = document.createElement('p');
      timeEl.className = 'track-tl-time';
      timeEl.textContent = 'Pending';
      li.appendChild(timeEl);
    }

    container.appendChild(li);
  }

  /* ── Fetch & display ──────────────────────────────────────────────────────── */
  async function fetchAndShow(trackingId) {
    const normalized = normaliseId(trackingId);
    if (!normalized || !/^VM-\d{6}-[A-Z0-9]{6}$/.test(normalized)) {
      setError('Please enter a valid tracking ID in the format VM-YYMMDD-XXXXXX.');
      return;
    }

    updateUrl(normalized);
    setError('');
    trackSubmit.setAttribute('aria-busy', 'true');
    trackSubmit.disabled = true;
    showSection('loading');

    try {
      const [orderRes, historyRes] = await Promise.all([
        sb.rpc('get_order_by_tracking', { p_tracking_id: normalized }),
        sb.rpc('get_order_history_by_tracking', { p_tracking_id: normalized }),
      ]);

      if (orderRes.error) throw orderRes.error;

      const orderRow = Array.isArray(orderRes.data) ? orderRes.data[0] : orderRes.data;

      if (!orderRow || !orderRow.tracking_id) {
        showSection('notfound');
        // Reset URL
        updateUrl(null);
        return;
      }

      const historyRows = Array.isArray(historyRes.data) ? historyRes.data : [];
      renderResult(orderRow, historyRows);

    } catch (err) {
      console.error('[track.js] Fetch error:', err);
      showSection('notfound');
      updateUrl(null);
    } finally {
      trackSubmit.removeAttribute('aria-busy');
      trackSubmit.disabled = false;
    }
  }

  /* ── Form submit ──────────────────────────────────────────────────────────── */
  trackForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = trackInput.value.trim();
    if (!val) {
      setError('Please enter your tracking ID.');
      trackInput.focus();
      return;
    }
    fetchAndShow(val);
  });

  /* ── "Track Another Order" / "Try Again" buttons ─────────────────────────── */
  const tryAgainBtn = $('track-try-again');
  const newSearchBtn = $('track-new-search');

  function resetToSearch() {
    showSection('hero');
    updateUrl(null);
    trackInput.value = '';
    setError('');
    trackInput.focus();
    // Reset hidden meta items
    $('meta-delivery').hidden = true;
    $('meta-courier').hidden = true;
    $('meta-courier-no').hidden = true;
  }

  if (tryAgainBtn) tryAgainBtn.addEventListener('click', resetToSearch);
  if (newSearchBtn) newSearchBtn.addEventListener('click', resetToSearch);

  /* ── Not-found WhatsApp help link ────────────────────────────────────────── */
  const waHelpBtn = $('track-wa-help');
  if (waHelpBtn) {
    waHelpBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello Vellmont, I need help finding my order tracking ID.')}`;
  }

  /* ── Read ?track= param on load ──────────────────────────────────────────── */
  const params = new URLSearchParams(location.search);
  const preloadId = params.get('track');
  if (preloadId) {
    trackInput.value = normaliseId(preloadId);
    fetchAndShow(preloadId);
  }

})();
