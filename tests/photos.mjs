/* Personal photos: bad files, crops, position, refresh, removal, phone rotation. */
import { browser, url, out, errs, ok, checkAxe, finish } from './helpers.mjs';

const mk = async (w, h) => {
  const c = await browser.newContext({ viewport: { width: w, height: h } });
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() == 'error' && errs.push(m.text()));
  await p.goto(url);
  await p.click('#examples');
  await p.click('.steps [data-go=design]');
  return p;
};
const p = await mk(1200, 900);
const gen = (w, h, c, t = 'image/jpeg') =>
  p.evaluate(
    async ([w, h, c, t]) => {
      const k = document.createElement('canvas');
      k.width = w;
      k.height = h;
      const g = k.getContext('2d');
      const r = g.createLinearGradient(0, 0, 0, h);
      r.addColorStop(0, c);
      r.addColorStop(0.6, '#f3c98b');
      r.addColorStop(0.6, '#24506b');
      r.addColorStop(1, '#0d2536');
      g.fillStyle = r;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff4d6';
      g.beginPath();
      g.arc(w * 0.5, h * 0.45, h * 0.12, 0, 7);
      g.fill();
      g.fillStyle = '#e00';
      g.fillRect(0, 0, w * 0.08, h * 0.08);
      return k.toDataURL(t, 0.9).split(',')[1];
    },
    [w, h, c, t],
  );
const F = async (...a) => ({ name: 'p', mimeType: a[3] || 'image/jpeg', buffer: Buffer.from(await gen(...a), 'base64') });
const big = await F(4000, 3000, '#d9603b'),
  small = await F(500, 400, '#4a7'),
  up = async (pg, i, f) => {
    const [c] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('.photo').nth(i).locator('button').first().click()]);
    await c.setFiles(f);
    await pg.waitForFunction(() => ![...document.querySelectorAll('.photo button')].some(b => b.disabled));
  };
const has = () => p.locator('#stage img.art').count(),
  src = () => p.getAttribute('#stage img.art', 'src'),
  T = s => p.innerText(s);
await up(p, 0, { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
ok('wrong type', (await T('#photo-e')).includes('JPG') && !(await has()));
await up(p, 0, { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('broken') });
ok('broken file', (await T('#photo-e')).includes('tidak bisa dibuka') && !(await has()));
await up(p, 0, { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(31 * 1048576) });
ok('too large', (await T('#photo-e')).includes('30 MB'));
await up(p, 0, small);
ok('small warns', (await T('#softness')).includes('kurang tajam'), await p.evaluate(() => document.activeElement.textContent));
await up(p, 0, big);
ok('big: shown, no warning', (await has()) === 1 && !(await p.textContent('#softness')) && !(await p.textContent('#photo-e')));
const s0 = await src();
await p.click('#next');
ok('all pages covers Feb', (await src()) === s0);
await up(p, 1, await F(2400, 3200, '#6b4bb0', 'image/png'));
const s1 = await src();
ok('Feb override', s1 !== s0 && (await T('#photo-months')).includes('Februari'));
await p.click('#next');
ok('Mar uses main', (await src()) === s0);
await p.click('#prev');
await p.focus('#posy');
for (let i = 0; i < 10; i++) await p.keyboard.press('ArrowRight');
ok('position by keyboard', (await p.evaluate(() => document.querySelector('#stage img.art').style.objectPosition)) === '50% 60%');
await checkAxe(p, 'axe');
await p.waitForTimeout(200);
await p.reload();
await p.waitForSelector('#stage img.art');
ok(
  'refresh keeps photo+position',
  (await p.evaluate(() => document.querySelector('#stage img.art').style.objectPosition)) === '50% 60%' &&
    (await p.locator('.photo img').count()) === 2,
);
for (const f of ['wall', 'desk', 'book', 'poster', 'magnetic']) {
  await p.click(`[data-preview=${f}]`);
  await p.waitForTimeout(60);
  const r = await p.evaluate(() => {
    const h = document.querySelector('#stage .sheet').getBoundingClientRect(),
      i = document.querySelector('#stage img.art').getBoundingClientRect();
    return {
      fit: ![...document.querySelectorAll('#stage .pad')].some(
        e => e.getBoundingClientRect().bottom > h.bottom + 1 || e.scrollHeight > e.clientHeight + 1,
      ),
      ratio: +(h.width / h.height).toFixed(2),
      art: [i.width | 0, i.height | 0],
      soft: document.querySelector('#softness').textContent != '',
    };
  });
  ok('fit ' + f, r.fit && r.art[1] > 40, JSON.stringify(r));
  await p.locator('#stage').screenshot({ path: `${out}/p-${f}.png` });
}
ok('month row hidden on year sheet', await p.locator('.photo').nth(1).isHidden());
await p.click('#enlarge');
ok('photo in enlarge', (await p.locator('#zoombody img.art').count()) === 1);
await p.keyboard.press('Escape');
await p.click('.steps [data-go=order]');
ok('summary', (await T('#summary')).includes('Semua halaman, plus 1 bulan'));
await p.click('.steps [data-go=design]');
await p.click('[data-preview=wall]');
await p.screenshot({ path: out + '/d-design.png', fullPage: true });
await p.locator('.photo').nth(1).getByText('Hapus').click();
ok('remove Feb falls back', (await p.locator('.photo img').count()) === 1 && (await has()) === 1);
await p.locator('.photo').nth(0).getByText('Hapus').click();
ok('remove all: artwork back', (await has()) === 0 && (await p.isHidden('#position')));
await p.waitForTimeout(200);
await p.reload();
await p.waitForTimeout(300);
ok('stays removed', (await has()) === 0);
// EXIF orientation 6 (phone portrait): 800x600 stored must become 600x800
const j = big && Buffer.from(await gen(800, 600, '#999'), 'base64'),
  ex = Buffer.from('ffe1002245786966000049492a00080000000100120103000100000006000000' + '00000000', 'hex');
ex.writeUInt16BE(ex.length - 2, 2);
await up(p, 0, { name: 'e.jpg', mimeType: 'image/jpeg', buffer: Buffer.concat([j.subarray(0, 2), ex, j.subarray(2)]) });
ok(
  'phone rotation',
  await p.evaluate(async () => {
    const i = document.querySelector('.photo img');
    await i.decode();
    return i.naturalWidth === 600 && i.naturalHeight === 800;
  }),
);
const m = await mk(320, 640);
await up(m, 0, big);
const o = await m.evaluate(() => [
  document.documentElement.scrollWidth,
  [...document.querySelectorAll('.photo button,.position input')].filter(e => e.offsetParent && e.offsetHeight < 44).length,
]);
ok('mobile 320', o[0] <= 320 && !o[1], o.join());
await m.setViewportSize({ width: 375, height: 812 });
await m.screenshot({ path: out + '/m-design.png', fullPage: true });
await finish();
