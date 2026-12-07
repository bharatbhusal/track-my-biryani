import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function AvatarSkeleton({
  size = "h-6 w-6",
  className,
}: {
  size?: string;
  className?: string;
}) {
  return <Skeleton className={cn("shrink-0 rounded-full", size, className)} />;
}
