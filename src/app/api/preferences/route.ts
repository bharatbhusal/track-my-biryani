import { withAuth } from "@/lib/api/handler";
import { updatePreferenceSchema } from "@/lib/validators";
import preferenceService from "@/services/preference.service";

export const GET = withAuth(async (_request, _context, auth) => {
  return { currency: await preferenceService.getCurrency(auth.id) };
});

export const PATCH = withAuth(async (request, _context, auth) => {
  const body = await request.json().catch(() => ({}));
  const { currency } = updatePreferenceSchema.parse(body);
  return { currency: await preferenceService.setCurrency(auth.id, currency) };
});
