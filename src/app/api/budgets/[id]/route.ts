import { withAuth } from "@/lib/api/handler";
import budgetService from "@/services/budget.service";

type BudgetContext = { params: Promise<{ id: string }> };

export const PATCH = withAuth(async (request, context: BudgetContext, auth) => {
  const { id } = await context.params;
  const body = await request.json();
  return budgetService.updateBudgetService(auth.id, id, body);
});

export const DELETE = withAuth(async (_request, context: BudgetContext, auth) => {
  const { id } = await context.params;
  return budgetService.deleteBudgetService(auth.id, id);
});
