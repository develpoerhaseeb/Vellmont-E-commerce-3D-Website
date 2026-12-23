const FORM_AT = 6;      // video ke kitne second par form nikle
const BAG_X = 0.503;    // bag video ki width ka kitna hissa
const BAG_Y = 0.80;     // bag ka khula hissa video ki height ka kitna neeche
const KEY_LO = 30;      // neela hatane ki setting
const KEY_HI = 85;

const video = document.getElementById('bg');
const stage = document.getElementById('stage');
const ctx = stage.getContext('2d', { willReadFrequently: true });
const card = document.getElementById('auth-card');
const form = document.getElementById('auth-form');
const statusEl = document.getElementById('auth-status');

/* ---------- pehle se sign in ho to seedha website ---------- */
VM.sb.auth.getSession().then(({ data }) => {
  if (data && data.session) location.replace('index.html');
});

/* ---------- video ka neela background hatao ---------- */
function setupSize() {
  const w = video.videoWidth, h = video.videoHeight;
  if (!w) return;
  const k = Math.min(1, 960 / w);
  stage.width = Math.round(w * k);
  stage.height = Math.round(h * k);
}

function drawKeyed() {
  if (!video.videoWidth) return;
  if (!stage.width || stage.width === 300) setupSize();
  ctx.drawImage(video, 0, 0, stage.width, stage.height);
  const img = ctx.getImageData(0, 0, stage.width, stage.height);
  const d = img.data;
  const range = KEY_HI - KEY_LO;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const diff = b - r;
    let a = 255;
    if (diff >= KEY_HI) a = 0;
    else if (diff > KEY_LO) a = (255 * (KEY_HI - diff)) / range;
    d[i + 3] = a;
    const m = r > g ? r : g;
    if (b > m) d[i + 2] = m;
  }
  ctx.putImageData(img, 0, 0);
}

function loop() {
  drawKeyed();
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(loop);
  else requestAnimationFrame(loop);
}

video.addEventListener('loadeddata', () => { setupSize(); drawKeyed(); });
video.addEventListener('playing', loop, { once: true });
video.addEventListener('ended', drawKeyed);

/* ---------- bag screen par kahan hai ---------- */
function bagPoint() {
  const r = stage.getBoundingClientRect();
  const s = Math.min(r.width / stage.width, r.height / stage.height);
  const cw = stage.width * s, ch = stage.height * s;
  return {
    x: r.left + (r.width - cw) / 2 + cw * BAG_X,
    y: r.top + (r.height - ch) / 2 + ch * BAG_Y,
  };
}

/* ---------- form bag se nikalta hai ---------- */
let shown = false;
function showCard() {
  if (shown) return;
  shown = true;

  card.style.transition = 'none';
  card.style.transform = 'none';
  const r = card.getBoundingClientRect();

  const b = bagPoint();
  const dx = b.x - (r.left + r.width / 2);
  const dy = b.y - (r.top + r.height / 2);
  card.style.transform = `translate(${dx}px, ${dy}px) scale(0.04)`;
  void card.offsetWidth;

  card.style.transition = '';
  card.style.transform = '';
  card.classList.add('show');
}

video.addEventListener('timeupdate', () => {
  if (video.currentTime >= FORM_AT) showCard();
});
video.addEventListener('ended', showCard);
video.addEventListener('error', () => setTimeout(showCard, 800));
video.play().catch(showCard);
setTimeout(showCard, (FORM_AT + 4) * 1000);

/* ---------- Register <-> Sign in ---------- */
document.querySelectorAll('[data-switch]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    card.dataset.mode = a.dataset.switch;
    statusEl.textContent = '';
    form.reset();
  });
});

/* ---------- asli Sign up / Sign in (Supabase) ---------- */
function msg(text, ok = false) {
  statusEl.textContent = text;
  statusEl.style.color = ok ? '#7ed39b' : '#e57373';
}

function friendly(text) {
  const t = (text || '').toLowerCase();
  if (t.includes('invalid login')) return 'Email ya password galat hai.';
  if (t.includes('already registered') || t.includes('already been registered')) return 'Yeh email pehle se registered hai. Sign in karein.';
  if (t.includes('email not confirmed')) return 'Pehle apni email confirm karein (inbox check karein).';
  if (t.includes('rate limit')) return 'Bohat zyada koshishein. Thori der baad try karein.';
  return text || 'Kuch masla aya. Dobara koshish karein.';
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const mode = card.dataset.mode;
  const d = Object.fromEntries(new FormData(form));
  const btn = form.querySelector('.auth-btn');

  if (!VM.configured) return msg('config.js mein Supabase ki URL aur key likhna baaki hai.');
  if (mode === 'register' && !d.name.trim()) return msg('Apna naam likhein.');
  if (!/^\S+@\S+\.\S+$/.test(d.email)) return msg('Sahi email likhein.');
  if (d.password.length < 6) return msg('Password kam az kam 6 characters ka ho.');
  if (mode === 'register' && d.password !== d.confirm) return msg('Dono password match nahi karte.');

  btn.disabled = true;
  msg('Please wait...', true);

  try {
    if (mode === 'register') {
      const { data, error } = await VM.sb.auth.signUp({
        email: d.email.trim(),
        password: d.password,
        options: { data: { full_name: d.name.trim() } },
      });
      if (error) throw error;
      if (!data.session) {
        msg('Email par confirmation link bheja gaya hai. Link dabane ke baad Sign in karein.', true);
        return;
      }
    } else {
      const { error } = await VM.sb.auth.signInWithPassword({
        email: d.email.trim(),
        password: d.password,
      });
      if (error) throw error;
    }
    msg('Welcome! Website khul rahi hai...', true);
    setTimeout(() => { location.href = 'index.html'; }, 900);
  } catch (err) {
    msg(friendly(err.message));
  } finally {
    btn.disabled = false;
  }
});