import { withAuth } from "@/lib/api/handler";
import uploadService from "@/services/upload.service";

// Signature creation is stateless, so this route does not need the database.
export const GET = withAuth(
  async (request, _context, auth) => {
    const publicId = request.nextUrl.searchParams.get("publicId") ?? undefined;
    return uploadService.getSignature(auth.id, publicId);
  },
  { db: false },
);
