import { NextRequest } from "next/server";

import { getAuthPayload } from "@/lib/auth";
import { updatePreferenceSchema } from "@/lib/validators";
import preferenceService from "@/services/preference.service";

async function getPreference() {
  const auth = await getAuthPayload();
  return { currency: await preferenceService.getCurrency(auth.id) };
}

async function updatePreference(request: NextRequest) {
  const auth = await getAuthPayload();
  const body = await request.json().catch(() => ({}));
  const { currency } = updatePreferenceSchema.parse(body);
  return { currency: await preferenceService.setCurrency(auth.id, currency) };
}

const preferenceController = {
  getPreference,
  updatePreference,
};

export default preferenceController;
