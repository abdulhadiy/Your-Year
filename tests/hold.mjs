/* Deleting an event: hold the button for two seconds. */
import { browser, url, errs, ok, checkAxe, shortPress, finish } from './helpers.mjs';

const open = async (options = {}) => {
  const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...options });
  await c.addInitScript(
    () =>
      (localStorage['moment-design'] ??= JSON.stringify({
        events: [
          { name: 'Rapat', date: '2027-01-12' },
          { name: 'Arisan', date: '2027-02-10' },
        ],
      })),
  );
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await p.click('#datelist button');
  await p.hover('#deletenote');
  return p;
};
const count = p => p.evaluate(() => JSON.parse(localStorage['moment-design']).events.length);
const words = p => p.innerText('#deletenote .holdtext');
const full = p =>
  p.evaluate(() => 100 - parseFloat(getComputedStyle(document.querySelector('#deletenote .full')).clipPath.split(' ')[1] || 0));

async function mouse() {
  const p = await open();
  ok('the button says what to do', (await words(p)) === 'Hapus acara');
  await p.click('#deletenote');
  ok(
    'a short press deletes nothing and explains',
    (await words(p)) === 'Tahan selama 2 detik' && (await count(p)) === 2 && !(await p.isVisible('#ask')),
  );
  await p.waitForTimeout(1300);
  ok('and then says again what it does', (await words(p)) === 'Hapus acara');
  for (const [ms, most] of [
    [0, 12],
    [60, 18],
    [400, 40],
  ]) {
    const fill = await shortPress(p, '#deletenote', ms);
    ok(
      `an event: after ${ms} ms the fill came no further than the press was long`,
      fill.most <= most && fill.last === 0,
      JSON.stringify(fill),
    );
  }
  /* Let go halfway: the old and new words cross while the fill runs back, and nothing stays behind. */
  await p.mouse.down();
  await p.waitForTimeout(900);
  await p.mouse.up();
  await p.waitForFunction(() => document.querySelector('#deletenote .holdtext').innerText === 'Hapus acara', null, { timeout: 200 });
  ok('let go halfway, the words change at once and smoothly', await p.evaluate(() => document.getAnimations().some(a => a.id === 'words')));
  await p.waitForTimeout(500);
  ok('and the fill is gone', (await full(p)) === 0 && !(await p.evaluate(() => document.getAnimations().some(a => a.id === 'words'))));
  await p.mouse.down();
  await p.waitForTimeout(1000);
  const half = await full(p),
    text = await words(p);
  ok('the fill follows the time', half > 35 && half < 75 && text === 'Tahan selama 2 detik', `${half} ${text}`);
  await checkAxe(p, 'axe while holding');
  await p.mouse.move(5, 5);
  await p.waitForTimeout(400);
  ok(
    'moving away stops it',
    (await full(p)) === 0 && (await words(p)) === 'Hapus acara' && (await count(p)) === 2 && (await p.isVisible('#note')),
  );
  await p.mouse.up();
  await p.waitForSelector('#deletenote:has-text("Hapus acara")');
  await p.hover('#deletenote');
  const start = Date.now();
  await p.mouse.down();
  await p.waitForSelector('#note', { state: 'hidden' });
  const took = Date.now() - start;
  await p.mouse.up();
  await p.waitForTimeout(150);
  ok(
    'two seconds delete it, and only it',
    took > 1800 && took < 3500 && (await count(p)) === 1 && !(await p.isVisible('#note')),
    String(took),
  );
}

async function keyboard() {
  for (const key of ['Enter', ' ']) {
    const p = await open();
    await p.focus('#deletenote');
    await p.keyboard.down(key);
    await p.waitForTimeout(500);
    await p.keyboard.up(key);
    ok(`"${key}" let go early deletes nothing`, (await count(p)) === 2 && (await p.isVisible('#note')) && !(await p.isVisible('#ask')));
    await p.keyboard.down(key);
    /* As a real keyboard does: the key repeats while it is held, also after the event is gone. */
    for (let i = 0; i < 26; i++) {
      await p.waitForTimeout(100);
      await p.keyboard.down(key);
    }
    const gone = (await count(p)) === 1 && !(await p.isVisible('#note'));
    await p.keyboard.up(key);
    await p.waitForTimeout(150);
    ok(`"${key}" held deletes one event and opens nothing else`, gone && (await count(p)) === 1 && !(await p.isVisible('#note')));
    await p.keyboard.press('Enter');
    ok(`"${key}" and then the keyboard works as before`, await p.isVisible('#note'));
  }
}

async function assistive() {
  const p = await open({ reducedMotion: 'reduce' });
  await p.mouse.down();
  await p.waitForTimeout(400);
  const early = await full(p);
  await p.waitForTimeout(900);
  const later = await full(p);
  ok(
    'less motion: the fill runs as evenly, never in steps',
    early > 8 && early < 45 && later > early + 25 && later < 95,
    `${early} ${later}`,
  );
  await p.mouse.up();
  await p.evaluate(() => document.querySelector('#deletenote').click());
  ok('a press without holding, as from a screen reader, asks first', (await p.isVisible('#ask')) && (await count(p)) === 2);
  await p.click('#askyes');
  ok('and yes deletes it', (await count(p)) === 1);
}

/* A finger, with less motion: no jump in the fill, and the sheet leaves instead of being gone at once. */
async function smooth() {
  for (const reducedMotion of ['reduce', 'no-preference']) {
    const p = await open({ viewport: { width: 390, height: 664 }, reducedMotion });
    await p.evaluate(() => {
      const full = document.querySelector('#deletenote .full'),
        note = document.querySelector('#note'),
        seen = (window.seen = { fill: [], leaving: 0, texts: new Set() });
      const look = () => {
        if (!note.open) return void (seen.end = true);
        const now = 100 - parseFloat(getComputedStyle(full).clipPath.split(' ')[1] || 0);
        seen.fill.push([performance.now(), now]);
        if (now > 0) seen.texts.add(document.querySelector('#deletenote .holdtext').innerText);
        const s = getComputedStyle(note);
        if (+s.opacity < 1 || s.transform !== 'none') seen.leaving++;
        requestAnimationFrame(look);
      };
      look();
    });
    await p.hover('#deletenote');
    await p.mouse.down();
    await p.waitForFunction(() => window.seen.end);
    await p.mouse.up();
    const r = await p.evaluate(() => {
      const f = seen.fill.filter(x => x[1] > 0);
      /* How far the fill is from where the time says it should be, so a busy computer that skips a frame does not count. */
      const [t0, v0] = f[0],
        off = f.filter(x => x[1] < 100).map(([t, v]) => Math.abs(v - v0 - (t - t0) / 20));
      return { off: Math.max(...off), full: f.filter(x => x[1] === 100).length, leaving: seen.leaving, texts: [...seen.texts] };
    });
    ok(`${reducedMotion}: the fill is always where the time is`, r.off < 6, JSON.stringify(r));
    ok(`${reducedMotion}: it stays full while the sheet leaves`, r.full > 2 && r.leaving > 2, JSON.stringify(r));
    ok(`${reducedMotion}: the words do not change on the way`, r.texts.join() === 'Tahan selama 2 detik', r.texts.join());
    ok(`${reducedMotion}: and one event is gone`, (await count(p)) === 1 && !(await p.isVisible('#ask')) && (await p.isHidden('#note')));
  }
}

await Promise.all([mouse(), keyboard(), assistive(), smooth()]);
await finish();
