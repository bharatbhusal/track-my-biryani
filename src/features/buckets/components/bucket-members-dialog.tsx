"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog, Modal } from "@/components/modals/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetBucketStatsQuery, useRevokeInviteMutation } from "@/lib/api/buckets";
import { bucketErrorMessage } from "../bucket-form";
import type { BucketMemberWithName, BucketSummary } from "@/constants/types/bucket.types";

export function BucketMembersDialog({
  bucket,
  open,
  onClose,
}: {
  bucket: BucketSummary;
  open: boolean;
  onClose: () => void;
}) {
  const { data: detail, isLoading: membersLoading } = useGetBucketStatsQuery(
    { id: bucket._id },
    { skip: !open || !bucket._id },
  );
  const [revokeInvite] = useRevokeInviteMutation();
  const [revoking, setRevoking] = useState<BucketMemberWithName | null>(null);
  const [pending, setPending] = useState(false);

  const handleRevoke = async (member: BucketMemberWithName) => {
    if (!bucket._id) return;
    setPending(true);
    try {
      await revokeInvite({ id: bucket._id, userId: member.userId }).unwrap();
      toast.success(`Removed ${member.name || member.username || "member"}`);
      setRevoking(null);
    } catch (err) {
      toast.error(bucketErrorMessage(err, "Failed to remove member"));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={`${bucket.name} members`}
        subtitle="Manage access"
        description="Revoke pending invites or remove members."
      >
        <MembersBody
          loading={membersLoading}
          members={detail?.members ?? []}
          pending={pending}
          onRemove={setRevoking}
        />
      </Modal>

      <ConfirmDialog
        open={revoking !== null}
        title="Remove member"
        subtitle="Revoke access"
        description={`Remove ${revoking?.name || revoking?.username || "this member"}? They will lose access to "${bucket.name}".`}
        onConfirm={() => {
          if (revoking) void handleRevoke(revoking);
        }}
        onCancel={() => setRevoking(null)}
      />
    </>
  );
}

function MembersBody({
  loading,
  members,
  pending,
  onRemove,
}: {
  loading: boolean;
  members: BucketMemberWithName[];
  pending: boolean;
  onRemove: (m: BucketMemberWithName) => void;
}) {
  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  const others = members.filter((m) => m.role !== "owner");
  if (others.length === 0) {
    return <p className="text-sm text-[var(--color-muted)]">No other members yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {others.map((member) => (
        <li
          key={member.userId}
          className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] px-3 py-2"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium" title={member.name}>
              {member.name}
            </p>
            <p className="truncate text-xs text-[var(--color-muted)]">
              {member.status === "pending" ? "Pending invitation" : "Member"}
            </p>
          </div>
          <Button variant="ghost" size="sm" disabled={pending} onClick={() => onRemove(member)}>
            Remove
          </Button>
        </li>
      ))}
    </ul>
  );
}
