// Everything on the site that changes often. The site (script.js) and the edit page (edit/) both read it.

// Calendar: weekday number -> start time. 0 is Sunday, 5 is Friday.
const practice = { 0: '9:00', 5: '7:30' };
const details = {
  0: { ends: '10:30', en: '9:00 AM, Ravenswood', ja: '9:00\u00a0AM、レイブンズウッド' },
  5: { ends: '21:30', en: '7:30 PM, Wicker Park', ja: '7:30\u00a0PM、ウィッカーパーク' },
};
// Extra announcements for the moving line, shown up to and including "until". For example:
// { until: '2027-01-20', en: 'Seminar sign-up closes January 20', ja: '講習会の申込は1月20日まで' },
const announcements = [];
// Days with no practice. Add a date here (year-month-day) to cancel it everywhere on the site.
const noPractice = ['2026-12-25', '2026-12-27', '2027-01-01', '2027-02-14'];
// One-time changes: another time or place for one day, or an extra practice on a day without one. For example:
// { date: '2027-01-15', start: '18:00', end: '20:00', en: 'Ravenswood', ja: 'レイブンズウッド' },
const oneTime = [];
// The next beginners' class. It starts with that day's practice, so only the date is needed; '' hides it.
const beginners = { next: '' };
// Practices with a name of their own, used in the announcements instead of "Next practice"
const special = { '2027-01-03': { en: 'First practice of the year', ja: '初稽古' } };
// Events, in date order. "short" is the label inside the calendar square; kind picks the colour in style.css.
const taikaiPage = 'https://detroitkendodojo.com/pages/detroit_open_taikai/';
const events = [
  { from: '2027-01-05', to: '2027-01-20', kind: 'campaign', en: 'DojoGo! suburi campaign', ja: 'DojoGo! 素振りキャンペーン' },
  { from: '2027-02-13', to: '2027-02-13', kind: 'event', en: 'Detroit shinsa (rank exam) and seminar', ja: 'デトロイト審査・講習会', short: { en: 'Shinsa', ja: '審査' }, url: taikaiPage },
  { from: '2027-02-14', to: '2027-02-14', kind: 'event', en: 'Detroit Open Taikai (tournament)', ja: 'デトロイト大会', short: { en: 'Taikai', ja: '大会' }, url: taikaiPage },
  { from: '2027-05-27', to: '2027-05-30', kind: 'event', en: '20th World Kendo Championships, Nippon Budokan, Tokyo', ja: '第20回世界剣道選手権大会（東京・日本武道館）', short: { en: 'WKC', ja: '世界' }, url: 'https://20wkc.jp/en' },
];
// Sign-up deadlines: marked "Due" in the calendar and listed under Coming up
const deadlines = [
  { date: '2027-01-17', en: 'Taikai: our dojo signs up (leaders)', ja: '大会：道場の申し込み締切（リーダー）', url: taikaiPage },
  { date: '2027-01-30', en: 'Taikai, seminar and shinsa sign-ups due', ja: '大会・講習会・審査の申し込み締切', url: taikaiPage },
  { date: '2027-01-31', en: 'Taikai and seminar waiver due', ja: '大会・講習会の同意書締切', url: taikaiPage },
  { date: '2027-02-01', en: 'Taikai and seminar payment due', ja: '大会・講習会の支払い締切', url: taikaiPage },
];
// Members, in the order they show. leader or friend puts someone in that group; photo is a file in images/. Anything left out shows as "?". A new line in a quote is a good place to break it.
// JT: { leader: true, rank: '2 dan', since: 2015, waza: { en: 'Men', ja: '面' }, tenugui: 10, word: { en: 'A calm mind', ja: '平常心' }, stats: [3, 4, 3, 5, 4] }
const profiles = {
  'Jason Toy': { leader: true, since: 2013, waza: { en: 'Do', ja: '胴' }, word: { en: 'Ken wa shunsoku 剣是瞬息', ja: '剣是瞬息' } },
  VC: { leader: true },
  'Moon Kim': { photo: 'moon-kim.jpg', rank: '2 dan', waza: { en: 'Men kaeshi do', ja: '面返し胴' }, word: { en: 'Beer after kendo is the best', ja: '稽古後の麦酒に\n勝るものなし' } },
  'Lae Un Kim': { rank: '2 dan', since: 2018, waza: { en: 'Debana kote', ja: '出ばな小手' }, word: { en: 'Strike true, then reflect.\nBe struck, then give thanks.', ja: '打って反省\n打たれて感謝' } },
  'Robert Porter': { rank: '1 kyu', waza: { en: 'Debana kote', ja: '出ばな小手' }, word: { en: 'Attack without fear of getting hit!', ja: '身を捨ててこそ\n浮かぶ瀬もあれ' } },
  SK: {}, WI: {}, OK: {}, AA: {},
  PS: { friend: true }, JZ: { friend: true }, MF: { friend: true }, HY: { friend: true }, TW: { friend: true }, OF: { friend: true },
};
