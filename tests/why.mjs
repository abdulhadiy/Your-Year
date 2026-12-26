/* What a button takes away with it: on hover, on keyboard focus, and while it is held on a phone. */
import { browser, url, errs, ok, checkAxe, finish, out } from './helpers.mjs';

const RANI = 'rani@contoh.id',
  LOOK = 'lihat'.padEnd(22, 'x'),
  EDIT = 'edit'.padEnd(22, 'x'),
  WAIT = 'tunggu'.padEnd(22, 'x');
const events = [{ name: 'Ulang Tahun Ibu', date: '2027-01-12' }];
const mate = (id, name, token, joined) => ({ id, email: `${id}@contoh.id`, name, token, until: Date.now() + 1e9, joined });
const mk = async ({ lang = 'id', width = 1280, height = 800, ...rest } = {}, hash = '') => {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...rest });
  await c.addInitScript(
    s => {
      for (const k in s) localStorage[k] ??= JSON.stringify(s[k]);
    },
    {
      'moment-lang': { lang },
      'moment-seen': { begin: true, move: true },
      'moment-design': { events, month: 0 },
      'moment-share': {
        session: { email: RANI, at: Date.now() },
        accounts: {
          [RANI]: {
            name: 'Rani',
            events,
            view: { token: LOOK, made: Date.now(), until: Date.now() + 1e10 },
            team: [mate('dimas', 'Dimas', EDIT, 1), mate('budi', '', WAIT, null)],
            log: [],
            asks: [],
          },
          'dimas@contoh.id': { name: 'Dimas', events: [], view: null },
        },
      },
    },
  );
  const p = await c.newPage();
  p.setDefaultTimeout(8000);
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url + hash);
  await p.waitForSelector('#yearbox :is(.month,.tiny)');
  return p;
};
const hold = '#sharebody .hold',
  text = p => p.innerText('#why');
/* Beside its button, inside the window, and on top of the sheet. */
const place = p =>
  p.evaluate(() => {
    const w = document.querySelector('#why').getBoundingClientRect(),
      b = document.querySelector('#sharebody .hold').getBoundingClientRect(),
      gap = Math.min(Math.abs(b.top - w.bottom), Math.abs(w.top - b.bottom));
    const top = document.elementFromPoint(w.left + w.width / 2, w.top + w.height / 2);
    return w.left >= 8 && w.right <= innerWidth - 8 && w.top >= 0 && w.bottom <= innerHeight && gap < 10 && top?.id === 'why';
  });

/* Every button of this kind has it, and nothing is left in the sheet itself. */
const STEPS = [
  ['delete the account', async p => p.click('#me'), /1 acara dan 1 link/],
  [
    'log out and delete',
    async p => {
      await p.click('#me');
      await p.click('#sharebody button:text-is("Keluar")');
      await p.click('#sharebody .tick >> nth=1');
    },
    /1 acara dihapus dari browser ini/,
  ],
  [
    'turn off the link',
    async p => {
      await p.click('#share');
      await p.click('[data-step=look]');
    },
    /Link tidak bisa dibuka lagi/,
    true,
  ],
  ['remove a friend', async p => friend(p, 'Dimas'), /Aksesnya langsung berhenti\. Acara yang sudah ditambahkan tetap ada/],
  ['take back an invitation', async p => friend(p, 'budi@contoh.id'), /linknya tidak bisa dibuka lagi/],
  ['leave a calendar', async p => p.click('#me'), /tidak bisa lagi mengedit/, false, '#bareng=' + EDIT],
];
const friend = async (p, name) => {
  await p.click('#share');
  await p.click('[data-step=team]');
  await p.click(`#sharebody button:has-text("${name}")`);
};
const every = async ([name, go, said, more, hash]) => {
  const p = await mk({}, hash);
  await go(p);
  if (more && !(await p.locator(hold).count())) await p.click('#sharebody button:has-text("Siapa saja")').catch(() => {});
  await p.waitForSelector(hold);
  await p.mouse.move(2, 2);
  ok(`${name}: not in the sheet`, !said.test(await p.innerText('#sharebody')) && (await p.isHidden('#why')));
  await p.hover(hold);
  await p.waitForSelector('#why:popover-open');
  ok(`${name}: said on hover`, said.test(await text(p)) && (await place(p)), await text(p));
  ok(
    `${name}: and to a screen reader`,
    await p.evaluate(() => document.querySelector('#sharebody .hold').getAttribute('aria-describedby') === 'why'),
  );
  if (hash || /account|friend/.test(name)) await p.screenshot({ path: `${out}/${name.replaceAll(' ', '-')}.png` });
  await p.mouse.move(2, 2);
  await p.waitForSelector('#why', { state: 'hidden' });
  await p.context().close();
};

const keys = async () => {
  const p = await mk({ colorScheme: 'dark', lang: 'en' });
  await p.click('#me');
  for (let i = 0; i < 20 && !(await p.evaluate(() => document.activeElement.matches('.hold'))); i++) await p.keyboard.press('Tab');
  await p.waitForSelector('#why:popover-open');
  ok(
    'keyboard focus shows it, in English',
    /^Deleting the account removes from it: 1 event and 1 link\./.test(await text(p)),
    await text(p),
  );
  await checkAxe(p, 'axe, dark');
  await p.screenshot({ path: `${out}/keyboard-dark.png` });
  await p.keyboard.press('Escape');
  ok('Escape closes only the text', (await p.isHidden('#why')) && (await p.isVisible('#sharesheet')));
  await p.keyboard.press('Escape');
  ok('and then the sheet', await p.isHidden('#sharesheet'));
  await p.click('#me');
  await p.evaluate(() => document.querySelector('#sharebody .hold').click());
  ok('pressed without holding, the question says it too', /1 event and 1 link/.test(await p.innerText('#ask')));
  await p.context().close();
};
const over = async () => {
  const p = await mk();
  await p.click('#me');
  await p.hover(hold);
  await p.waitForSelector('#why:popover-open');
  await p.hover('#why');
  await p.waitForTimeout(400);
  ok('it stays while the pointer is on it', await p.isVisible('#why'));
  await p.hover(hold);
  await p.mouse.down();
  await p.waitForTimeout(500);
  ok('and while the button is held', await p.isVisible('#why'));
  await p.mouse.up();
  await p.context().close();
};
const touch = async width => {
  const p = await mk({ width, height: 700, hasTouch: true, isMobile: true });
  await p.tap('#me');
  await p.locator(hold).scrollIntoViewIfNeeded();
  await p.waitForTimeout(100);
  await p.tap(hold);
  await p.waitForTimeout(400);
  ok(`${width}px: a tap shows it for a while`, (await p.isVisible('#why')) && (await place(p)));
  await p.screenshot({ path: `${out}/touch-${width}.png` });
  await p.waitForSelector('#why', { state: 'hidden' });
  await p.context().close();
};

const run = (name, job) => job().catch(e => ok(`${name} ran to the end`, false, e.message.slice(0, 300)));
const jobs = [
  ...STEPS.map(s => () => run(s[0], () => every(s))),
  () => run('keys', keys),
  () => run('over', over),
  ...[375, 320].map(w => () => run(`touch ${w}`, () => touch(w))),
];
/* Four at a time. */
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job; (job = jobs.shift());) await job();
  }),
);
await finish();
