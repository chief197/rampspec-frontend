import { describe, expect, it, vi } from "vitest";
import { ApiClient, ApiError, type Page } from "./index";

describe("ApiClient", () => {
  it("sends auth and idempotency headers", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const client = new ApiClient({
      baseUrl: "https://api.example.test",
      fetcher,
      getOrganizationId: () => "organization_1",
      getToken: () => "token",
    });
    await client.post("/v1/runs", { suiteId: "suite" }, "key-1");
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      headers: expect.objectContaining({
        authorization: "Bearer token",
        "Idempotency-Key": "key-1",
        "X-RampSpec-Organization": "organization_1",
      }),
    });
  });
  it("normalizes RFC problem details", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ type: "https://example.test/problem", title: "Denied", status: 403 }), { status: 403 }));
    await expect(new ApiClient({ baseUrl: "https://api.example.test", fetcher }).get("/v1/projects")).rejects.toBeInstanceOf(ApiError);
  });
  it("captures idempotency replay headers in postWithMetadata", async () => {
    const responseHeaders = new Headers({
      "Idempotency-Replay-Key": "key-1-replay",
    });
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "run_1", state: "completed" }), { status: 200, headers: responseHeaders }));
    const client = new ApiClient({
      baseUrl: "https://api.example.test",
      fetcher,
    });
    const response = await client.postWithMetadata("/v1/runs", { suiteId: "suite" }, "key-1");
    expect(response.headers.idempotencyReplayKey).toBe("key-1-replay");
    expect(response.data).toEqual({ id: "run_1", state: "completed" });
  });
  it("handles missing idempotency replay headers", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "run_1", state: "completed" }), { status: 201 }));
    const client = new ApiClient({
      baseUrl: "https://api.example.test",
      fetcher,
    });
    const response = await client.postWithMetadata("/v1/runs", { suiteId: "suite" }, "key-1");
    expect(response.headers.idempotencyReplayKey).toBeUndefined();
    expect(response.data).toEqual({ id: "run_1", state: "completed" });
  });

  describe("pagination with list()", () => {
    it("returns paginated results with cursor metadata", async () => {
      const paginatedData: Page<{ id: string }> = {
        data: [
          { id: "item-1" },
          { id: "item-2" },
        ],
        meta: {
          nextCursor: "cursor-next",
          hasMore: true,
        },
      };
      const fetcher = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(paginatedData), { status: 200 })
      );
      const client = new ApiClient({
        baseUrl: "https://api.example.test",
        fetcher,
      });

      const result = await client.list("/v1/targets");

      expect(result.data).toEqual([{ id: "item-1" }, { id: "item-2" }]);
      expect(result.meta.nextCursor).toBe("cursor-next");
      expect(result.meta.hasMore).toBe(true);
    });

    it("handles last page with no next cursor", async () => {
      const paginatedData: Page<{ id: string }> = {
        data: [{ id: "item-3" }],
        meta: {
          hasMore: false,
        },
      };
      const fetcher = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(paginatedData), { status: 200 })
      );
      const client = new ApiClient({
        baseUrl: "https://api.example.test",
        fetcher,
      });

      const result = await client.list("/v1/targets");

      expect(result.data).toEqual([{ id: "item-3" }]);
      expect(result.meta.nextCursor).toBeUndefined();
      expect(result.meta.hasMore).toBe(false);
    });

    it("passes cursor as query parameter", async () => {
      const fetcher = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: [], meta: { hasMore: false } }), {
          status: 200,
        })
      );
      const client = new ApiClient({
        baseUrl: "https://api.example.test",
        fetcher,
      });

      await client.list("/v1/targets", { cursor: "abc123" });

      const callUrl = fetcher.mock.calls[0][0];
      expect(callUrl).toContain("cursor=abc123");
    });

    it("handles empty page results", async () => {
      const paginatedData: Page<{ id: string }> = {
        data: [],
        meta: {
          hasMore: false,
        },
      };
      const fetcher = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(paginatedData), { status: 200 })
      );
      const client = new ApiClient({
        baseUrl: "https://api.example.test",
        fetcher,
      });

      const result = await client.list("/v1/targets");

      expect(result.data).toEqual([]);
      expect(result.meta.hasMore).toBe(false);
    });

    it("handles 401 unauthorized during pagination", async () => {
      const fetcher = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            type: "https://api.example.test/problems/unauthorized",
            title: "Unauthorized",
            status: 401,
          }),
          { status: 401 }
        )
      );
      const client = new ApiClient({
        baseUrl: "https://api.example.test",
        fetcher,
      });

      await expect(client.list("/v1/targets")).rejects.toBeInstanceOf(ApiError);
    });

    it("does not include undefined parameters in query string", async () => {
      const fetcher = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: [], meta: { hasMore: false } }), {
          status: 200,
        })
      );
      const client = new ApiClient({
        baseUrl: "https://api.example.test",
        fetcher,
      });

      await client.list("/v1/targets", { cursor: undefined });

      const callUrl = fetcher.mock.calls[0][0];
      expect(callUrl).not.toContain("cursor=");
    });
  });
});
