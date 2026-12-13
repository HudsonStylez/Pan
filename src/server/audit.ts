import { db } from '../db/index.ts';
import { auditLogs } from '../db/schema.ts';

type DbExecutor = Pick<typeof db, 'insert'>;

export async function recordAudit(
  executor: DbExecutor,
  entry: {
    actorId: number | null;
    action: string;
    entityType: string;
    entityId: string | number;
    beforeJson?: Record<string, unknown> | null;
    afterJson?: Record<string, unknown> | null;
    ip?: string;
  }
) {
  await executor.insert(auditLogs).values({
    actorId: entry.actorId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: String(entry.entityId),
    beforeJson: entry.beforeJson ?? null,
    afterJson: entry.afterJson ?? null,
    ip: entry.ip ?? 'unknown',
  });
}
