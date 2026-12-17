import { errorResponse, successResponse } from "@/lib/api-response";
import { getSupportedRates } from "@/services/fx.service";

export async function GET() {
  try {
    return successResponse({ rates: await getSupportedRates() });
  } catch (error) {
    return errorResponse(error);
  }
}
