/* Moving photos directly on the calendar: mouse, touch, collage, saving, page scroll. */
import { browser, url, errs, ok, checkAxe, openMonth, addPhotos, finish } from './helpers.mjs';

const mk = async options => {
  const p = await (await browser.newContext(options)).newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await openMonth(p, 0);
  return p;
};
const make = (p, w, h) =>
  p.evaluate(
    ([w, h]) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      for (let i = 0; i < 10; i++) {
        g.fillStyle = `hsl(${i * 36} 60% 50%)`;
        g.fillRect((i * w) / 10, 0, w / 10, h / 2);
        g.fillRect(0, h / 2 + (i * h) / 20, w, h / 20);
      }
      return c.toDataURL('image/jpeg').split(',')[1];
    },
    [w, h],
  );
const add = async (p, sizes, total = sizes.length) => {
  const files = [];
  for (const [w, h] of sizes) files.push({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(await make(p, w, h), 'base64') });
  await addPhotos(p, files);
  await p.waitForFunction(n => document.querySelectorAll('#stage .photos img').length === n, total);
};
const img = (p, i = 0) => p.locator('#stage .photos img').nth(i);
const pos = async (p, i = 0) => (await img(p, i).evaluate(e => e.style.objectPosition)).split(' ').map(parseFloat);
const centre = async (p, i = 0) => {
  const b = await img(p, i).boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2, b];
};

// mouse
const p = await mk({ viewport: { width: 1280, height: 860 } });
const guide = p => p.evaluate(() => document.querySelector('.coach')?.innerText.trim() ?? null);
ok('no guide without photos', (await guide(p)) === null);
await add(p, [[1500, 2400]]);
await p.waitForSelector('.coach');
ok(
  'first photo: the guide is on the photo itself',
  (await guide(p)) === 'Geser foto untuk mengatur posisinya' && (await p.locator('.shot .coach').count()) === 1,
);
ok(
  'and the photo slides by itself for less than five seconds',
  await p.evaluate(() => {
    const t = document
      .querySelector('#stage .photos img')
      .getAnimations()
      .map(a => a.effect.getComputedTiming().endTime);
    return t.length === 1 && t[0] < 5000;
  }),
);
await checkAxe(p, 'axe guide');
const drag = async (dx, dy, i = 0) => {
  const [x, y] = await centre(p, i);
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + dx, y + dy, { steps: 6 });
  await p.mouse.up();
};
const [, , box] = await centre(p);
await drag(30, 40);
ok('moving the photo ends the guide', (await guide(p)) === null);
const spare = (box.width * 2400) / 1500 - box.height;
ok('photo follows the pointer', Math.abs((await pos(p))[1] - (50 - (40 / spare) * 100)) < 0.6 && (await pos(p))[0] === 50, await pos(p));
for (let i = 0; i < 8; i++) await drag(0, -200);
ok('stops at the edge', (await pos(p))[1] === 100);
await drag(0, 2);
ok('a click does not move it', (await pos(p))[1] === 100);
await p.focus('#stage .photos img');
await p.keyboard.press('ArrowLeft');
await p.keyboard.press('ArrowUp');
ok('every arrow key moves it along the cropped side, as on any slider', (await pos(p)).join() === '50,96', await pos(p));
await p.waitForTimeout(200);
await p.reload();
await p.waitForSelector('#stage .photos img');
ok('kept after refresh', (await pos(p))[1] === 96);
await add(p, [[1500, 2400]], 2);
const axis = await img(p, 1).getAttribute('data-move');
const first = await pos(p, 0);
await drag(axis === 'x' ? 25 : 0, axis === 'y' ? 25 : 0, 1);
ok('collage: only the dragged photo moves', (await pos(p, 0)).join() === first.join() && (await pos(p, 1)).join() !== '50,50');
ok('a second photo, also after a refresh: no guide', (await guide(p)) === null);
await checkAxe(p, 'axe');

// touch: a swipe scrolls the page, a tap first allows moving
const t = await mk({ viewport: { width: 375, height: 640 }, hasTouch: true, isMobile: true });
await add(t, [[1500, 2400]]);
await t.waitForSelector('.coach');
ok('guide for touch: tap first', (await guide(t)) === 'Ketuk foto, lalu geser');
const cdp = await t.context().newCDPSession(t);
const swipe = async dy => {
  const [x, y] = await centre(t);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + (dy * i) / 8 }] });
    await t.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await t.waitForTimeout(300);
};
const scrolled = () => t.evaluate(() => Math.round(scrollY));
await t.evaluate(() => scrollTo(0, 0));
await swipe(-120);
ok('swipe scrolls, photo stays', (await scrolled()) > 50 && (await pos(t))[1] === 50, `${await scrolled()} ${await pos(t)}`);
await t.evaluate(() => scrollTo(0, 0));
await img(t).tap();
ok('tap marks the photo', (await img(t).getAttribute('data-held')) !== null);
ok('and the guide says what is next', (await guide(t)) === 'Sekarang geser fotonya');
// the first swipe can leave a pixel of momentum behind, so compare with where the page is now
const rest = await scrolled();
await swipe(-40);
ok(
  'after a tap the photo moves, page stays',
  (await scrolled()) === rest && (await pos(t))[1] > 55,
  `${rest} ${await scrolled()} ${await pos(t)}`,
);
ok('then the guide is gone', (await guide(t)) === null);
await t.locator('#stage thead').tap();
ok('tap elsewhere ends it', (await img(t).getAttribute('data-held')) === null);

// reduced motion: the guide without movement, and leaving the month ends it for good
const q = await mk({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' });
await add(q, [[1500, 2400]]);
await q.waitForSelector('.coach');
ok('reduced motion: the photo stays still', !(await q.evaluate(() => document.querySelector('#stage .photos img').getAnimations().length)));
await openMonth(q, 1);
await add(q, [[1500, 2400]]);
ok('only once, also in another month', (await guide(q)) === null);
await finish();
