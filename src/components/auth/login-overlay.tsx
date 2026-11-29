"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { LoginForm } from "@/features/auth/login-form";

type LoginOverlayProps = {
  open: boolean;
  nextPath?: string;
  oauthError?: string;
};

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  cancelled: "Google sign-in was cancelled.",
  state_expired: "The sign-in request expired. Please try again.",
  google_already_linked: "This Google account is already linked to another user.",
  oauth_exchange_failed:
    "Google sign-in failed while processing the response from Google. Please try again.",
  not_linked: "This account is not linked to Google.",
  failed: "Google sign-in failed. Please try again.",
};

export function LoginOverlay({ open, nextPath, oauthError }: LoginOverlayProps) {
  const router = useRouter();
  const oauthErrorMessage = oauthError ? OAUTH_ERROR_MESSAGES[oauthError] : undefined;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) router.replace("/");
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            document.querySelector<HTMLElement>("[data-login-trigger]")?.focus();
          }}
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/85 p-5 shadow-[var(--shadow-modal)] backdrop-blur-xl sm:p-6 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 motion-reduce:animate-none"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-xl font-semibold tracking-tight text-[var(--color-text)]">
                Start tracking in seconds
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-[var(--color-muted)]">
                Sign in with Google or your username. Google sign-in creates an account
                automatically.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close sign in"
                className="h-11 w-11 shrink-0"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>

          <LoginForm
            nextPath={nextPath}
            oauthError={oauthErrorMessage}
            className="w-full border-0 bg-transparent p-0 shadow-none backdrop-blur-none sm:p-0"
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
