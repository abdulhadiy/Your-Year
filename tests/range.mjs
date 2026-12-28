/* One event on several dates: dragged with the mouse, chosen with the keyboard, changed in its sheet, and whole wherever it goes. */
import { browser, url, errs, ok, checkAxe, finish, crowd } from './helpers.mjs';

const mk = async (events = [], options = {}) => {
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  await c.addInitScript(events => {
    localStorage['moment-design'] ??= JSON.stringify({ events });
    localStorage['moment-seen'] ??= '{"begin":true}';
  }, events);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await p.waitForSelector('html:not([data-loading]) [data-month]');
  return p;
};
const at = async (p, d) => {
  let r = null;
  while (!(r = await p.locator(`[data-date="${d}"]`).boundingBox())) await p.waitForTimeout(20);
  return [r.x + r.width / 2, r.y + r.height / 2];
};
const drag = async (p, a, b, button = 'left') => {
  const from = await at(p, a),
    to = await at(p, b);
  await p.mouse.move(...from);
  await p.mouse.down({ button });
  await p.mouse.move(...to, { steps: 8 });
};
const drop = async (p, a, b) => {
  const mid = async d => {
    const r = await p.locator(`[data-pick="${d}"]`).boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  await p.mouse.move(...(await mid(a)));
  await p.mouse.down();
  await p.mouse.move(...(await mid(b)), { steps: 6 });
};
const events = p => p.evaluate(() => JSON.parse(localStorage['moment-design']).events);
const picked = p =>
  p.evaluate(() =>
    [...document.querySelectorAll('.picked')].map(c => (c.dataset.date ? c : c.querySelector('[data-date]')).dataset.date.slice(5)).join(),
  );
const isOpen = p => p.evaluate(() => document.querySelector('#note').open);
const title = p => p.innerText('#notetitle');
const save = async (p, name) => {
  await p.fill('#ename', name);
  await p.click('#savenote');
  await p.waitForSelector('#note', { state: 'hidden' });
};

{
  const p = await mk();
  await drag(p, '2027-01-19', '2027-01-22');
  ok('the dates passed over are marked while dragging', (await picked(p)) === '01-19,01-20,01-21,01-22', await picked(p));
  ok('no hint and no sheet while dragging', !(await isOpen(p)) && (await p.isHidden('#tip')));
  await p.mouse.up();
  ok('letting go opens the sheet for those dates', (await isOpen(p)) && (await title(p)) === '19-22 Januari', await title(p));
  ok('the name can be typed at once', await p.evaluate(() => document.activeElement.id === 'ename'));
  ok('the dates stay marked behind the sheet', (await picked(p)) === '01-19,01-20,01-21,01-22');
  await checkAxe(p, 'range sheet');
  await save(p, 'Liburan');
  ok(
    'one event is kept',
    JSON.stringify(await events(p)) === '[{"name":"Liburan","date":"2027-01-19","to":"2027-01-22"}]',
    await events(p),
  );
  ok('it is said with its dates', /19-22 Januari ditandai: Liburan/.test(await p.innerText('#toast')));
  ok('nothing stays chosen', (await picked(p)) === '');
  ok(
    'circles on the first and the last date, a bar between them',
    (await p.locator('.days .own').count()) === 2 && (await p.locator('.days :is(.joinl,.joinr)').count()) === 4,
  );
  ok('no leave is suggested inside it', !(await p.locator('[data-date="2027-01-22"].off').count()));
  await p.reload();
  ok('it is there after a reload', (await p.locator('.days :is(.joinl,.joinr)').count()) === 4);
  ok(
    'the list says until when',
    /19\s*Januari\s*Liburan\s*sampai 22/.test((await p.innerText('#datelist li')).replace(/\n/g, ' ')),
    await p.innerText('#datelist li'),
  );
  await p.hover('[data-date="2027-01-20"]');
  await p.waitForSelector('#tip:not([hidden])');
  ok('the hint has the dates', /Liburan\s+19-22 Januari/.test(await p.innerText('#tip')), await p.innerText('#tip'));

  await drag(p, '2027-03-02', '2027-02-25');
  await p.mouse.up();
  ok('backwards and into another month', (await title(p)) === '25 Februari - 2 Maret', await title(p));
  await p.keyboard.press('Escape');
  await p.waitForSelector('#note', { state: 'hidden' });
  ok('closing the sheet keeps nothing', (await events(p)).length === 1 && (await picked(p)) === '');

  await drag(p, '2027-06-08', '2027-06-10');
  await p.keyboard.press('Escape');
  await p.mouse.up();
  await p.waitForTimeout(100);
  ok('Escape lets go of the dates', !(await isOpen(p)) && (await picked(p)) === '');
  await drag(p, '2027-06-08', '2027-06-10');
  await p.mouse.move(...(await at(p, '2027-06-08')), { steps: 4 });
  await p.mouse.up();
  ok('back on the first date it is a click', (await title(p)) === 'Selasa, 8 Juni', await title(p));
  await p.keyboard.press('Escape');
  await drag(p, '2027-06-08', '2027-06-10', 'right');
  ok('only with the main button', (await picked(p)) === '');
  await p.mouse.up({ button: 'right' });

  /* The sheet of the event itself. */
  await p.click('#datelist button');
  const value = () => p.innerText('#datevalue');
  ok('one row has all dates', (await value()) === '19-22 Jan 2027' && (await p.locator('#datefield').count()) === 1, await value());
  await p.click('#edate');
  const marked = () => p.locator('#pickdays [aria-pressed=true]').count();
  ok('the small calendar shows them', (await marked()) === 4);
  await checkAxe(p, 'range picker');
  await drop(p, '2027-01-25', '2027-01-20');
  ok('dragging there chooses too, while it is dragged', (await value()) === '20-25 Jan 2027' && (await marked()) === 6, await value());
  await p.keyboard.press('Escape');
  await p.mouse.up();
  ok('Escape lets go and leaves the sheet open', (await isOpen(p)) && (await value()) === '19-22 Jan 2027', await value());
  await drop(p, '2027-01-20', '2027-01-26');
  await p.mouse.up();
  await p.click('#savenote');
  await p.waitForSelector('#note', { state: 'hidden' });
  ok(
    'the new dates are kept',
    JSON.stringify(await events(p)) === '[{"name":"Liburan","date":"2027-01-20","to":"2027-01-26"}]',
    await events(p),
  );
  await p.click('#datelist button');
  await p.click('#edate');
  await p.click('[data-pick="2027-01-20"]');
  ok('a click is one date', (await value()) === '20 Jan 2027' && (await marked()) === 1, await value());
  /* On into the next month. */
  await drop(p, '2027-01-28', '2027-01-29');
  const arrow = await p.locator('#picknext').boundingBox();
  await p.mouse.move(arrow.x + 20, arrow.y + 20, { steps: 3 });
  await p.waitForSelector('[data-pick="2027-02-02"]');
  const next = await p.locator('[data-pick="2027-02-02"]').boundingBox();
  await p.mouse.move(next.x + 20, next.y + 20, { steps: 3 });
  await p.mouse.up();
  ok('held over the arrow it goes on into the next month', (await value()) === '28 Jan - 2 Feb 2027', await value());
  await p.click('[data-pick="2027-02-10"]');
  await p.click('[data-pick="2027-02-08"]', { modifiers: ['Shift'] });
  ok('Shift and a click choose up to there', (await value()) === '8-10 Feb 2027', await value());
  await p.click('[data-pick="2027-02-10"]');
  for (let k = 0; k < 2; k++) await p.keyboard.press('Shift+ArrowRight');
  ok('and so do Shift and the arrow keys', (await value()) === '10-12 Feb 2027', await value());
  await p.click('#pickprev');
  await p.click('[data-pick="2027-01-20"]');
  await p.click('#savenote');
  await p.waitForSelector('#note', { state: 'hidden' });
  ok('and it can be one date again', JSON.stringify(await events(p)) === '[{"name":"Liburan","date":"2027-01-20"}]', await events(p));
}

{
  const p = await mk([{ name: 'Umrah', date: '2027-01-28', to: '2027-02-03' }]);
  await p.click('#yearbox [data-month="1"]');
  await p.waitForSelector('#stage [data-date="2027-02-09"]');
  await p.waitForTimeout(700);
  ok(
    'it goes on in the next month',
    (await p.locator('#stage .joinl').count()) === 3 &&
      (await p.locator('#stage .own').count()) === 1 &&
      (await p.locator('#stage .ev').allInnerTexts()).join() === 'Umrah',
  );
  await drag(p, '2027-02-09', '2027-02-17');
  ok('a month can be dragged over too', (await picked(p)).split(',').length === 9, await picked(p));
  await p.mouse.up();
  ok('and opens the same sheet', (await title(p)) === '9-17 Februari');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#note', { state: 'hidden' });

  /* Without a mouse. */
  await p.focus('#stage [data-date="2027-02-26"]');
  for (let i = 0; i < 4; i++) await p.keyboard.press('Shift+ArrowRight');
  ok('Shift and the arrow keys choose, into the next month', (await picked(p)) === '03-01,03-02', await picked(p));
  ok(
    'and it is said',
    (await p.waitForTimeout(80), await p.textContent('#live')) === '26 Februari - 2 Maret',
    await p.textContent('#live'),
  );
  await p.keyboard.press('Enter');
  ok('Enter opens the sheet', (await title(p)) === '26 Februari - 2 Maret', await title(p));
  await p.keyboard.press('Escape');
  await p.waitForSelector('#note', { state: 'hidden' });
  await p.focus('#stage [data-date="2027-03-10"]').catch(() => {});
}

{
  /* An event that is no real range is an event of one date. */
  const p = await mk([
    { name: 'A', date: '2027-05-04', to: '2027-05-01' },
    { name: 'B', date: '2027-05-05', to: 'x' },
  ]);
  ok('a wrong last date is left out', !/"to"/.test(JSON.stringify(await events(p))));
}

{
  const p = await mk([], { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  await p.tap('#add');
  ok('a phone has one row for the dates', await p.isVisible('#edate'));
  ok('nothing is wider than the phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
/* An event of one date inside a longer one keeps its circle, and every number can be read. */
for (const mode of ['light', 'dark']) {
  const p = await mk([
    { name: 'Umrah', date: '2027-02-10', to: '2027-02-20' },
    { name: 'Rapat', date: '2027-02-16' },
  ]);
  await p.evaluate(mode => (localStorage['moment-mode'] = JSON.stringify({ mode })), mode);
  await p.reload();
  const low = () =>
    p.evaluate(() => {
      const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true }),
        light = color => {
          c.fillStyle = color;
          c.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...c.getImageData(0, 0, 1, 1).data].map(v =>
            (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
          );
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
      return [...document.querySelectorAll('.joinl,.joinr,.pickl,.pickr')].flatMap(e => {
        const n = e.querySelector('.num'),
          own = getComputedStyle(n).backgroundColor,
          a = light(getComputedStyle(n).color),
          b = light(own === 'rgba(0, 0, 0, 0)' ? getComputedStyle(e, '::before').backgroundColor : own),
          ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        return ratio < 4.5 ? [n.textContent + ' ' + ratio.toFixed(1)] : [];
      });
    });
  await p.waitForSelector('html:not([data-loading]) .joinl');
  ok(mode + ': the short event keeps its circle', await p.locator('[data-date="2027-02-16"].own').count());
  ok(mode + ': every number on the bar can be read', !(await low()).length, await low());
  await drag(p, '2027-02-09', '2027-02-18');
  ok(mode + ': also while dragging over it', !(await low()).length, await low());
  await p.mouse.up();
}

/* Friends: who edits adds the same way, who only looks does not. */
{
  const EDIT = 'e'.repeat(22),
    LOOK = 'l'.repeat(22),
    m = (id, email, name, token) => ({ id, email, name, token, until: Date.now() + 6048e5, joined: 1 });
  const { w, open } = await crowd({
    accounts: {
      'rani@contoh.id': {
        name: 'Rani',
        events: [{ name: 'Mudik', date: '2027-03-15', to: '2027-03-19' }],
        team: [m('d', 'dimas@contoh.id', 'Dimas', EDIT)],
        viewers: [m('s', 'sari@contoh.id', 'Sari', LOOK)],
      },
      'dimas@contoh.id': { name: 'Dimas' },
      'sari@contoh.id': { name: 'Sari' },
    },
    owner: 'rani@contoh.id',
    people: { ['#bareng=' + EDIT]: 'dimas@contoh.id', ['#lihat=' + LOOK]: 'sari@contoh.id' },
    seeds: { 'moment-lang': { lang: 'id' }, 'moment-seen': { begin: true, move: true } },
    errs,
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const mine = async () => (await w.accounts())['rani@contoh.id'].events;
  const d = await open('#bareng=' + EDIT);
  await d.waitForSelector('[data-date="2027-03-17"].joinl');
  await drag(d, '2027-06-08', '2027-06-10');
  await d.mouse.up();
  await save(d, 'Kemah');
  ok(
    'a friend adds several dates as one event',
    (await mine()).some(e => e.name === 'Kemah' && e.to === '2027-06-10' && e.from === 'Dimas'),
    await mine(),
  );
  await d.click('[data-date="2027-03-17"]');
  await d.click('#notelist button');
  await d.click('#edate');
  await drop(d, '2027-03-15', '2027-03-20');
  await d.mouse.up();
  await d.click('#savenote');
  await d.waitForSelector('#note', { state: 'hidden' });
  ok(
    'and changes the last date',
    (await mine()).some(e => e.name === 'Mudik' && e.to === '2027-03-20'),
    await mine(),
  );
  const s = await open('#lihat=' + LOOK);
  await s.waitForSelector('[data-date="2027-03-17"].joinl');
  await drag(s, '2027-06-15', '2027-06-17');
  ok('who only looks chooses no dates', (await picked(s)) === '');
  await s.mouse.up();
  await s.click('[data-date="2027-03-18"]');
  ok(
    'but reads the event on each of its dates',
    /Mudik/.test(await s.innerText('#sharebody')) && /15-20 Maret/.test(await s.innerText('#sharebody')),
  );
}
await finish();
