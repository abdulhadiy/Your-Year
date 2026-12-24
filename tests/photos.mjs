/* Personal photos: bad files, several per month, collages, order, position, refresh, removal, phone rotation. */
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
  tall = await F(2400, 3200, '#6b4bb0', 'image/png'),
  small = await F(500, 400, '#4a7');
const MONTH = 0,
  ALL = 1; // rows
const ready = pg => pg.waitForFunction(() => ![...document.querySelectorAll('.photo .act button')].some(b => b.disabled));
const up = async (pg, row, files) => {
  const [c] = await Promise.all([pg.waitForEvent('filechooser'), pg.locator('.photo').nth(row).locator('> .act button').click()]);
  await c.setFiles(files);
  await ready(pg);
};
const onStage = () => p.locator('#stage .photos img').count();
const srcs = () => p.evaluate(() => [...document.querySelectorAll('#stage .photos img')].map(i => i.src));
const thumbs = row => p.locator('.photo').nth(row).locator('.thumb');
const month = i => p.locator('#photomonths button').nth(i);
const T = s => p.innerText(s);

// bad files
await up(p, MONTH, { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
ok('wrong type', (await T('#photo-e')).includes('JPG') && !(await onStage()));
await up(p, MONTH, { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('broken') });
ok('broken file', (await T('#photo-e')).includes('tidak bisa dibuka') && !(await onStage()));
await up(p, MONTH, { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(31 * 1048576) });
ok('too large', (await T('#photo-e')).includes('30 MB'));
await up(p, MONTH, [{ name: 'rusak.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('broken') }, small]);
ok('one bad file of two: named, the good one stays', (await T('#photo-e')).startsWith('rusak.jpg: ') && (await onStage()) === 1);
ok('small photo warns', (await T('#softness')).startsWith('Foto ini mungkin'));
await p.click('#photoremove');
ok('removed: artwork back', !(await onStage()) && (await p.isHidden('#position')) && (await p.textContent('#softness')) === '');

// several photos in one month
await up(p, MONTH, big);
ok('one photo, no warning', (await onStage()) === 1 && !(await p.textContent('#softness')) && !(await p.textContent('#photo-e')));
await up(p, MONTH, [tall, small]);
ok('three photos', (await onStage()) === 3 && (await thumbs(MONTH).count()) === 3);
ok('warning names the small photo only', (await T('#softness')).startsWith('Foto 3 mungkin'), await T('#softness'));
ok('month button counts', (await month(0).innerText()).includes('3 foto') && (await month(0).getAttribute('aria-pressed')) === 'true');
await up(p, MONTH, [big, big]);
ok('limit of four', (await onStage()) === 4 && (await T('#photo-e')) === 'Maksimal 4 foto. 1 foto tidak ditambahkan.');
ok('no add button when full', await p.locator('.photo').nth(MONTH).locator('> .act button').isHidden());

// every layout: fills its area, no overlap, right shape, in both formats
const layout = id => p.locator(`.photo input[name=layout-0][value=${id}]`);
const boxes = () =>
  p.evaluate(() => {
    const a = document.querySelector('#stage .photos').getBoundingClientRect(),
      b = [...document.querySelectorAll('#stage .photos img')].map(i => i.getBoundingClientRect());
    const inside = b.every(x => x.left >= a.left - 1 && x.right <= a.right + 1 && x.top >= a.top - 1 && x.bottom <= a.bottom + 1);
    const overlap = b.some((x, i) =>
      b.some((y, j) => j > i && x.left < y.right - 1 && y.left < x.right - 1 && x.top < y.bottom - 1 && y.top < x.bottom - 1),
    );
    const count = list => new Set(list.map(Math.round)).size;
    return {
      fits: inside && !overlap && b.reduce((s, x) => s + x.width * x.height, 0) / (a.width * a.height) > 0.92,
      cols: count(b.map(x => x.left)),
      rows: count(b.map(x => x.top)),
      firstLargest: b.slice(1).every(x => x.width * x.height < b[0].width * b[0].height * 0.7),
    };
  });
const shape = { cols: [4, 1, false], rows: [1, 4, false], left: [2, 3, true], top: [3, 2, true], grid: [2, 2, false] };
for (const f of ['wall', 'desk']) {
  await p.click(`[data-preview=${f}]`);
  for (const id of ['auto', 'cols', 'rows', 'left', 'top', 'grid']) {
    await layout(id).check();
    const r = await boxes(),
      want = shape[id === 'auto' ? { wall: 'grid', desk: 'rows' }[f] : id];
    ok(`layout ${f} ${id}`, r.fits && [r.cols, r.rows, r.firstLargest].join() === want.join(), JSON.stringify(r));
    await p.locator('#stage').screenshot({ path: `${out}/layout-${f}-${id}.png` });
  }
}
await p.click('[data-preview=wall]');
await layout('auto').focus();
await p.keyboard.press('ArrowRight');
ok(
  'layout by keyboard keeps focus',
  (await layout('cols').isChecked()) && (await p.evaluate(() => document.activeElement.value)) === 'cols',
);
await layout('top').check();

// each format keeps its own choice (the desk calendar was left on "grid" above)
const other = p.locator('.photo').nth(MONTH).locator('.layouts .btn');
ok('layout names the format', (await p.locator('.layouts legend').first().innerText()) === 'Susunan foto di Kalender Dinding');
await other.click();
ok(
  'desk keeps its own layout, button keeps focus',
  (await p.locator('#stage .desk').count()) === 1 &&
    (await layout('grid').isChecked()) &&
    (await boxes()).cols === 2 &&
    (await p.evaluate(() => document.activeElement.textContent)) === 'Atur untuk Kalender Dinding',
);
await p
  .locator('.layouts')
  .first()
  .screenshot({ path: out + '/layouts-desk.png' });
await layout('left').check();
await other.click();
ok('wall unchanged by the desk choice', (await layout('top').isChecked()) && (await boxes()).cols === 3);

// order, position and keyboard
await p.click('[data-preview=wall]');
const before = await srcs();
await thumbs(MONTH).nth(1).focus();
await p.keyboard.press('Enter');
ok('thumbnail selects and keeps focus', (await p.evaluate(() => document.activeElement.getAttribute('aria-label'))) === 'Foto 2, Januari');
await p.click('#photofirst');
const after = await srcs();
ok('made first', after[0] === before[1] && after[1] === before[0] && (await p.isHidden('#photofirst')));
await p.focus('#posy');
for (let i = 0; i < 10; i++) await p.keyboard.press('ArrowRight');
const pos = i => p.evaluate(i => document.querySelectorAll('#stage .photos img')[i].style.objectPosition, i);
ok('position by keyboard, this photo only', (await pos(0)) === '50% 60%' && (await pos(1)) === '50% 50%');
await other.click();
ok('desk position not moved by the wall', (await pos(0)) === '50% 50%' && (await T('#posfor')) === 'Posisi di Kalender Meja');
const axis = (await p.isVisible('#posx')) ? 'x' : 'y';
await p.focus('#pos' + axis);
for (let i = 0; i < 20; i++) await p.keyboard.press('ArrowLeft');
const deskPos = axis === 'x' ? '30% 50%' : '50% 30%';
ok('desk position moves', (await pos(0)) === deskPos, await pos(0));
await other.click();
ok('wall position kept', (await pos(0)) === '50% 60%' && (await p.inputValue('#posy')) === '60');
await checkAxe(p, 'axe');

// other months and the shared photo
await month(1).click();
ok('February is empty', !(await onStage()) && (await p.inputValue('#month')) === '1' && (await T('.photo h3')) === 'Foto Februari');
await up(p, ALL, big);
ok('shared photo fills February', (await onStage()) === 1);
await month(0).click();
ok('January keeps its own', (await srcs()).join() === after.join() && (await layout('top').isChecked()));
await month(1).click();
const shared = await srcs();
await up(p, MONTH, [tall, big]);
ok('February own photos win', (await onStage()) === 2 && !(await srcs()).includes(shared[0]));
await p.selectOption('#month', '2');
ok('March uses shared', (await srcs()).join() === shared.join());
ok('no layout choice for a single photo', await p.locator('.photo .layouts').nth(ALL).isHidden());
await month(1).click();
ok(
  'February has its own layout, only those for two photos',
  (await layout('auto').isChecked()) && (await p.locator('.photo input[name=layout-0]').count()) === 3,
);
await layout('rows').check();

await p.waitForTimeout(300);
await p.reload();
await p.waitForSelector('#stage .photos img');
ok('refresh keeps the February layout', (await layout('rows').isChecked()) && (await boxes()).rows === 2);
await month(0).click();
ok(
  'refresh keeps photos, order, position and layout',
  (await onStage()) === 4 && (await pos(0)) === '50% 60%' && (await layout('top').isChecked()),
);
await other.click();
ok('refresh keeps the desk position too', (await pos(0)) === deskPos, await pos(0));
await other.click();
await p.click('#enlarge');
ok('desk layout survives refresh', await p.evaluate(() => JSON.parse(localStorage['moment-design']).layouts.desk[0] === 'left'));
ok('photos in enlarged view', (await p.locator('#zoombody .photos img').count()) === 4);
await p.locator('#zoombody .product').screenshot({ path: out + '/zoom.png' });
await p.keyboard.press('Escape');
await p.click('.steps [data-go=order]');
ok('summary', (await T('#summary')).includes('1 foto untuk semua bulan, 6 foto di 2 bulan'));
await p.click('.steps [data-go=design]');
await p.screenshot({ path: out + '/d-design.png', fullPage: true });

// a month full of events leaves less room, but the chosen layout stays
await p.click('.steps [data-go=dates]');
for (let d = 1; d < 9; d++) {
  await p.fill('#ename', 'Acara keluarga ' + d);
  await p.fill('#edate', `2027-01-0${d}`);
  await p.click('#addform button');
}
await p.click('.steps [data-go=design]');
await p.waitForSelector('#stage', { state: 'visible' });
await p.check('#opt-leave');
const crowded = await boxes();
ok('crowded month keeps the layout', crowded.fits && crowded.rows === 2 && crowded.firstLargest, JSON.stringify(crowded));
await p.locator('#stage').screenshot({ path: out + '/crowded.png' });

// all collage sizes, for a visual check
for (let n = 4; n > 0; n--) {
  for (const f of ['desk', 'wall']) {
    await p.click(`[data-preview=${f}]`);
    await p.locator('#stage').screenshot({ path: `${out}/${f}-${n}.png` });
  }
  await thumbs(MONTH)
    .nth(n - 1)
    .click();
  await p.click('#photoremove');
  if (n > 1)
    ok(
      `removed down to ${n - 1}, focus on a photo`,
      (await onStage()) === n - 1 && (await p.evaluate(() => document.activeElement.className)) === 'thumb',
    );
  if (n === 4) ok('large layout stays with three photos', (await layout('top').isChecked()) && (await layout('grid').count()) === 0);
  if (n === 3) ok('two photos: falls back to automatic', await layout('auto').isChecked());
}
ok('January falls back to shared', (await srcs()).length === 1 && (await thumbs(MONTH).count()) === 0);
await p.waitForTimeout(300);
await p.reload();
await p.waitForSelector('#stage .photos img');
ok('removal survives refresh', (await thumbs(MONTH).count()) === 0 && (await thumbs(ALL).count()) === 1);

// a single photo saved by the first version of the page, and one layout for both formats
await p.evaluate(() => {
  const d = JSON.parse(localStorage['moment-design']);
  localStorage['moment-design'] = JSON.stringify({ ...d, layouts: { 5: 'rows', 6: 'nope' } });
});
await p.evaluate(
  () =>
    new Promise(done => {
      const open = indexedDB.open('moment', 1);
      open.onsuccess = () => {
        const tx = open.result.transaction('photos', 'readwrite'),
          st = tx.objectStore('photos');
        st.get('all').onsuccess = e => st.put({ ...e.target.result[0], pos: undefined, x: 20, y: 50 }, '5');
        tx.oncomplete = () => {
          open.result.close();
          done();
        };
      };
    }),
);
await p.reload();
await p.waitForSelector('#stage .photos img');
await month(5).click();
ok('photo from the old version still loads', (await thumbs(MONTH).count()) === 1 && (await pos(0)) === '20% 50%');

await up(p, MONTH, tall);
const old = [await layout('rows').isChecked()];
await other.click();
old.push(await layout('rows').isChecked());
ok('old shared position applies to the desk too', (await pos(0)) === '20% 50%', await pos(0));
await other.click();
ok('old shared layout applies to both formats', old.join() === 'true,true');

// EXIF orientation 6 (phone portrait): 800x600 stored must become 600x800
const j = Buffer.from(await gen(800, 600, '#999'), 'base64'),
  ex = Buffer.from('ffe1002245786966000049492a00080000000100120103000100000006000000' + '00000000', 'hex');
ex.writeUInt16BE(ex.length - 2, 2);
await month(6).click();
await up(p, MONTH, { name: 'e.jpg', mimeType: 'image/jpeg', buffer: Buffer.concat([j.subarray(0, 2), ex, j.subarray(2)]) });
ok(
  'phone rotation',
  await p.evaluate(async () => {
    const i = document.querySelector('.thumb img');
    await i.decode();
    return i.naturalWidth === 600 && i.naturalHeight === 800;
  }),
);
const m = await mk(320, 640);
await up(m, MONTH, [big, tall, small]);
const o = await m.evaluate(() => [
  document.documentElement.scrollWidth,
  [...document.querySelectorAll('.photo button,.position input,#photomonths button,.layouts label')].filter(
    e => e.offsetParent && (e.offsetHeight < 44 || e.offsetWidth < 44),
  ).length,
]);
ok('mobile 320', o[0] <= 320 && !o[1], o.join());
await m.setViewportSize({ width: 375, height: 812 });
await m.screenshot({ path: out + '/m-design.png', fullPage: true });
await finish();
