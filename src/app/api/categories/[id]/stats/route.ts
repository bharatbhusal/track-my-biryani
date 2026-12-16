import { withAuth } from "@/lib/api/handler";
import categoryService from "@/services/category.service";

export const GET = withAuth(async (request, context: { params: Promise<{ id: string }> }, auth) => {
  const { id } = await context.params;
  const from = request.nextUrl.searchParams.get("from") ?? "";
  const to = request.nextUrl.searchParams.get("to") ?? "";
  return categoryService.getCategoryStats(auth.id, id, from, to);
});
