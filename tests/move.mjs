/* From the year into a month and back: the card and the name start where they were in the other view, the rest fades. */
import { browser, url, errs, ok, openMonth, landed, finish } from './helpers.mjs';

const events = [{ name: 'Hari Jadi', date: '2027-02-14' }];
const mk = async (width, height, options = {}) => {
  const c = await browser.newContext({ viewport: { width, height }, ...options });
  await c.addInitScript(s => (localStorage['moment-design'] ??= JSON.stringify(s)), { events, month: 1 });
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  return p;
};
/* Where the name of February and the card are, as drawn right now. */
const spots = p =>
  p.evaluate(() => {
    const month = document.querySelector('#page').dataset.view === 'month',
      name = month ? document.querySelector('#pvname') : document.querySelector('#yearbox').children[1].querySelector('.mname'),
      card = document.querySelector('.plate') || document.querySelector(month ? '#stage' : '#yearbox');
    const a = name.getBoundingClientRect(),
      b = card.getBoundingClientRect();
    const c = document.querySelector('#add').getBoundingClientRect();
    return [a.left, a.top, b.left, b.top, b.width, b.height, c.left, c.top, c.width, c.height];
  });
/* Presses, holds everything at the first frame, measures, and lets go. */
const firstFrame = (p, selector) =>
  p.evaluate(async selector => {
    document.querySelector(selector).click();
    const view = document.querySelector('#page').dataset.view;
    while (document.querySelector('#page').dataset.view === view) await new Promise(r => setTimeout(r));
    window.held = document.getAnimations().filter(a => a.id === 'fly');
    held.forEach(a => {
      a.pause();
      a.currentTime = 0;
    });
    /* What changes its place or size, apart from fading. */
    return held.filter(a => a.effect.getKeyframes().some(k => 'transform' in k || 'width' in k)).length;
  }, selector);
const far = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));

async function both(width, height) {
  /* On a phone and on a wide page the button changes its size and its plus turns. In between it already is where it belongs. */
  const at = `${width}px`,
    parts = width >= 600 && width < 1100 ? 2 : 4,
    p = await mk(width, height);
  await openMonth(p, 1);
  const large = await spots(p);
  let moving = await firstFrame(p, '#back');
  ok(`${at}: back starts from the month`, far(large, await spots(p)) < 2, `${large} | ${await spots(p)}`);
  ok(`${at}: only the card, the name and the button for adding move`, moving === parts, String(moving));
  await p.evaluate(() => held.forEach(a => a.finish()));
  await landed(p);
  await p.waitForTimeout(50);
  const little = await spots(p);
  moving = await firstFrame(p, '#yearbox [data-month="1"]');
  ok(`${at}: a month opens from its place in the year`, far(little, await spots(p)) < 2, `${little} | ${await spots(p)}`);
  ok(`${at}: on the way in only the same parts move`, moving === parts, String(moving));
  ok(
    `${at}: the year below it is only a picture`,
    (await p.locator('.leaving:not([inert]),.leaving [id],.leaving [data-date]').count()) === 0,
  );
  await p.evaluate(() => held.forEach(a => a.play()));
  await landed(p);
  await p.waitForFunction(() => !document.querySelector('.leaving'));
  ok(`${at}: every part arrives`, far(large, await spots(p)) < 1);
}

async function hurry() {
  const p = await mk(1200, 850);
  for (let i = 0; i < 3; i++) {
    await p.evaluate(() => (location.hash = '#2027-02'));
    await p.waitForTimeout(70);
    await p.evaluate(() => (location.hash = '#2027'));
    await p.waitForTimeout(70);
  }
  await landed(p);
  await p.waitForTimeout(100);
  ok('quick changes leave nothing behind', (await p.locator('.leaving,.plate').count()) === 0 && (await p.isVisible('#yearbox')));
  ok(
    'and the button for adding is back in the panel',
    await p.evaluate(() => !!document.querySelector('.mine #add') && !document.querySelector('#add').getAnimations().length),
  );
  await p.click('#yearbox [data-month="1"]');
  await p.waitForSelector('#stage .grid');
  await p.click('#stage [data-date="2027-02-20"]');
  ok('a date can be pressed right away', await p.isVisible('#note'));
}

async function calm() {
  const p = await mk(1200, 850, { reducedMotion: 'reduce' });
  await firstFrame(p, '#yearbox [data-month="1"]');
  ok('reduced motion: the month is there at once', (await p.evaluate(() => held.length)) === 0 && (await p.isVisible('#stage .grid')));
}

await Promise.all(
  [both(1200, 850), both(375, 812), hurry(), calm()].map(q => q.catch(e => ok('ran to the end', false, e.message.slice(0, 300)))),
);
await finish();
