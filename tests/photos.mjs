/* Personal photos: bad files, several per month, collages, order, position, refresh, removal, phone rotation. */
import { browser, url, out, errs, ok, checkAxe, typeDate, openMonth, addPhotos, finish, addFour } from './helpers.mjs';

const mk = async (w, h) => {
  const c = await browser.newContext({ viewport: { width: w, height: h } });
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() == 'error' && errs.push(m.text()));
  await p.goto(url);
  await addFour(p);
  await openMonth(p, 0);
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
  small = await F(200, 160, '#4a7');
const onStage = () => p.locator('#stage .photos img').count();
const srcs = () => p.evaluate(() => [...document.querySelectorAll('#stage .photos img')].map(i => i.src));
const act = (pg = p) => pg.evaluate(() => document.activeElement.id || document.activeElement.getAttribute('aria-label'));
const menu = async (i, item) => {
  await p.locator('.more').nth(i).click();
  if (item) await p.click(item);
};
/* Held until the photo is gone. */
const menuDelete = async i => {
  const before = await p.locator('#stage .more').count();
  await menu(i);
  await p.hover('#photodelete');
  await p.mouse.down();
  await p.waitForFunction(n => document.querySelectorAll('#stage .more').length === n - 1, before);
  await p.mouse.up();
};
const T = s => p.innerText(s);

// a month without photos keeps their place, and that place is the button
ok('placeholder in an empty month', (await T('#photoempty')).startsWith('Tambah foto') && !(await p.locator('.side').isVisible()));
await checkAxe(p, 'axe placeholder');

// bad files
await addPhotos(p, { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
ok('wrong type', (await T('#photo-e')).includes('JPG') && !(await onStage()));
await addPhotos(p, { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('broken') });
ok('broken file', (await T('#photo-e')).includes('tidak bisa dibuka') && !(await onStage()));
await addPhotos(p, { name: 'a.heic', mimeType: 'image/heic', buffer: Buffer.from('broken') });
ok('HEIC this browser cannot open', (await T('#photo-e')).includes('simpan sebagai JPG') && !(await onStage()));
await addPhotos(p, { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.alloc(31 * 1048576) });
ok('too large', (await T('#photo-e')).includes('30 MB'));
await addPhotos(p, [{ name: 'rusak.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('broken') }, small]);
ok('one bad file of two: named, the good one stays', (await T('#photo-e')).startsWith('rusak.jpg: ') && (await onStage()) === 1);
ok('a small photo is added without a warning', (await onStage()) === 1 && !/kurang tajam/.test(await p.innerText('body')));
await menu(0);
ok(
  'one photo: add or remove',
  (await T('#photomenu')).replace(/(Hapus foto)\n\1/, '$1') === 'Tambah foto\nHapus foto',
  await T('#photomenu'),
);
await checkAxe(p, 'axe photo menu');
await p.keyboard.press('Escape');
ok(
  'Escape closes the menu, focus stays on its button',
  (await p.isHidden('#photomenu')) && (await act()) === 'Foto 1, Januari',
  await act(),
);
await menuDelete(0);
ok('removed: the placeholder is back', !(await onStage()) && (await p.isVisible('#photoempty')));

// several photos in one month
await addPhotos(p, big);
ok('one photo, no message', (await onStage()) === 1 && !(await p.textContent('#photo-e')));
await addPhotos(p, [tall, small]);
ok('three photos', (await onStage()) === 3 && (await p.locator('.more').count()) === 3);
await addPhotos(p, [big, big]);
ok('limit of four', (await onStage()) === 4 && (await T('#photo-e')) === 'Maksimal 4 foto. 1 foto tidak ditambahkan.');
await menu(0);
ok('no adding when full', await p.isHidden('#photoadd'));
await p.keyboard.press('Escape');

// the arrangement is automatic: fills its area, no overlap, right shape for the number of photos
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
      fits: inside && !overlap && b.reduce((s, x) => s + x.width * x.height, 0) / (a.width * a.height) > 0.88,
      cols: count(b.map(x => x.left)),
      rows: count(b.map(x => x.top)),
      firstLargest: b.slice(1).every(x => x.width * x.height < b[0].width * b[0].height * 0.7),
    };
  });
const shape = { 1: [1, 1, true], 2: [1, 2, false], 3: [2, 2, true], 4: [2, 2, false] };
const shaped = async n => {
  const r = await boxes();
  return r.fits && [r.cols, r.rows, r.firstLargest].join() === shape[n].join();
};
ok(
  'four photos two by two, nothing to choose',
  (await shaped(4)) && (await p.locator('#stage input').count()) === 0,
  JSON.stringify(await boxes()),
);

// order, position and keyboard
const before = await srcs();
await menu(1, '#photofirst');
const after = await srcs();
ok('made first', after[0] === before[1] && after[1] === before[0] && (await act()) === 'Foto 1, Januari', await act());
await menu(0);
ok('the first one cannot be made first', await p.isHidden('#photofirst'));
await p.keyboard.press('Escape');
const pos = i => p.evaluate(i => document.querySelectorAll('#stage .photos img')[i].style.objectPosition, i);
const axis = await p.locator('#stage .photos img').first().getAttribute('data-move');
await p.locator('#stage .photos img').first().focus();
for (let i = 0; i < 5; i++) await p.keyboard.press(axis === 'x' ? 'ArrowRight' : 'ArrowDown');
const moved = axis === 'x' ? '60% 50%' : '50% 60%';
ok('position by keyboard, this photo only', (await pos(0)) === moved && (await pos(1)) === '50% 50%', await pos(0));
ok(
  'and its position is announced',
  (await p.locator('#stage .photos img').first().getAttribute('aria-valuenow')) === '60' &&
    (await p.locator('#stage .photos img').first().getAttribute('alt')) === 'Geser foto 1, Januari',
);
await checkAxe(p, 'axe');

// every month has its own photos
await openMonth(p, 1);
ok('February is empty', !(await onStage()) && (await p.isVisible('#photoempty')));
await addPhotos(p, [tall, big]);
ok('February has its own', (await onStage()) === 2);
await openMonth(p, 0);
ok('January keeps its own', (await srcs()).join() === after.join());
// the year shows which months have photos of their own
const marked = () => p.locator('#yearbox [data-month]:has(img)').evaluateAll(l => l.map(b => b.getAttribute('aria-label')).join(' | '));
const both = 'Januari, buka bulan ini, 4 foto, 1 acara | Februari, buka bulan ini, 2 foto, 1 acara';
await openMonth(p, null);
ok('year marks January and February', (await marked()) === both, await marked());
ok(
  'with every photo, in order, as positioned',
  await p.evaluate(
    ([srcs, pos]) => {
      const l = [...document.querySelectorAll('#yearbox [data-month="0"] img')];
      return l.map(i => i.src).join() === srcs && l[0].style.objectPosition === pos && l.every(i => i.offsetWidth >= 12);
    },
    [after.join(), moved],
  ),
);
await checkAxe(p, 'axe year with photos');
await p.waitForTimeout(300);
await p.reload();
await p.waitForSelector('#yearbox img');
ok('marks survive refresh', (await marked()) === both, await marked());
await p.setViewportSize({ width: 375, height: 812 });
await p.waitForSelector('#yearbox button.month img');
ok(
  'marks on a phone, names on one line',
  (await marked()).startsWith('Januari, buka bulan ini, 4 foto, Ulang Tahun Ibu | Februari, buka bulan ini, 2 foto') &&
    (await p.locator('button.month b').evaluateAll(l => new Set(l.map(b => b.offsetHeight)).size)) === 1,
  await marked(),
);
await p.screenshot({ path: out + '/m-year.png' });
await p.setViewportSize({ width: 1200, height: 900 });
await p.waitForSelector('#yearbox h2 img');
await p.screenshot({ path: out + '/d-year.png' });
await openMonth(p, 2);
ok('March has none', !(await onStage()));
await openMonth(p, 1);
ok('beside the dates two photos stand below each other', await shaped(2), JSON.stringify(await boxes()));

await p.waitForTimeout(300);
await p.reload();
await p.waitForSelector('#stage .photos img');
await openMonth(p, 0);
ok('refresh keeps photos, order and position', (await onStage()) === 4 && (await pos(0)) === moved && (await srcs()).length === 4);
await p.screenshot({ path: out + '/d-calendar.png', fullPage: true });

// a month full of events leaves less room, but the arrangement stays
await openMonth(p, null);
for (let d = 1; d < 9; d++) {
  await typeDate(p, 'Acara keluarga ' + d, `2027-01-0${d}`);
}
await openMonth(p, 0);
ok('crowded month keeps the arrangement', await shaped(4), JSON.stringify(await boxes()));
await p.locator('#stage').screenshot({ path: out + '/crowded.png' });

// remove any photo from its own button
const full = await srcs();
await menuDelete(1);
ok('remove the second photo directly', (await srcs()).join() === full.filter((_, i) => i !== 1).join());
ok('a deleted photo leaves the focus on the next one', (await act()) === 'Foto 2, Januari', await act());
await addPhotos(p, tall);

// all collage sizes, for a visual check
for (let n = 4; n > 0; n--) {
  await p.locator('#stage').screenshot({ path: `${out}/${n}.png` });
  await menuDelete(n - 1);
  if (n > 1)
    ok(`removed down to ${n - 1}, focus on the last photo`, (await onStage()) === n - 1 && (await act()) === `Foto ${n - 1}, Januari`);
  if (n > 1) ok(`arrangement follows: ${n - 1}`, await shaped(n - 1), JSON.stringify(await boxes()));
}
ok(
  'January is empty again, with a way back',
  (await p.isVisible('#photoempty')) && (await p.evaluate(() => document.activeElement.id)) === 'photoempty',
);
await openMonth(p, null);
ok('mark goes with the last photo', (await marked()).startsWith('Februari'), await marked());
await openMonth(p, 0);
await p.waitForTimeout(300);
await p.reload();
await p.waitForSelector('#photoempty');
await p.waitForTimeout(200);
ok('removal survives refresh', !(await onStage()));

// photos and layouts saved by the earlier print versions
await p.evaluate(() => {
  const d = JSON.parse(localStorage['moment-design']);
  localStorage['moment-design'] = JSON.stringify({ ...d, layouts: { wall: { 5: 'rows', 6: 'nope' }, desk: { 5: 'cols' } } });
});
await p.evaluate(
  () =>
    new Promise(done => {
      const open = indexedDB.open('moment', 1);
      open.onsuccess = () => {
        const tx = open.result.transaction('photos', 'readwrite'),
          st = tx.objectStore('photos');
        st.get('1').onsuccess = e => {
          st.put([e.target.result[1]], 'all');
          st.put({ ...e.target.result[1], pos: undefined, x: 20, y: 50 }, '5');
          st.put([{ ...e.target.result[1], pos: { wall: { x: 30, y: 50 }, desk: { x: 90, y: 50 } } }], '7');
        };
        tx.oncomplete = () => {
          open.result.close();
          done();
        };
      };
    }),
);
await p.reload();
await openMonth(p, 7);
await p.waitForSelector('#stage .photos img');
ok('wall position of the print version is kept', (await pos(0)) === '30% 50%', await pos(0));
await openMonth(p, 5);
ok('photo from the old version still loads', (await onStage()) === 1 && (await pos(0)) === '20% 50%');

await addPhotos(p, tall);
ok('a layout chosen in an older version is ignored', await shaped(2), JSON.stringify(await boxes()));

await openMonth(p, 3);
const shared = () =>
  p.evaluate(
    () =>
      new Promise(done => {
        const open = indexedDB.open('moment', 1);
        open.onsuccess = () =>
          (open.result.transaction('photos').objectStore('photos').get('all').onsuccess = e => (
            open.result.close(),
            done(e.target.result.length)
          ));
      }),
  );
ok('photos once shared by all months are no longer shown, nor deleted', !(await onStage()) && (await shared()) === 1);

// EXIF orientation 6 (phone portrait): 800x600 stored must become 600x800
const j = Buffer.from(await gen(800, 600, '#999'), 'base64'),
  ex = Buffer.from('ffe1002245786966000049492a00080000000100120103000100000006000000' + '00000000', 'hex');
ex.writeUInt16BE(ex.length - 2, 2);
await openMonth(p, 6);
await addPhotos(p, { name: 'e.jpg', mimeType: 'image/jpeg', buffer: Buffer.concat([j.subarray(0, 2), ex, j.subarray(2)]) });
ok(
  'phone rotation',
  await p.evaluate(async () => {
    const i = document.querySelector('#stage .photos img');
    await i.decode();
    return i.naturalWidth === 600 && i.naturalHeight === 800;
  }),
);
const m = await mk(320, 640);
const e = await m.locator('#photoempty').boundingBox();
const cut = await m
  .locator('#photoempty')
  .evaluate(b => [...b.children].some(x => x.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom - 4));
ok('placeholder fits a small phone', e.width <= 320 && e.height >= 140 && !cut, JSON.stringify(e));
const photoSpot = () =>
  m.evaluate(() => [
    Math.round(document.querySelector('#stage .photos').getBoundingClientRect().height),
    Math.round(document.querySelector('#stage .grid').getBoundingClientRect().top + scrollY),
  ]);
const emptySpots = [];
for (const [width, height] of [
  [1380, 750],
  [1100, 600],
  [700, 900],
  [320, 640],
]) {
  await m.setViewportSize({ width, height });
  emptySpots.push([width, height, await photoSpot()]);
}
await addPhotos(m, [big, tall, small]);
const shifted = [];
for (const [width, height, before] of emptySpots) {
  await m.setViewportSize({ width, height });
  const after = await photoSpot();
  if (after.join() !== before.join()) shifted.push(`${width}: ${before} / ${after}`);
}
ok('the empty place is as large as the photos, so the dates stay put', !shifted.length, shifted.join('; '));
const o = await m.evaluate(() => [
  document.documentElement.scrollWidth,
  [...document.querySelectorAll('#stage .photos button')].filter(e => e.offsetParent && (e.offsetHeight < 44 || e.offsetWidth < 44)).length,
]);
ok('mobile 320', o[0] <= 320 && !o[1], o.join());
/* No frame is squeezed flat, whatever the window and the number of photos. */
const flat = [];
for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1000, 600],
  [820, 1100],
  [700, 900],
  [375, 812],
]) {
  await m.setViewportSize({ width, height });
  const r = await m.evaluate(() =>
    [...document.querySelectorAll('#stage .photos img')].map(i => i.getBoundingClientRect()).map(b => +(b.width / b.height).toFixed(2)),
  );
  if (r.some(x => x > 2 || x < 0.5)) flat.push(`${width}x${height}: ${r}`);
}
ok('photos keep a natural shape', !flat.length, flat.join(' | '));
await m.setViewportSize({ width: 375, height: 812 });
await m.screenshot({ path: out + '/m-calendar.png', fullPage: true });
// adding photos from the year, without opening the month
for (const [w, h] of [
  [1200, 900],
  [375, 812],
]) {
  const y = await mk(w, h),
    at = `from the year at ${w}px`;
  await openMonth(y, null);
  const add = async (m, files) => {
    const [chooser] = await Promise.all([y.waitForEvent('filechooser'), y.click(`[data-photo="${m}"]`)]);
    await chooser.setFiles(files);
    await y.waitForFunction(() => !document.querySelector('.addphoto:disabled'));
  };
  /* Right behind the name, or behind the last photo. */
  const behind = async m => {
    const gap = await y.evaluate(m => {
      const open = document.querySelector(`[data-month="${m}"]`),
        images = open.querySelectorAll('img'),
        range = document.createRange();
      range.selectNodeContents(open.querySelector('b') || open);
      const end = images.length ? images[images.length - 1].getBoundingClientRect().right : range.getBoundingClientRect().right;
      return document.querySelector(`[data-photo="${m}"] svg`).getBoundingClientRect().left - end;
    }, m);
    const [a, b] = await y.evaluate(
      m => [`[data-photo="${m}"] svg`, '#yearbox img'].map(s => document.querySelector(s)?.getBoundingClientRect().height),
      m,
    );
    /* On a phone it stands at the end of the row, over the last day of the week. */
    const end = await y.evaluate(m => {
      const right = q => document.querySelector(q).getBoundingClientRect().right;
      return right(`[data-month="${m}"]`) - right(`[data-photo="${m}"] svg`);
    }, m);
    if (w < 600) return gap > 9 && end >= 0 && end <= 4 && a <= 22 ? '' : `${m}: ${gap} ${end} ${a}`;
    return gap >= 1 && gap <= 9 && (!b || a === b) ? '' : `${m}: ${gap} ${a} ${b}`;
  };
  const minis = m => y.locator(`[data-month="${m}"] img`).count();
  const buttons = await y.locator('.addphoto').evaluateAll(l => l.map(b => [b.getAttribute('aria-label'), b.offsetWidth, b.offsetHeight]));
  const least = w < 600 ? 44 : 24;
  ok(
    `${at}: a named button for every month`,
    buttons.length === 12 && buttons[4][0] === 'Tambah foto ke Mei' && buttons.every(b => b[1] >= least && b[2] >= least),
    JSON.stringify(buttons[4]),
  );
  const near = [await behind(4), await behind(8)];
  await add(4, [big, tall]);
  near.push(await behind(4));
  ok(`${at}: the empty place is behind the name or the last photo, on a phone at the end of the row`, !near.join(''), near.join(' | '));
  ok(
    `${at}: photos land in that month, the year stays`,
    (await minis(4)) === 2 && (await y.locator('#yearbox img').count()) === 2 && (await y.isVisible('#yearbox')),
  );
  ok(`${at}: focus stays on the button`, (await y.evaluate(() => document.activeElement.dataset.photo)) === '4');
  await y.waitForTimeout(80);
  ok(`${at}: it is announced`, (await y.textContent('#live')) === '2 foto ditambahkan ke Mei.', await y.textContent('#live'));
  await checkAxe(y, `${at}: axe`);
  await add(4, [{ name: 'rusak.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }]);
  ok(`${at}: a broken file is explained there`, (await y.isVisible('#yearphoto-e')) && (await minis(4)) === 2);
  await add(4, [big, tall]);
  ok(
    `${at}: a full month has no button, the message is gone`,
    (await minis(4)) === 4 && !(await y.locator('[data-photo="4"]').count()) && (await y.isHidden('#yearphoto-e')),
  );
  await y.click('[data-month="4"]');
  await y.waitForSelector('#stage .photos img');
  ok(
    `${at}: they are in the month, with the guide for the first visit`,
    (await y.locator('#stage .photos img').count()) === 4 && (await y.locator('.coach').count()) === 1,
  );
}
await finish();
