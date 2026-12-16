import { withAuth } from "@/lib/api/handler";
import bucketService from "@/services/bucket.service";

export const GET = withAuth(async (_request, _context, auth) => {
  return bucketService.listBuckets(auth.id);
});

export const POST = withAuth(
  async (request, _context, auth) => {
    const body = await request.json();
    return bucketService.createBucket(auth.id, body);
  },
  { status: 201 },
);
