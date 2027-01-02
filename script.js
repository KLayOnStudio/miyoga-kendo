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
  const size = Math.min(h * .225, w * .25);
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

const builtIn = { ...profiles };
// Edits made on the edit page replace what is in content.js. Everything is checked and turned into plain text first.
function useEdits(raw) {
  if (!raw) return;
  const text = (t, most = 200) => typeof t === 'string' ? t.trim().slice(0, most).replace(/[&<>"'`]/g, c => `&#${c.charCodeAt()};`) : '';
  const both = o => { const en = text(o?.en), ja = text(o?.ja); return en || ja ? { en: en || ja, ja: ja || en } : undefined; };
  const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d);
  const link = u => /^https?:\/\/[^\s"'<>`]+$/.test(u) ? text(u, 500) : undefined;
  const number = (n, from, to) => Number.isInteger(n) && n >= from && n <= to ? n : undefined;
  const swap = (list, next) => list.splice(0, list.length, ...next);
  const many = v => Array.isArray(v) ? v : [];
  swap(noPractice, many(raw.noPractice).filter(isDay));
  const isTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  swap(oneTime, many(raw.oneTime).filter(o => isDay(o.date) && isTime(o.start) && isTime(o.end) && both(o)).map(o => ({ date: o.date, start: o.start, end: o.end, ...both(o) })));
  beginners.next = isDay(raw.beginners?.next) ? raw.beginners.next : '';
  swap(announcements, many(raw.announcements).filter(a => isDay(a.until) && both(a)).map(a => ({ until: a.until, ...both(a) })));
  swap(events, many(raw.events).filter(e => isDay(e.from) && isDay(e.to) && both(e)).map(e =>
    ({ from: e.from, to: e.to, kind: e.kind === 'campaign' ? 'campaign' : 'event', ...both(e), short: both(e.short), url: link(e.url) })));
  swap(deadlines, many(raw.deadlines).filter(e => isDay(e.date) && both(e)).map(e => ({ date: e.date, ...both(e), url: link(e.url) })));
  // The saved list decides who is on the page: new people are added, and anyone missing from it is gone
  if (raw.profiles && typeof raw.profiles === 'object') {
    for (const key in profiles) delete profiles[key];
    for (const [key, p] of Object.entries(raw.profiles).slice(0, 300)) if (p && key !== '__proto__') profiles[text(key, 60)] = { photo: builtIn[key]?.photo, stats: builtIn[key]?.stats,
      name: text(p.name, 60) || undefined, leader: p.leader === true, friend: p.friend === true, rank: /^([1-6] kyu|[1-8] dan)$/.test(p.rank) ? p.rank : undefined,
      since: number(p.since, 1950, 2100), tenugui: number(p.tenugui, 0, 999), waza: both(p.waza), word: both(p.word) };
  }
}
// Start with the last edits this browser saw, so the page is right at once and still works if the service is down
const editsFrom = 'https://miyoga-site-edits.miyoga-edit-service.workers.dev/'; // the read-only service (edit-service/public)
let lastEdits = null;
try { lastEdits = localStorage.getItem('miyoga-edits'); useEdits(JSON.parse(lastEdits)); } catch {}
async function newerEdits() {
  if (!editsFrom) return;
  try {
    const r = await fetch(editsFrom, { signal: AbortSignal.timeout(8000) }), text = await r.text();
    if (!r.ok || text === lastEdits || !JSON.parse(text)) return;
    useEdits(JSON.parse(text));
    lastEdits = text;
    setLang(root.lang);
    drawMembers();
    try { localStorage.setItem('miyoga-edits', text); } catch {}
  } catch {} // no answer: keep what is showing
}
if (!editsFrom) addEventListener('storage', e => { if (e.key === 'miyoga-edits') location.reload(); });

// The practice on one day, or nothing if there is none. One-time changes win over the regular schedule.
function keiko(date) {
  if (noPractice.includes(date)) return;
  const w = new Date(`${date}T12:00`).getDay(), c = oneTime.find(o => o.date === date);
  if (!c) return practice[w] && { short: practice[w], ...details[w] };
  const [h, m] = c.start.split(':'), short = `${h % 12 || 12}:${m}`, half = h < 12 ? 'AM' : 'PM';
  return { short, ends: c.end, en: `${short} ${half}, ${c.en}`, ja: `${short}\u00a0${half}、${c.ja}`, changed: practice[w] ? 'moved' : 'extra' };
}
const changedWords = { moved: { en: 'Moved', ja: '変更' }, extra: { en: 'Extra', ja: '追加' } };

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
      const k = keiko(date), note = off ? (lang === 'ja' ? '休み' : 'Off') : k?.short;
      const event = events.find(e => e.from <= date && date <= e.to);
      const due = deadlines.find(e => e.date === date);
      const kinds = [note && (off ? 'off' : 'on'), !(k?.changed && event?.kind === 'campaign') && event?.kind, due && 'due'].filter(Boolean).join(' ');
      const short = event?.short?.[lang];
      const labels = [note, k?.changed && changedWords[k.changed][lang], short && (event.url ? `<a href="${event.url}">${short}</a>` : short),
        due && `<a href="${due.url || '#calendar'}" title="${due[lang]}">${lang === 'ja' ? '締切' : 'Due'}</a>`].filter(Boolean).map(t => `<small>${t}</small>`).join('');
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
  const lang = root.lang, next = [...events, ...deadlines.map(e => ({ ...e, from: e.date, to: e.date, kind: 'due' })),
    ...(beginners.next && keiko(beginners.next) ? [{ from: beginners.next, to: beginners.next, kind: 'keiko', url: '#beginners', en: 'Beginners’ class', ja: '初心者クラス' }] : []),
    ...Object.entries(special).filter(([d]) => keiko(d)).map(([d, e]) => ({ from: d, to: d, kind: 'keiko', [lang]: `${e[lang]}${lang === 'ja' ? ' ' : ', '}${keiko(d)[lang]}` }))]
    .filter(e => e.to >= today).sort((a, b) => a.from < b.from ? -1 : 1);
  const format = new Intl.DateTimeFormat(lang, { month: 'long', day: 'numeric' });
  const day = d => format.format(new Date(`${d}T12:00`));
  document.querySelector('.coming').hidden = !next.length;
  document.querySelectorAll('[data-until]').forEach(el => { el.hidden = el.dataset.until < today; });
  document.querySelector('.coming ul').innerHTML = next.map(e =>
    `<li class="${e.kind}"><strong>${day(e.from)}${e.to > e.from ? `–${day(e.to)}` : ''}</strong> ${e.url ? `<a href="${e.url}">${e[lang]}</a>` : e[lang]}</li>`).join('');
}

// Changed and extra practices coming up by a given day
const changedSoon = by => oneTime.map(o => o.date).filter(d => d >= today && new Date(`${d}T12:00`) <= by && keiko(d)).sort();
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
  while (!keiko(back.toLocaleDateString('en-CA')));
  // A practice with its own name gets its own line, until its day has passed
  const named = Object.keys(special).filter(d => d >= today && keiko(d) && new Date(`${d}T12:00`) <= soon).sort();
  const first = special[back.toLocaleDateString('en-CA')];
  const lines = named.map(d => {
    const day = new Date(`${d}T12:00`), where = keiko(d)[lang];
    return lang === 'ja' ? `${special[d].ja}：${name(day)} ${where}` : `${special[d].en}: ${name(day)}, ${where}`;
  });
  if (days.length) lines.unshift(lang === 'ja' ? `${days.join('、')}の稽古はお休みです。${first ? '' : `${name(back)}から通常どおり行います。`}`
    : `No practice on ${days.join(' or ')}.${first ? '' : ` ${keiko(back.toLocaleDateString('en-CA')).changed ? 'Practice' : 'Regular practice'} resumes ${name(back)}.`}`);
  changedSoon(soon).filter(d => !named.includes(d)).forEach(d => {
    const k = keiko(d), day = name(new Date(`${d}T12:00`));
    lines.push(lang === 'ja' ? `${k.changed === 'extra' ? '追加の稽古' : '稽古の変更'}：${day} ${k.ja}` : `${k.changed === 'extra' ? 'Extra practice' : 'Practice change'}: ${day}, ${k.en}`);
  });
  const next = beginners.next, k = next >= today && keiko(next), day = k && name(new Date(`${next}T12:00`));
  document.querySelectorAll('.next-class').forEach(p => {
    p.hidden = !k;
    p.textContent = '';
    if (k) p.innerHTML = lang === 'ja' ? `次の初心者クラス：${day} ${k.ja}` : `Next beginners’ class: ${day}, ${k.en}`;
  });
  document.querySelectorAll('.closed').forEach(p => {
    p.hidden = !lines.length;
    p.innerHTML = lines.map(l => `<span>${l}</span>`).join('');
  });
}

// The announcements at the top (one at a time) and bottom (always moving): the next practice, days off, events in the next 60 days,
// then any extra announcements. The class on each message picks its colour in style.css.
const track = document.querySelector('.track');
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
  while (!keiko(iso()) || (iso() === today && clock >= keiko(iso()).ends))
    day.setDate(day.getDate() + 1);
  const off = noPractice.filter(d => d >= today && new Date(`${d}T12:00`) <= soon).sort().map(d => name(d));
  news = [`<span class="next"><b>${special[iso()]?.[lang] || (ja ? '次の稽古' : 'Next practice')}${ja ? '' : ':'}</b> ${name(iso(), 'long')}${ja ? ' ' : ', '}${keiko(iso())[lang]}</span>`];
  announcements.filter(a => a.until >= today).forEach(a => news.push(`<span>${a[lang]}</span>`));
  if (off.length) news.push(`<span class="cancelled">${ja ? `<b>${off.join('、')}</b>の稽古はお休みです` : `<b>No practice</b> ${off.join(' or ')}`}</span>`);
  changedSoon(soon).filter(d => d !== iso()).forEach(d => {
    const k = keiko(d), label = k.changed === 'extra' ? (ja ? '追加の稽古' : 'Extra practice:') : (ja ? '稽古の変更' : 'Practice change:');
    news.push(`<span class="next"><b>${label}</b> ${name(d, 'long')}${ja ? ' ' : ', '}${k[lang]}</span>`);
  });
  if (beginners.next >= today && keiko(beginners.next)) news.push(`<span class="event"><b>${ja ? '初心者クラス' : 'Beginners’ class:'}</b> ${name(beginners.next, 'long')}</span>`);
  events.filter(e => e.to >= today && new Date(`${e.from}T12:00`) <= later).forEach(e =>
    news.push(`<span class="${e.kind}"><b>${name(e.from)}${e.to > e.from ? `–${name(e.to)}` : ''}</b> ${e[lang]}</span>`));
  at %= news.length;
  document.querySelectorAll('[data-flip]').forEach(b => { b.hidden = news.length < 2; });
  say.innerHTML = `<span class="message">${news[at]}</span>`;
  runTicker();
}

// The top bar: each announcement stays long enough to read, then the next one slides in quickly
const say = document.querySelector('.say');
const HOLD = 5000, AFTER_ARROW = 10000; // milliseconds
let at = 0, turnNews = 0;
function flipNews(by, wait = HOLD) {
  at = (at + by + news.length) % news.length;
  const old = say.lastElementChild;
  say.replaceChildren(old);
  say.insertAdjacentHTML('beforeend', `<span class="message">${news[at]}</span>`);
  if (calm) old.remove();
  else {
    const quick = { duration: 350, easing: 'cubic-bezier(.3, 0, .2, 1)', fill: 'both' };
    old.setAttribute('aria-hidden', 'true');
    old.animate({ transform: ['none', `translateX(${-by * 100}%)`] }, quick).onfinish = () => old.remove();
    say.lastElementChild.animate({ transform: [`translateX(${by * 100}%)`, 'none'] }, quick);
  }
  waitNews(wait);
}
function waitNews(wait) {
  clearTimeout(turnNews);
  turnNews = setTimeout(() => {
    const bar = say.parentElement; // wait while someone is reading, or while a page is open
    const busy = !playing || page || news.length < 2 || bar.querySelector(':focus-visible')
      || (matchMedia('(hover: hover)').matches && bar.matches(':hover'));
    busy ? waitNews(1000) : flipNews(1);
  }, wait);
}
document.querySelectorAll('[data-flip]').forEach(b => b.addEventListener('click', () => {
  say.setAttribute('aria-live', 'polite'); // read out only what the visitor asked for
  flipNews(Number(b.dataset.flip), AFTER_ARROW);
  setTimeout(() => say.removeAttribute('aria-live'), 1000);
}));

// The bottom line. Two identical halves slide left by one half, so the loop has no seam
function runTicker() {
  root.style.setProperty('--top', `${document.querySelector('header').offsetHeight}px`); // the header's real height
  const once = news.map(n => `${n}<img src="images/kamon-ink.webp" alt="">`).join('');
  track.innerHTML = `<span class="half">${once}</span>`;
  const width = track.firstChild.offsetWidth;
  if (!width || calm) return;
  const times = Math.ceil(innerWidth / width);
  track.innerHTML = `<span class="half">${once}</span>` + `<span class="half" aria-hidden="true">${once}</span>`.repeat(times * 2 - 1);
  track.style.animationDuration = `${width * times / PACE}s`;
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
waitNews(HOLD);

// Character cards. Tap a member to see theirs. The answers are in content.js; anything left out shows as "?".
// Stats go from 1 to 5, in this order
const statNames = [
  { sign: '気', en: 'Spirit', ja: '気合' }, { sign: '剣', en: 'Strike', ja: '打突' }, { sign: '体', en: 'Footwork', ja: '足さばき' },
  { sign: '攻', en: 'Seme', ja: '攻め' }, { sign: '残', en: 'Zanshin', ja: '残心' }];
const card = document.querySelector('.profile');
function pentagon(stats, lang) {
  const at = (i, r) => [Math.sin(i * Math.PI * .4) * r, -Math.cos(i * Math.PI * .4) * r];
  const shape = r => statNames.map((_, i) => at(i, r(i)).map(n => n.toFixed(1)).join()).join(' ');
  return `<svg viewBox="-165 -135 330 262" role="img" aria-label="${statNames.map((n, i) => `${n[lang]} ${stats ? stats[i] : '?'}/5`).join(', ')}">`
    + [1, 2, 3, 4, 5].map(n => `<polygon class="grid" points="${shape(() => n * 18)}"/>`).join('')
    + statNames.map((_, i) => `<path class="grid" d="M0 0L${at(i, 90)}"/>`).join('')
    + (stats ? `<polygon class="shape" points="${shape(i => stats[i] * 18)}"/>` : '<text class="unknown" y="26" text-anchor="middle">?</text>')
    + statNames.map((n, i) => {
      const [x, y] = at(i, 112), side = ['middle', 'start', 'start', 'end', 'end'][i];
      return `<text x="${x * (i === 1 || i === 4 ? .9 : 1)}" y="${y + (i ? 2 : 4)}" text-anchor="${side}"><tspan class="sign">${n.sign}</tspan> ${n[lang]}</text>`;
    }).join('') + '</svg>';
}
// A quote, one line per phrase; Japanese inside English gets the Japanese font
const phrases = (t, ja) => t && t.split('\n').map(p => `<span class="phrase">${ja ? p : p.replace(/[\u3040-\u30ff\u3400-\u9fff]+/g, '<span lang="ja">$&</span>')}</span>`).join(ja ? '' : ' ');
const rankIn = (r, ja) => !r ? '' : !ja ? r : r === '1 dan' ? '初段' : '一二三四五六七八'[r[0] - 1] + (r.endsWith('dan') ? '段' : '級');
const roleIn = (w, ja) => [rankIn(w.rank, ja), w.leader && (ja ? 'リーダー' : w.rank ? 'leader' : 'Leader')].filter(Boolean).join(ja ? '・' : ', ');
// Label and answer in one language
const facts = {
  since: (w, ja) => ja ? ['入会', w.since && `${w.since}年`] : ['Member since', w.since],
  waza: (w, ja) => ja ? ['得意技', w.waza?.ja] : ['Favorite waza', w.waza?.en],
  word: (w, ja) => ja ? ['好きな言葉', phrases(w.word?.ja, true)] : ['Words to train by', phrases(w.word?.en)],
  tenugui: (w, ja) => ja ? ['手拭の数', w.tenugui != null && `${w.tenugui}枚`] : ['Tenugui owned', w.tenugui?.toString()]
};
const list = (who, names, ja) => `<dl>${names.map(n => facts[n](who, ja)).map(([k, v]) => `<div><dt>${k}</dt><dd>${v || '?'}</dd></div>`).join('')}</dl>`;
function openCard(name) {
  const lang = root.lang, ja = lang === 'ja', who = profiles[name] || {};
  card.querySelector('.about').innerHTML = `<h3>${who.name || name}</h3><p>${roleIn(who, ja)}</p>`
    + pentagon(who.stats, lang) + list(who, ['since', 'waza', 'word', 'tenugui'], ja);
  card.querySelector('.close').setAttribute('aria-label', ja ? '閉じる' : 'Close');
  card.showModal();
}
function drawMembers() {
  const lists = [document.querySelector('.people:not(.friends)'), document.querySelector('.friends')];
  lists.forEach(l => l.replaceChildren());
  Object.keys(profiles).forEach(name => lists[profiles[name].friend ? 1 : 0].append(memberItem(name, profiles[name])));
}
function memberItem(name, who) {
  const li = document.createElement('li');
  li.className = 'has-card';
  li.dataset.key = name;
  li.innerHTML = `<img src="images/${who.photo || (who.friend ? 'friend.svg' : 'member.svg')}" width="400" height="400" alt=""><strong></strong>`;
  const strong = li.querySelector('strong');
  strong.innerHTML = `<button type="button" aria-haspopup="dialog">${who.name || name}</button>`;
  strong.firstChild.addEventListener('click', () => openCard(name));
  const brief = ['since', 'waza', 'word'];
  if (roleIn(who)) li.insertAdjacentHTML('beforeend', ` <span class="en">${roleIn(who)}</span><span class="ja" lang="ja">${roleIn(who, true)}</span>`);
  li.insertAdjacentHTML('beforeend', `<div class="en">${list(who, brief)}</div><div class="ja" lang="ja">${list(who, brief, true)}</div>`);
  return li;
}
drawMembers();
newerEdits();
card.addEventListener('click', e => { if (e.target === card || e.target.closest('.close')) card.close(); });
