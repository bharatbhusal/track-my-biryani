import { NextRequest } from "next/server";

import {
  assertCookieSession,
  clearAuthCookie,
  getAuthPayload,
  setAuthCookie,
} from "@/lib/auth";
import authService from "@/services/auth.service";

async function login(request: NextRequest) {
  const body = await request.json();

  const result = await authService.loginUser(body);

  // Cookies stay in the controller: transport concern, service owns validation + audit.
  await setAuthCookie(result.token);

  return result.user;
}

async function logout() {
  const authUser = await getAuthPayload();
  assertCookieSession(authUser);

  // Cookies stay in the controller: transport concern, service owns validation + audit.
  await clearAuthCookie();

  return authService.logoutUser(authUser.id);
}

async function updateCredentials(request: NextRequest) {
  const auth = await getAuthPayload();
  // A leaked API key must not be able to change the account's identity.
  assertCookieSession(auth);
  const body = await request.json();

  return authService.updateCredentials(auth.id, body);
}

const authController = {
  login,
  logout,
  updateCredentials,
};

export default authController;
