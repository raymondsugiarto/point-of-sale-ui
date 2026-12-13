import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, readToken, writeToken } from "@/lib/api";

function stubStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("window", {
    location: { origin: "http://localhost" },
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    },
  });
}

describe("per-console tokens", () => {
  beforeEach(stubStorage);
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the Admin Console and Platform Console sessions apart", () => {
    writeToken("admin", "admin-token");
    writeToken("platform", "platform-token");
    expect(readToken("admin")).toBe("admin-token");
    expect(readToken("platform")).toBe("platform-token");
    writeToken("platform", null);
    expect(readToken("platform")).toBeNull();
    expect(readToken()).toBe("admin-token");
  });

  it("sends the token of the console named in the request", async () => {
    writeToken("platform", "platform-token");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ code: "SUCCESS", message: "ok", errors: [], timestamp: "t" }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await api.get("/organizations", { console: "platform" });
    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer platform-token");
  });
});
