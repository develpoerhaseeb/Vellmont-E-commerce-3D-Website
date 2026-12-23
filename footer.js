// =============================================================================
// VELLMONT FOOTER & WHATSAPP CONFIGURATION
// International format, digits only, no + or spaces (e.g. "923001234567")
// =============================================================================
const WHATSAPP_NUMBER = "923131469492";

(function () {
  const WHATSAPP_PREFILLED_TEXT = "Hello Vellmont, I would like to know more about your footwear.";
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_PREFILLED_TEXT)}`;

  // 1. Configure Floating WhatsApp link
  const waButton = document.getElementById('floating-whatsapp-btn-link');
  if (waButton) {
    waButton.href = whatsappUrl;
    waButton.target = "_blank";
    waButton.rel = "noopener noreferrer";
  }

  // 2. Configure Contact Us footer link
  const footerContactLink = document.getElementById('footer-contact-link');
  if (footerContactLink) {
    footerContactLink.href = whatsappUrl;
    footerContactLink.target = "_blank";
    footerContactLink.rel = "noopener noreferrer";
  }

  // 3. Newsletter subscription validation (Frontend only)
  const form = document.getElementById('footer-newsletter-form');
  const input = document.getElementById('footer-newsletter-email');
  const msg = document.getElementById('footer-newsletter-msg');

  if (form && input && msg) {
    input.addEventListener('input', () => {
      msg.textContent = '';
      msg.className = 'footer-newsletter-msg';
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = input.value.trim();

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email) {
        msg.textContent = 'Please enter your email address.';
        msg.className = 'footer-newsletter-msg err';
        input.focus();
        return;
      }

      if (!emailRegex.test(email)) {
        msg.textContent = 'Please enter a valid email address.';
        msg.className = 'footer-newsletter-msg err';
        input.focus();
        return;
      }

      // Success
      msg.textContent = 'Thank you for subscribing to Vellmont updates.';
      msg.className = 'footer-newsletter-msg ok';
      input.value = '';

      setTimeout(() => {
        if (msg.classList.contains('ok')) {
          msg.textContent = '';
          msg.className = 'footer-newsletter-msg';
        }
      }, 6000);
    });
  }
})();
