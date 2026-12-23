gsap.registerPlugin(ScrollTrigger);

/* ---------- Smooth scroll ---------- */
const lenis = new Lenis({ lerp: 0.08 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

/* ---------- Frames ---------- */
const FRAME_COUNT = 240;          // <-- frames folder mein jitni files hain wohi number likho
const canvas = document.getElementById('shoe');
const ctx = canvas.getContext('2d');
const images = [];
const state = { frame: 0 };
let loaded = 0;

const loader = document.getElementById('loader');
const loaderText = document.getElementById('loader-text');

function onLoad() {
  loaded++;
  loaderText.textContent = Math.round((loaded / FRAME_COUNT) * 100) + '%';
  if (loaded === FRAME_COUNT) {
    canvas.width = images[0].naturalWidth;
    canvas.height = images[0].naturalHeight;
    render();
    loader.classList.add('hide');
  }
}

for (let i = 1; i <= FRAME_COUNT; i++) {
  const img = new Image();
  img.onload = onLoad;
  img.onerror = onLoad;
  img.src = window.VELLMONT_FRAMES?.[i - 1] || `frames/f_${String(i).padStart(4, '0')}.jpg`;
  images.push(img);
}

function render() {
  const img = images[Math.round(state.frame)];
  if (!img || !img.naturalWidth) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
}

/* ---------- Text overlays ---------- */
const texts = document.querySelectorAll('.text');
function updateTexts(p) {
  const fade = 0.03;
  texts.forEach((t) => {
    const s = parseFloat(t.dataset.start);
    const e = parseFloat(t.dataset.end);
    let o = 0;
    if (p >= s && p <= e) {
      const fadeIn = s <= 0 ? 1 : (p - s) / fade;
      const fadeOut = e >= 1 ? 1 : (e - p) / fade;
      o = Math.max(0, Math.min(1, fadeIn, fadeOut));
    }
    t.style.opacity = o;
    t.style.transform = `translateY(${(1 - o) * 30}px)`;
  });
}

/* ---------- Scroll -> frame ---------- */
ScrollTrigger.create({
  trigger: '.scroll-space',
  start: 'top top',
  end: 'bottom bottom',
  onUpdate: (self) => {
    state.frame = self.progress * (FRAME_COUNT - 1);
    render();
    updateTexts(self.progress);
  },
});
updateTexts(0);

/* ---------- Reveal animations ---------- */
gsap.utils.toArray('.reveal').forEach((el) => {
  gsap.from(el, {
    y: 60, opacity: 0, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 88%' },
  });
});