import { NextRequest } from "next/server";

import apiKeyController from "@/controllers/api-key.controller";
import { errorResponse, successResponse } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";

export async function GET() {
  try {
    await connectToDatabase();
    const data = await apiKeyController.listApiKeys();
    return successResponse(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();
    const data = await apiKeyController.createApiKey(request);
    return successResponse(data, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
