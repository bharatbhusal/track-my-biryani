import { afterEach, expect, it, vi } from "vitest";

import { apiRequest } from "@/lib/api/client";

function mockFetch(response: Response) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
}

afterEach(() => vi.unstubAllGlobals());

it("returns data from a success envelope", async () => {
  mockFetch(
    new Response(JSON.stringify({ success: true, data: { id: "1" } }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );
  await expect(apiRequest("/x")).resolves.toEqual({ id: "1" });
});

it("throws ApiClientError with the server message", async () => {
  mockFetch(
    new Response(JSON.stringify({ success: false, error: { message: "Nope", code: "X" } }), {
      status: 400,
      headers: { "content-type": "application/json" },
    }),
  );
  await expect(apiRequest("/x")).rejects.toMatchObject({
    name: "ApiClientError",
    status: 400,
    code: "X",
    message: "Nope",
  });
});

it("returns undefined for 204", async () => {
  mockFetch(new Response(null, { status: 204 }));
  await expect(apiRequest("/x")).resolves.toBeUndefined();
});

it("keeps the status when the error body is not JSON", async () => {
  mockFetch(
    new Response("Bad gateway", { status: 502, headers: { "content-type": "text/plain" } }),
  );
  await expect(apiRequest("/x")).rejects.toMatchObject({ name: "ApiClientError", status: 502 });
});
