// Language switch
const root = document.documentElement;
const langs = document.querySelectorAll('[data-lang]');
function setLang(lang) {
  root.lang = lang;
  langs.forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
}
langs.forEach(b => b.addEventListener('click', () => {
  setLang(b.dataset.lang);
  try { localStorage.setItem('lang', b.dataset.lang) } catch {}
}));
setLang(root.lang);

// Gear ring: `turn` keeps counting up or down so the ring never spins back the long way.
const pieces = [...document.querySelectorAll('.ring > svg')];
const names = [...document.querySelectorAll('.names button')];
const notes = [...document.querySelectorAll('.notes p')];
const pause = document.querySelector('.pause');
const count = pieces.length;
let turn = 0, timer = null;

function render() {
  const now = ((turn % count) + count) % count;
  pieces.forEach((el, i) => {
    el.style.setProperty('--a', `${(i - turn) * 360 / count}deg`);
    el.classList.toggle('front', i === now);
  });
  names.forEach((el, i) => el.setAttribute('aria-pressed', i === now));
  notes.forEach((el, i) => el.classList.toggle('front', i === now));
}
function play(on) {
  clearInterval(timer);
  timer = on ? setInterval(() => { turn++; render(); }, 4000) : null;
  pause.children[0].textContent = on ? 'Pause' : 'Play';
  pause.children[1].textContent = on ? '停止' : '再生';
}
names.forEach((el, i) => el.addEventListener('click', () => {
  let step = (((i - turn) % count) + count) % count;
  if (step > count / 2) step -= count;
  turn += step;
  render();
  play(false);
}));
pause.addEventListener('click', () => play(!timer));
render();
play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
