import { NextRequest } from "next/server";

import apiKeyController from "@/controllers/api-key.controller";
import { errorResponse, successResponse } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await connectToDatabase();
    const data = await apiKeyController.revokeApiKey(request, context);
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}
