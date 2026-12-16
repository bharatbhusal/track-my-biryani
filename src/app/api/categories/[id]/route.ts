import { withAuth } from "@/lib/api/handler";
import categoryService from "@/services/category.service";

type CategoryContext = { params: Promise<{ id: string }> };

export const GET = withAuth(async (_request, context: CategoryContext, auth) => {
  const { id } = await context.params;
  return categoryService.getCategory(auth.id, id);
});

export const PUT = withAuth(async (request, context: CategoryContext, auth) => {
  const { id } = await context.params;
  const body = await request.json();
  return categoryService.updateCategory(auth.id, id, body);
});

export const DELETE = withAuth(async (_request, context: CategoryContext, auth) => {
  const { id } = await context.params;
  return categoryService.deleteCategory(auth.id, id);
});
