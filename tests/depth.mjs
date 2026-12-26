/* Light and shadow: text stays readable on every lit surface, measured from the pixels that are really drawn. */
import { browser, url, errs, ok, openMonth, openPrint, finish, addFour } from './helpers.mjs';

/* Every piece of text on screen, with its colour; inside the open sheet if there is one. */
const texts = p =>
  p.evaluate(() => {
    const root =
        [...document.querySelectorAll('dialog[open]')].at(-1) || document.querySelector(':popover-open:not(#toast)') || document.body,
      found = [],
      walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const e = n.parentElement;
      if (
        !n.data.trim() ||
        e.closest('.sr,.skip,script,style,noscript,svg,:disabled') ||
        !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      )
        continue;
      const c = getComputedStyle(e)
        .color.match(/[\d.]+/g)
        .map(Number);
      if (c.length > 3 && c[3] < 1) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      if (r.width < 2 || r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) continue;
      /* Only what is not covered, for example by the bar at the top. */
      const top = document.elementFromPoint(x, y);
      if (!top || !(top.contains(e) || e.contains(top) || top.closest('td,button') === e.closest('td,button'))) continue;
      const large = parseFloat(getComputedStyle(e).fontSize) >= 24;
      found.push({
        text: n.data.trim().slice(0, 30),
        c: /color\(/.test(getComputedStyle(e).color) ? c.map(v => v * 255) : c,
        need: large ? 3 : 4.5,
        box: [r.x, r.y + r.height * 0.25, r.width, r.height * 0.5].map(Math.round),
      });
    }
    for (const e of root.querySelectorAll('input[placeholder]')) {
      const r = e.getBoundingClientRect();
      if (!r.width || e.value) continue;
      const c = getComputedStyle(e, '::placeholder').color;
      const n = c.match(/[\d.]+/g).map(Number);
      found.push({
        text: e.placeholder,
        c: /color\(/.test(c) ? n.map(v => v * 255) : n,
        need: 4.5,
        box: [r.x, r.y + 14, r.width - 16, r.height - 28].map(Math.round),
      });
    }
    return found;
  });

const reader = await (await browser.newContext()).newPage();
async function contrast(p, name) {
  const list = await texts(p);
  const style = await p.addStyleTag({
    content: '*,::placeholder{color:transparent!important;caret-color:transparent!important;transition:none!important}',
  });
  const png = (await p.screenshot()).toString('base64');
  await style.evaluate(e => e.remove());
  const bad = await reader.evaluate(
    async ([png, list]) => {
      const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
      const g = new OffscreenCanvas(img.width, img.height).getContext('2d');
      g.drawImage(img, 0, 0);
      const light = c =>
        c
          .slice(0, 3)
          .reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), 0);
      const out = [];
      for (const { text, c, need, box } of list) {
        const d = g.getImageData(box[0], box[1], Math.max(1, box[2]), Math.max(1, box[3])).data,
          ink = light(c);
        let worst = 21;
        for (let i = 0; i < d.length; i += 4) {
          const back = light([d[i], d[i + 1], d[i + 2]]);
          worst = Math.min(worst, (Math.max(ink, back) + 0.05) / (Math.min(ink, back) + 0.05));
        }
        if (worst < need) out.push(`${text} ${worst.toFixed(2)}`);
      }
      return out;
    },
    [png, list],
  );
  ok(`${name}: ${list.length} texts readable`, list.length > 3 && !bad.length, bad.slice(0, 12).join(' | '));
}

await Promise.all(
  ['dark', 'light'].map(async colorScheme => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, colorScheme, reducedMotion: 'reduce' });
    const p = await c.newPage();
    p.setDefaultTimeout(8000);
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(url);
    await contrast(p, `${colorScheme} first visit`);
    await addFour(p);
    await p.waitForSelector('#datelist li');
    /* Without the guide the whole list is in sight, so no row is under the fade at its foot. */
    await p.click('#guideno');
    /* The message lies over a few dates for a moment. */
    await p.waitForSelector('#toast', { state: 'hidden' });
    await contrast(p, `${colorScheme} year`);
    const add = p.locator('#add'),
      shadow = () => add.evaluate(e => getComputedStyle(e).boxShadow);
    const rest = await shadow();
    await add.hover();
    await p.mouse.down();
    const pressed = await shadow();
    ok(`${colorScheme}: a pressed button goes in`, pressed !== rest && pressed.includes('inset'));
    await p.mouse.up();
    await p.waitForSelector('#note[open]');
    await contrast(p, `${colorScheme} new event`);
    await p.keyboard.press('Escape');
    await openMonth(p, 1);
    await contrast(p, `${colorScheme} month`);
    await p.click('#pvmonth');
    await contrast(p, `${colorScheme} month list`);
    await p.keyboard.press('Escape');
    await p.click('#stage [data-date="2027-02-14"]');
    await p.mouse.move(4, 4);
    await contrast(p, `${colorScheme} date with a long break`);
    await p.keyboard.press('Escape');
    await openPrint(p);
    await contrast(p, `${colorScheme} save`);
  }),
);
await finish();
