/* What was just done is shown for a moment, and the events on a date and the main button say what they are. */
import { browser, url, errs, ok, checkAxe, addPhotos, holdDelete, openMonth, shortPress, finish, addFour, openMore } from './helpers.mjs';

const mk = async (width, height, events = [], options = {}) => {
  const c = await browser.newContext({ viewport: { width, height }, ...options });
  await c.addInitScript(e => (localStorage['moment-design'] ??= JSON.stringify({ events: e })), events);
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  return p;
};
const says = async (p, text) => {
  const found = await p
    .waitForFunction(t => document.querySelector('#toast:popover-open')?.innerText.trim() === t, text, { timeout: 4000 })
    .catch(() => null);
  ok(`message: ${text}`, !!found, await p.evaluate(() => document.querySelector('#toast').textContent));
};
const day = d => `#stage [data-date="${d}"]`;
const three = ['Kumpul Keluarga', 'Buka bersama', 'Arisan'].map((name, i) => ({ name, date: i < 2 ? '2027-03-10' : '2027-04-21' }));

async function messages() {
  const p = await mk(1280, 720);
  await addFour(p);
  await says(p, '2 Juni ditandai: Ulang Tahun Ayah.');
  await checkAxe(p, 'axe with a message');
  await p.click('#add');
  ok('an open sheet clears the old message', await p.isHidden('#toast'));
  await p.fill('#ename', 'Rapat');
  await p.click('#savenote');
  await says(p, '1 Januari ditandai: Rapat.');
  await p.click('#datelist button');
  await p.fill('#ename', 'Rapat besar');
  await p.click('#savenote');
  await says(p, 'Rapat besar disimpan.');
  await p.click('#datelist button');
  const gone = says(p, 'Rapat besar dihapus.');
  await holdDelete(p);
  await gone;
  const since = Date.now();
  await p.waitForSelector('#toast', { state: 'hidden', timeout: 6000 });
  ok('it leaves by itself within two and a half seconds', Date.now() - since < 2500, String(Date.now() - since));
  await openMonth(p, 0);
  const picture = await p.evaluate(() => {
    const c = Object.assign(document.createElement('canvas'), { width: 1600, height: 500 });
    c.getContext('2d').fillRect(0, 0, 1600, 500);
    return c.toDataURL('image/jpeg').split(',')[1];
  });
  const file = { name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(picture, 'base64') };
  await addPhotos(p, [file, file]);
  await says(p, '2 foto ditambahkan ke Januari.');
  await p.locator('.more').nth(1).click();
  await p.click('#photofirst');
  await says(p, 'Foto 2 sekarang foto pertama.');
  await p.focus('#stage .photos img');
  await p.keyboard.press('ArrowRight');
  await p.keyboard.press('ArrowRight');
  await says(p, 'Posisi foto disimpan.');
  await p.locator('.more').first().click();
  await p.click('#photodelete');
  ok(
    'one press on Hapus foto only asks to hold',
    (await p.locator('.more').count()) === 2 && (await p.innerText('#photodelete .holdtext')) === 'Tahan selama 2 detik',
  );
  await p.waitForTimeout(1300);
  ok('let go early, the button for a photo says Hapus foto again', (await p.innerText('#photodelete .holdtext')) === 'Hapus foto');
  for (const [ms, most] of [
    [0, 12],
    [60, 18],
    [400, 40],
  ]) {
    const fill = await shortPress(p, '#photodelete', ms);
    ok(
      `a photo: after ${ms} ms the fill came no further than the press was long`,
      fill.most <= most && fill.last === 0,
      JSON.stringify(fill),
    );
  }
  await p.mouse.down();
  await p.waitForFunction(() => document.querySelectorAll('#stage .more').length === 1);
  await p.mouse.up();
  await says(p, 'Foto dihapus.');
  ok('and there is no undo', (await p.getByText('Kembalikan foto').count()) === 0);
  await p.click('#home');
  await says(p, 'Kalender sudah dimuat ulang.');
  await p.click('#me');
  await openMore(p);
  await p.click('[data-lang=en]');
  await says(p, 'Language changed to English.');
}

async function dates() {
  const p = await mk(1280, 720, three);
  await openMonth(p, 3);
  await p.click(day('2027-04-21'));
  ok(
    'one event: named as yours, with what a press does',
    /^Arisan\s+Acara Anda\s+Ubah$/.test(await p.locator('#notelist button').innerText()),
    await p.locator('#notelist button').innerText(),
  );
  await p.keyboard.press('Escape');
  await openMonth(p, 2);
  await p.click(day('2027-03-10'));
  ok(
    'more events: the same rows, all of them at once',
    (await p.locator('#notelist button:visible').allInnerTexts()).map(t => t.replace(/\s+/g, ' ')).join() ===
      'Kumpul Keluarga Acara Anda Ubah,Buka bersama Acara Anda Ubah',
  );
  await checkAxe(p, 'axe events on a date');
  await p.locator('#notelist button').nth(1).click();
  ok('and each opens to be changed', (await p.inputValue('#ename')) === 'Buka bersama');
}

async function button() {
  const many = Array.from({ length: 40 }, (_, i) => ({
    name: 'Acara ' + i,
    date: `2027-${String((i % 12) + 1).padStart(2, '0')}-1${i % 9}`,
  })).sort((a, b) => a.date.localeCompare(b.date));
  for (const [w, h] of [
    [1280, 720],
    [1100, 700],
    [900, 720],
    [600, 800],
    [375, 780],
    [360, 700],
    [320, 640],
  ])
    for (const events of [[], many]) {
      const p = await mk(w, h, events, w < 600 ? { hasTouch: true, isMobile: true } : {});
      const look = () =>
        p.evaluate(() => {
          const box = q => document.querySelector(q).getBoundingClientRect(),
            a = box('#add'),
            all = ['#home', '#search', '#printout', '#share', '#me', '#add', '.pager'].map(q => [q, box(q)]).filter(([, r]) => r.width);
          const hit = [];
          all.forEach(([q, r], i) =>
            all
              .slice(i + 1)
              .forEach(
                ([t, s]) => r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1 && hit.push(q + t),
              ),
          );
          return {
            word: document.querySelector('#add').innerText.trim(),
            seen: a.top >= 0 && a.bottom <= innerHeight && a.left >= 0 && a.right <= innerWidth,
            inPanel: !!document.querySelector('.mine #add'),
            low: innerHeight - a.bottom,
            hit,
            wide: document.documentElement.scrollWidth > innerWidth,
          };
        });
      const y = await look();
      ok(
        `${w}px, ${events.length} events: Tambah acara in words and in sight`,
        y.word === 'Tambah acara' && y.seen && !y.hit.length && !y.wide && y.inPanel === w >= 1100 && y.low < 50,
        JSON.stringify(y),
      );
      if (events.length && w >= 1100) {
        await p.locator('#mine .group').evaluate(e => (e.scrollTop = 1e6));
        ok(`${w}px: it stays while the list scrolls`, (await look()).low === y.low);
        await p.waitForSelector('#below', { state: 'hidden' });
        await p.locator('#mine .group').evaluate(e => (e.scrollTop = 0));
        await p.waitForSelector('#below', { state: 'visible' });
        ok(`${w}px: only a fade shows that there is more`, !(await p.innerText('#below')) && !(await p.locator('#below *').count()));
      }
      await openMonth(p, 4);
      const m = await look();
      ok(`${w}px: in a month too, floating at the bottom`, m.seen && !m.hit.length && !m.wide && m.low < 50, JSON.stringify(m));
      if (w >= 1100) ok(`${w}px: at the same height as in the year`, Math.abs(m.low - y.low) < 1, `${y.low} ${m.low}`);
      /* January has six weeks, May too, February five. */
      if (w >= 800)
        for (const month of [0, 1, 4]) {
          await p.evaluate(m => (location.hash = `#2027-0${m + 1}`), month);
          await p.waitForFunction(m => document.querySelector(`#stage [data-date^="2027-0${m + 1}"]`), month);
          const under = await p.evaluate(() => {
            const a = document.querySelector('#add').getBoundingClientRect();
            return [...document.querySelectorAll('#stage :is(.num,.names small)')]
              .filter(e => {
                const r = e.getBoundingClientRect();
                return r.width && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top;
              })
              .map(e => e.textContent);
          });
          ok(`${w}px: the button covers no date in month ${month + 1}`, !under.length, under.join());
        }
      await p.context().close();
    }
  /* In 2027 the phone also has a button for today. */
  for (const w of [375, 390]) {
    const p = await mk(w, 780, many, { hasTouch: true, isMobile: true });
    await p.clock.setFixedTime(new Date('2027-05-20T10:00:00'));
    await p.reload();
    await p.waitForSelector('#yearbox .month');
    const row = await p.evaluate(() => {
      const [t, a] = ['.top>.today', '#add'].map(q => document.querySelector(q).getBoundingClientRect());
      return [t.left, a.left - t.right, innerWidth - a.right];
    });
    ok(`${w}px in 2027: today and a main button that takes the rest of the row`, row.join() === '16,8,16', row.join());
    await openMonth(p, 1);
    const round = await p.evaluate(() =>
      ['#prev', '#next'].every(q => {
        const b = document.querySelector(q),
          r = b.getBoundingClientRect();
        return r.width === r.height && r.width >= 44 && getComputedStyle(b).borderRadius === '50%';
      }),
    );
    ok(`${w}px: the arrows are true circles`, round);
    const free = await p.evaluate(
      () => document.querySelector('#add').getBoundingClientRect().left - document.querySelector('.pager').getBoundingClientRect().right,
    );
    ok(`${w}px in 2027: today, the arrows and Tambah acara fit in one row`, free >= 4, String(free));
  }
}

/* At the bottom in the middle, clear of the buttons that float there. */
const place = async () => {
  for (const [w, h] of [
    [320, 640],
    [375, 780],
    [700, 800],
    [900, 760],
    [1100, 760],
    [1440, 900],
  ]) {
    const p = await mk(w, h, three);
    for (const month of [false, true]) {
      if (month) await openMonth(p, 2);
      const r = await p.evaluate(() => {
        const t = document.querySelector('#toast');
        t.textContent = 'Kumpul Keluarga Besar di Rumah Nenek disimpan.';
        t.showPopover();
        t.getAnimations().forEach(a => a.finish());
        const box = e => e.getBoundingClientRect(),
          a = box(t),
          hit = ['#add', '.pager', '.top>.today'].filter(q => {
            const e = document.querySelector(q),
              b = box(e);
            return b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          });
        const seen = {
          middle: (a.left + a.right) / 2 - innerWidth / 2,
          low: innerHeight - a.bottom,
          hit,
          in: a.left >= 0 && a.right <= innerWidth,
        };
        t.hidePopover();
        return seen;
      });
      ok(
        `${w}px, ${month ? 'month' : 'year'}: the message is at the bottom in the middle`,
        Math.abs(r.middle) < 1 && r.low >= 16 && r.low < 110 && !r.hit.length && r.in,
        JSON.stringify(r),
      );
    }
    await p.context().close();
  }
};

await Promise.all([messages(), dates(), button(), place()]);
await finish();
