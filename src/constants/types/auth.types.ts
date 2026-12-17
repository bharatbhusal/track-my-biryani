import type { CurrencyCode } from "@/constants/currencies";

export type AuthUser = {
  id: string;
  name: string;
  username: string;
  bucketId: string;
};

export type AuthMethod = "cookie" | "api_key";

export type ResolvedAuth = AuthUser & { method: AuthMethod };

export type ProfileUser = AuthUser & {
  avatar?: string;
  googleLinked: boolean;
  googleEmail?: string;
  hasPassword: boolean;
  currency: CurrencyCode;
};

export type LoginPayload = {
  username: string;
  password: string;
};

export type UpdateCredentialsPayload = {
  name?: string;
  username?: string;
  password?: string;
};

export type GoogleStartPayload = {
  mode: "login" | "link";
  redirectPath?: string;
};

export type GoogleLinkStatus = {
  linked: boolean;
  googleSub?: string;
  emailVerified: boolean;
  hasPassword: boolean;
};
