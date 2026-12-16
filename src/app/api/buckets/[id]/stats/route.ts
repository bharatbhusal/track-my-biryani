import { withAuth } from "@/lib/api/handler";
import bucketService from "@/services/bucket.service";

export const POST = withAuth(
  async (request, context: { params: Promise<{ id: string }> }, auth) => {
    const { id } = await context.params;
    const body = await request.json().catch(() => ({}));
    return bucketService.getBucketStats(auth.id, id, body);
  },
);
