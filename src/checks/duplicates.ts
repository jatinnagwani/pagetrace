import type { AuditFinding, RecordId } from "../core/types.js";

export function findDuplicateIds<TItem>(
  items: readonly TItem[],
  getId: (item: TItem) => RecordId,
  seenIds: Set<RecordId>,
  page: number
): AuditFinding[] {
  const findings: AuditFinding[] = [];

  for (const item of items) {
    const id = getId(item);

    if (seenIds.has(id)) {
      findings.push({
        code: "DUPLICATE_ID",
        severity: "error",
        message: `Duplicate record ID detected: ${id}`,
        page,
      });
    } else {
      seenIds.add(id);
    }
  }

  return findings;
}