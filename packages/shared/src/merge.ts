/**
 * Last write wins, with deletes sticky: once a row is deleted, a stale edit
 * from another device cannot bring it back. Ties go to the incoming row so
 * a retried push is idempotent.
 */
export function shouldAccept(
  existing: { updatedAt: number; deletedAt: number | null } | undefined,
  incoming: { updatedAt: number; deletedAt: number | null },
): boolean {
  if (!existing) return true;
  if (existing.deletedAt !== null && incoming.deletedAt === null) return false;
  return incoming.updatedAt >= existing.updatedAt;
}
