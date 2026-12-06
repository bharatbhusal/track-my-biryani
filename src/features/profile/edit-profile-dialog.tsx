"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Modal } from "@/components/modals/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { ProfileUser, UpdateCredentialsPayload } from "@/constants/types/auth.types";
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from "@/constants/validation";
import { useUsernameAvailability } from "@/hooks/use-username-availability";
import { useUpdateCredentialsMutation } from "@/lib/api/auth";

const profileSchema = z.object({
  name: z.string().trim().min(1, "Full name is required"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(USERNAME_MIN_LENGTH, `Username must be at least ${USERNAME_MIN_LENGTH} characters`)
    .max(USERNAME_MAX_LENGTH, `Username must be at most ${USERNAME_MAX_LENGTH} characters`),
  password: z.string().refine((value) => value === "" || value.length >= 8, {
    message: "Password must be at least 8 characters",
  }),
});

type ProfileValues = z.infer<typeof profileSchema>;

export function EditProfileDialog({
  profile,
  open,
  onClose,
  onRefresh,
}: {
  profile: ProfileUser;
  open: boolean;
  onClose: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [updateCredentials] = useUpdateCredentialsMutation();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: profile.name,
      username: profile.username,
      // Empty string keeps the password input controlled from its first render.
      password: "",
    },
  });
  const {
    handleSubmit,
    control,
    reset,
    watch,
    formState: { isSubmitting },
  } = form;

  useEffect(() => {
    if (open) {
      reset({ name: profile.name, username: profile.username, password: "" });
    }
  }, [open, profile.name, profile.username, reset]);

  const name = watch("name");
  const username = watch("username");
  const password = watch("password");

  const usernameStatus = useUsernameAvailability({
    value: username,
    exclude: profile.username,
    enabled: open,
  });

  const hasChanges =
    name.trim() !== profile.name ||
    username.trim().toLowerCase() !== profile.username ||
    password !== "";

  const onSubmit = async (values: ProfileValues) => {
    const updates: UpdateCredentialsPayload = {};
    if (values.name.trim() !== profile.name) updates.name = values.name;
    if (values.username.trim().toLowerCase() !== profile.username) {
      updates.username = values.username;
    }
    if (profile.hasPassword && values.password) updates.password = values.password;

    try {
      await updateCredentials(updates).unwrap();
      await onRefresh();
      toast.success("Profile updated.");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit profile"
      subtitle="Update your account details"
      description="Change the fields you want to update."
      className="max-w-md"
    >
      <Form {...form}>
        <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
          <FormField
            control={control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full name</FormLabel>
                <FormControl>
                  <Input {...field} disabled={isSubmitting} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="username"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Username</FormLabel>
                <FormControl>
                  <Input {...field} disabled={isSubmitting} />
                </FormControl>
                {usernameStatus === "checking" && <FormMessage>Checking availability…</FormMessage>}
                {usernameStatus === "taken" && (
                  <FormMessage>Username is already taken.</FormMessage>
                )}
                {usernameStatus === "available" && (
                  <p className="text-xs text-[var(--color-muted)]">Username is available.</p>
                )}
                <FormMessage />
              </FormItem>
            )}
          />
          {profile.hasPassword ? (
            <FormField
              control={control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      {...field}
                      placeholder="••••••••"
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <p className="text-xs text-[var(--color-muted)]">
              This account was created with Google and has no password, so password changes are
              unavailable.
            </p>
          )}
          {profile.hasPassword && (
            <p className="text-xs text-[var(--color-muted)]">
              Leave the password blank to keep the current one.
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                !hasChanges ||
                isSubmitting ||
                usernameStatus === "checking" ||
                usernameStatus === "taken"
              }
            >
              {isSubmitting ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </Form>
    </Modal>
  );
}
