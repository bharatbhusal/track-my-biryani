import { withAuth } from "@/lib/api/handler";
import bucketService from "@/services/bucket.service";

export const POST = withAuth(async (request, _context, auth) => {
  const body = await request.json();
  return bucketService.searchBuckets(auth.id, body);
});
