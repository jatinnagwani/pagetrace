import { findDuplicateIds } from "../checks/duplicates.js";
import { findMissingIds } from "../checks/missing-records.js";
import { findOrderingIssues } from "../checks/ordering.js";
import type {
  PaginationOptions,
  AuditReport,
  AuditFinding,
} from "./types.js";

export async function auditPagination<TResponse, TItem>(
  options: PaginationOptions<TResponse, TItem>
): Promise<AuditReport> {
  const findings: AuditFinding[] = [];
  const allItems: TItem[] = [];
  const seenIds = new Set<string | number>();
  const actualIds = new Set<string | number>();
  let previousItem: TItem | undefined;

  const requestedCursors = new Set<string | number | undefined>();

  let cursor = options.initialCursor;
  let pagesFetched = 0;

  const maxPages = options.maxPages ?? 100;
  if (!Number.isInteger(maxPages) || maxPages <= 0) {
  throw new Error("maxPages must be a positive integer.");
}
  let hasMorePages = false;

  while (pagesFetched < maxPages) {
    // Check whether this cursor was already requested.
    if (requestedCursors.has(cursor)) {
      findings.push({
        code: "CURSOR_LOOP",
        severity: "error",
        message: "Pagination returned a previously requested cursor.",
        page: pagesFetched + 1,
      });
      hasMorePages = false;
      break;
    }

    requestedCursors.add(cursor);

    const response = await options.fetchPage(cursor, pagesFetched);
    const items = options.getItems(response);
    findings.push(
  ...findDuplicateIds(items, options.getId, seenIds, pagesFetched + 1)
);

if (options.compareItems && items.length > 0) {
if (previousItem !== undefined) {
  const comparison = options.compareItems(
    previousItem,
    items[0]!
  );

  if (!Number.isFinite(comparison)) {
    findings.push({
      code: "INVALID_COMPARATOR",
      severity: "error",
      message: "The comparator must return a finite number.",
      page: pagesFetched + 1,
    });
  } else if (comparison > 0) {
    findings.push({
      code: "INVALID_ORDER",
      severity: "error",
      message: "Records are not in the expected order across pages.",
      page: pagesFetched + 1,
    });
  }
} {
    findings.push({
      code: "INVALID_ORDER",
      severity: "error",
      message: "Records are not in the expected order across pages.",
      page: pagesFetched + 1,
    });
  }

  findings.push(
    ...findOrderingIssues(items, options.compareItems, pagesFetched + 1)
  );

  previousItem = items[items.length - 1]!;
}

    allItems.push(...items);
    for (const item of items) {
  actualIds.add(options.getId(item));
}
    pagesFetched++;

    const nextCursor = options.getNextCursor(response);

    if (nextCursor === null) {
        hasMorePages = false;
      break;
    }
    hasMorePages = true;

    cursor = nextCursor;
  }
  if (hasMorePages) {
  findings.push({
    code: "MAX_PAGES_REACHED",
    severity: "warning",
    message: `Pagination stopped after reaching the maximum page limit of ${maxPages}. More pages may be available.`,
    page: pagesFetched,
  });
}

  if (options.expectedIds) {
  findings.push(
    ...findMissingIds(options.expectedIds, actualIds)
  );
}

  return {
    success: findings.length === 0,
    pagesFetched,
    totalRecords: allItems.length,
    findings,
  };
}
