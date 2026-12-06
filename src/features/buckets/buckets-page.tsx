"use client";

import { FilterBar } from "@/components/filters";
import { BucketsList } from "@/features/buckets/components/buckets-list";
import { IncomingRequestsSection } from "@/features/buckets/components/incoming-requests-section";
import { InvitationsSection } from "@/features/buckets/components/invitations-section";

export function BucketsPage() {
  return (
    <div className="space-y-2">
      <FilterBar variant="buckets" />
      <BucketsList />
      <InvitationsSection />
      <IncomingRequestsSection />
    </div>
  );
}
