/* What iPhone's Calendar does and this page copies: hover aside, choosing a date, today, and changing month by swipe. */
import { browser, url, errs, ok, checkAxe, openMonth, finish, landed, out } from './helpers.mjs';

const events = [
  { name: 'Kumpul Keluarga', date: '2027-04-17' },
  { name: 'Arisan', date: '2027-04-17' },
];
const mk = async (width, height, options = {}, now) => {
  const c = await browser.newContext({ viewport: { width, height }, ...options });
  await c.addInitScript(s => (localStorage['moment-design'] ??= JSON.stringify(s)), { events });
  const p = await c.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror', e => errs.push(e.message));
  if (now) await p.clock.setFixedTime(new Date(now));
  await p.goto(url);
  return p;
};
const day = d => `[data-date="${d}"]`;

const chosen = p => p.getAttribute('#stage [data-date][tabindex="0"]', 'data-date');

/* What the hint promises is what happens: the event is really added, and the date then says the same break. */
/* What the hint says. The strip of days below it is a picture of the same. */
const words = async p => (await p.locator('#tip p').allInnerTexts()).join('\n');

async function promised() {
  const p = await mk(1440, 900),
    flat = async () => (await words(p)).replace(/\n+/g, '|'),
    away = async () => {
      await p.mouse.move(5, 500);
      await p.waitForSelector('#tip', { state: 'hidden' });
    },
    bad = [],
    asked = [],
    covered = [],
    bands = () =>
      p.evaluate(() =>
        [...document.querySelectorAll('#yearbox [data-date]')]
          .filter(b => b.classList.contains('off'))
          .map(b => b.dataset.date + (b.classList.contains('from') ? '<' : '') + (b.classList.contains('to') ? '>' : ''))
          .join(),
      ),
    plain = await bands();
  for (const d of ['2027-07-05', '2027-04-30', '2027-10-15', '2027-03-16', '2027-04-16', '2027-04-18', '2027-03-10', '2027-01-05']) {
    await away();
    await p.hover(day(d));
    await p.waitForSelector('#tip', { state: 'visible' });
    const before = await flat(),
      want = (before.split('Kalau tambah acara di sini|')[1] ?? before).match(/Libur panjang[^|]*\|[^|]*/)?.[0];
    asked.push(before.includes('Kalau tambah'));
    const ahead = await bands();
    /* Nothing of the break in the hint lies under the hint. */
    const under = await p.evaluate(d => {
      const all = [...document.querySelectorAll('#yearbox [data-date]')],
        at = all.findIndex(b => b.dataset.date === d);
      let from = at,
        to = at;
      while (all[from - 1]?.matches('.may')) from--;
      while (all[to + 1]?.matches('.may')) to++;
      const t = document.querySelector('#tip').getBoundingClientRect();
      return all
        .slice(from, to + 1)
        .filter(b => b.matches('.may'))
        .filter(b => {
          const r = b.getBoundingClientRect();
          return r.left < t.right - 1 && r.right > t.left + 1 && r.top < t.bottom - 1 && r.bottom > t.top + 1;
        })
        .map(b => b.dataset.date);
    }, d);
    if (under.length) covered.push(d + ': ' + under);
    await away();
    if ((await bands()) !== plain) bad.push('left behind by ' + d);
    await p.hover(day(d));
    await p.waitForSelector('#tip', { state: 'visible' });
    await p.keyboard.press('t');
    await p.fill('#ename', 'Uji');
    await p.click('#savenote');
    await p.waitForSelector('#note', { state: 'hidden' });
    await away();
    await p.hover(day(d));
    await p.waitForSelector('#tip', { state: 'visible' });
    const after = await flat();
    if ((await bands()) !== ahead) bad.push('other bands than shown ahead on ' + d);
    if (asked.at(-1) === (ahead === plain)) bad.push('bands do not follow the hint on ' + d);
    if (!want || !after.includes('Uji') || !after.includes(want) || after.includes('Kalau tambah')) bad.push(before + ' => ' + after);
    await p.click(day(d));
    await p.click('#notelist button:has-text("Uji")');
    const r = await p.locator('#deletenote').boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await p.mouse.down();
    await p.waitForTimeout(2150);
    await p.mouse.up();
    await p.waitForSelector('#note', { state: 'hidden' });
  }
  ok('and the calendar shows it ahead, clear of the hint', !covered.length, covered.join(' | '));
  ok('the break in the hint is the one the event makes', !bad.length, bad.join('\n'));
  ok('only said when the event changes something', asked.slice(0, 4).every(Boolean) && !asked.slice(4).some(Boolean), asked.join());
  await p.context().close();
}

async function hover() {
  const p = await mk(1440, 900);
  const tip = () => words(p);
  await p.hover(day('2027-04-17'));
  ok(
    'hover lists the events and the break',
    (await tip()).replace(/\n+/g, '|') === 'Kumpul Keluarga|Arisan|Libur panjang 3 hari|16-18 April, cuti tanggal 16',
    await tip(),
  );
  await checkAxe(p, 'axe hover');
  await p.hover(day('2027-04-16'));
  await p.waitForFunction(() => /Ambil cuti/.test(document.querySelector('#tip').innerText));
  ok(
    'a leave day says what taking it gives, and what for',
    (await tip())
      .replace(/\n+/g, '|')
      .startsWith('Ambil cuti di tanggal ini|Libur panjang 3 hari|16-18 April, cuti tanggal 16|Karena Kumpul Keluarga dan Arisan'),
    await tip(),
  );
  await p.hover(day('2027-08-17'));
  await p.waitForFunction(() => /Proklamasi/.test(document.querySelector('#tip').innerText));
  ok(
    'a holiday says how long a break it makes',
    /^Proklamasi Kemerdekaan[^|]*\|Libur panjang 4 hari\|14-17 Agustus, cuti tanggal 16/.test((await tip()).replace(/\n+/g, '|')),
    await tip(),
  );
  await p.hover(day('2027-04-17'));
  await p.waitForFunction(() => /^Kumpul/.test(document.querySelector('#tip').innerText));
  const box = await p.locator('#tip').boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height - 6, { steps: 6 });
  await p.waitForTimeout(300);
  ok('stays while the pointer is on it', await p.isVisible('#tip'));
  await p.mouse.move(5, 500);
  await p.waitForSelector('#tip', { state: 'hidden' });
  ok('leaves with the pointer', true);
  await p.hover(day('2027-08-17'));
  ok('hover names a holiday', (await tip()).startsWith('Proklamasi Kemerdekaan'));
  await p.keyboard.press('Escape');
  ok('Escape hides it', await p.isHidden('#tip'));
  await p.hover(day('2027-07-05'));
  ok('nothing flashes on an empty date', await p.isHidden('#tip'));
  await p.waitForSelector('#tip', { state: 'visible' });
  const flat = async () => (await tip()).replace(/\n+/g, '|');
  ok(
    'an empty date says which long break an event would make, and how to add it',
    /^Kalau tambah acara di sini\|Libur panjang \d+ hari\|[^|]+\|Tambah acara\s*\|?T$/.test(await flat()),
    await flat(),
  );
  await p.screenshot({ path: out + '/empty-date.png' });
  const drawn = () =>
    p.evaluate(() => ({
      days: [...document.querySelectorAll('#tip .runrow b')].map(b => b.innerText).join(),
      yours: [...document.querySelectorAll('#tip .yours b')].map(b => b.innerText).join(),
      leave: [...document.querySelectorAll('#tip .runrow em')].map(e => e.innerText + ' ' + e.style.gridColumn).join(),
      rows: document.querySelectorAll('#tip .runrow').length,
      hidden: document.querySelector('#tip .run').getAttribute('aria-hidden'),
      fits: tip.scrollWidth <= tip.clientWidth,
    }));
  const july = JSON.stringify(await drawn());
  ok(
    'the break is drawn too: its days, the event and the leave',
    july === JSON.stringify({ days: '3,4,5', yours: '5', leave: 'Cuti 3 / span 1', rows: 1, hidden: 'true', fits: true }),
    july,
  );
  await p.hover(day('2027-03-16'));
  await p.waitForFunction(() => /11 hari/.test(document.querySelector('#tip').innerText));
  const march = await drawn();
  ok(
    'a long one takes two rows',
    march.rows === 2 && march.days === '6,7,8,9,10,11,12,13,14,15,16' && march.leave === 'Cuti 5 / span 1' && march.fits,
    JSON.stringify(march),
  );
  await checkAxe(p, 'axe hover on an empty date');
  await p.hover(day('2027-07-07'));
  await p.waitForFunction(() => /^Tambah acara/.test(document.querySelector('#tip').innerText));
  ok(
    'no break is promised where one leave day is not enough',
    (await p.locator('#tip .run').count()) === 0 && !(await p.locator('#yearbox .may').count()),
  );
  await p.hover(day('2027-07-02'));
  ok('and the hint does not cover the date above', (await p.isVisible('#tip')) && (await tip()).startsWith('Kalau tambah acara'));
  await p.keyboard.press('t');
  ok('T adds to the date under the pointer', (await p.innerText('#notetitle')) === 'Jumat, 2 Juli', await p.innerText('#notetitle'));
  await p.keyboard.press('Escape');
  await p.hover(day('2027-08-17'));
  ok('a holiday has its name and the hint', /Kemerdekaan[^]*Tambah acara\s*T$/.test(await tip()), await tip());
  await p.mouse.move(5, 500);
  await p.waitForSelector('#tip', { state: 'hidden' });
  await p.keyboard.press('t');
  ok('away from the dates T asks for the date', (await p.innerText('#notetitle')) === 'Acara baru', await p.innerText('#notetitle'));
  await p.keyboard.press('Escape');
  await p.evaluate(() => (location.hash = '#2027-07'));
  await p.waitForSelector('#stage ' + day('2027-07-05'));
  await p.hover('#stage ' + day('2027-07-05'));
  await p.waitForSelector('#tip', { state: 'visible' });
  ok('the same in a month', (await tip()).startsWith('Kalau tambah acara'));
  await p.keyboard.press('Escape');
  await p.waitForSelector('#yearbox', { state: 'visible' });
  ok('and one Escape still goes back to the year', true);
  await landed(p);
  await p.hover('#yearbox h2 [data-month="3"]');
  await p.waitForSelector('#tip', { state: 'visible' });
  const [box3, name3] = [await p.locator('#tip').boundingBox(), await p.locator('#yearbox h2 [data-month="3"]').boundingBox()];
  ok(
    'hover on a month counts its events, clear of its name',
    (await tip()) === '2 acara' &&
      box3.y >= 0 &&
      box3.y + box3.height <= name3.y &&
      (await p.getAttribute('#yearbox [data-month="3"]', 'aria-label')).includes('2 acara'),
    (await tip()) + JSON.stringify([box3, name3]),
  );
  await p.hover('#yearbox h2 [data-month="8"]');
  await p.waitForSelector('#tip', { state: 'hidden' });
  ok('nothing for a month without events', true);
  const bad = [];
  for (const d of ['2027-01-01', '2027-02-06', '2027-08-14', '2027-12-26']) {
    await p.locator(day(d)).scrollIntoViewIfNeeded();
    await p.hover(day(d));
    await p.waitForSelector('#tip', { state: 'visible' });
    const b = await p.locator('#tip').boundingBox();
    if (b.x < 0 || b.y < 0 || b.x + b.width > 1440 || b.y + b.height > 900) bad.push(d + JSON.stringify(b));
  }
  ok('stays inside the window', !bad.length, bad.join());
  await p.mouse.move(5, 500);
  await p.waitForSelector('#tip', { state: 'hidden' });
  await p.focus(day('2027-04-16'));
  await p.keyboard.press('ArrowRight');
  ok('keyboard focus shows it in the year', (await tip()).startsWith('Kumpul Keluarga'));
  await p.keyboard.press('Enter');
  ok('Enter opens the date', (await p.locator('#notelist button b').allInnerTexts()).join() === 'Kumpul Keluarga,Arisan');
  await p.keyboard.press('Escape');
  await p.click('#yearbox [data-month="3"]');
  await p.waitForSelector('#month', { state: 'visible' });
  await p.focus('#stage ' + day('2027-04-16'));
  await p.keyboard.press('ArrowRight');
  ok(
    'its month, with the date chosen',
    (await p.innerText('#pvmonth')) === 'April 2027' &&
      (await p.locator('#stage [data-date][tabindex="0"]').count()) === 1 &&
      (await p.evaluate(() => document.activeElement.dataset.date)) === '2027-04-17' &&
      (await p.isHidden('#side')),
  );
  await p.hover('#stage ' + day('2027-04-17'));
  await p.waitForSelector('#page:not([data-flying])');
  ok('hover works in the month', (await tip()).startsWith('Kumpul Keluarga'));
  await p.click('#next');
  ok('another month starts on its first day', (await chosen(p)) === '2027-05-01' && (await p.isHidden('#tip')), await chosen(p));
}

async function today() {
  const p = await mk(1200, 850);
  const q = await mk(1200, 850, {}, '2027-09-09T10:00:00');
  ok('no Today button before 2027', new Date().getFullYear() === 2027 || (await p.isHidden('.today >> nth=0')));
  ok('today is marked in the year', (await q.locator('#yearbox .now').getAttribute('data-date')) === '2027-09-09');
  await checkAxe(q, 'axe today in the year');
  await q.click('.top .today');
  await q.waitForSelector('#month', { state: 'visible' });
  ok('Today opens and chooses it', (await chosen(q)) === '2027-09-09');
  await openMonth(q, 1);
  await q.click('#month .today');
  await q.waitForFunction(() => pvmonth.textContent === 'September 2027');
  ok('Today returns from another month', (await q.locator('#stage [aria-current=date][tabindex="0"]').count()) === 1);
  await checkAxe(q, 'axe today in the month');
}

async function swipe() {
  const p = await mk(375, 812, { hasTouch: true, isMobile: true });
  await openMonth(p, 4);
  const cdp = await p.context().newCDPSession(p);
  const drag = async (x1, y1, x2, y2) => {
    const at = (x, y) => ({ touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', ...at(x1, y1) });
    for (let i = 1; i <= 6; i++)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', ...at(x1 + ((x2 - x1) * i) / 6, y1 + ((y2 - y1) * i) / 6) });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(150);
    return p.innerText('#pvmonth');
  };
  const got = [
    await drag(300, 350, 120, 345),
    await drag(80, 350, 260, 355),
    await drag(200, 420, 190, 300),
    await drag(10, 350, 200, 350),
  ];
  ok(
    'swipe left and right changes month; scrolling and the edge do not',
    got.join() === 'Juni 2027,Mei 2027,Mei 2027,Mei 2027',
    got.join(),
  );
  await p.evaluate(() => scrollTo(0, 0));
  await p.tap('#stage td:has([data-date="2027-05-20"])');
  await p.waitForTimeout(250);
  await p.tap('#cancelnote');
  ok('a tap shows no hover', (await p.isHidden('#tip')) && (await chosen(p)) === '2027-05-20');
}
await Promise.all([hover(), promised(), today(), swipe()].map(q => q.catch(e => ok('suite finished', false, e.message.slice(0, 600)))));
// what a date holds never covers the name of its month or the photo button
{
  const c = await (await browser.newContext({ viewport: { width: 1200, height: 850 } })).newPage();
  await c.goto(url);
  const covered = [];
  for (const [m, d] of [
    [0, '2027-01-01'],
    [2, '2027-03-08'],
    [4, '2027-05-01'],
    [5, '2027-06-01'],
    [7, '2027-08-17'],
  ]) {
    await c.hover(`[data-date="${d}"]`);
    await c.waitForSelector('#tip', { state: 'visible' });
    const hit = await c.evaluate(m => {
      const t = tip.getBoundingClientRect(),
        h = document.querySelector(`[data-month="${m}"]`).closest('h2').getBoundingClientRect();
      return t.left < h.right && t.right > h.left && t.top < h.bottom && t.bottom > h.top;
    }, m);
    if (hit) covered.push(d);
  }
  ok('the hover box leaves the month name and its photo button free', !covered.length, covered.join());
}
await finish();
