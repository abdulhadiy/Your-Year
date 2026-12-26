/* Flows that cross each other: two tabs, the Back button over an open window, closing a sheet that is still busy, another person on the same computer. */
import { browser, url, errs, ok, loggedIn, openMonth, openPrint, finish } from './helpers.mjs';

const mk = async ({ events = [], width = 1280, height = 800, path = '', ...rest } = {}) => {
  const c = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...rest });
  await c.addInitScript(events => {
    localStorage['moment-lang'] ??= '{"lang":"id"}';
    localStorage['moment-design'] ??= JSON.stringify({ events, month: 0 });
  }, events);
  const open = async () => {
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url + path);
    return p;
  };
  return { c, open };
};
const names = p =>
  p.evaluate(() =>
    JSON.parse(localStorage['moment-design'])
      .events.map(e => e.name)
      .sort()
      .join(),
  );
const add = async (p, name) => {
  await p.click('#add');
  await p.fill('#ename', name);
  await p.click('#savenote');
  await p.waitForSelector('#note:not([open])', { state: 'attached' });
};

const twoTabs = async login => {
  const { c, open } = await mk({ events: [{ name: 'Awal', date: '2027-01-05' }] }),
    a = await open();
  if (login) {
    await loggedIn(a);
    await a.reload();
  }
  const b = await open(),
    kind = login ? ' (logged in)' : '';
  await b.click('[data-date="2027-01-05"]');
  await b.fill('#ename', 'Belum disimpan');
  await add(a, 'Dari tab satu');
  const there = await b
    .waitForFunction(() => document.querySelector('#datelist').innerText.includes('Dari tab satu'), null, { timeout: 2000 })
    .catch(() => null);
  ok('an event added in one tab shows in the other' + kind, there);
  ok('what is being typed there stays' + kind, (await b.inputValue('#ename')) === 'Belum disimpan');
  await b.keyboard.press('Escape');
  await b.click('#askyes');
  await openMonth(b, 3);
  ok('looking around in the other tab deletes nothing' + kind, (await names(b)) === 'Awal,Dari tab satu', await names(b));
  await openMonth(b, null);
  await add(b, 'Dari tab dua');
  await a.waitForTimeout(200);
  ok('both tabs keep their events' + kind, (await names(a)) === 'Awal,Dari tab dua,Dari tab satu', await names(a));
  await c.close();
};

const back = async () => {
  const { c, open } = await mk({ events: [{ name: 'Awal', date: '2027-01-05' }] }),
    p = await open();
  await openMonth(p, 2);
  await openPrint(p);
  await Promise.all([p.waitForEvent('download'), p.click('[data-format=device]')]);
  await p.waitForSelector('#done[open]');
  await p.goBack();
  await p.waitForSelector('#page[data-view=year]');
  ok('Back closes the pop-up of a finished export', !(await p.$('dialog[open]')));
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await openMonth(p, 2);
  await p.keyboard.press('/');
  await p.waitForSelector('#find[open]');
  await p.goBack();
  await p.waitForSelector('#page[data-view=year]');
  ok('Back closes the search', !(await p.$('dialog[open]')));
  await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await p.click('[data-month="4"]');
  await p.waitForSelector('#page[data-view=month]');
  await p.keyboard.press('/');
  await p.fill('#q', 'Awal');
  await p.keyboard.press('Enter');
  await p.waitForSelector('#note[open]');
  ok('a search result from a month still opens its event', (await p.inputValue('#ename')) === 'Awal');
  await c.close();
};

const busy = async () => {
  const { c, open } = await mk({ events: [{ name: 'Awal', date: '2027-01-05' }] }),
    p = await open();
  await p.evaluate(() => {
    /* Fails only once the sheet is closed, however slow this computer is. */
    HTMLCanvasElement.prototype.toBlob = f =>
      document.querySelector('#print').addEventListener('close', () => setTimeout(() => f(null), 100));
  });
  await openPrint(p);
  await p.click('[data-format=mini]');
  await p.click('#closeprint');
  const told = await p
    .waitForFunction(() => document.querySelector('#toast').innerText.includes('File cetak tidak bisa dibuat'), null, { timeout: 10000 })
    .catch(() => null);
  ok('a file that fails after its sheet was closed is still told', told);
  await c.close();
};

const people = async () => {
  const { c, open } = await mk({ path: 'google', events: [{ name: 'Awal', date: '2027-01-05' }] }),
    p = await open();
  let asked = 0;
  await p.exposeFunction('asked', () => void asked++);
  await p.route('https://accounts.google.com/**', r =>
    r.fulfill({
      contentType: 'text/javascript',
      body: "window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken:()=>{asked();o.callback({access_token:'T',scope:o.scope})}}),hasGrantedAllScopes:()=>true}}}",
    }),
  );
  await p.route('https://www.googleapis.com/**', r =>
    r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' }),
  );
  const stick = async () => {
    await p.click('#printout');
    await p.click('[data-format=google]');
    await p.waitForSelector('.state[data-kind=wrong]');
    await p.click('#closeprint');
  };
  await loggedIn(p);
  await p.reload();
  await stick();
  await stick();
  ok('the permission of Google is asked once', asked === 1, asked);
  await p.click('#me');
  await p.click('#sharebody button:text-is("Keluar")');
  await p.click('#sharebody .step button:text-is("Keluar")');
  await p.waitForSelector('#sharesheet', { state: 'hidden' });
  await loggedIn(p);
  await p.reload();
  await stick();
  ok('after logging out it is asked again, so the next person uses their own account', asked === 2, asked);
  await c.close();
};

const words = async () => {
  const { c, open } = await mk({ events: [] }),
    p = await open();
  await p.keyboard.press('/');
  await p.fill('#q', 'a'.repeat(27) + '🎂 pesta');
  await p.keyboard.press('Enter');
  const name = await p.inputValue('#ename');
  ok('a long name from the search is cut between characters', name.isWellFormed() && name.length <= 28, JSON.stringify(name));
  await c.close();
};

const broken = async () => {
  for (const [key, value] of [
    ['moment-design', 'null'],
    ['moment-design', '{"events":{}}'],
    ['moment-account', 'null'],
    ['moment-account', '{"accounts":null}'],
    ['moment-account', '{"session":{"email":"a@b.id"},"accounts":{"a@b.id":{}}}'],
    ['moment-synced', '{"mail":"a@b.id","events":5}'],
  ]) {
    const c = await browser.newContext(),
      p = await c.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([k, v]) => (localStorage[k] = v), [key, value]);
    await p.goto(url);
    ok(`the calendar opens when ${key} is ${value}`, (await p.locator('[data-month]').count()) === 12);
    await c.close();
  }
};

await Promise.all(
  [broken(), twoTabs(false), twoTabs(true), back(), busy(), people(), words()].map(x =>
    x.catch(e => ok('ran to the end', false, e.message)),
  ),
);
await finish();
