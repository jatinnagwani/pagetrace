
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

  let cursor = options.initialCursor;
  let pagesFetched = 0;

  const maxPages = options.maxPages ?? 100;

  while (pagesFetched < maxPages) {
    const response = await options.fetchPage(cursor, pagesFetched);

    const items = options.getItems(response);

    allItems.push(...items);
    pagesFetched++;

    const nextCursor = options.getNextCursor(response);

    if (nextCursor === null) {
      break;
    }

    cursor = nextCursor;
  }

  return {
    success: findings.length === 0,
    pagesFetched,
    totalRecords: allItems.length,
    findings,
  };
}
