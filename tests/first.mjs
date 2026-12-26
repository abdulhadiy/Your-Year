/* The first visit: a guide of three steps that tick themselves off. */
import { browser, url, errs, ok, checkAxe, finish, setLang, out } from './helpers.mjs';

const mk = async (width, height, seed) => {
  const c = await browser.newContext({ viewport: { width, height } });
  if (seed) await c.addInitScript(s => (localStorage['moment-design'] ??= JSON.stringify(s)), seed);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  return p;
};
const above = p =>
  p.evaluate(
    () => document.querySelector('#guide').getBoundingClientRect().bottom < document.querySelector('#yearbox').getBoundingClientRect().top,
  );

for (const [w, h] of [
  [1280, 720],
  [900, 720],
  [375, 812],
  [320, 700],
]) {
  const p = await mk(w, h);
  const r = await p.evaluate(() => {
    const add = document.querySelector('#add').getBoundingClientRect();
    return {
      seen: add.top >= 0 && add.bottom <= innerHeight,
      wide: document.documentElement.scrollWidth <= innerWidth,
      small: [...document.querySelectorAll('#guide button')].filter(
        b => b.checkVisibility() && (b.offsetHeight < 44 || b.scrollWidth > b.clientWidth),
      ).length,
    };
  });
  ok(`${w}px: guide and first step without scrolling`, r.seen && r.wide && !r.small && (await p.isHidden('#nodates')), JSON.stringify(r));
  ok(`${w}px: before the calendar only on a small screen`, (await above(p)) === w < 1100);
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${w}.png` });
  await checkAxe(p, `axe first visit ${w}px`);
}

const press = (p, text) => p.click(`#sharebody button:text-is("${text}")`);
const go = p => p.click('#sharebody [type=submit]');
const logIn = async (p, mail = 'rani@contoh.id', name = 'Rani') => {
  await p.fill('#mail', mail);
  await go(p);
  await p.fill('#code', await p.innerText('.proto b'));
  await go(p);
  if (name) {
    await p.fill('#myname', name);
    await go(p);
  }
};

/* What the guide says: the step, its title, and how many parts of the bar are filled. */
const steps = p =>
  p.evaluate(() =>
    [
      document.querySelector('#guidecount').textContent,
      document.querySelector('#guidehead').textContent,
      document.querySelectorAll('.guidebar .done').length,
    ].join(' | '),
  );
const said = async (p, name, want) => {
  const now = await steps(p);
  ok(name, now === want, now);
};
const addPhoto = async p => {
  const photo = p.waitForEvent('filechooser');
  await p.click('#firstphoto');
  const picture = await p.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 600, height: 400 });
    c.getContext('2d').fillRect(0, 0, 600, 400);
    return c.toDataURL('image/jpeg').split(',')[1];
  });
  await (await photo).setFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(picture, 'base64') }]);
  await p.waitForSelector('#yearbox .minis');
};

for (const [w, h] of [
  [375, 812],
  [1280, 720],
]) {
  const p = await mk(w, h);
  await setLang(p, 'en');
  await p.waitForTimeout(400);
  await said(p, `${w}px: starts at the first step`, 'Step 1 of 3 | Mark an important date | 0');
  ok(
    `${w}px: one step at a time, without examples`,
    (await p.locator('#guidestep button:visible').count()) === 0 && !/example/i.test(await p.innerText('main')),
  );
  await p.click('#add');
  await p.fill('#ename', 'Lunch');
  await p.click('#savenote');
  await p.waitForSelector('#datelist li');
  const focus = await p.evaluate(() => document.activeElement !== document.body && !!document.activeElement.getClientRects().length);
  await said(p, `${w}px: an event leads to the photo`, 'Step 2 of 3 | Add photo | 1');
  ok(`${w}px: the list is there`, focus && (await p.isVisible('#side')));
  await p.waitForTimeout(900);
  ok(`${w}px: the next step is in sight where the first was`, (await p.evaluate(() => scrollY === 0)) && (await above(p)) === w < 1100);
  await p.screenshot({ path: `${out}/${w}-photo.png` });
  await checkAxe(p, `axe second step ${w}px`);
  await p.reload();
  await said(p, `${w}px: and after a reload`, 'Step 2 of 3 | Add photo | 1');
  await addPhoto(p);
  await said(p, `${w}px: a photo leads to Export or Share`, 'Step 3 of 3 | Export or Share | 2');
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/${w}-third.png` });
  await checkAxe(p, `axe third step ${w}px`);
  await p.click('#firstexport');
  ok(`${w}px: Export starts from the guide`, await p.isVisible('dialog[open]'));
  await p.keyboard.press('Escape');
  await p.click('#firstshare');
  await logIn(p);
  await p.click('[data-step=look]');
  await press(p, 'Link for anyone');
  await press(p, 'Create link');
  await p.waitForSelector('#sharelink');
  await p.keyboard.press('Escape');
  await p.waitForSelector('#guide', { state: 'hidden' });
  ok(`${w}px: a link finishes it`, await p.isVisible('#datelist li'));
  await p.reload();
  ok(`${w}px: and it stays away`, await p.isHidden('#guide'));
}

/* Steps can be skipped, and a photo may come first. */
const s = await mk(1280, 720);
await s.evaluate(() => localStorage.setItem('moment-design', JSON.stringify({ events: [{ name: 'Lama', date: '2027-03-04' }] })));
await s.reload();
await said(s, 'an event from elsewhere counts', 'Langkah 2 dari 3 | Tambah foto | 1');
await s.click('#guideskip');
await said(s, 'the photo can be skipped', 'Langkah 3 dari 3 | Export atau Share | 2');
ok('focus goes to the next step', await s.evaluate(() => document.activeElement.id === 'firstexport'));
await s.click('#guideskip');
ok('and so can the last step', (await s.isHidden('#guide')) && (await s.evaluate(() => document.activeElement.id === 'add')));

const x = await mk(375, 812);
await x.click('#guideno');
ok('the guide can be hidden', (await x.isHidden('#guide')) && (await x.isVisible('#nodates')));
ok('focus goes on', await x.evaluate(() => document.activeElement.id === 'add'));
await x.reload();
ok('and stays hidden', (await x.isHidden('#guide')) && (await x.isVisible('#nodates')));

const q = await mk(1280, 720, { events: [{ name: 'Lama', date: '2027-03-04' }] });
ok('no guide for whoever already has events', await q.isHidden('#guide'));
await finish();
