import { withAuth } from "@/lib/api/handler";
import expenseService from "@/services/expense.service";

export const POST = withAuth(
  async (request, _context, auth) => {
    const body = await request.json();
    return expenseService.createExpense(auth, body);
  },
  { status: 201 },
);
