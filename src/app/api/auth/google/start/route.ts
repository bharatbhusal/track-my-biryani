import { withPublic } from "@/lib/api/handler";
import { assertCookieSession, getAuthPayload } from "@/lib/auth";
import googleIdentityService from "@/services/google-identity.service";

function parseRedirectPath(body: { redirectPath?: unknown }): string | undefined {
  const value = body?.redirectPath;
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//")
    ? value
    : undefined;
}

export const POST = withPublic(async (request) => {
  const body = await request.json().catch(() => ({}));

  if ((body?.mode as string) === "link") {
    const auth = await getAuthPayload();
    assertCookieSession(auth);
    return {
      url: await googleIdentityService.beginLink({
        userId: auth.id,
        redirectPath: parseRedirectPath(body),
      }),
    };
  }

  return {
    url: await googleIdentityService.beginSignIn({ redirectPath: parseRedirectPath(body) }),
  };
});
