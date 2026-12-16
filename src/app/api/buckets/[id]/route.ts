import { withAuth } from "@/lib/api/handler";
import bucketService from "@/services/bucket.service";

type BucketContext = { params: Promise<{ id: string }> };

export const PATCH = withAuth(async (request, context: BucketContext, auth) => {
  const { id } = await context.params;
  const body = await request.json();
  return bucketService.updateBucket(auth.id, id, body);
});

export const DELETE = withAuth(async (_request, context: BucketContext, auth) => {
  const { id } = await context.params;
  return bucketService.deleteBucket(auth.id, id);
});
