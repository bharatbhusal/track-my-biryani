import { withAuth } from "@/lib/api/handler";
import bucketService from "@/services/bucket.service";

export const POST = withAuth(
  async (_request, context: { params: Promise<{ id: string }> }, auth) => {
    const { id } = await context.params;
    return bucketService.requestToJoin(auth.id, id);
  },
  { status: 201 },
);
