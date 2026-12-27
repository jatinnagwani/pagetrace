
import { describe, it, expect, vi } from "vitest";
import { auditPagination } from "../src/core/auditor.js";

type TestItem = { id: number };

type TestResponse = {
  items: TestItem[];
  nextCursor: string | null;
};

describe("auditPagination", () => {
  it("detects a repeated cursor and stops pagination", async () => {
    const fetchPage = vi.fn<
      (cursor: string | number | undefined, pageIndex: number) => Promise<TestResponse>
    >()
      .mockResolvedValueOnce({
        items: [{ id: 1 }],
        nextCursor: "cursor-2",
      })
      .mockResolvedValueOnce({
        items: [{ id: 2 }],
        nextCursor: "cursor-2",
      });

    const result = await auditPagination({
      fetchPage,
      getItems: (response) => response.items,
      getNextCursor: (response) => response.nextCursor,
      getId: (item) => item.id,
    });

    expect(result.pagesFetched).toBe(2);
    expect(result.totalRecords).toBe(2);
    expect(result.success).toBe(false);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0]?.code).toBe("CURSOR_LOOP");
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("detects duplicate record IDs across pages", async () => {
    const fetchPage = vi.fn<
      (cursor: string | number | undefined, pageIndex: number) => Promise<TestResponse>
    >()
      .mockResolvedValueOnce({
        items: [{ id: 1 }, { id: 2 }],
        nextCursor: "page-2",
      })
      .mockResolvedValueOnce({
        items: [{ id: 2 }, { id: 3 }],
        nextCursor: null,
      });

    const result = await auditPagination({
      fetchPage,
      getItems: (response) => response.items,
      getNextCursor: (response) => response.nextCursor,
      getId: (item) => item.id,
    });

    expect(result.success).toBe(false);
    expect(result.findings[0]?.code).toBe("DUPLICATE_ID");
  });

  it("detects missing record IDs", async () => {
    const fetchPage = vi.fn<
      (cursor: string | number | undefined, pageIndex: number) => Promise<TestResponse>
    >().mockResolvedValueOnce({
      items: [{ id: 1 }, { id: 3 }],
      nextCursor: null,
    });

    const result = await auditPagination({
      fetchPage,
      getItems: (response) => response.items,
      getNextCursor: (response) => response.nextCursor,
      getId: (item) => item.id,
      expectedIds: [1, 2, 3],
    });

    expect(result.success).toBe(false);
    expect(result.findings.some(
      (finding) => finding.code === "MISSING_RECORD"
    )).toBe(true);
  });

  it("stops pagination when maxPages is reached", async () => {
    const fetchPage = vi.fn<
      (cursor: string | number | undefined, pageIndex: number) => Promise<TestResponse>
    >()
.mockResolvedValueOnce({
  items: [{ id: 1 }],
  nextCursor: "next-page",
})
.mockResolvedValueOnce({
  items: [{ id: 2 }],
  nextCursor: "another-page",
});

    const result = await auditPagination({
      fetchPage,
      getItems: (response) => response.items,
      getNextCursor: (response) => response.nextCursor,
      getId: (item) => item.id,
      maxPages: 2,
    });

    expect(result.pagesFetched).toBe(2);
    expect(result.findings.some(
      (finding) => finding.code === "MAX_PAGES_REACHED"
    )).toBe(true);
    expect(result.success).toBe(true);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("detects records in the wrong order", async () => {
    const fetchPage = vi.fn<
      (cursor: string | number | undefined, pageIndex: number) => Promise<TestResponse>
    >()
      .mockResolvedValueOnce({
        items: [{ id: 1 }, { id: 3 }],
        nextCursor: "page-2",
      })
      .mockResolvedValueOnce({
        items: [{ id: 2 }, { id: 4 }],
        nextCursor: null,
      });

    const result = await auditPagination({
      fetchPage,
      getItems: (response) => response.items,
      getNextCursor: (response) => response.nextCursor,
      getId: (item) => item.id,
      compareItems: (a, b) => a.id - b.id,
    });

    expect(result.success).toBe(false);
    expect(result.findings.some(
      (finding) => finding.code === "INVALID_ORDER"
    )).toBe(true);
  });

  it("rejects an invalid maxPages value", async () => {
    await expect(
      auditPagination({
        fetchPage: async (): Promise<TestResponse> => ({
          items: [],
          nextCursor: null,
        }),
        getItems: (response) => response.items,
        getNextCursor: (response) => response.nextCursor,
        getId: (item) => item.id,
        maxPages: 0,
      })
    ).rejects.toThrow("maxPages must be a positive integer.");
  });
  it("detects an invalid comparator result", async () => {
  const fetchPage = vi.fn<
    (cursor: string | number | undefined, pageIndex: number) => Promise<TestResponse>
  >().mockResolvedValueOnce({
    items: [{ id: 1 }, { id: 2 }],
    nextCursor: null,
  });

  const result = await auditPagination({
    fetchPage,
    getItems: (response) => response.items,
    getNextCursor: (response) => response.nextCursor,
    getId: (item) => item.id,
    compareItems: () => Number.NaN,
  });

  expect(result.success).toBe(false);
  expect(result.findings.some(
    (finding) => finding.code === "INVALID_COMPARATOR"
  )).toBe(true);
});
it("continues pagination when a page is empty but has a next cursor", async () => {
  const fetchPage = vi.fn<
    (cursor: string | number | undefined, pageIndex: number) => Promise<TestResponse>
  >()
    .mockResolvedValueOnce({
      items: [],
      nextCursor: "page-2",
    })
    .mockResolvedValueOnce({
      items: [{ id: 1 }, { id: 2 }],
      nextCursor: null,
    });

  const result = await auditPagination({
    fetchPage,
    getItems: (response) => response.items,
    getNextCursor: (response) => response.nextCursor,
    getId: (item) => item.id,
    compareItems: (a, b) => a.id - b.id,
  });

  expect(result.pagesFetched).toBe(2);
  expect(result.totalRecords).toBe(2);
  expect(result.success).toBe(true);
  expect(fetchPage).toHaveBeenCalledTimes(2);
});
});
