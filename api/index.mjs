/* The accounts on Vercel. vercel.json sends every /api/… here with its name in route. Everything else happens in account.mjs. */
import { askGoogle, GOOGLE_CLIENT_ID, makeHandler } from '../account.mjs';
import { postgres } from '../db.mjs';

const handle = makeHandler({ db: await postgres(process.env.DATABASE_URL), google: askGoogle(GOOGLE_CLIENT_ID) });
export default { fetch: request => handle(request, new URL(request.url).searchParams.get('route')) };
