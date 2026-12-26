/* The logo refreshes the page: light over the logo, a skeleton for the rest, and the dates and photos read again. */
import { browser, url, errs, ok, openMonth, addPhotos, checkAxe, finish, addFour } from './helpers.mjs';

const mk = async (options = {}) => {
  const c = await browser.newContext({ viewport: { width: 1200, height: 850 }, ...options });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  return p;
};
const done = p => p.waitForFunction(() => !('loading' in document.documentElement.dataset) && !document.querySelector('#content').inert);
const p = await mk();
await openMonth(p, 1);
const picture = await p.evaluate(() => {
  const c = Object.assign(document.createElement('canvas'), { width: 800, height: 600 });
  c.getContext('2d').fillRect(0, 0, 800, 600);
  return c.toDataURL('image/jpeg').split(',')[1];
});
await addPhotos(p, [{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(picture, 'base64') }]);
await p.waitForFunction(() => document.querySelectorAll('#stage .photos img').length === 1);
await p.waitForTimeout(300);
const size = () => p.evaluate(() => JSON.stringify(document.querySelector('#stage').getBoundingClientRect()));
const before = await size();
/* Another tab adds an event. */
await p.evaluate(
  () => (localStorage['moment-design'] = JSON.stringify({ month: 1, events: [{ name: 'Dari tab lain', date: '2027-02-20' }] })),
);
await p.click('#home');
const during = await p.evaluate(() => ({
  shine: getComputedStyle(document.querySelector('.shine')).animationName,
  text: getComputedStyle(document.querySelector('#stage .num')).color,
  inert: document.querySelector('#content').inert && document.querySelector('.tools').inert && document.querySelector('#search').inert,
  focus: document.activeElement.id,
}));
ok('light passes over the logo', during.shine === 'shine');
ok('the rest is a skeleton that cannot be pressed', during.text === 'rgba(0, 0, 0, 0)' && during.inert, JSON.stringify(during));
const tiles = await p.evaluate(() =>
  [...document.querySelectorAll('#stage tbody td')].map(e => {
    const s = getComputedStyle(e, '::before');
    return [parseFloat(s.width) > 20, parseFloat(s.height) > 20, s.backgroundColor, s.top].join();
  }),
);
ok(
  'the month is a full grid of equal tiles',
  tiles.length % 7 === 0 && new Set(tiles).size === 1 && tiles[0].startsWith('true,true'),
  tiles[0],
);
ok('nothing changes its place', (await size()) === before);
await p.keyboard.press('t');
ok('no shortcuts meanwhile', !(await p.isVisible('#note')));
await done(p);
ok(
  'the same month, with what the other tab added',
  (await p.innerText('#stage')).includes('Dari tab lain') && (await p.innerText('#pvmonth')) === 'Februari 2027',
);
ok('photos are there again', (await p.locator('#stage .photos img').count()) === 1);
ok('focus stays on the logo', (await p.evaluate(() => document.activeElement.id)) === 'home');
await p.waitForTimeout(350);
await checkAxe(p, 'axe after a refresh');
await p.evaluate(() => document.querySelector('#home').click());
await p.evaluate(() => document.querySelector('#home').click());
await done(p);
ok('pressed twice, refreshed once', (await p.locator('#stage .photos img').count()) === 1);

/* Without storage the dates are only in memory, and a refresh keeps them. */
const q = await mk();
await q.evaluate(
  () =>
    (Storage.prototype.setItem = () => {
      throw new Error('blocked');
    }),
);
await addFour(q);
await q.click('#home');
await done(q);
ok('blocked storage: nothing is lost', (await q.locator('#datelist button').count()) === 4);

const r = await mk({ reducedMotion: 'reduce' });
await r.click('#home');
ok('reduced motion: nothing moves', (await r.evaluate(() => document.getAnimations().filter(a => a.animationName).length)) === 0);
await done(r);
await finish();
