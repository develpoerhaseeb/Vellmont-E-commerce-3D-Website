/* =============================================================================
   VELLMONT HERITAGE SECTION SCRIPT (heritage.js)
   - Stats Counter: Counts up once when scrolled into view
   - Process Steps: Staggered entrance animation
   - FAQs Accordion: Single-open smooth accordion with keyboard accessibility
   ============================================================================= */

(function () {
  // 1. Stats Counter Count-Up (IntersectionObserver)
  const statsSection = document.getElementById('heritage-stats');
  if (statsSection) {
    let hasCounted = false;

    const animateCount = (el) => {
      const target = parseInt(el.dataset.target, 10) || 0;
      const suffix = el.dataset.suffix || '';
      const useComma = el.dataset.comma === 'true';
      const duration = 1800; // ms
      const startTime = performance.now();

      function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const ease = 1 - Math.pow(1 - progress, 3);
        const currentVal = Math.floor(ease * target);

        const formatted = useComma
          ? currentVal.toLocaleString('en-US')
          : String(currentVal);

        el.textContent = formatted + (progress >= 1 ? suffix : '');

        if (progress < 1) {
          requestAnimationFrame(update);
        } else {
          el.textContent = (useComma ? target.toLocaleString('en-US') : target) + suffix;
        }
      }

      requestAnimationFrame(update);
    };

    const statsObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !hasCounted) {
          hasCounted = true;
          const statNumbers = statsSection.querySelectorAll('.stat-num');
          statNumbers.forEach((num) => animateCount(num));
          observer.unobserve(statsSection);
        }
      });
    }, { threshold: 0.25 });

    statsObserver.observe(statsSection);
  }

  // 2. Craft Process Staggered Reveal
  const processGrid = document.querySelector('.process-grid');
  if (processGrid) {
    const cards = processGrid.querySelectorAll('.process-card');
    const processObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          cards.forEach((card, idx) => {
            setTimeout(() => {
              card.classList.add('revealed');
            }, idx * 140);
          });
          observer.unobserve(processGrid);
        }
      });
    }, { threshold: 0.15 });

    processObserver.observe(processGrid);
  }

  // 3. FAQs Accordion (One item open at a time + Keyboard Accessible)
  const faqItems = document.querySelectorAll('.faq-accordion-item');
  if (faqItems.length) {
    faqItems.forEach((item) => {
      const btn = item.querySelector('.faq-accordion-btn');
      if (!btn) return;

      btn.addEventListener('click', () => {
        const isActive = item.classList.contains('active');

        // Close all other accordion items
        faqItems.forEach((other) => {
          if (other !== item && other.classList.contains('active')) {
            other.classList.remove('active');
            const otherBtn = other.querySelector('.faq-accordion-btn');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
        });

        // Toggle clicked item
        if (isActive) {
          item.classList.remove('active');
          btn.setAttribute('aria-expanded', 'false');
        } else {
          item.classList.add('active');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    // Arrow navigation across FAQ buttons
    const faqButtons = Array.from(document.querySelectorAll('.faq-accordion-btn'));
    faqButtons.forEach((btn, index) => {
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = faqButtons[(index + 1) % faqButtons.length];
          if (next) next.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = faqButtons[(index - 1 + faqButtons.length) % faqButtons.length];
          if (prev) prev.focus();
        }
      });
    });
  }
})();
