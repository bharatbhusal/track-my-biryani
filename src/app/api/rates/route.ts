import { errorResponse, successResponse } from "@/lib/api-response";
import { getRates } from "@/services/fx.service";

export async function GET() {
  try {
    return successResponse({ rates: await getRates() });
  } catch (error) {
    return errorResponse(error);
  }
}
