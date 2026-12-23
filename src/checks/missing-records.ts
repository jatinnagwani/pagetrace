import type { AuditFinding, RecordId } from "../core/types.js";

export function findMissingIds(
  expectedIds: readonly RecordId[],
  actualIds: Set<RecordId>
): AuditFinding[] {
  const findings: AuditFinding[] = [];

  for (const id of expectedIds) {
    if (!actualIds.has(id)) {
      findings.push({
        code: "MISSING_RECORD",
        severity: "error",
        message: `Expected record ID not found: ${id}`,
      });
    }
  }

  return findings;
}