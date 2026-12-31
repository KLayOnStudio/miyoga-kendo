const root = document.documentElement;
root.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const stage = document.querySelector('.stage');
const ring = document.querySelector('.ring');
const sections = [...document.querySelectorAll('main section')];
const messages = [...document.querySelectorAll('[data-for]')];
const welcome = document.querySelector('.welcome');
const middle = document.querySelector('.middle');
const picture = document.querySelector('.picture');
const gearName = document.querySelector('.gear-name');
const blade = document.querySelector('.blade');
const pause = document.querySelector('.pause');
const idOf = a => a.hash.slice(1);

const items = [...ring.querySelectorAll('.item')];
const crest = document.querySelector('.crest');
const step = 360 / items.length;

// Pages: the address (#faq) decides which one is open; no page means the ring
let page = null, shown = null, forget = 0, touch = false, cutting = null;

// Spotlight one piece and put its message in the middle; null brings back the club name
function show(el) {
  clearTimeout(forget);
  shown = el && idOf(el);
  items.forEach(a => a.classList.toggle('active', a === el));
  stage.classList.toggle('lit', !!el);
  messages.forEach(m => m.classList.toggle('active', m.dataset.for === shown));
  welcome.classList.toggle('active', !el);
  middle.hash = shown || 'home';
}
// Leave time to move from a piece of gear to the middle
function showNothingSoon() {
  clearTimeout(forget);
  forget = setTimeout(() => show(null), 2500);
}
function pageInAddress() {
  const id = location.hash.slice(1);
  return sections.some(s => s.id === id) ? id : null;
}
function openPage() {
  page = pageInAddress();
  root.classList.toggle('paged', !!page);
  stage.inert = !!page;
  sections.forEach(s => s.classList.toggle('open', s.id === page));
  document.querySelectorAll('nav a').forEach(a =>
    idOf(a) === page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  picture.replaceChildren();
  gearName.replaceChildren();
  if (page) {
    const item = items.find(a => idOf(a) === page);
    picture.style.setProperty('--foot', item.style.getPropertyValue('--foot'));
    picture.append(item.querySelector('svg').cloneNode(true));
    picture.firstChild.removeAttribute('id');
    gearName.append(...item.querySelector('.caption').cloneNode(true).childNodes);
    // The video for this gear comes from the list on the Resources page
    document.querySelectorAll(`[data-gear="${page}"] a`).forEach(a => {
      const link = a.cloneNode();
      link.classList.add('wear');
      link.textContent = a.lang === 'ja' ? '着け方を動画で見る' : `Watch how to put on your ${a.textContent.toLowerCase()}`;
      gearName.append(link);
    });
  }
  scrollTo(0, 0);
}

// Follow the address, with a cut between the ring and a page
function go() {
  if (cutting) endCut();
  const to = pageInAddress();
  if (calm || !!to === !!page) { openPage(); if (!page) show(null); return; }
  if (to) {
    openPage();
    startCut(false);
  } else {
    page = null;
    show(null);
    startCut(true, openPage); // the page stays underneath until the blade has passed
  }
}

// The cut. To a page, the blade turns around the bottom left corner from upright (90 degrees)
// to level (0) and wipes the ring away. Going back, it turns around the bottom right corner
// from upright to level the other way (180) and wipes the ring into view.
function startCut(back, done) {
  const w = root.clientWidth, h = innerHeight, far = 3 * Math.hypot(w, h);
  const length = 1.08 * Math.hypot(w, h);
  const RAISE = 320, HOLD = 90, FALL = 520, start = performance.now();
  cutting = { done, frame: 0 };
  blade.style.width = `${length}px`;
  function draw(now) {
    const t = Math.max(0, now - start);
    const up = 1 - (1 - Math.min(1, t / RAISE)) ** 3;
    const fall = Math.min(1, Math.max(0, (t - RAISE - HOLD) / FALL)) ** 2.6;
    const angle = (back ? 1 + fall : 1 - fall) * Math.PI / 2;
    const x = back ? w : 0;
    const tip = `${x + Math.cos(angle) * far}px ${h - Math.sin(angle) * far}px`;
    // scaleY keeps the yellow string on the back of the blade in both directions
    blade.style.transform = `translate(${x}px, ${(1 - up) * length}px) rotate(${-angle}rad) scaleY(${back ? -1 : 1})`;
    stage.style.clipPath = back
      ? `polygon(${x}px ${h}px, ${x}px ${h - far}px, ${tip})`
      : `polygon(${x}px ${h}px, ${tip}, ${far}px ${h}px)`;
    if (fall < 1) cutting.frame = requestAnimationFrame(draw);
    else endCut();
  }
  draw(start);
  root.classList.add('cutting');
}
function endCut() {
  const { done, frame } = cutting;
  cancelAnimationFrame(frame);
  cutting = null;
  done?.();
  root.classList.remove('cutting');
  stage.style.clipPath = '';
  blade.animate({ opacity: [1, 0], translate: ['0 50%', '0 150%'] }, { duration: 350, easing: 'ease-in' });
}
document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  if (dragged || cutting) return;
  // On a touch screen the first tap shows the message; the middle, or a second tap, opens the page
  if (touch && items.includes(a) && shown !== idOf(a)) return show(a);
  if (a.hash !== location.hash) history.pushState(null, '', a.hash || location.pathname);
  go();
  (page ? document.querySelector('main') : middle).focus({ preventScroll: true });
}));
addEventListener('popstate', go);
addEventListener('hashchange', () => { if (pageInAddress() !== page) go(); });

// The ring turns slowly, stops under the pointer, and can be dragged round
const SPEED = 5; // degrees per second
const LIFT = 20; // the circle sits this many pixels above centre
let turn = 0, speed = 0, reach = calm ? 1 : 0, playing = !calm;
let grab = null, dragged = false, last = performance.now();

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  const resting = shown || grab || page || !playing;
  speed += ((resting ? 0 : SPEED) - speed) * Math.min(1, dt * 5);
  turn += speed * dt;
  reach += (1 - reach) * Math.min(1, dt * 3); // the gear opens out from the middle on arrival

  const w = ring.clientWidth, h = ring.clientHeight;
  const size = Math.min(h * .25, w * .27);
  const ry = h / 2 - size * .61 - 54 + LIFT; // leaves room for a caption under the lowest piece
  const rx = Math.min(w / 2 - size * .5, ry * 1.75);
  const tall = Math.min(ry, rx * 1.55);
  // The kamon fills the middle; the gear passes just over its edge
  crest.style.width = `${Math.min(rx, tall) * 2 - size * .45}px`;
  crest.style.transform = `translate(-50%, -50%) translateY(${-LIFT}px)`;
  items.forEach((a, i) => {
    const angle = (i * step + turn - (1 - reach) * 120) * Math.PI / 180;
    a.style.width = `${size}px`;
    a.style.opacity = Math.min(1, reach * 1.5);
    const x = Math.sin(angle) * rx * reach;
    a.style.transform = `translate(-50%, -50%) translate(${x}px, ${-Math.cos(angle) * tall * reach - LIFT}px)`;
    if (idOf(a) === shown) { // keep the caption on the screen
      const caption = a.querySelector('.caption'), room = Math.max(0, w / 2 - caption.offsetWidth / 2 - 8);
      caption.style.setProperty('--nudge', `${Math.max(-room, Math.min(room, x)) - x}px`);
    }
  });
  requestAnimationFrame(frame);
}
items.forEach(a => {
  a.draggable = false;
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !grab) show(a); });
  a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') showNothingSoon(); });
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) show(a); });
});
middle.addEventListener('pointerenter', () => clearTimeout(forget));
middle.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') showNothingSoon(); });
addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; }, true);
ring.addEventListener('click', e => { if (e.target === ring && !dragged) show(null); });
ring.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY }; dragged = false; });
addEventListener('pointermove', e => {
  if (!grab) return;
  const dx = e.clientX - grab.x, dy = e.clientY - grab.y;
  if (!dragged && Math.hypot(dx, dy) < 6) return;
  if (!dragged) { dragged = true; show(null); }
  // Pull in the direction the ring moves under the pointer
  const box = ring.getBoundingClientRect();
  const x = e.clientX - box.left - box.width / 2, y = e.clientY - box.top - box.height / 2;
  turn += (dy * x - dx * y) / Math.max(x * x + y * y, 10000) * 180 / Math.PI;
  grab = { x: e.clientX, y: e.clientY };
});
function release() { grab = null; setTimeout(() => { dragged = false; }); }
addEventListener('pointerup', release);
addEventListener('pointercancel', release);

function labelPause() {
  const ja = root.lang === 'ja';
  root.classList.toggle('still', !playing);
  pause.title = playing ? (ja ? '停止' : 'Pause') : (ja ? '再生' : 'Play');
  pause.setAttribute('aria-label', pause.title);
  pause.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${playing ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M6 3l15 9-15 9z'}"/></svg>`;
}
pause.addEventListener('click', () => { playing = !playing; labelPause(); });

// Calendar: weekday number -> start time. 0 is Sunday, 5 is Friday.
const practice = { 0: '9:00', 5: '7:30' };
const details = {
  0: { ends: '10:30', en: '9:00 AM, Ravenswood', ja: '9:00 AM、レイブンズウッド' },
  5: { ends: '21:30', en: '7:30 PM, Wicker Park', ja: '7:30 PM、ウィッカーパーク' },
};
// Extra announcements for the moving line, shown up to and including "until". For example:
// { until: '2027-01-20', en: 'Seminar sign-up closes January 20', ja: '講習会の申込は1月20日まで' },
const announcements = [];
// Days with no practice. Add a date here (year-month-day) to cancel it everywhere on the site.
const noPractice = ['2026-12-25', '2026-12-27', '2027-01-01', '2027-01-03', '2027-02-14'];
// Events, in date order. "short" is the label inside the calendar square; kind picks the colour in style.css.
const events = [
  { from: '2027-01-05', to: '2027-01-20', kind: 'campaign', en: 'DojoGo! suburi campaign', ja: 'DojoGo! 素振りキャンペーン' },
  { from: '2027-02-13', to: '2027-02-13', kind: 'event', en: 'Detroit shinsa (rank exam) and seminar', ja: 'デトロイト審査・講習会', short: { en: 'Shinsa', ja: '審査' } },
  { from: '2027-02-14', to: '2027-02-14', kind: 'event', en: 'Detroit Open Taikai (tournament)', ja: 'デトロイト大会', short: { en: 'Taikai', ja: '大会' } },
];
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
let [year, month] = today.split('-').map(Number);
month--;
function drawCalendar() {
  const lang = root.lang, first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  document.querySelector('.month h3').textContent = first.toLocaleDateString(lang, { year: 'numeric', month: 'long' });
  document.querySelector('thead').innerHTML = '<tr>' + [0, 1, 2, 3, 4, 5, 6].map(d =>
    `<th scope="col">${new Date(2023, 0, 1 + d).toLocaleDateString(lang, { weekday: 'short' })}</th>`).join('') + '</tr>';
  let html = '';
  for (let d = 1 - first.getDay(); d <= days; d += 7) {
    html += '<tr>';
    for (let w = 0; w < 7; w++) {
      const n = d + w;
      if (n < 1 || n > days) { html += '<td></td>'; continue; }
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
      const off = practice[w] && noPractice.includes(date);
      const note = off ? (lang === 'ja' ? '休み' : 'Off') : practice[w];
      const event = events.find(e => e.from <= date && date <= e.to);
      const kinds = [note && (off ? 'off' : 'on'), event?.kind].filter(Boolean).join(' ');
      const labels = [note, event?.short?.[lang]].filter(Boolean).map(t => `<small>${t}</small>`).join('');
      html += `<td class="${kinds}"${event ? ` title="${event[lang]}"` : ''}${date === today ? ' aria-current="date"' : ''}>${n}${labels}</td>`;
    }
    html += '</tr>';
  }
  document.querySelector('tbody').innerHTML = html;
}
document.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
  const next = new Date(year, month + Number(b.dataset.step), 1);
  year = next.getFullYear();
  month = next.getMonth();
  drawCalendar();
}));

// Everything that has not finished yet, whichever month is showing
function listEvents() {
  const lang = root.lang, next = events.filter(e => e.to >= today);
  const format = new Intl.DateTimeFormat(lang, { month: 'long', day: 'numeric' });
  const day = d => format.format(new Date(`${d}T12:00`));
  document.querySelector('.coming').hidden = !next.length;
  document.querySelector('.coming ul').innerHTML = next.map(e =>
    `<li class="${e.kind}"><strong>${day(e.from)}${e.to > e.from ? `–${day(e.to)}` : ''}</strong> ${e[lang]}</li>`).join('');
}

// Announce days off from two weeks ahead until the day has passed
function announceDaysOff() {
  const lang = root.lang, soon = new Date(`${today}T12:00`);
  soon.setDate(soon.getDate() + 14);
  const name = d => d.toLocaleDateString(lang, { weekday: 'long', month: 'long', day: 'numeric' });
  const off = noPractice.filter(d => d >= today && new Date(`${d}T12:00`) <= soon).sort();
  const days = off.map(d => name(new Date(`${d}T12:00`)));
  // The first practice after the last day off
  const back = new Date(`${off.at(-1) || today}T12:00`);
  do back.setDate(back.getDate() + 1);
  while (!practice[back.getDay()] || noPractice.includes(back.toLocaleDateString('en-CA')));
  document.querySelectorAll('.closed').forEach(p => {
    p.hidden = !days.length;
    p.textContent = lang === 'ja' ? `${days.join('、')}の稽古はお休みです。${name(back)}から通常どおり行います。`
      : `No practice on ${days.join(' or ')}. Regular practice resumes ${name(back)}.`;
  });
}

// The moving lines at the top and bottom: the next practice, days off, events in the next 60 days,
// then any extra announcements. The class on each message picks its colour in style.css.
const tracks = [...document.querySelectorAll('.track')];
const PACE = 45; // pixels per second
let news = [];
function writeNews() {
  const lang = root.lang, ja = lang === 'ja';
  const name = (d, weekday) => new Date(`${d}T12:00`).toLocaleDateString(lang, { weekday, month: 'long', day: 'numeric' });
  const clock = new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit' });
  const day = new Date(`${today}T12:00`), iso = () => day.toLocaleDateString('en-CA');
  const soon = new Date(`${today}T12:00`);
  const later = new Date(soon);
  soon.setDate(soon.getDate() + 14);
  later.setDate(later.getDate() + 60);
  while (!practice[day.getDay()] || noPractice.includes(iso()) || (iso() === today && clock >= details[day.getDay()].ends))
    day.setDate(day.getDate() + 1);
  const off = noPractice.filter(d => d >= today && new Date(`${d}T12:00`) <= soon).sort().map(d => name(d));
  news = [`<span class="next"><b>${ja ? '次の稽古' : 'Next practice'}</b> ${name(iso(), 'long')}${ja ? ' ' : ', '}${details[day.getDay()][lang]}</span>`];
  if (off.length) news.push(`<span class="cancelled">${ja ? `<b>${off.join('、')}</b>の稽古はお休みです` : `<b>No practice</b> ${off.join(' or ')}`}</span>`);
  events.filter(e => e.to >= today && new Date(`${e.from}T12:00`) <= later).forEach(e =>
    news.push(`<span class="${e.kind}"><b>${name(e.from)}${e.to > e.from ? `–${name(e.to)}` : ''}</b> ${e[lang]}</span>`));
  announcements.filter(a => a.until >= today).forEach(a => news.push(`<span>${a[lang]}</span>`));
  runTicker();
}
// Two identical halves slide left by one half, so the loop has no seam
function runTicker() {
  root.style.setProperty('--top', `${document.querySelector('header').offsetHeight}px`); // the header's real height
  const once = news.map(n => `${n}<img src="images/kamon-ink.webp" alt="">`).join('');
  tracks[0].innerHTML = tracks[1].innerHTML = `<span class="half">${once}</span>`;
  const width = tracks[0].firstChild.offsetWidth;
  if (!width || calm) return;
  const times = Math.ceil(innerWidth / width);
  tracks.forEach((track, i) => {
    track.innerHTML = `<span class="half">${once}</span>` + `<span class="half" aria-hidden="true">${once}</span>`.repeat(times * 2 - 1);
    track.style.animationDuration = `${width * times / PACE}s`;
    track.style.animationDelay = `${-i * width / 2 / PACE}s`; // the bottom line runs half a round ahead
  });
}
addEventListener('resize', runTicker);
document.fonts?.ready.then(runTicker);

// Language switch
const langs = document.querySelectorAll('[data-lang]');
function setLang(lang) {
  root.lang = lang;
  langs.forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  drawCalendar();
  listEvents();
  announceDaysOff();
  writeNews();
  labelPause();
}
langs.forEach(b => b.addEventListener('click', () => {
  setLang(b.dataset.lang);
  try { localStorage.setItem('lang', b.dataset.lang) } catch {}
}));

setLang(root.lang);
openPage();
requestAnimationFrame(frame);
