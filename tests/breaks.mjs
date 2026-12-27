/* Long break suggestions and the downloaded calendar, checked against a separate list of dates and a separate count. */
import { browser, url, source, errs, ok, checkAxe, openMonth, calendarFile, finish } from './helpers.mjs';

// typed from the joint ministerial decree for 2027, apart from the page
const holiday = '01-01 01-05 02-06 03-08 03-10 03-11 03-26 03-28 05-01 05-06 05-17 05-20 06-01 06-06 08-15 08-17 12-25 12-26'.split(' ');
const joint = '02-05 03-09 03-12 03-15 03-25 05-18 05-19 12-24'.split(' ');
const DAY = 864e5,
  start = Date.UTC(2027, 0, 1),
  iso = i => new Date(start + i * DAY).toISOString().slice(0, 10),
  at = date => (Date.parse(date) - start) / DAY,
  weekend = i => [0, 6].includes(new Date(start + i * DAY).getUTCDay());

const open = async (seed, w = 1200) => {
  const c = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true });
  await c.addInitScript(s => {
    if (!localStorage['moment-design']) localStorage['moment-design'] = JSON.stringify(s);
  }, seed);
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  p.on('pageerror', e => errs.push(e.message));
  // the page keeps its code private, so the served copy hands this one function out
  const hook = 'const dayText =';
  if (!source.includes(hook)) throw Error('hook moved');
  const body = source.replace(hook, 'window.findBreaks = own => { if (own) state.events = own; return findBreaks(); };\n' + hook);
  await p.route(url, r => r.fulfill({ contentType: 'text/html; charset=utf-8', body }));
  await p.goto(url);
  return p;
};
const events = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-11' },
  { name: 'Rapat; keluarga, besar', date: '2027-04-23' },
  { name: 'Hari Jadi', date: '2027-10-15' },
];

/* Problems in a list of suggestions, for the given free days. */
function wrong(list, own, off) {
  const bad = [],
    free = i => weekend(i) || off.has(iso(i).slice(5)),
    inside = new Set();
  let last = -2;
  for (const b of list) {
    const a = at(b.from),
      z = at(b.to),
      work = [];
    for (let i = a; i <= z; i++) {
      inside.add(i);
      if (!free(i)) work.push(iso(i));
    }
    if (z - a + 1 !== b.days || b.days < 3) bad.push('length ' + b.from);
    if (work.join() !== b.take.join() || work.length > 1) bad.push('leave ' + b.from);
    if (a <= last + 1) bad.push('touches the one before ' + b.from);
    if ((a > 0 && free(a - 1)) || (z < 366 && free(z + 1))) bad.push('stops short ' + b.from);
    const names = own.filter(e => e.date >= b.from && e.date <= b.to).map(e => e.name);
    if (names.sort().join() !== [...b.own].sort().join()) bad.push('own dates ' + b.from);
    last = z;
  }
  // every free run of three days or more must be offered
  for (let i = 0, run = []; i <= 367; i++) {
    if (i < 367 && free(i)) run.push(i);
    else {
      if (run.length > 2 && !run.every(x => inside.has(x))) bad.push('missed run ' + iso(run[0]));
      run = [];
    }
  }
  return bad;
}
const find = (p, own) => p.evaluate(own => window.findBreaks(own), own);

async function suggestions() {
  const p = await open({ events });
  const all = new Set([...holiday, ...joint]);
  let list = await find(p);
  ok('suggestions add up', !wrong(list, events, all).length, wrong(list, events, all).join('; '));
  const has = (from, to, take) => list.some(b => b.from === '2027-' + from && b.to === '2027-' + to && b.take.length === take);
  ok('Idul Fitri: 6 to 15 March without leave', has('03-06', '03-15', 0));
  ok('Idul Adha and Waisak: 15 to 23 May with one day', has('05-15', '05-23', 1));
  ok(
    'every marked date is in a suggestion',
    events.every(e => list.some(b => b.own.includes(e.name))),
  );
  const none = await find(p, []);
  ok('no marked dates: nothing in October', !none.some(b => b.from.startsWith('2027-10')) && !wrong(none, [], all).length);
  // one marked date on each day of the year in turn
  const missed = [],
    bad = [];
  /* Counted apart from the page: is there a run of three days or more with one working day at most, that leaves the breaks of the holidays whole? */
  const off = i => weekend(i) || all.has(iso(i).slice(5)),
    bare = none.map(b => [at(b.from), at(b.to)]);
  const possible = i => {
    for (let a = Math.max(0, i - 20); a <= i; a++)
      for (let z = Math.max(i, a + 2); z < 367 && z < a + 25; z++) {
        const work = Array.from({ length: z - a + 1 }, (_, k) => a + k).filter(x => !off(x)).length;
        if (work > 1 || (a > 0 && off(a - 1)) || (z < 366 && off(z + 1))) continue;
        if (bare.every(([f, t]) => (a <= f && t <= z) || z < f - 1 || a > t + 1)) return true;
      }
    return false;
  };
  for (let i = 0; i < 365; i++) {
    const own = [{ name: 'X', date: iso(i) }];
    const r = await find(p, own);
    if (r.some(b => b.own.length) !== possible(i)) missed.push(iso(i));
    bad.push(...wrong(r, own, all));
  }
  ok('a date on any day of the year gets a break exactly when one leave day is enough', !missed.length, missed.join());
  /* An event never takes away what was already suggested. */
  const X = (...dates) => dates.map(d => ({ name: 'X', date: '2027-' + d })),
    short = list => list.map(b => `${b.from.slice(5)}..${b.to.slice(5)} ${b.take.length}`),
    plain = short(none);
  for (const [dates, want] of [
    [['01-05'], '01-01..01-05 1'],
    [['01-04'], '01-01..01-05 1'],
    [['01-06'], '01-01..01-05 1'],
    [['01-08'], '01-08..01-10 1'],
    [['03-16'], '03-06..03-16 1'],
    [['03-17'], '03-06..03-15 0'],
    [['04-21', '04-19'], '04-17..04-19 1'],
  ]) {
    const got = short(await find(p, X(...dates))),
      rest = plain.filter(x => x.slice(0, 5) !== want.slice(0, 5));
    ok(
      `an event on ${dates.join(' and ')}: ${want}, the rest as it was`,
      got.includes(want) && rest.every(x => got.includes(x)),
      got.join(' | '),
    );
  }
  const random = await p.evaluate(() => {
    const iso = i => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10),
      bare = findBreaks([]),
      found = { moved: [], lost: [], dearer: [] };
    let seed = 7;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 40; round++) {
      const events = [];
      for (let k = 0; k < 10; k++) {
        const before = findBreaks(events),
          date = iso(Math.floor(next() * 365)),
          inside = before.some(b => b.from <= date && date <= b.to),
          sum = list => list.reduce((n, b) => n + b.take.length, 0);
        events.push({ name: 'e' + k, date });
        const after = findBreaks(events),
          all = events.map(e => e.date).join();
        if (inside && JSON.stringify(before.map(b => b.key)) !== JSON.stringify(after.map(b => b.key))) found.moved.push(all);
        if (!bare.every(b => after.some(x => x.from <= b.from && b.to <= x.to))) found.lost.push(all);
        if (sum(after) - sum(before) > 1) found.dearer.push(all);
      }
    }
    return found;
  });
  ok('400 random events: one inside a break changes no break', !random.moved.length, random.moved[0]);
  ok('none takes a holiday break away or shortens it', !random.lost.length, random.lost[0]);
  ok('and none asks for more than one extra leave day', !random.dearer.length, random.dearer[0]);
  const year = await find(p, X('12-31'));
  ok('31 December runs into the weekend of 2028', year.at(-1).to === '2028-01-02' && year.at(-1).take.length === 1);
  ok('and the rest still adds up', !bad.length, bad.slice(0, 5).join('; '));
}

async function screen() {
  const p = await open({ events });
  await checkAxe(p, 'axe');
  ok('no list of suggestions or legend on the page', (await p.locator('.breakbox,.legend,#breaks').count()) === 0);
  /* Every date has the same rows, whatever is on it: own events, the holiday, the long break. Nothing has to be opened first. */
  const rows = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('#notelist .dayrow')].map(e =>
        [...e.querySelectorAll('b,small,.edit')].map(x => x.textContent.trim()).join(' / '),
      ),
    );
  for (const [date, want] of [
    ['2027-01-11', ['Ulang Tahun Ibu / Acara Anda / Ubah', 'Libur panjang 3 hari / 9-11 Januari, cuti tanggal 11']],
    ['2027-02-05', ['Cuti bersama / Hari libur', 'Libur panjang 3 hari / 5-7 Februari, tanpa cuti']],
    ['2027-08-17', [/^Proklamasi Kemerdekaan.* \/ Hari libur$/, 'Libur panjang 4 hari / 14-17 Agustus, cuti tanggal 16']],
    ['2027-03-10', [/^Idul Fitri.* \/ Hari libur$/, 'Libur panjang 10 hari / 6-15 Maret, tanpa cuti']],
  ]) {
    await openMonth(p, +date.slice(5, 7) - 1);
    await p.click(`#stage [data-date="${date}"]`);
    const own = events.filter(e => e.date === date && date !== '2027-01-11').map(e => `${e.name} / Acara Anda / Ubah`),
      all = [...own, ...want],
      got = await rows();
    ok(`the rows of ${date}`, got.length === all.length && all.every((w, i) => (w.test ? w.test(got[i]) : w === got[i])), got.join(' | '));
    const shape = await p.evaluate(() => {
      const list = [...document.querySelectorAll('#notelist .dayrow')],
        same = f => new Set(list.map(f)).size === 1,
        left = (e, q) => Math.round(e.querySelector(q).getBoundingClientRect().left);
      return [
        same(e => left(e, 'svg')),
        same(e => left(e, 'b')),
        same(e => getComputedStyle(e.querySelector('b')).font),
        same(e => getComputedStyle(e.querySelector('small')).font),
        list.every(e => e.scrollWidth <= e.clientWidth && (e.tagName === 'BUTTON') === !!e.querySelector('.edit')),
        !document.querySelector('#noteday :is(details,[aria-expanded])'),
      ].join();
    });
    ok(`one shape for all of them on ${date}`, shape === 'true,true,true,true,true,true', shape);
    await checkAxe(p, `axe rows of ${date}`);
    if (date === '2027-03-10') {
      const order = await p.evaluate(() => {
        const size = e => parseFloat(getComputedStyle(e).fontSize);
        return [
          ename.getBoundingClientRect().top < savenote.getBoundingClientRect().top,
          savenote.getBoundingClientRect().bottom < noteday.getBoundingClientRect().top,
          size(noteday) < size(savenote),
          savenote.textContent,
        ].join();
      });
      ok('adding an event comes before the information', order === 'true,true,true,Tambah acara', order);
    }
    await p.keyboard.press('Escape');
  }
  /* Two events on one date, in a break with another. */
  const q = await open({ events: ['11', '13', '13'].map((d, i) => ({ name: 'Acara ' + i, date: '2027-12-' + d })) });
  await openMonth(q, 11);
  await q.click('#stage [data-date="2027-12-13"]');
  const split = (await q.locator('#notelist .dayrow').allInnerTexts()).map(t => t.replace(/\s+/g, ' ')).join(' | ');
  ok(
    'two events and a long break: three rows, and the day of leave',
    split === 'Acara 1 Acara Anda Ubah | Acara 2 Acara Anda Ubah | Libur panjang 3 hari 11-13 Desember, cuti tanggal 13',
    split,
  );
  await openMonth(p, 6);
  await p.click('#stage [data-date="2027-07-07"]');
  ok('an ordinary date has no explanation', await p.isHidden('#noteday'));
  await p.keyboard.press('Escape');
  const shaded = () => p.locator('#stage td.off').evaluateAll(l => l.map(x => x.firstChild.textContent).join());
  await openMonth(p, 0);
  ok('days shaded in the month', (await shaded()) === '1,2,3,4,5,9,10,11', await shaded());
  ok('leave days labelled', (await p.locator('#stage .take').count()) === 2);
  await openMonth(p, 4);
  const may = await shaded();
  await openMonth(p, 5);
  ok('a break across two months is in both', may.endsWith('29,30,31') && (await shaded()) === '1', may + ' / ' + (await shaded()));
  ok('nothing to switch off', (await p.locator('input[type=checkbox],[role=tab]').count()) === 0);
  await openMonth(p, null);
  const shown = await p.locator('#yearbox .off').count();

  const { text: raw, note } = await calendarFile(p);
  ok('the note says what to press', note.startsWith('Pilih Berlangganan'), note);
  ok('CRLF lines of at most 75 bytes', raw.split('\r\n').every(l => Buffer.byteLength(l) <= 75) && !/[^\r]\n/.test(raw));
  const items = raw
    .replace(/\r\n /g, '')
    .split('BEGIN:VEVENT')
    .slice(1)
    .map(e =>
      Object.fromEntries(
        e
          .split('\r\n')
          .filter(l => l.includes(':'))
          .map(l => [l.split(/[:;]/)[0], l.slice(l.indexOf(':') + 1)]),
      ),
    );
  const dash = s => s.replace(/(....)(..)(..)/, '$1-$2-$3');
  ok('each event once', new Set(items.map(e => e.UID)).size === items.length && items.every(e => e.DTSTAMP && e.DTEND > e.DTSTART));
  const own = items.filter(e => e.UID.startsWith('date-'));
  ok(
    'marked dates, with ; and , escaped',
    own.map(e => dash(e.DTSTART) + e.SUMMARY.replace(/\\/g, '')).join() === events.map(e => e.date + e.name).join() &&
      own[1].SUMMARY === 'Rapat\\; keluarga\\, besar',
  );
  const covers = kind =>
    items
      .filter(e => e.UID.startsWith(kind))
      .flatMap(e => Array.from({ length: at(dash(e.DTEND)) - at(dash(e.DTSTART)) }, (_, i) => iso(at(dash(e.DTSTART)) + i).slice(5)))
      .join(' ');
  ok(
    'holidays and collective leave match the decree',
    covers('holiday-') === holiday.join(' ') && covers('joint-') === joint.join(' '),
    covers('holiday-'),
  );
  const breaks = items.filter(e => e.UID.startsWith('break-')).map(e => dash(e.DTSTART) + '/' + iso(at(dash(e.DTEND)) - 1));
  const all = (await find(p)).map(b => b.from + '/' + b.to);
  ok('every suggestion is in the file', breaks.length > 5 && breaks.join() === all.join(), breaks.join());
  const days = all.map(b => b.split('/').map(at)).reduce((n, [a, z]) => n + Math.min(z, 364) - a + 1, 0);
  ok('and shaded in the year', shown === days, `${shown} ${days}`);
}

async function empty() {
  const p = await open({ events: [] }, 375);
  ok('breaks are shaded without any dates', (await p.locator('#yearbox .off').count()) > 40);
  await checkAxe(p, 'axe no dates');
}
await Promise.all([suggestions(), screen(), empty()].map(q => q.catch(e => ok('suite finished', false, e.message.slice(0, 600)))));
await finish();
