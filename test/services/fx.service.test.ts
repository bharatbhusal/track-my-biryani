import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/preference.service", () => ({
  default: { getCurrency: vi.fn().mockResolvedValue("NPR") },
}));

const fetchMock = vi.fn();

function okResponse(body: unknown): Response {
  return { ok: true, json: async () => body } as Response;
}

beforeEach(() => {
  vi.resetModules();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("fxService.getRates", () => {
  it("fetches and returns the rates", async () => {
    fetchMock.mockResolvedValueOnce(
      okResponse({ result: "success", rates: { USD: 1, INR: 80, NPR: 128 } }),
    );
    const { getRates } = await import("@/services/fx.service");

    await expect(getRates()).resolves.toEqual({ USD: 1, INR: 80, NPR: 128 });
  });

  it("serves a second call from the cache", async () => {
    fetchMock.mockResolvedValueOnce(okResponse({ result: "success", rates: { USD: 1, INR: 80 } }));
    const { getRates } = await import("@/services/fx.service");

    await getRates();
    await getRates();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the last good rates when the refresh fails", async () => {
    fetchMock.mockResolvedValueOnce(okResponse({ result: "success", rates: { USD: 1, INR: 80 } }));
    const { getRates } = await import("@/services/fx.service");
    await getRates();

    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 2 * 60 * 60 * 1000);
    fetchMock.mockRejectedValueOnce(new Error("offline"));

    await expect(getRates()).resolves.toEqual({ USD: 1, INR: 80 });
  });

  it("returns the USD identity when there is no cache and the fetch fails", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const { getRates } = await import("@/services/fx.service");

    await expect(getRates()).resolves.toEqual({ USD: 1 });
  });

  it("passes a timeout signal to fetch", async () => {
    fetchMock.mockResolvedValueOnce(okResponse({ result: "success", rates: { USD: 1 } }));
    const { getRates } = await import("@/services/fx.service");

    await getRates();

    expect(fetchMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ signal: expect.anything() }),
    );
  });

  it("does not retry immediately after a failure", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const { getRates } = await import("@/services/fx.service");

    await getRates();
    await getRates();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("warns when it falls back", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const { getRates } = await import("@/services/fx.service");

    await getRates();

    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("fxService.getSupportedRates", () => {
  it("returns only the currencies the app supports", async () => {
    fetchMock.mockResolvedValueOnce(
      okResponse({
        result: "success",
        rates: { USD: 1, INR: 80, NPR: 128, EUR: 0.9, GBP: 0.8, JPY: 150 },
      }),
    );
    const { getSupportedRates } = await import("@/services/fx.service");

    await expect(getSupportedRates()).resolves.toEqual({ INR: 80, NPR: 128, USD: 1, EUR: 0.9 });
  });

  it("omits supported currencies the provider did not return", async () => {
    fetchMock.mockResolvedValueOnce(okResponse({ result: "success", rates: { USD: 1 } }));
    const { getSupportedRates } = await import("@/services/fx.service");

    await expect(getSupportedRates()).resolves.toEqual({ USD: 1 });
  });
});

describe("fxService.getConversionContext", () => {
  it("pairs the user's currency with the rates", async () => {
    fetchMock.mockResolvedValueOnce(okResponse({ result: "success", rates: { USD: 1, NPR: 128 } }));
    const { getConversionContext } = await import("@/services/fx.service");

    await expect(getConversionContext("user-1")).resolves.toEqual({
      preferred: "NPR",
      rates: { USD: 1, NPR: 128 },
    });
  });
});
