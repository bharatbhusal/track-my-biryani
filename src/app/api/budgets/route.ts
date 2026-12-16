import { withAuth } from "@/lib/api/handler";
import budgetService from "@/services/budget.service";

export const GET = withAuth(async (_request, _context, auth) => {
  return budgetService.listBudgetsService(auth.id);
});

export const POST = withAuth(
  async (request, _context, auth) => {
    const body = await request.json();
    return budgetService.createBudgetService(auth.id, body);
  },
  { status: 201 },
);
