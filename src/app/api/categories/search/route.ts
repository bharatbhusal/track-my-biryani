import { withAuth } from "@/lib/api/handler";
import categoryService from "@/services/category.service";

export const POST = withAuth(async (request, _context, auth) => {
  const body = await request.json();
  return categoryService.searchCategories(auth.id, body);
});
