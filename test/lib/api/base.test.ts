import { expect, it } from "vitest";

import { toBaseQueryError } from "@/lib/api/base";
import { ApiClientError } from "@/lib/api/client";

it("maps ApiClientError to a structured error", () => {
  expect(toBaseQueryError(new ApiClientError("Nope", 400, "X"))).toEqual({
    status: 400,
    data: { message: "Nope", code: "X" },
  });
});

it("maps unknown errors to FETCH_ERROR", () => {
  expect(toBaseQueryError(new Error("boom"))).toEqual({
    status: "FETCH_ERROR",
    data: { message: "boom" },
  });
});
