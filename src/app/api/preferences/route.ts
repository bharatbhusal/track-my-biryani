import { NextRequest } from "next/server";

import preferenceController from "@/controllers/preference.controller";
import { errorResponse, successResponse } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";

export async function GET() {
  try {
    await connectToDatabase();
    return successResponse(await preferenceController.getPreference());
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await connectToDatabase();
    return successResponse(await preferenceController.updatePreference(request));
  } catch (error) {
    return errorResponse(error);
  }
}
