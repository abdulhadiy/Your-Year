/* What an event has besides its name and date: a note, and coming back every week or month. Also taking the last date away again. */
import { visit, url, errs, ok, soon, settled, checkAxe, finish, newWorld, crowd, holdDelete, out } from './helpers.mjs';

const mk = async (events = [], options = {}, lang = 'id') => {
  const c = await visit(newWorld(), { viewport: { width: 1280, height: 800 }, ...options });
  await c.addInitScript(
    ({ events, lang }) => {
      localStorage['moment-design'] ??= JSON.stringify({ events });
      localStorage['moment-lang'] ??= JSON.stringify({ lang });
      localStorage['moment-seen'] ??= '{"begin":true}';
    },
    { events, lang },
  );
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url);
  await settled(p);
  return p;
};
const kept = p => p.evaluate(() => JSON.parse(localStorage['moment-design']).events);
const marked = p => p.evaluate(() => [...document.querySelectorAll('#yearbox .routine')].map(b => b.dataset.date.slice(5)));
const sum = p => p.innerText('#moresum');
const shut = p => p.waitForSelector('#note', { state: 'hidden' });
const save = async p => (await p.click('#savenote'), await shut(p));
const more = async p => {
  await p.click('#morehead');
  await p.waitForFunction(() => !document.querySelector('#morebody').hidden && !document.querySelector('#morebody').getAnimations().length);
};

async function make() {
  const p = await mk();
  await p.click('[data-date="2027-02-13"]');
  ok('More is closed at first', (await p.isHidden('#morebody')) && (await p.getAttribute('#morehead', 'aria-expanded')) === 'false');
  ok('and says what is in it', (await sum(p)) === 'Catatan dan ulangi', await sum(p));
  await p.fill('#ename', 'Arisan');
  await p.focus('#morehead');
  await p.keyboard.press('Enter');
  ok('it opens with the keyboard', await soon(() => p.isVisible('#enote')));
  await checkAxe(p, 'more open');
  await p.fill('#enote', '  Di rumah Rani, jam 10.\nBawa kue; dan teh.  ');
  await p.click('[data-repeat=week]');
  await p.screenshot({ path: out + '/open.png' });
  await p.click('#morehead');
  await p.waitForSelector('#morebody', { state: 'hidden' });
  ok('closed, it says what is filled in', (await sum(p)) === 'Mingguan, ada catatan', await sum(p));
  await save(p);
  ok(
    'one event is kept, with both',
    JSON.stringify(await kept(p)) ===
      JSON.stringify([{ name: 'Arisan', date: '2027-02-13', repeat: 'week', note: 'Di rumah Rani, jam 10.\nBawa kue; dan teh.' }]),
    await kept(p),
  );
  const on = await marked(p);
  ok('every Saturday from then on is marked', on.length === 46 && on[0] === '02-13' && on.at(-1) === '12-25', on.join());
  ok('the list has it once', (await p.locator('#datelist button').count()) === 1 && /tiap Sab/.test(await p.innerText('#datelist')));
  ok('no band runs from one to the next', !(await p.locator('.joinl,.joinr').count()));
  await p.hover('[data-date="2027-04-17"]');
  await p.waitForSelector('#tip:not([hidden])');
  ok(
    'the hint has the note and how often',
    /Arisan\s+Setiap Sabtu\s+Di rumah Rani/.test(await p.innerText('#tip')),
    await p.innerText('#tip'),
  );

  /* From one of its dates. */
  await p.click('#yearbox [data-month="3"]');
  await p.waitForSelector('#stage [data-date="2027-04-17"]');
  ok('a month writes its name on each date', (await p.locator('#stage .ev').count()) === 4);
  await p.click('#stage [data-date="2027-04-17"]');
  ok(
    'a date shows the event with its note',
    /setiap Sabtu[\s\S]*Bawa kue/.test(await p.innerText('#noteday')),
    await p.innerText('#noteday'),
  );
  await p.click('#notelist button');
  ok('its sheet says that a change is for all', /semua tanggal ulangannya/.test(await p.innerText('#ename-h')));
  ok('and More is closed again', await p.isHidden('#morebody'));
  await p.fill('#ename', 'Arisan RT');
  await save(p);
  ok('the calendar stays in that month', /April/.test(await p.innerText('#pvname')), await p.innerText('#pvname'));
  await p.click('#stage [data-date="2027-04-17"]');
  await p.click('#notelist button');
  await holdDelete(p);
  await shut(p);
  ok('deleting takes all of them', !(await kept(p)).length && !(await p.locator('#stage .own').count()));
}
async function monthly() {
  const p = await mk([{ name: 'Kos', date: '2027-01-31' }]);
  await p.click('#datelist button');
  await more(p);
  await p.click('[data-repeat=month]');
  await save(p);
  ok('months without that day are left out', (await marked(p)).join() === '01-31,03-31,05-31,07-31,08-31,10-31,12-31', (await marked(p)).join());
  await p.click('#datelist button');
  ok('the sheet still knows', (await sum(p)) === 'Bulanan', await sum(p));
  await more(p);
  ok('and shows the choice', (await p.getAttribute('[data-repeat=month]', 'aria-pressed')) === 'true');
  await p.click('[data-repeat=""]');
  await save(p);
  ok('it can stop coming back', JSON.stringify(await kept(p)) === '[{"name":"Kos","date":"2027-01-31"}]', await kept(p));
}
async function lastDate() {
  const p = await mk([{ name: 'test', date: '2027-06-16', to: '2027-06-17' }]);
  await p.click('#datelist button');
  ok('several dates cannot repeat', (await sum(p)) === 'Catatan');
  await more(p);
  ok('so the choice is not there', (await p.isHidden('#repeatrow')) && (await p.isVisible('#enote')));
  await checkAxe(p, 'sheet with a last date');
  await p.focus('#endless');
  await p.keyboard.press('Enter');
  ok(
    'the last date can be taken away',
    (await p.innerText('#endvalue')) === 'Pilih tanggal' && (await p.isHidden('#endless')) && (await p.isVisible('#repeatrow')),
  );
  ok('the focus stays in the row', await p.evaluate(() => document.activeElement.id === 'eend'));
  await p.keyboard.press('Escape');
  ok('leaving asks first', await p.isVisible('#askyes'));
  await p.click('#askno');
  await p.click('[data-repeat=week]');
  await p.click('#eend');
  await p.click('[data-pick="2027-06-18"]');
  ok('a new last date hides repeating', (await p.isHidden('#repeatrow')) && (await p.isVisible('#endless')));
  await p.click('#endless');
  await p.click('[data-repeat=""]');
  await save(p);
  ok('one date is kept', JSON.stringify(await kept(p)) === '[{"name":"test","date":"2027-06-16"}]', await kept(p));

  /* Chosen by dragging: the title follows. */
  const at = async d => {
    const r = await p.locator(`[data-date="${d}"]`).boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  await p.mouse.move(...(await at('2027-01-19')));
  await p.mouse.down();
  await p.mouse.move(...(await at('2027-01-22')), { steps: 6 });
  await p.mouse.up();
  ok(
    'a sheet for several dates has the first one too',
    (await p.innerText('#datelabel')) === 'Mulai' && (await p.innerText('#datevalue')) === '19 Jan 2027',
  );
  await p.click('#edate');
  await p.click('[data-pick="2027-01-20"]');
  ok('which can be changed, and the title follows', (await p.innerText('#notetitle')) === '20-23 Januari', await p.innerText('#notetitle'));
  await p.click('[data-pick="2027-01-19"]');
  await p.click('#endless');
  ok('for one date it is called the date', (await p.innerText('#datelabel')) === 'Tanggal' && (await p.isVisible('#edate')));
  ok('also right after dragging', (await p.innerText('#notetitle')) === 'Selasa, 19 Januari', await p.innerText('#notetitle'));
  await p.fill('#ename', 'Rapat');
  await save(p);
  ok('and that is one date too', (await kept(p))[0].to === undefined, await kept(p));
}
async function around() {
  const p = await mk([
    { name: 'Senam', date: '2027-01-01', repeat: 'week', note: 'Lapangan Melati' },
    { name: 'Rusak', date: '2027-01-04', repeat: 'tahun', note: 7 },
    { name: 'Dua', date: '2027-01-05', to: '2027-01-06', repeat: 'week' },
  ]);
  const plain = await mk([]);
  const bands = q => q.locator('#yearbox .off').count();
  ok('a routine asks for no long breaks', (await bands(p)) === (await bands(plain)), await bands(p));
  ok(
    'what makes no sense is left out',
    (await p.locator('[data-date="2027-01-11"].own').count()) === 0 && (await p.locator('[data-date="2027-01-12"].own').count()) === 0,
  );
  await p.keyboard.press('/');
  await p.fill('#q', 'melati');
  ok('search reads notes', /Senam/.test(await p.innerText('#hits')) && /setiap Jumat/.test(await p.innerText('#hits')));
  await p.keyboard.press('Escape');
}
async function small(lang) {
  const p = await mk([], { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }, lang);
  await p.tap('#add');
  await p.tap('#edate');
  await p.tap('#morehead');
  await p.waitForSelector('#enote');
  await p.tap('[data-repeat=month]');
  const wide = await p.evaluate(() =>
    [...document.querySelectorAll('#note, #note .rows, #repeat')]
      .filter(e => e.scrollWidth > e.clientWidth + 1)
      .map(e => e.id || e.className),
  );
  ok(lang + ': everything fits on a small phone', !wide.length, wide);
  ok(lang + ': the field is large enough not to zoom', (await p.evaluate(() => parseFloat(getComputedStyle(enote).fontSize))) >= 16);
  await p.screenshot({ path: `${out}/small-${lang}.png` });
}
async function friends() {
  const EDIT = 'e'.repeat(22),
    LOOK = 'l'.repeat(22),
    m = (id, email, name, token) => ({ id, email, name, token, until: Date.now() + 6048e5, joined: 1 });
  const { w, open } = await crowd({
    accounts: {
      'rani@contoh.id': {
        name: 'Rani',
        events: [{ name: 'Senam', date: '2027-03-05', repeat: 'week', note: 'Bawa matras' }],
        team: [m('d', 'dimas@contoh.id', 'Dimas', EDIT)],
        viewers: [m('s', 'sari@contoh.id', 'Sari', LOOK)],
      },
      'dimas@contoh.id': { name: 'Dimas' },
      'sari@contoh.id': { name: 'Sari' },
    },
    owner: 'rani@contoh.id',
    people: { ['#bareng=' + EDIT]: 'dimas@contoh.id', ['#lihat=' + LOOK]: 'sari@contoh.id' },
    seeds: { 'moment-lang': { lang: 'id' }, 'moment-seen': { begin: true, move: true } },
    errs,
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const mine = async () => (await w.accounts())['rani@contoh.id'].events;
  const r = await open(''),
    s = await open('#lihat=' + LOOK);
  await s.click('[data-date="2027-03-19"]');
  ok('who only looks reads the note on every date', /Senam[\s\S]*Bawa matras/.test(await s.innerText('#sharebody')));
  const d = await open('#bareng=' + EDIT);
  await d.click('[data-date="2027-03-19"]');
  await d.click('#notelist button');
  await more(d);
  await d.fill('#enote', 'Bawa handuk');
  await save(d);
  ok('a friend changes the note', (await mine())[0].note === 'Bawa handuk' && (await mine())[0].repeat === 'week', await mine());
  ok(
    'the owner has it too',
    await soon(async () => (await kept(r)).length === 1 && (await kept(r))[0].note === 'Bawa handuk', 15000),
    await kept(r),
  );
  await r.click('#datelist button');
  await more(r);
  await r.fill('#enote', '');
  await r.click('[data-repeat=""]');
  await save(r);
  ok(
    'and takes both away in the account',
    await soon(async () => !(await mine())[0].note && !(await mine())[0].repeat && (await mine()).length === 1),
    await mine(),
  );
}
await Promise.all([make(), monthly(), lastDate()]);
await Promise.all([around(), small('id'), small('en'), friends()]);
await finish();
