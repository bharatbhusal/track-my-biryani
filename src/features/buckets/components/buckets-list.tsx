"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { CardRowSkeleton, SkeletonGroup } from "@/components/skeletons";
import { BucketCard } from "@/features/buckets/components/bucket-card";
import { sortForVariant } from "@/components/filters/variants";
import { useSearchBucketsQuery } from "@/lib/api/buckets";
import { bucketCriteria } from "@/lib/filters";
import { useAppSelector } from "@/store/hooks";

// ponytail: the bucket list lives with the buckets feature; the settings
// buckets page composes it with invitations/requests sections.
export function BucketsList() {
  const { filterCriteria, sortCriteria, pagination } = useAppSelector((s) => s.filters.buckets);

  const { data, isLoading } = useSearchBucketsQuery({
    filterCriteria: bucketCriteria(filterCriteria, "buckets"),
    sortCriteria: sortForVariant("buckets", sortCriteria),
    pagination,
  });

  const buckets = (data?.items ?? []).filter((bucket) => bucket.status === "accepted");

  if (isLoading && buckets.length === 0) {
    return (
      <SkeletonGroup label="Loading buckets" className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardRowSkeleton key={i} />
        ))}
      </SkeletonGroup>
    );
  }

  if (buckets.length === 0) {
    return (
      <EmptyState title="No buckets yet" description="Create one to start tracking expenses." />
    );
  }

  return (
    <section className="grid grid-cols-1 gap-2 md:grid-cols-2">
      {buckets.map((bucket) => (
        <BucketCard key={bucket._id} bucket={bucket} />
      ))}
    </section>
  );
}
