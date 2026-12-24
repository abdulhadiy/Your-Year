/* Switching ID/EN on every screen: nothing untranslated, nothing lost, same text after switching back. */
import { browser, url, out, source, errs, ok, finish } from './helpers.mjs';

const EN = eval('({' + source.split('const EN = {')[1].split('\n};')[0] + '})');
const p = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
p.setDefaultTimeout(15000);
p.on('pageerror', e => errs.push(e.message));
await p.goto(url);
const txt = () =>
  p.evaluate(() =>
    [
      document.title,
      ...[...document.querySelectorAll('body *:not(script):not(noscript):not(#live)')]
        .filter(e => !e.closest('#summary') || e.offsetParent)
        .flatMap(e => [e.getAttribute('aria-label'), ...[...e.childNodes].filter(n => n.nodeType == 3).map(n => n.data.trim())]),
    ].filter(Boolean),
  );
const ID =
  /\b(yang|dan|atau|untuk|dengan|tanggal|kalender|halaman|foto|hapus|tambah|lihat|bulan|tahun|hari|libur|pesanan|semua|isi|pilih|alamat|nomor|kirim|tema|tidak|ada|januari|februari|maret|mei|agustus|desember|ulang|kurangi|ganti|bahasa)\b/i;
const left = t => t.filter(x => (Object.hasOwn(EN, x) || ID.test(x)) && !['ID, Bahasa Indonesia'].includes(x));
const L = x => p.click(`[data-lang=${x}]`);
const rt = async n => {
  const a = await txt();
  await L('en');
  const e = await txt();
  ok('no Indonesian left: ' + n, !left(e).length, [...new Set(left(e))].join(' | ').slice(0, 400));
  await L('id');
  const z = await txt();
  const d = a.filter((x, i) => x !== z[i]);
  ok('round trip: ' + n, !d.length && a.length === z.length, d.slice(0, 4).join(' | '));
};
await rt('empty dates');
await p.click('#addform button');
await rt('date errors');
await p.click('#examples');
await p.fill('#ename', 'Tema');
await p.fill('#edate', '2027-03-10');
await p.click('#addform button');
await p.fill('#ename', 'draf saya');
await L('en');
ok(
  'examples follow language, typed name kept',
  (await p.locator('#datelist .n').allInnerTexts()).join() === "Mom's Birthday,Anniversary,Tema,Family Gathering,Dad's Birthday",
);
ok('typing kept', (await p.inputValue('#ename')) === 'draf saya');
ok(
  'lang attr + pressed + focus',
  await p.evaluate(
    () =>
      document.documentElement.lang === 'en' &&
      document.querySelector('[data-lang=en]').getAttribute('aria-pressed') === 'true' &&
      document.activeElement.dataset.lang === 'en',
  ),
);
await L('id');
await p.locator('#datelist button').nth(2).click();
await p.click('.steps [data-go=design]');
await p.check('#opt-leave');
await p.check('input[value=travel]');
for (const k of ['desk', 'wall']) {
  await p.click(`[data-preview=${k}]`);
  await rt('design ' + k);
}
const up = async buf => {
  await p.setInputFiles('#photofile', { name: 'a.jpg', mimeType: 'image/jpeg', buffer: buf });
  await p.waitForFunction(() => ![...document.querySelectorAll('.photo .act button')].some(b => b.disabled));
};
await up(Buffer.from('x'));
await rt('photo error');
await up(
  Buffer.from(
    await p.evaluate(() => {
      const k = document.createElement('canvas');
      k.width = 300;
      k.height = 200;
      return k.toDataURL('image/jpeg').split(',')[1];
    }),
    'base64',
  ),
);
await p.waitForTimeout(100);
await rt('photo + soft warning');
const again = await p.evaluate(() => {
  const k = document.createElement('canvas');
  k.width = k.height = 300;
  return k.toDataURL('image/jpeg').split(',')[1];
});
await up(Buffer.from(again, 'base64'));
await p.locator('.photo input[value=rows]:visible').check();
await rt('photo layouts');
await p.click('.steps [data-go=order]');
await p.waitForSelector('#summary', { state: 'visible' });
await rt('photo summary');
await p.click('.steps [data-go=design]');
await p.uncheck('#f-wall');
await p.click('.nav [data-go=order]:visible');
await p.waitForTimeout(150);
ok('format error shown', (await p.innerText('#format-e')).length > 0);
await rt('format error');
await p.check('#f-wall');
await p.click('.steps [data-go=order]');
await p.waitForSelector('#orderform', { state: 'visible' });
await p.click('#orderform .primary');
await rt('order errors');
const v = { name: 'Budi', phone: '081200000000', email: 'a@example.com', address: 'Jalan', city: 'Kota', postal: '12345' };
for (const k in v) await p.fill('#' + k, v[k]);
await L('en');
ok(
  'order form kept',
  (await p.inputValue('#address')) === 'Jalan' &&
    (await p.isChecked('input[value=travel]')) &&
    (await p.innerText('#summary')).includes('Rp 204,000'),
);
await p.reload();
ok(
  'language survives refresh',
  (await p.evaluate(() => document.documentElement.lang)) === 'en' && !left((await txt()).filter(x => x !== 'Jalan')).length,
  left(await txt())
    .join('|')
    .slice(0, 300),
);
const row = (box, label) =>
  p
    .locator(`${box} div`)
    .filter({ has: p.locator('dt', { hasText: label }) })
    .locator('dd')
    .innerText();
ok('summary: English calendar', (await row('#summary', 'Calendar language')) === 'English');
await L('id');
ok('summary: Indonesian calendar', (await row('#summary', 'Bahasa kalender')) === 'Bahasa Indonesia');
await p.locator('#summary').screenshot({ path: out + '/summary-id.png' });
await p.click('#orderform .primary');
await p.waitForSelector('#receipt', { state: 'visible' });
await rt('confirmation');
await L('en');
ok('placed order keeps its calendar language', (await row('#receipt', 'Calendar language')) === 'Indonesian');
await p.locator('#receipt').screenshot({ path: out + '/receipt-en.png' });
await p.click('#again');
await p.waitForSelector('#themes', { state: 'visible' });
ok('next order uses the page language', (await p.textContent('#summary')).includes('Calendar languageEnglish'));
await p.click('#enlarge');
await p.screenshot({ path: out + '/zoom.png' });
await p.keyboard.press('Escape');
await p.click('[data-preview=wall]');
await p.selectOption('#month', '2');
await p.evaluate(() => scrollTo(0, 0));
await p.screenshot({ path: out + '/en.png', fullPage: true });
const m = await (await browser.newContext({ viewport: { width: 320, height: 640 } })).newPage();
await m.goto(url + '#design');
await m.click('[data-lang=en]');
ok(
  '320px fits',
  await m.evaluate(
    () =>
      document.documentElement.scrollWidth <= 320 &&
      [...document.querySelectorAll('.langs button')].every(b => b.offsetHeight >= 44 && b.offsetWidth >= 44),
  ),
);
await m.screenshot({ path: out + '/m.png' });
await finish();
