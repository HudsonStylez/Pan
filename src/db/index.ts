import { PGlite } from '@electric-sql/pglite';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { Pool } from 'pg';
import * as schema from './schema.ts';

interface QueryPoolAdapter {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: any[]; rowCount: number }>;
}

declare global {
  var _postgresPool: Pool | undefined;
  var _pgliteClient: PGlite | undefined;
}

const hasRemoteSqlHost = Boolean(process.env.SQL_HOST && process.env.SQL_HOST.trim());

export const createPool = () => {
  if (hasRemoteSqlHost) {
    if (!global._postgresPool) {
      global._postgresPool = new Pool({
        host: process.env.SQL_HOST,
        user: process.env.SQL_USER,
        password: process.env.SQL_PASSWORD,
        database: process.env.SQL_DB_NAME,
        max: 10,
        connectionTimeoutMillis: 15000,
      });

      global._postgresPool.on('error', (err) => {
        console.error('Unexpected error on idle SQL pool client:', err);
      });
    }
    return global._postgresPool;
  }

  if (!global._pgliteClient) {
    global._pgliteClient = new PGlite('./.pgdata');
  }
  const pgLite = global._pgliteClient;
  const adapter: QueryPoolAdapter = {
    query: async (sql: string, params?: unknown[]) => {
      if (params && params.length > 0) {
        const res = await pgLite.query(sql, params);
        return { rows: res.rows as any[], rowCount: res.rows.length };
      }
      if (sql.includes(';') && !/^\s*select\b/i.test(sql)) {
        const results = await pgLite.exec(sql);
        const last = results[results.length - 1];
        return { rows: (last?.rows || []) as any[], rowCount: last?.rows?.length ?? 0 };
      }
      const res = await pgLite.query(sql);
      return { rows: res.rows as any[], rowCount: res.rows.length };
    },
  };
  return adapter as unknown as Pool;
};

const pool = createPool();

export const db: NodePgDatabase<typeof schema> = hasRemoteSqlHost
  ? drizzle(pool, { schema })
  : (drizzlePglite(global._pgliteClient!, { schema }) as unknown as NodePgDatabase<typeof schema>);

export { pool };

