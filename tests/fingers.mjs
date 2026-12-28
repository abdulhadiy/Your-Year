import { browser, url, errs, ok, checkAxe, finish } from './helpers.mjs';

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
  while (!(r = await p.locator(`[data-date="${d}"],[data-pick="${d}"]`).last().boundingBox())) await p.waitForTimeout(20);
  return [r.x + r.width / 2, r.y + r.height / 2];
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

/* The sheet says that it has closed a moment after it is gone. */
const free = p =>
  p
    .waitForFunction(() => !document.querySelector('.picked'), null, { timeout: 1000 })
    .then(() => true)
    .catch(() => false);

/* With a finger: hold a date, drag to another one, let go. Moving at once still scrolls and still changes the month. */
{
  const phone = async (events = [], more = {}) => {
    const p = await mk(events, { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, ...more }),
      cdp = await p.context().newCDPSession(p),
      send = (type, ...points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    p.send = send;
    p.slide = async (a, b, hold = 520) => {
      const from = await at(p, a),
        to = await at(p, b);
      await send('touchStart', from);
      await p.waitForTimeout(hold);
      for (let i = 1; i <= 8; i++) await send('touchMove', [from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8]);
    };
    p.up = async () => {
      await send('touchEnd');
      await p.waitForTimeout(350);
    };
    return p;
  };
  const month = async p => {
    await p.tap('[data-month="0"]');
    await p.waitForSelector('#stage [data-date="2027-01-19"]');
    await p.waitForTimeout(700);
  };
  const p = await phone();
  await month(p);
  await p.slide('2027-01-19', '2027-01-22');
  ok('a held date is dragged with a finger', (await picked(p)) === '01-19,01-20,01-21,01-22', await picked(p));
  await p.up();
  ok('letting go opens the sheet on a phone', (await isOpen(p)) && (await title(p)) === '19-22 Januari', await title(p));
  ok('its dates can still be changed', (await p.innerText('#edate')) === '19-22 Jan 2027');
  await p.tap('#edate');
  await p.slide('2027-01-19', '2027-01-23');
  await p.up();
  ok('the same way, and the title follows', (await title(p)) === '19-23 Januari', await title(p));
  ok('and so do the dates behind it', (await picked(p)) === '01-19,01-20,01-21,01-22,01-23', await picked(p));
  await checkAxe(p, 'range sheet on a phone');
  await save(p, 'Liburan');
  ok(
    'one event is kept from a phone',
    JSON.stringify(await events(p)) === '[{"name":"Liburan","date":"2027-01-19","to":"2027-01-23"}]',
    await events(p),
  );
  ok('nothing stays chosen on a phone', await free(p));

  await p.slide('2027-01-28', '2027-01-12');
  const scrolled = await p.evaluate(() => scrollY);
  await p.up();
  ok('backwards and over weeks', (await title(p)) === '12-28 Januari', await title(p));
  ok('the page did not scroll', scrolled === 0, scrolled);
  await p.tap('#cancelnote');
  await p.waitForSelector('#note', { state: 'hidden' });
  ok('closing lets go of the dates', await free(p));

  await p.slide('2027-01-13', '2027-01-13');
  await p.up();
  ok('held without moving opens that date', (await title(p)) === 'Rabu, 13 Januari', await title(p));
  await p.tap('#cancelnote');
  await p.waitForSelector('#note', { state: 'hidden' });

  await p.tap('[data-date="2027-01-14"]');
  ok('a tap opens the date with its row', (await title(p)) === 'Kamis, 14 Januari' && (await p.innerText('#edate')) === '14 Jan 2027');
  await p.tap('#edate');
  await p.slide('2027-01-14', '2027-01-20', 0);
  await p.up();
  ok('without holding nothing is chosen', (await isOpen(p)) && (await title(p)) === 'Kamis, 14 Januari', await title(p));
  await p.slide('2027-01-14', '2027-01-20');
  await p.up();
  ok('the tapped date becomes several', (await title(p)) === '14-20 Januari', await title(p));
  ok('what is on those dates is shown', /Liburan/.test(await p.innerText('#noteday')));
  await save(p, 'Kursus');
  ok(
    'and is kept as one event',
    (await events(p)).some(e => e.name === 'Kursus' && e.date === '2027-01-14' && e.to === '2027-01-20'),
  );

  /* A second finger lets go of everything. */
  await p.slide('2027-01-26', '2027-01-28');
  await p.send('touchStart', await at(p, '2027-01-28'), await at(p, '2027-01-05'));
  ok('a second finger cancels', (await picked(p)) === '', await picked(p));
  await p.up();
  ok('and nothing opens', !(await isOpen(p)));

  /* No hold: the month changes as before. */
  await p.slide('2027-01-22', '2027-01-18', 0);
  await p.up();
  ok(
    'a quick swipe still changes the month',
    /Februari/.test(await p.innerText('#stage, h1, .viewhead')) || (await p.isVisible('[data-date="2027-02-10"]')),
  );
  ok('and chooses nothing', !(await isOpen(p)) && (await picked(p)) === '');

  /* On a short phone the page still scrolls over the dates. */
  const s = await phone([], { viewport: { width: 390, height: 600 } });
  await month(s);
  const [x, y] = [195, 500];
  await s.send('touchStart', [x, y]);
  for (let i = 1; i <= 10; i++) await s.send('touchMove', [x, y - i * 15]);
  await s.waitForTimeout(500);
  ok('moving at once scrolls the page', (await s.evaluate(() => scrollY)) > 60, await s.evaluate(() => scrollY));
  ok('and holds no date', (await picked(s)) === '');
  await s.up();

  /* A tablet shows the dates of the whole year. */
  const t = await phone([], { viewport: { width: 1024, height: 768 } });
  if (await t.locator('#yearbox [data-date="2027-01-12"]').count()) {
    await t.slide('2027-01-12', '2027-01-15');
    await t.up();
    ok('a tablet does it in the year', (await title(t)) === '12-15 Januari', await title(t));
  }
}

await finish();
