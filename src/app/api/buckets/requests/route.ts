import { withAuth } from "@/lib/api/handler";
import bucketService from "@/services/bucket.service";

export const GET = withAuth(async (_request, _context, auth) => {
  return bucketService.listIncomingRequests(auth.id);
});
