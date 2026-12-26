/* The header: the search in the middle where its sheet opens, Export and Share as wide as the panel, for the owner, a friend and who only looks. */
import { browser, url, errs, ok, checkAxe, finish, out } from './helpers.mjs';

const RANI = 'rani@contoh.id',
  LOOK = 'lihat'.padEnd(22, 'x'),
  EDIT = 'edit'.padEnd(22, 'x');
const events = [
  { name: 'Ulang Tahun Ibu', date: '2027-01-12' },
  { name: 'Futsal', date: '2027-03-12', from: 'Dimas', by: 'm:d' },
];
const team = ['Dimas', 'Budi', 'Lina'].map((name, i) => ({
  id: 'dbl'[i],
  email: `${name.toLowerCase()}@contoh.id`,
  name,
  token: i ? name.padEnd(22, 'x') : EDIT,
  until: Date.now() + 1e9,
  joined: 1,
}));
const mk = async (width, { hash = '', height = 800, busy = 0, lang = 'id', time, ...rest } = {}) => {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...rest });
  await c.addInitScript(
    s => {
      for (const k in s) localStorage[k] ??= JSON.stringify(s[k]);
    },
    {
      'moment-lang': { lang },
      'moment-seen': { begin: true, move: true },
      'moment-design': { events, month: 0 },
      'moment-here': {
        [RANI]: Object.fromEntries(team.slice(0, busy).map(m => ['m:' + m.id, (time ? +new Date(time) : Date.now()) + 6e4])),
      },
      'moment-share': {
        session: { email: RANI, at: Date.now() },
        accounts: {
          [RANI]: { name: 'Rani', events, view: { token: LOOK, made: Date.now(), until: Date.now() + 1e10 }, team, log: [], asks: [] },
          ...Object.fromEntries(team.map(m => [m.email, { name: m.name, events: [], view: null }])),
        },
      },
    },
  );
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  if (time) await p.clock.setFixedTime(new Date(time));
  await p.goto(url + hash);
  await p.waitForSelector('#yearbox :is(.month,.tiny)');
  return p;
};
const look = p =>
  p.evaluate(() => {
    const box = q => {
      const r = document.querySelector(q)?.getBoundingClientRect();
      return r?.width ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : null;
    };
    /* On a phone today is at the bottom. */
    const all = ['.brand', '.top>.today', '#search', '#printout', '#share', '#here', '#me', '#headlang']
      .map(q => [q, box(q)])
      .filter(([q, r]) => r && (innerWidth >= 600 || q !== '.top>.today'));
    return {
      all,
      search: box('#search'),
      first: box('#printout'),
      last: box('#me') ?? box('#headlang'),
      panel: box('#add'),
      bad: all.filter(([, r], i) => (i && r.l < all[i - 1][1].r) || r.r > innerWidth || r.l < 0).map(([q]) => q),
      small: [...document.querySelectorAll('.top button')]
        .filter(b => b.offsetWidth && (b.offsetWidth < 44 || b.offsetHeight < 44))
        .map(b => b.id || b.className),
      cut: ['#printout', '#share'].filter(q => document.querySelector(q).scrollWidth > document.querySelector(q).clientWidth + 1),
      wide: document.documentElement.scrollWidth <= innerWidth,
      middle: document.documentElement.clientWidth / 2,
      mine: box('#mine'),
    };
  });

const who = { owner: '', friend: '#bareng=' + EDIT, viewer: '#lihat=' + LOOK };
const one = async (name, width) => {
  const p = await mk(width, { hash: who[name] }),
    r = await look(p),
    say = `${name} ${width}px`;
  ok(
    `${say}: nothing touches or falls off`,
    !r.bad.length && !r.small.length && !r.cut.length && r.wide,
    JSON.stringify([r.bad, r.small, r.cut, r.all]),
  );
  if (width >= 1100)
    ok(
      `${say}: the buttons are as wide as the panel`,
      Math.abs(r.first.l - r.mine.l) < 1 && Math.abs(r.last.r - r.mine.r) < 1,
      JSON.stringify([r.first, r.last, r.mine]),
    );
  if (width === 1280 || width === 375) await p.screenshot({ path: `${out}/${name}-${width}.png` });
  if (width >= 760) {
    ok(`${say}: the search is in the middle`, Math.abs((r.search.l + r.search.r) / 2 - r.middle) < 1, JSON.stringify(r.search));
    await p.click('#search');
    const f = await p.evaluate(() => {
      const r = document.querySelector('#find').getBoundingClientRect(),
        q = document.querySelector('#q').getBoundingClientRect();
      return { l: r.left, r: r.right, t: r.top, line: q.top + q.height / 2 };
    });
    ok(
      `${say}: its sheet opens over it`,
      Math.abs((f.l + f.r) / 2 - r.middle) < 1 &&
        Math.abs(f.t - r.search.t) < 1 &&
        Math.abs(f.line - (r.search.t + r.search.b) / 2) < 1.5 &&
        f.l <= r.search.l + 1,
      JSON.stringify([f, r.search]),
    );
    if (width === 1280) await p.screenshot({ path: `${out}/${name}-find.png` });
  }
  await p.context().close();
};
/* Friends who are editing, the button for today in 2027, and English. */
const crowded = async (width, busy) => {
  const p = await mk(width, { busy, lang: 'en', time: '2027-05-20T10:00:00' }),
    r = await look(p);
  ok(
    `${width}px, ${busy} editing in 2027: all of it fits`,
    !r.bad.length && !r.cut.length && r.wide && r.all.length === 7,
    JSON.stringify([r.bad, r.cut, r.all]),
  );
  if (width === 1100) await p.screenshot({ path: `${out}/busy-${busy}.png` });
  await p.context().close();
};
const dark = async () => {
  const p = await mk(1280, { hash: who.viewer, colorScheme: 'dark' });
  await checkAxe(p, 'axe who only looks, dark');
  await p.screenshot({ path: `${out}/viewer-dark.png` });
};
const jobs = [
  dark,
  ...Object.keys(who).flatMap(name => [320, 360, 375, 430, 600, 700, 768, 960, 1100, 1280, 1440, 1728].map(w => () => one(name, w))),
  ...[600, 700, 768, 960, 1100, 1440].flatMap(w => [1, 3].map(n => () => crowded(w, n))),
];
/* Four at a time. */
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job; (job = jobs.shift());) await job();
  }),
);
await finish();
