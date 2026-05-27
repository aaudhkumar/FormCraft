import { Skeleton } from "~/components/ui/skeleton";

export default function AnalyticsLoading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10" />
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
    </div>
  );
}
