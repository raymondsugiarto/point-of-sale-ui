import { afterEach, describe, expect, it, vi } from "vitest";
import { customerApi } from "./customer-api";

afterEach(() => vi.unstubAllGlobals());

describe("customerApi.signUp", () => {
  it("posts the sign-up without any Authorization header and returns the session", async () => {
    const data = {
      token: "t",
      expires_at: "2026-11-08T00:00:00Z",
      customer: { id: "c1", full_name: "Budi", phone_number: "+6281234567890", points_balance: 0 },
    };
    const fn = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: "SUCCESS",
          message: "created",
          errors: [],
          data,
          timestamp: "2026-11-07T00:00:00Z",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fn);

    const out = await customerApi.signUp({ full_name: "Budi", phone_number: "081234567890" });

    expect(out.customer.id).toBe("c1");
    const [url, init] = fn.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/api/v1/customer/sign-up");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });
});

describe("customer session", () => {
  it("sends the customer token on signed-in calls and none on sign-in", async () => {
    const store = new Map<string, string>([["brewflow.customer.token", "cust-token"]]);
    vi.stubGlobal("window", {
      location: { origin: "http://localhost" },
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    });
    const ok = (data: unknown) =>
      new Response(
        JSON.stringify({ code: "SUCCESS", message: "ok", errors: [], data, timestamp: "t" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    const fn = vi.fn().mockImplementation(() => Promise.resolve(ok({})));
    vi.stubGlobal("fetch", fn);

    await customerApi.me();
    await customerApi.signIn({ phone_number: "081234567890" });

    const auth = (i: number) =>
      ((fn.mock.calls[i] as [string, RequestInit])[1].headers as Record<string, string>)
        .Authorization;
    expect(auth(0)).toBe("Bearer cust-token");
    expect(auth(1)).toBeUndefined();
  });
});
