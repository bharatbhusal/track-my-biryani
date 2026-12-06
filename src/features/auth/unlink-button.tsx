"use client";

import { Button } from "@/components/ui/button";
import { useUnlinkGoogleMutation } from "@/lib/api/auth";
import { toast } from "sonner";

export function UnlinkButton() {
  const [unlinkGoogle, { isLoading }] = useUnlinkGoogleMutation();

  async function handleUnlink() {
    try {
      await unlinkGoogle().unwrap();
      toast.success("Google unlinked");
      location.reload();
    } catch (err) {
      const message = (err as { data?: { message?: string } })?.data?.message ?? "Unlink failed";
      toast.error(message);
    }
  }

  return (
    <Button
      type="button"
      variant="destructive"
      className="w-full"
      onClick={handleUnlink}
      disabled={isLoading}
    >
      Unlink Google
    </Button>
  );
}
