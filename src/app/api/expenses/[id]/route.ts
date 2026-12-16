import { withAuth } from "@/lib/api/handler";
import expenseService from "@/services/expense.service";

type ExpenseContext = { params: Promise<{ id: string }> };

export const GET = withAuth(async (_request, context: ExpenseContext, auth) => {
  const { id } = await context.params;
  return expenseService.getExpense(auth.id, id);
});

export const PUT = withAuth(async (request, context: ExpenseContext, auth) => {
  const { id } = await context.params;
  const body = await request.json();
  return expenseService.updateExpense(auth.id, id, body);
});

export const DELETE = withAuth(async (_request, context: ExpenseContext, auth) => {
  const { id } = await context.params;
  return expenseService.deleteExpense(auth.id, id);
});
