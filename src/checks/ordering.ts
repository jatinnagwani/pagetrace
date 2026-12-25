import type { AuditFinding } from "../core/types.js";

export function findOrderingIssues<TItem>(
  items: readonly TItem[],
  compareItems: (a: TItem, b: TItem) => number,
  page: number
): AuditFinding[] {
  const findings: AuditFinding[] = [];

  for (let i = 1; i < items.length; i++) {
    const previousItem = items[i - 1]!;
    const currentItem = items[i]!;

    if (compareItems(previousItem, currentItem) > 0) {
      findings.push({
        code: "INVALID_ORDER",
        severity: "error",
        message: "Records are not in the expected order.",
        page,
      });
    }
  }

  return findings;
}