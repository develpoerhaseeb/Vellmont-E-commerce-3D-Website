const form = document.getElementById('contact-form');
const statusEl = document.getElementById('form-status');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = form.querySelector('button');
  btn.disabled = true;
  statusEl.className = 'form-status';
  statusEl.textContent = 'Sending...';

  try {
    const res = await fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      statusEl.classList.add('ok');
      statusEl.textContent = 'Shukriya! Aap ka message bhej diya gaya hai.';
      form.reset();
    } else {
      throw new Error('failed');
    }
  } catch (err) {
    statusEl.classList.add('err');
    statusEl.textContent = 'Kuch masla aya. Dobara koshish karein.';
  } finally {
    btn.disabled = false;
  }
});