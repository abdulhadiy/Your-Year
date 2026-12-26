/* Switching EN and ID on every screen: nothing untranslated, nothing lost, the same text after switching back. */
import {
  browser,
  url,
  source,
  errs,
  ok,
  openMonth,
  openPrint,
  calendarFile,
  checkAxe,
  finish,
  setLang,
  addFour,
  openMore,
} from './helpers.mjs';

const EN = eval('({' + source.split('const EN = {')[1].split('\n};')[0] + '})');
const c = await browser.newContext({ viewport: { width: 1200, height: 900 } });
const p = await c.newPage();
p.setDefaultTimeout(15000);
p.on('pageerror', e => errs.push(e.message));
await p.goto(url);
const texts = () =>
  p.evaluate(() => [
    document.title,
    ...[...document.querySelectorAll('body, body *:not(script,noscript,#live,[data-lang],#tip *,#toast *)')].flatMap(e =>
      [
        e.getAttribute('aria-label'),
        e.getAttribute('title'),
        e.getAttribute('placeholder'),
        e.getAttribute('alt'),
        ...[...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()),
      ].filter(Boolean),
    ),
  ]);
const ID =
  /\b(yang|dan|atau|untuk|dengan|tanggal|kalender|halaman|foto|hapus|tambah|bulan|tahun|hari|libur|semua|isi|pilih|tidak|ada|acara|cuti|bersama|simpan|batal|unduh|januari|februari|maret|mei|juni|juli|agustus|oktober|desember|ulang|kembali|ubah|baru|geser|sabtu|minggu|senin)\b/i;
const left = list => [...new Set(list.filter(x => (Object.hasOwn(EN, x) && EN[x] !== x) || ID.test(x)))].join(' | ').slice(0, 400);
const L = async x => {
  await setLang(p, x);
};
async function round(name) {
  const before = await texts();
  await L('en');
  ok(`nothing Indonesian left: ${name}`, !left(await texts()), left(await texts()));
  await L('id');
  const after = await texts();
  ok(
    `the same after switching back: ${name}`,
    before.join('|') === after.join('|'),
    before
      .filter((x, i) => x !== after[i])
      .slice(0, 4)
      .join(' | '),
  );
}
ok('starts in Indonesian', (await p.getAttribute('html', 'lang')) === 'id' && (await p.innerText('#printout')) === 'Export');
await round('empty year');
await addFour(p);
/* The sheet empties itself just after it closed. */
await p.waitForFunction(() => !document.querySelector('#notetitle').textContent);
await round('year with examples');
await openMonth(p, 2);
await round('a month');
await L('en');
await p.click('#me');
await openMore(p);
ok(
  'the choice is marked, for the eye and for assistive technology',
  (await p.getAttribute('[data-lang=en]', 'aria-pressed')) === 'true' &&
    (await p.getAttribute('[data-lang=id]', 'aria-pressed')) === 'false' &&
    (await p.getAttribute('html', 'lang')) === 'en',
);
await p.keyboard.press('Escape');
const sheet = async (name, ...open) => {
  for (const x of open) await p.click(x);
  const bad = left(await texts());
  ok(`nothing Indonesian left: ${name}`, !bad, bad);
};
await sheet('a date in a long break', '#stage [data-date="2027-03-10"]');
await sheet('a name is missing', '#savenote');
await p.fill('#ename', 'x'.repeat(28));
await sheet('a name of full length');
await p.fill('#ename', 'Lunch');
await sheet('discard question', '#cancelnote');
await p.click('#askyes');
await openMonth(p, null);
await sheet('edit an event', '#datelist button');
await p.evaluate(() => document.querySelector('#deletenote').click());
await sheet('delete question');
await p.click('#askno');
await p.keyboard.press('Escape');
await sheet('new event', '#add');
await p.keyboard.press('Escape');
await openPrint(p);
await sheet('save sheet');
await checkAxe(p, 'axe in English');
const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-format=mini]')]);
ok('print file has an English name', d.suggestedFilename() === 'yoryer-27-small-desk.pdf', d.suggestedFilename());
await p.waitForSelector('#done[open]');
ok(
  'the pop-up is in English',
  /downloaded/.test(await p.innerText('#donetitle')) && /Open PDF[\s\S]*Got it/.test(await p.innerText('#done')),
);
await sheet('after printing');
await p.click('#donesave');
await p.click('#closeprint');
const text = (await calendarFile(p)).text;
ok('calendar file in English', /Eid al-Fitr/.test(text) && /long break/.test(text) && !/Cuti|Libur/.test(text));
await p.reload();
ok(
  'kept after a reload, with the examples in English',
  (await p.innerText('#printout')) === 'Export' && (await p.innerText('#datelist')).includes("Mom's Birthday"),
);
const height = await p.evaluate(() =>
  ['#search', '#add', '#printout', '#share', '#me'].map(x => document.querySelector(x).offsetHeight).join(),
);
ok('as tall as the buttons beside it', height === '50,50,50,50,50', height);
for (const w of [320, 375]) {
  await p.setViewportSize({ width: w, height: 700 });
  const r = await p.evaluate(() => {
    const box = x => document.querySelector(x).getBoundingClientRect();
    return {
      order: ['.brand', '#search', '#printout', '#share', '#me'].every((q, i, all) => !i || box(all[i - 1]).right <= box(q).left),
      wide: document.documentElement.scrollWidth <= innerWidth && box('#me').right <= innerWidth && box('#add').right <= innerWidth,
      small: [...document.querySelectorAll('.top .btn')].filter(b => b.offsetWidth).filter(b => b.offsetWidth < 44 || b.offsetHeight < 44)
        .length,
    };
  });
  ok(`fits at ${w}px`, r.order && r.wide && !r.small, JSON.stringify(r));
}
/* First the page refreshes, still in the old language; only then the new words are there. */
{
  const q = await (await browser.newContext({ viewport: { width: 1200, height: 700 } })).newPage();
  q.on('pageerror', e => errs.push(e.message));
  await q.goto(url);
  await addFour(q);
  await openMonth(q, 1);
  const now = () =>
    q.evaluate(() => ({
      loading: 'loading' in document.documentElement.dataset,
      lang: document.documentElement.lang,
      month: document.querySelector('#pvname').textContent,
      left: document.querySelector('#me').getBoundingClientRect().left,
      focus: document.activeElement.id,
    }));
  const before = await now();
  await q.click('#me');
  await openMore(q);
  await q.click('[data-lang=en]');
  const during = await now();
  await q.waitForTimeout(500);
  ok('no hint appears over the skeleton', await q.isHidden('#tip'));
  ok(
    'the refresh comes first, still in Indonesian',
    during.loading && during.lang === 'id' && during.month === before.month,
    JSON.stringify(during),
  );
  await q.waitForFunction(() => !('loading' in document.documentElement.dataset));
  const after = await now();
  ok(
    'then the same month in English',
    after.lang === 'en' && after.month === 'February 2027' && after.focus === 'me' && Math.abs(after.left - before.left) < 1,
    JSON.stringify(after),
  );
  await openMonth(q, null);
  ok('no event got lost', (await q.innerText('#datelist')).includes('Anniversary') && (await q.locator('#datelist button').count()) === 4);
}

/* During 2027 there is one more button. */
for (const w of [320, 375, 1200]) {
  const y = await (await browser.newContext({ viewport: { width: w, height: 700 } })).newPage();
  await y.clock.setFixedTime(new Date('2027-08-09T09:00:00'));
  await y.goto(url);
  const r = await y.evaluate(() => {
    const box = x => document.querySelector(x).getBoundingClientRect(),
      logo = box('.brand svg'),
      add = box('#printout');
    return {
      wide: document.documentElement.scrollWidth,
      logo: logo.height / add.height,
      off: Math.abs(logo.top + logo.height / 2 - add.top - add.height / 2),
      apart: box('.brand').right <= box('#search').left,
    };
  });
  ok(`logo in proportion to the buttons at ${w}px`, r.logo > 0.7 && r.logo < 0.9 && r.off < 1 && r.apart && r.wide <= w, JSON.stringify(r));
  await y.click('.top .today');
  ok(
    `today can be pressed at ${w}px`,
    await y.waitForSelector('#month', { state: 'visible', timeout: 5000 }).then(
      () => true,
      () => false,
    ),
  );
}
await finish();
