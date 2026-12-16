import { withAuth } from "@/lib/api/handler";
import auditService from "@/services/audit.service";

export const POST = withAuth(async (request, _context, auth) => {
  const body = await request.json().catch(() => ({}));
  return auditService.searchAuditLogs(auth.id, body);
});
