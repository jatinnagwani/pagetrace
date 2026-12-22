
export type Cursor = string | number;

export type RecordId = string | number;

export interface PaginationOptions<TResponse, TItem> {
  fetchPage: (
    cursor: Cursor | undefined,
    pageIndex: number
  ) => Promise<TResponse>;

  getItems: (response: TResponse) => TItem[];

  getNextCursor: (response: TResponse) => Cursor | null;

  getId: (item: TItem) => RecordId;

  initialCursor?: Cursor;

  maxPages?: number;

  expectedIds?: readonly RecordId[];

  compareItems?: (a: TItem, b: TItem) => number;
}

export type FindingSeverity = "error" | "warning";

export interface AuditFinding {
  code: string;
  severity: FindingSeverity;
  message: string;
  page?: number;
}

export interface AuditReport {
  success: boolean;
  pagesFetched: number;
  totalRecords: number;
  findings: AuditFinding[];
}
