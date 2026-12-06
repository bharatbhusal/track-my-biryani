"use client";

import { useEffect, useState } from "react";
import { PencilSimple } from "@phosphor-icons/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/modals/dialog";
import { GoogleButton } from "@/features/auth/google-button";
import { EditProfileDialog } from "@/features/profile/edit-profile-dialog";
import type { ProfileUser } from "@/constants/types/auth.types";
import { useGetMeQuery, useUnlinkGoogleMutation } from "@/lib/api/auth";
import Image from "next/image";

function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

export function ProfileView({
  initialProfile,
  oauthError,
  justLinked,
}: {
  initialProfile: ProfileUser;
  oauthError?: string;
  justLinked?: boolean;
}) {
  const { data, refetch } = useGetMeQuery();
  const profile = data ?? initialProfile;
  const [unlinkGoogle] = useUnlinkGoogleMutation();
  const [editOpen, setEditOpen] = useState(false);
  const [unlinkOpen, setUnlinkOpen] = useState(false);

  useEffect(() => {
    if (oauthError) {
      toast.error(oauthError);
    } else if (justLinked) {
      toast.success("Your account is now connected to Google.");
    }
  }, [oauthError, justLinked]);

  const refresh = async () => {
    await refetch();
  };

  const onUnlink = async () => {
    setUnlinkOpen(false);
    try {
      await unlinkGoogle().unwrap();
      await refresh();
      toast.success("Google unlinked.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unlink failed");
    }
  };

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Profile</h2>

      <Card className="flex items-center gap-4">
        {profile.avatar ? (
          <Image
            src={profile.avatar}
            alt="Profile picture"
            width={64}
            height={64}
            className="h-16 w-16 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div
            aria-label="Profile picture"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-muted)] text-xl font-semibold text-[var(--color-primary)]"
          >
            {initials(profile.name)}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate font-medium">{profile.name}</p>
          <p className="truncate text-sm text-[var(--color-muted)]">@{profile.username}</p>
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between gap-3">
          <CardTitle>Account details</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Edit account details"
            title="Edit account details"
            onClick={() => setEditOpen(true)}
          >
            <PencilSimple className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--color-muted)]">Full name</dt>
            <dd className="truncate text-right">{profile.name}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--color-muted)]">Username</dt>
            <dd className="truncate text-right">{profile.username}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--color-muted)]">Google account</dt>
            <dd className="truncate text-right">
              {profile.googleLinked ? (profile.googleEmail ?? "Connected") : "Not linked"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-[var(--color-muted)]">Password</dt>
            <dd className="text-right">{profile.hasPassword ? "Set" : "Not set"}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <CardTitle className="mb-3 text-base">Google connection</CardTitle>
        {profile.googleLinked ? (
          <div className="space-y-2">
            <p className="text-sm text-[var(--color-muted)]">
              Connected{profile.googleEmail ? ` as ${profile.googleEmail}` : ""}.
            </p>
            {profile.hasPassword ? (
              <Button
                type="button"
                variant="destructive"
                className="w-full"
                onClick={() => setUnlinkOpen(true)}
              >
                Unlink Google
              </Button>
            ) : (
              <p className="text-xs text-[var(--color-muted)]">
                You cannot unlink Google because this account has no password to sign in with.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-[var(--color-muted)]">
              Connect Google to sign in with one click.
            </p>
            <GoogleButton mode="link" redirectPath="/profile" />
          </div>
        )}
      </Card>

      <EditProfileDialog
        profile={profile}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onRefresh={refresh}
      />

      <ConfirmDialog
        open={unlinkOpen}
        title="Unlink Google"
        subtitle="Disconnect your Google account"
        description="You will need to use your username and password to sign in afterwards."
        onCancel={() => setUnlinkOpen(false)}
        onConfirm={onUnlink}
      />
    </div>
  );
}
