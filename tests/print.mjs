/* Print files: three formats, page size and order, photos, long names, failures. Then the user's own calendar. */
import { readFile } from 'node:fs/promises';
import {
  browser,
  url,
  out,
  errs,
  ok,
  checkAxe,
  openMonth,
  openPrint,
  addPhotos,
  typeDate,
  loggedIn,
  feedText,
  finish,
} from './helpers.mjs';

const open = async (seed = {}, { path = '', prepare, ...options } = {}) => {
  const c = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce', ...options });
  await c.addInitScript(s => (localStorage['moment-design'] ??= JSON.stringify(s)), { events: [], ...seed });
  const p = await c.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', e => errs.push(e.message));
  if (prepare) await prepare(p);
  await p.goto(url + path);
  await openMonth(p, 2);
  return p;
};
/* A photo with a red upper half, or one plain colour. */
const add = async (p, colours) => {
  const files = [];
  for (const [top, bottom, w = 1600, h = 2400] of colours) {
    const b64 = await p.evaluate(
      ([top, bottom, w, h]) => {
        const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
          g = c.getContext('2d');
        g.fillStyle = top;
        g.fillRect(0, 0, w, h);
        g.fillStyle = bottom;
        g.fillRect(0, h / 2, w, h / 2);
        return c.toDataURL('image/jpeg', 0.95).split(',')[1];
      },
      [top, bottom, w, h],
    );
    files.push({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') });
  }
  await addPhotos(p, files);
  await p.waitForFunction(n => document.querySelectorAll('#stage .photos img').length === n, colours.length);
};
let files = 0;
const print = async (p, format) => {
  await openPrint(p);
  const [d] = await Promise.all([p.waitForEvent('download'), p.click(`[data-format=${format}]`)]);
  await p.waitForSelector('#done[open]');
  const path = `${out}/${format}-${++files}.pdf`;
  await d.saveAs(path);
  const note = (await p.innerText('#done')).trim();
  if (format === 'wall') await p.screenshot({ path: `${out}/done-wall-${files}.png` });
  await p.click('#donesave');
  await p.click('#closeprint');
  return { name: d.suggestedFilename(), note, bytes: await readFile(path) };
};
/* Reads the file with a parser of its own: through the cross-reference table to the pages, their boxes and images. */
const parse = bytes => {
  const text = bytes.toString('latin1'),
    start = +text.match(/startxref\n(\d+)/)[1];
  const at = [...text.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map(m => +m[1]);
  const object = id => {
    if (!text.startsWith(`${id} 0 obj`, at[id - 1])) throw new Error('wrong offset for object ' + id);
    return text.slice(at[id - 1], text.indexOf('endobj', at[id - 1]));
  };
  const box = (o, name) =>
    o
      .match(new RegExp(`/${name}\\s*\\[([^\\]]+)`))[1]
      .split(' ')
      .map(Number);
  return [...object(2).matchAll(/(\d+) 0 R/g)].map(([, id]) => {
    const page = object(+id);
    const images = [...page.matchAll(/\/I\d+ (\d+) 0 R/g)].map(([, i]) => {
      const head = object(+i),
        from = at[i - 1] + head.indexOf('stream\n') + 7;
      return {
        w: +head.match(/Width (\d+)/)[1],
        h: +head.match(/Height (\d+)/)[1],
        jpg: bytes.subarray(from, from + +head.match(/Length (\d+)/)[1]),
      };
    });
    const draw = [...object(+page.match(/Contents (\d+)/)[1]).matchAll(/q ([\d.]+) 0 0 ([\d.]+) 0 (-?[\d.]+) cm/g)].map(m =>
      m.slice(1).map(Number),
    );
    return { media: box(page, 'MediaBox'), trim: box(page, 'TrimBox'), images, draw };
  });
};
/* Puts a page together as a PDF reader would. Returns colours at points in millimetres from the finished corner, and where the grid starts. */
const look = (p, page, points, from) =>
  p.evaluate(
    async ([media, images, draw, points, from]) => {
      const k = 4,
        mm = 72 / 25.4,
        c = new OffscreenCanvas(Math.round((media[2] / mm) * k), Math.round((media[3] / mm) * k)),
        g = c.getContext('2d', { willReadFrequently: true });
      for (const [i, b64] of images.entries()) {
        const bmp = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob()),
          [w, h, y] = draw[i];
        g.drawImage(bmp, 0, ((media[3] - y - h) / mm) * k, (w / mm) * k, (h / mm) * k);
      }
      const at = (x, y) => [...g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3);
      /* Where the first row of dates starts: the first ink below `from`, in a strip from x to the right edge. */
      let grid = null;
      if (from) {
        const [x, y] = from,
          w = Math.round((media[2] / mm - 6 - x) * k);
        for (let row = Math.round(y * k); row < c.height && grid === null; row++) {
          const line = g.getImageData(Math.round(x * k), row, w, 1).data;
          for (let i = 0; i < line.length; i += 4) if (line[i] < 200) grid = row / k;
        }
      }
      const name = ([r, g, b]) =>
        r > 200 && g > 200 && b > 200
          ? 'light'
          : r > 150 && g < 90
            ? 'red'
            : g > 90 && r < 90 && b < 110
              ? 'green'
              : b > 150 && r < 90
                ? 'blue'
                : `${r},${g},${b}`;
      return { at: points.map(([x, y]) => name(at(x, y))), grid };
    },
    [page.media, page.images.map(i => i.jpg.toString('base64')), page.draw, points, from],
  );
const RED = ['#d02020', '#d02020'],
  GREEN = ['#20a040', '#20a040'],
  BLUE = ['#2040d0', '#2040d0'];

async function formats() {
  const p = await open({ events: [{ name: 'Ulang Tahun Ibu', date: '2027-03-17' }] });
  await add(p, [RED, GREEN, BLUE]);
  /* Per format: the size, the place of the photos, a point in each photo, and the file name. */
  for (const [format, w, h, [x, y, pw, ph], spots, file] of [
    [
      'wall',
      320,
      480,
      [18, 26, 284, 206],
      [
        [0.3, 0.5],
        [0.85, 0.2],
        [0.85, 0.8],
      ],
      'dinding',
    ],
    [
      'desk',
      210,
      150,
      [10, 15, 92, 125],
      [
        [0.5, 0.3],
        [0.2, 0.85],
        [0.8, 0.85],
      ],
      'meja',
    ],
    [
      'mini',
      105,
      148,
      [7, 13, 91, 54],
      [
        [0.3, 0.5],
        [0.85, 0.2],
        [0.85, 0.8],
      ],
      'meja-kecil',
    ],
  ]) {
    const f = await print(p, format),
      pages = parse(f.bytes),
      mm = v => (v * 25.4) / 72;
    ok(`${format}: 12 pages in one PDF`, f.name === `yoryer-27-${file}.pdf` && pages.length === 12, f.name + ' ' + pages.length);
    ok(
      `${format}: every page exactly ${w} x ${h} mm`,
      pages.every(q => Math.abs(mm(q.media[2]) - w) < 0.01 && Math.abs(mm(q.media[3]) - h) < 0.01 && q.trim.join() === q.media.join()),
    );
    ok(
      `${format}: 300 dpi, strips small enough for a phone`,
      pages.every(q => q.images.every(i => Math.abs(i.w / (w / 25.4) - 300) < 0.5 && i.w * i.h < 16.7e6)),
    );
    const points = spots.map(([a, b]) => [x + pw * a, y + ph * b]);
    const march = await look(p, pages[2], points);
    ok(`${format}: photos in the order of the screen`, march.at.join() === 'red,green,blue', march.at.join());
    const edges = [];
    for (const page of pages)
      edges.push(
        ...(
          await look(p, page, [
            [2, 2],
            [w - 2, 2],
            [2, h - 2],
            [w - 2, h - 2],
            [w / 2, 5],
            [w / 2, h - 5],
            [4, h / 2],
            [w - 4, h / 2],
          ])
        ).at,
      );
    ok(
      `${format}: paper stays white along the edge and at the spiral`,
      edges.every(c => c === 'light'),
    );
    ok(
      `${format}: other months without these photos`,
      (await look(p, pages[3], points)).at.every(c => !['red', 'green', 'blue'].includes(c)),
    );
  }
  // the same choices give the same file, and moving a photo moves it in print too
  const one = await open();
  await add(one, [['#d02020', '#2040d0']]);
  const middle = async bytes =>
    (
      await look(one, parse(bytes)[2], [
        [160, 105],
        [160, 150],
      ])
    ).at.join();
  const first = await print(one, 'wall'),
    again = await print(one, 'wall');
  ok('printing twice gives the same file', first.bytes.equals(again.bytes));
  ok('the middle of the photo by default', (await middle(first.bytes)) === 'red,blue', await middle(first.bytes));
  await one.focus('#stage .photos img');
  for (let i = 0; i < 25; i++) await one.keyboard.press('ArrowDown');
  ok('a moved photo moves in print', (await middle((await print(one, 'wall')).bytes)) === 'blue,blue');
  ok('no warning for a large enough photo on the small one', !(await print(one, 'mini')).note.includes('Maret'));
  const small = await open();
  await add(small, [['#d02020', '#2040d0', 500, 400]]);
  const { note } = await print(small, 'wall');
  ok('a photo too small for the format is named', note.includes('terlalu kecil') && note.includes('Maret'), note);
}

async function noPhotos() {
  const names = Array.from({ length: 9 }, (_, i) => ({ name: i + 'W'.repeat(27), date: '2027-03-17' }));
  const p = await open({ events: names });
  for (const format of ['wall', 'desk', 'mini']) {
    const pages = parse((await print(p, format)).bytes);
    const w = (pages[0].media[2] * 25.4) / 72;
    const tops = new Set();
    for (const page of pages) tops.add(Math.round((await look(p, page, [], [w * 0.05, 5])).grid));
    ok(`${format}: without photos the month starts at the top of every page`, tops.size === 1 && [...tops][0] < 40, [...tops].join());
  }
}

/* The list on a page: every mark is explained, in the order of the dates, and nothing of the user's is left out. */
async function lists() {
  const p = await open(
    {
      events: [
        { name: 'Ulang Tahun Ayah', date: '2027-05-12' },
        { name: 'Arisan', date: '2027-05-23' },
      ],
    },
    {
      prepare: p =>
        p.route(url, async r => {
          const body = (await (await r.fetch()).text()).replace(
            'function drawPage(',
            'window.pages = () => [printPlans(), FORMATS, drawPage];\nfunction drawPage(',
          );
          await r.fulfill({ contentType: 'text/html', body });
        }),
    },
  );
  const r = await p.evaluate(() => {
    const [plans, formats, draw] = window.pages(),
      cut = [];
    for (const [id, f] of Object.entries(formats))
      for (const plan of plans) {
        const g = document.createElement('canvas').getContext('2d'),
          write = g.fillText.bind(g);
        g.fillText = (t, ...a) => (/^\+\d+ lagi$/.test(t) && cut.push(id + ' ' + plan.name), write(t, ...a));
        draw(g, 2, f, plan, []);
        const photo = Object.assign(document.createElement('canvas'), { width: 40, height: 30 });
        draw(g, 2, f, { ...plan, photos: [{ pos: { x: 50, y: 50 } }] }, [photo]);
      }
    const orphans = plans.flatMap(q =>
      q.days.filter(d => (d.own.length || d.hol || d.joint || d.rest) && !q.list.some(e => e.at <= d.d)).map(d => d.date),
    );
    return {
      may: plans[4].list.map(e => e.when + ' ' + e.name),
      sorted: plans.every(q => q.list.every((e, i) => !i || q.list[i - 1].at <= e.at)),
      orphans,
      cut,
    };
  });
  ok(
    'list: own dates, holidays and joint leave',
    ['12 Ulang Tahun Ayah', '23 Arisan', '1 Hari Buruh Internasional'].every(t => r.may.includes(t)) &&
      r.may.some(t => t.endsWith('Cuti bersama')),
    r.may.join('; '),
  );
  ok(
    'list: breaks with the leave to take',
    r.may.some(t => /^\d+-\d+ Libur panjang.*, ambil cuti \d/.test(t)),
    r.may.join('; '),
  );
  ok('list: in the order of the dates, every mark explained', r.sorted && !r.orphans.length, r.orphans.join());
  ok('list: everything fits in all formats, with and without a photo', !r.cut.length, r.cut.join());
}

async function sheetSteps() {
  const p = await open({}, { viewport: { width: 375, height: 812 } });
  await openPrint(p);
  await checkAxe(p, 'axe formats on a phone');
  await p.keyboard.press('Escape');
  ok('Escape closes, focus returns', (await p.isHidden('#print')) && (await p.evaluate(() => document.activeElement.id)) === 'printout');
  await openPrint(p);
  const loose = await p.locator('.format').evaluateAll(l =>
    l
      .filter(b => {
        const a = b.getBoundingClientRect(),
          c = b.querySelector('.huepic,.leafpic').getBoundingClientRect(),
          t = b.querySelector('b').getBoundingClientRect();
        return c.top - 3 < a.top + 8 || c.bottom + 4 > a.bottom - 8 || c.right > t.left - 8;
      })
      .map(b => b.dataset.format),
  );
  ok('each picture, with its wire and leaves, stays inside its row', !loose.length, loose.join());
  const hues = await p.locator('.format').evaluateAll(l =>
    l.map(b => {
      const s = getComputedStyle(b.querySelector('.huepic,.leafpic.hue i')),
        t = b.querySelector('.huepic,.leafpic'),
        page = b.querySelector('.leaves')?.getBoundingClientRect(),
        r = t.getBoundingClientRect();
      return [
        s.backgroundImage,
        r.width === 60 &&
          r.height === 60 &&
          (!page || (page.left > r.left + 4 && page.right < r.right - 4 && page.top > r.top + 6 && page.bottom < r.bottom - 6)),
      ];
    }),
  );
  ok(
    'every picture has a colour of its own, on a tile of one size',
    new Set(hues.map(h => h[0])).size === 4 && hues.every(h => h[1]),
    JSON.stringify(hues),
  );
  const rows = await p.locator('.format').evaluateAll(l => l.map(b => [b.querySelector('b').textContent, b.offsetWidth, b.offsetHeight]));
  ok(
    'the device comes first, equal to the printed formats',
    rows.map(r => r[0]).join() === 'Kalender di perangkat,Kalender dinding,Kalender meja,Kalender meja kecil' &&
      new Set(rows.map(r => r.slice(1).join())).size === 1,
    JSON.stringify(rows),
  );
  const parts = await p
    .locator('#formats section')
    .evaluateAll(l =>
      l.map(s => document.getElementById(s.getAttribute('aria-labelledby')).textContent + s.querySelectorAll('.format').length),
    );
  ok('two parts: digital, then physical', parts.join() === 'Digital1,Fisik3', parts.join());
  await p.screenshot({ path: `${out}/formats.png` });
  let files = 0;
  p.on('download', () => files++);
  await p.click('[data-format=device]');
  await p.waitForSelector('#done[open]');
  ok(
    'the calendar app opens with the calendar, and nothing is downloaded',
    !files &&
      (await p.innerText('#donetitle')) === 'Satu langkah lagi' &&
      (await p.innerText('#opensub')) === 'Buka Kalender' &&
      /^webcal:\/\/\S+$/.test((await p.evaluate(() => window.apps)).join(' ')) &&
      (await p.isHidden('#opengoogle')) &&
      (await p.isHidden('#otherdevice')) &&
      (await p.isHidden('#opencal')),
  );
  await checkAxe(p, 'axe after the calendar file');
  await p.screenshot({ path: `${out}/done-file.png` });
  await p.click('#donesave');
  ok('focus goes back to the choice', (await p.evaluate(() => document.activeElement.dataset.format)) === 'device');
  await Promise.all([p.waitForEvent('download'), p.click('[data-format=mini]')]);
  await p.waitForSelector('#done[open]');
  ok(
    'after a print file a pop-up offers to open it',
    (await p.innerText('#donetitle')) === 'Kalender meja kecil sudah diunduh' &&
      (await p.innerText('#donetext')).includes('yoryer-27-meja-kecil.pdf') &&
      (await p.locator('#done :is(a,button):visible').allInnerTexts()).join() === 'Buka PDF,Mengerti' &&
      (await p.isHidden('#donelow')) &&
      !(await p.innerText('#printnote')),
  );
  ok('focus is on opening it', (await p.evaluate(() => document.activeElement.id)) === 'doneopen');
  ok(
    'the button leads to the file itself',
    await p.evaluate(async () => {
      const a = document.querySelector('#doneopen'),
        blob = await (await fetch(a.href)).blob();
      return a.target === '_blank' && blob.type === 'application/pdf' && (await blob.slice(0, 5).text()) === '%PDF-';
    }),
  );
  await checkAxe(p, 'axe after saving');
  await p.screenshot({ path: `${out}/done-pdf.png` });
  await p.keyboard.press('Escape');
  ok(
    'Escape closes only the pop-up, the choices stay',
    (await p.isHidden('#done')) &&
      (await p.isVisible('#print')) &&
      (await p.locator('.format:enabled').count()) === 4 &&
      (await p.evaluate(() => document.activeElement.dataset.format)) === 'mini',
  );
  await p.click('#closeprint');
  await p.evaluate(() => (HTMLCanvasElement.prototype.toBlob = f => f(null)));
  await openPrint(p);
  await p.click('[data-format=mini]');
  await p.waitForFunction(() => document.querySelector('#printnote').textContent.startsWith('File cetaknya belum jadi'));
  ok('failure is explained and can be tried again', await p.isEnabled('[data-format=mini]'));
}

/* Every system gets the app it has, and changes that come later reach it. */
async function systems() {
  const agent = os => `Mozilla/5.0 (${os}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36`;
  for (const [os, name, about] of [
    ['Windows NT 10.0; Win64; x64', 'Windows', 'Langsung masuk ke Outlook, tanpa foto'],
    ['iPhone; CPU iPhone OS 20_0 like Mac OS X', 'iPhone', 'Langsung masuk ke Kalender Apple, tanpa foto'],
    ['Linux; Android 15', 'Android', ''],
  ]) {
    const c = await browser.newContext({ viewport: { width: 1200, height: 850 }, userAgent: agent(os) });
    await c.route('https://accounts.google.com/**', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
    const p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message));
    p.setDefaultTimeout(10000);
    await p.goto(url + 'google');
    await loggedIn(p);
    await p.click('#printout');
    await p.waitForSelector('[data-format=google]');
    const row = p.locator('[data-format=device]');
    ok(`${name}: the row of its own app`, about ? (await row.innerText()).includes(about) : !(await row.count()));
    if (about) {
      await row.click();
      await p.waitForSelector('#done[open]');
      const [to] = await p.evaluate(() => window.apps);
      ok(
        `${name}: that app opens`,
        name === 'Windows' ? to.startsWith('https://outlook.live.com/calendar/0/addfromweb?url=http') : /^webcal:/.test(to),
        to,
      );
      ok(`${name}: a file only where the way in can fail`, (await p.isVisible('#otherdevice')) === (name === 'Windows'));
      await checkAxe(p, `axe ${name}`);
      if (name === 'iPhone') {
        const breaks = text => (text.match(/UID:break-/g) ?? []).length,
          before = breaks(await feedText(p));
        await p.click('#donesave');
        await p.click('#closeprint');
        await typeDate(p, 'Kondangan', '2027-08-16');
        await p.waitForTimeout(2200);
        const now = await p.evaluate(to => fetch(to.replace('webcal:', location.protocol)).then(r => r.text()), to);
        ok(
          'a new event and the breaks it changes reach the app by themselves',
          /SUMMARY:Kondangan/.test(now) && /cuti|Libur panjang/.test(now) && breaks(now) >= before,
          String(before),
        );
      }
    }
    await c.close();
  }
  /* Offline: said, and it can be tried again. */
  const p = await open({ events: [] });
  await openPrint(p);
  await p.route('**/api/feed*', r => r.abort());
  await p.click('[data-format=device]');
  await p.waitForFunction(() => /belum bisa disiapkan/.test(document.querySelector('#printnote').textContent));
  ok(
    'no connection: it says so, and no app opens',
    (await p.isHidden('#done')) && !(await p.evaluate(() => window.apps)) && (await p.isEnabled('[data-format=device]')),
  );
}
/* A stand-in for Google: the sign-in script and the calendar service. Nothing leaves the test. */
async function google() {
  const calendars = new Map(),
    calls = [],
    sent = [],
    outside = [];
  let answer = 'yes',
    broken = false,
    refuse = false,
    slow = 0,
    busy = 0,
    hold = 0;
  const prepare = async p => {
    p.on('request', r => !r.url().startsWith(url) && !/^(blob|data):/.test(r.url()) && outside.push(r.url()));
    await p.exposeFunction('answer', () => answer);
    await p.route('https://accounts.google.com/gsi/client', r =>
      r.fulfill({
        contentType: 'text/javascript',
        body: `window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:async()=>{(window.asked??=[]).push([o.login_hint,o.prompt]);const a=await answer();a==='yes'?o.callback({access_token:'T',scope:o.scope}):a==='unticked'?o.callback({access_token:'T',scope:'openid'}):o.error_callback({type:a==='blocked'?'popup_failed_to_open':'popup_closed'})}})}}}`,
      }),
    );
    /* Google gives a time back as a moment with its distance to UTC. */
    const moment = x => (x?.dateTime ? { dateTime: new Date(x.dateTime).toISOString() } : x),
      given = e => ({ ...e, start: moment(e.start), end: moment(e.end) });
    const one = (method, path, body) => {
      const [, calendar, , id] = path.split('?')[0].split('/').filter(Boolean);
      if (!calendar) {
        const key = 'cal' + (calendars.size + 1);
        calendars.set(key, { ...body, events: new Map() });
        return [200, { id: key }];
      }
      const events = calendars.get(calendar)?.events;
      if (!events) return [404];
      if (method === 'GET') return [200, { items: [...events.values()].map(given) }];
      if (method === 'DELETE') return [events.delete(id) ? 204 : 410];
      if (method === 'POST' && events.has(body.id)) return [409];
      if (!/^[a-v0-9]{5,1024}$/.test(body.id)) return [400];
      events.set(body.id, body);
      return [200, body];
    };
    await p.route('https://www.googleapis.com/**', async r => {
      const q = r.request(),
        path = new URL(q.url()).pathname.replace('/calendar/v3', ''),
        send = (status, json) => r.fulfill({ status, headers: { 'access-control-allow-origin': '*' }, ...(json && { json }) });
      if (q.method() === 'OPTIONS')
        return r.fulfill({
          status: 204,
          headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' },
        });
      calls.push(q.method());
      if (broken) return send(500);
      if (refuse) return send(403, { error: { status: 'PERMISSION_DENIED' } });
      if (slow) return (slow--, send(slow ? 429 : 403, { error: { errors: [{ reason: 'rateLimitExceeded' }] } }));
      if (q.headers().authorization !== 'Bearer T') return send(401);
      if (path !== '/batch') return send(...one(q.method(), path, q.postDataJSON()));
      const edge = q.headers()['content-type'].split('boundary=')[1],
        parts = q
          .postData()
          .split('--' + edge)
          .slice(1, -1);
      sent.push(parts.length);
      const answers = parts.map(text => {
        const [, n] = text.match(/Content-ID: <e(\d+)>/),
          [, method, path] = text.match(/\r\n\r\n(\w+) \/calendar\/v3(\S+)\r\n/),
          json = text.match(/\{.*\}/)?.[0],
          [status, body] =
            busy > 0
              ? (busy--, [403, { error: { errors: [{ reason: 'rateLimitExceeded' }] } }])
              : one(method, path, json && JSON.parse(json));
        return `--x\r\nContent-Type: application/http\r\nContent-ID: <response-e${n}>\r\n\r\nHTTP/1.1 ${status} X\r\n\r\n${body ? JSON.stringify(body) : ''}\r\n`;
      });
      await new Promise(go => setTimeout(go, hold));
      return r.fulfill({
        status: 200,
        headers: { 'access-control-allow-origin': '*', 'content-type': 'multipart/mixed; boundary=x' },
        body: answers.reverse().join('') + '--x--',
      });
    });
  };
  const events = [
    { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
    { name: 'Kumpul', date: '2027-12-31' },
    { name: 'Rapat', date: '2027-02-13', at: '23:30' },
  ];
  const p = await open({ events }, { path: 'google', prepare });
  const stick = async () => {
    await openPrint(p);
    await p.click('[data-format=google]');
    await p.waitForFunction(() => !document.querySelector('[data-format=google]').disabled || document.querySelector('#done').open);
    const done = await p.isVisible('#done');
    const note = await p.innerText(done ? '#donetext' : '#printnote');
    if (done) {
      await checkAxe(p, 'axe added to Google');
      await p.click('#donesave');
    }
    await p.click('#closeprint');
    return { note, done };
  };
  ok('nothing is sent before the sheet opens', !outside.length, outside.join());
  await p.click('#printout');
  ok(
    'logging in comes before the choices, also for Google Calendar',
    (await p.isVisible('#sharesheet')) && (await p.isHidden('#print')) && !calls.length,
  );
  await p.click('#closeshare');
  answer = 'no';
  let r = await stick();
  const [hint, prompt] = await p.evaluate(() => window.asked[0]);
  ok(
    'Google is told which account, so nobody chooses it again',
    prompt === '' && hint === (await p.evaluate(() => JSON.parse(localStorage['moment-account']).session.email)),
    `${hint} ${prompt}`,
  );
  ok('permission refused: nothing added', r.note.startsWith('Izin Google dibatalkan') && !r.done && !calls.length, r.note);
  answer = 'unticked';
  r = await stick();
  ok('permission not ticked: it says so', r.note.startsWith('Izin kalender belum dicentang') && !calls.length, r.note);
  answer = 'blocked';
  r = await stick();
  ok('window blocked: it says so', r.note.startsWith('Browser memblokir') && !calls.length, r.note);
  answer = 'yes';
  slow = 2;
  busy = 3;
  r = await stick();
  ok(
    'too fast for Google: it waits, and sends only what was refused again',
    r.done && !slow && sent.length === 2 && sent[1] === 3,
    sent.join(),
  );
  ok('all events go in one request', sent[0] > 20 && calls.length === 5, `${sent} ${calls}`);
  const list = () => [...calendars.get('cal' + calendars.size).events.values()];
  const own = name => list().find(e => e.summary === name);
  ok(
    'added in one press, to a calendar of its own',
    r.done && r.note.includes('yoryer 27') && calendars.get('cal1').summary === 'yoryer 27',
    r.note,
  );
  ok('events are whole days', own('Ulang Tahun Ibu').start.date === '2027-01-12' && own('Ulang Tahun Ibu').end.date === '2027-01-13');
  ok(
    'an event with a time is at that time, in the time zone of the user',
    own('Rapat').start.dateTime === '2027-02-13T23:30:00' &&
      own('Rapat').end.dateTime === '2027-02-14T00:30:00' &&
      own('Rapat').start.timeZone === Intl.DateTimeFormat().resolvedOptions().timeZone &&
      !own('Rapat').start.date,
    JSON.stringify(own('Rapat')),
  );
  ok('the last day of the year ends in the next', own('Kumpul').end.date === '2028-01-01', own('Kumpul').end.date);
  ok('holidays and breaks too', list().some(e => e.summary.includes('Idul Fitri')) && list().length > 20, String(list().length));
  await openPrint(p);
  ok(
    'Google Calendar first, the device after it',
    (await p.locator('section[aria-labelledby=digital] .format b').allInnerTexts()).join() === 'Google Calendar,Kalender di perangkat' &&
      (await p.isVisible('[data-format=google] .brandpic svg')) &&
      !(await p.locator('[data-format=device] .brandpic').count()),
  );
  await checkAxe(p, 'axe with Google');
  await p.screenshot({ path: `${out}/google.png` });
  await p.click('#closeprint');
  const before = list().length;
  calls.length = sent.length = 0;
  answer = 'no';
  r = await stick();
  ok(
    'a second time only asks what is there, without the window of Google',
    r.done && calls.join() === 'GET' && !sent.length,
    `${calls} ${r.note}`,
  );
  answer = 'yes';
  ok('a second time nothing doubles', calendars.size === 1 && list().length === before, `${calendars.size} ${list().length} ${before}`);
  await p.evaluate(() => {
    const d = JSON.parse(localStorage['moment-design']);
    localStorage['moment-design'] = JSON.stringify({ ...d, events: d.events.filter(e => e.name !== 'Kumpul') });
  });
  calendars.get('cal1').events.set('someoneelse', { summary: 'Punya sendiri' });
  await p.reload();
  await p.waitForSelector('.grid', { state: 'visible' });
  await stick();
  ok('an event deleted here is deleted there, others stay', !own('Kumpul') && !!own('Punya sendiri') && !!own('Ulang Tahun Ibu'));
  own('Ulang Tahun Ibu').summary = 'Diubah di Google';
  hold = 700;
  await openPrint(p);
  await p.click('[data-format=google]');
  await p.waitForFunction(() => document.querySelector('.state[data-kind=busy] small')?.textContent === '0 dari 1 acara');
  ok(
    'the card says what is being done and how far it is',
    (await p.innerText('.state b')) === 'Memasukkan ke Google Calendar' && (await p.isVisible('.state .bar')),
  );
  await p.screenshot({ path: `${out}/busy.png` });
  await p.waitForSelector('#done[open]');
  ok('only what differs is sent', sent.at(-1) === 1 && !!own('Ulang Tahun Ibu'));
  await p.click('#donesave');
  await p.click('#closeprint');
  hold = 0;
  calendars.get('cal1').events = undefined;
  await stick();
  ok('a calendar deleted in Google is made again', calendars.size === 2 && !!own('Ulang Tahun Ibu'));
  refuse = true;
  r = await stick();
  ok('refused by Google: it says so', r.note.startsWith('Google belum menerima') && !r.done, r.note);
  refuse = false;
  broken = true;
  r = await stick();
  ok('a failure is told, not hidden', r.note.startsWith('Google Calendar belum bisa dihubungi') && !r.done, r.note);
}

await Promise.all(
  [formats(), noPhotos(), lists(), sheetSteps(), google(), systems()].map(q =>
    q.catch(e => ok('suite finished', false, e.message.slice(0, 600))),
  ),
);
await finish();
