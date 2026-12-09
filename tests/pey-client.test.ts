import { describe, expect, it, vi } from "vitest";
import { PeyClient, PeyError } from "@/lib/pey/client";

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe("PeyClient.createCodiQr", () => {
  it("posts to /codi/qr with bearer auth and returns id + qrString", async () => {
    const f = fakeFetch(201, { id: "AB12CD34EF", qrString: "{\"TYP\":1}", qrImage: null });
    const client = new PeyClient({ apiKey: "k_test", baseUrl: "https://api.pey.mx/", fetch: f });
    const out = await client.createCodiQr({ amount: 0.01, concept: "Prueba", numRef: "12", metadata: { saleId: "s1" } });

    expect(out).toEqual({ id: "AB12CD34EF", qrString: "{\"TYP\":1}" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.pey.mx/codi/qr");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer k_test");
    expect(JSON.parse(init.body as string)).toEqual({
      amount: 0.01,
      concept: "Prueba",
      numRef: "12",
      metadata: { saleId: "s1" },
      generateImage: false,
    });
  });

  it("maps INVALID_STATE to the 'account not active' message", async () => {
    const f = fakeFetch(400, { error: { message: "API key does not have CoDi enabled", type: "INVALID_STATE", requestId: "r1" } });
    const err = await new PeyClient({ apiKey: "k", fetch: f }).createCodiQr({ amount: 1 }).catch((e) => e);
    expect(err).toBeInstanceOf(PeyError);
    expect(err.status).toBe(400);
    expect(err.type).toBe("INVALID_STATE");
    expect(err.requestId).toBe("r1");
    expect(err.userMessage).toMatch(/aún no está activa/);
  });

  it("maps 429 CALL_LIMIT_REACHED", async () => {
    const f = fakeFetch(429, { error: { message: "limit", type: "CALL_LIMIT_REACHED" } });
    const err = await new PeyClient({ apiKey: "k", fetch: f }).createCodiQr({ amount: 1 }).catch((e) => e);
    expect(err.type).toBe("CALL_LIMIT_REACHED");
    expect(err.userMessage).toMatch(/límite/);
  });

  it("wraps network failures", async () => {
    const f = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const err = await new PeyClient({ apiKey: "k", fetch: f }).createCodiQr({ amount: 1 }).catch((e) => e);
    expect(err.type).toBe("NETWORK_ERROR");
  });

  it("rejects a 201 without qrString", async () => {
    const f = fakeFetch(201, { id: "x" });
    const err = await new PeyClient({ apiKey: "k", fetch: f }).createCodiQr({ amount: 1 }).catch((e) => e);
    expect(err).toBeInstanceOf(PeyError);
  });
});

describe("PeyClient.getCodiQrTransactions", () => {
  it("GETs /transaction/codi/qr/{id} with bearer auth and keeps only id, status, amount, datePaid", async () => {
    const f = fakeFetch(200, {
      items: [
        {
          id: "01M3QR8H0RH0XBCKYYD242YXNV",
          status: "PAID",
          amount: 0.01,
          currency: "MXN",
          datePaid: 1790724818,
          metadata: { clabe: "000000000000000000" },
        },
        { id: "p2", status: "PENDING", amount: 0.01 },
        { nonsense: true },
      ],
      nextToken: null,
    });
    const out = await new PeyClient({ apiKey: "k_test", fetch: f }).getCodiQrTransactions("35a13c183a");

    expect(out).toEqual([
      { id: "01M3QR8H0RH0XBCKYYD242YXNV", status: "PAID", amount: 0.01, datePaid: 1790724818 },
      { id: "p2", status: "PENDING", amount: 0.01, datePaid: undefined },
    ]);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.pey.mx/transaction/codi/qr/35a13c183a");
    expect(init.method).toBe("GET");
    expect(init.body).toBeUndefined();
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer k_test");
  });

  it("throws PeyError on 404 and on an unexpected body", async () => {
    const e404 = await new PeyClient({ apiKey: "k", fetch: fakeFetch(404, { error: { type: "NOT_FOUND", message: "nf" } }) })
      .getCodiQrTransactions("x")
      .catch((e) => e);
    expect(e404).toBeInstanceOf(PeyError);
    expect(e404.status).toBe(404);

    const bad = await new PeyClient({ apiKey: "k", fetch: fakeFetch(200, { nope: 1 }) }).getCodiQrTransactions("x").catch((e) => e);
    expect(bad.status).toBe(502);
  });
});
