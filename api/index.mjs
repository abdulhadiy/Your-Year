/* The accounts on Vercel. vercel.json sends every /api/… here with its name in route. Everything else happens in account.mjs. */
import { askGoogle, GOOGLE_CLIENT_ID, makeHandler } from '../account.mjs';
import { postgres } from '../db.mjs';
import { resend } from '../mail.mjs';

const { DATABASE_URL, RESEND_API_KEY } = process.env;
const handle = makeHandler({
  db: await postgres(DATABASE_URL),
  google: askGoogle(GOOGLE_CLIENT_ID),
  mail: RESEND_API_KEY && resend(RESEND_API_KEY),
});
export default { fetch: request => handle(request, new URL(request.url).searchParams.get('route')) };
