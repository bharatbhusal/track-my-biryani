import { withAuth } from "@/lib/api/handler";
import exportService from "@/services/export.service";

export const GET = withAuth(async (request, _context, auth) => {
  const type = request.nextUrl.searchParams.get("type");
  return exportService.getExport(auth.id, type);
});
