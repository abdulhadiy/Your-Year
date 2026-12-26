/* Two ways to the same Postgres: pg for the real database, PGlite for this computer and the tests. */
import { SCHEMA } from './account.mjs';

export async function postgres(url) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 5000 });
  pool.on('error', error => console.error(error.message));
  return {
    query: (sql, values) => pool.query(sql, values),
    async transaction(run) {
      const one = await pool.connect();
      try {
        await one.query('begin');
        const result = await run((sql, values) => one.query(sql, values));
        await one.query('commit');
        return result;
      } catch (error) {
        await one.query('rollback').catch(() => {});
        throw error;
      } finally {
        one.release();
      }
    },
  };
}

/* folder: where it is kept. Without one it is gone afterwards. */
export async function local(folder) {
  const { PGlite } = await import('@electric-sql/pglite'),
    db = await PGlite.create(folder);
  return {
    query: (sql, values) => db.query(sql, values),
    transaction: run => db.transaction(tx => run((sql, values) => tx.query(sql, values))),
  };
}

/* One at a time, because two first visitors at once would both make the tables. */
export const prepare = db =>
  db.transaction(async q => {
    await q('select pg_advisory_xact_lock(27)');
    for (const sql of SCHEMA) await q(sql);
  });
