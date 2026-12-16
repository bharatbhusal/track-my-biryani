import { withAuth } from "@/lib/api/handler";
import bucketService from "@/services/bucket.service";

export const POST = withAuth(
  async (_request, context: { params: Promise<{ id: string; userId: string }> }, auth) => {
    const { id, userId } = await context.params;
    return bucketService.declineRequest(auth.id, id, userId);
  },
);
