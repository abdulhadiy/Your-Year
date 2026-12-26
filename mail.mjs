/* The invitation as an email. What it says is made here, and Resend sends it. */
const FROM = 'yoryer 27 <undangan@yoryer27.abdulhadiy.com>';

/* Gives true when Resend took it. The key makes sure that a second try does not send it twice. */
export const resend =
  (key, from = FROM) =>
  async ({ to, id, ...what }) => {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'idempotency-key': id },
      body: JSON.stringify({ from, to: [to], ...what }),
      signal: AbortSignal.timeout(8000),
    }).catch(error => ({ ok: false, status: error.name }));
    /* Without the address, which has no place in a log. */
    if (!r.ok) console.error('mail', r.status);
    return r.ok;
  };

/* A bug that someone reports. Plain text, and answering it goes to whoever wrote, when they were logged in. */
export const bugReport = ({ text, me, screen, view, lang, browser }) => ({
  to: 'abdulhadiy8@gmail.com',
  from: 'yoryer 27 <laporan@yoryer27.abdulhadiy.com>',
  subject: `Laporan bug yoryer 27${me ? ` dari ${plainName(me.name)}` : ''}`,
  ...(me && { reply_to: me.email }),
  text: [
    text,
    [
      `Dari: ${me ? `${plainName(me.name)}, ${me.email}` : 'tanpa login'}`,
      `Tampilan: ${view}, ${screen}, bahasa ${lang}`,
      `Browser: ${browser}`,
    ].join('\n'),
  ].join('\n\n---\n'),
});

const TEXT = {
  id: {
    team: name => `${name} mengajak Anda mengisi kalender 2027 bersama`,
    viewers: name => `${name} mengajak Anda melihat kalender 2027`,
    may: { team: 'Anda bisa melihat dan mengubah semua acara dan fotonya.', viewers: 'Anda bisa melihat semua acara dan fotonya.' },
    who: to => `Undangan ini untuk ${to}. Login dengan akun Google yang memakai email itu.`,
    go: 'Buka kalender',
    until: day => `Berlaku sampai ${day}.`,
    link: 'Kalau tombolnya tidak terbuka, salin link ini ke browser:',
    why: name => `Email ini dikirim karena ${name} menulis alamat Anda di yoryer 27. Kalau Anda tidak mengenalnya, abaikan saja.`,
    policy: 'Kebijakan privasi',
  },
  en: {
    team: name => `${name} invites you to fill in a 2027 calendar together`,
    viewers: name => `${name} invites you to look at a 2027 calendar`,
    may: { team: 'You can see and change every event and photo.', viewers: 'You can see every event and photo.' },
    who: to => `This invitation is for ${to}. Log in with the Google account that uses that address.`,
    go: 'Open calendar',
    until: day => `Valid until ${day}.`,
    link: 'If the button does not open, copy this link into your browser:',
    why: name => `You got this email because ${name} entered your address in yoryer 27. If you do not know them, you can ignore it.`,
    policy: 'Privacy policy',
  },
};
const safe = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/* Everyone chooses their own name. In an email it may not look like a link or an address, or break out of its line. */
export const plainName = name => name.replace(/[\p{C}\p{Z}./:@\\]+/gu, ' ').trim() || 'Teman';

export function invitation({ name, to, kind, link, site, until, lang }) {
  const t = TEXT[lang === 'en' ? 'en' : 'id'],
    who = plainName(name),
    title = t[kind](who),
    day = new Date(until).toLocaleDateString(lang === 'en' ? 'en-GB' : 'id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }),
    about = `${t.who(to)} ${t.until(day)}`,
    p = 'margin:0 0 12px;font-size:16px;line-height:24px;color:#55555c';
  return {
    subject: title,
    text: [title, t.may[kind], about, `${t.go}: ${link}`, t.why(who), `${t.policy}: ${site}/privasi`].join('\n\n'),
    html: `<!DOCTYPE html>
<html lang="${lang === 'en' ? 'en' : 'id'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${safe(title)}</title></head>
<body style="margin:0;padding:0;background:#f2f2f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f7"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:20px"><tr><td align="center" style="padding:36px 28px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;text-align:center">
<img src="${safe(site)}/email-logo.png" width="132" height="44" alt="yoryer 27" style="display:block;margin:0 auto 28px;border:0;font-size:20px;font-weight:700;color:#1c1c1e">
<h1 style="margin:0 0 12px;font-size:24px;line-height:30px;font-weight:700;color:#1c1c1e">${safe(title)}</h1>
<p style="${p}">${safe(t.may[kind])}</p>
<p style="${p};margin-bottom:24px">${safe(about)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td style="border-radius:26px;background:#1c1c1e"><a href="${safe(link)}" style="display:inline-block;padding:15px 30px;font-size:16px;line-height:20px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:26px">${safe(t.go)}</a></td></tr></table>
<p style="margin:28px 0 0;font-size:13px;line-height:20px;color:#55555c">${safe(t.link)}<br><a href="${safe(link)}" style="color:#1c1c1e;word-break:break-all">${safe(link)}</a></p>
</td></tr></table>
<p style="max-width:440px;margin:20px auto 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:20px;color:#55555c;text-align:center">${safe(t.why(who))}<br><a href="${safe(site)}/privasi" style="color:#55555c">${safe(t.policy)}</a></p>
</td></tr></table>
</body></html>`,
  };
}
