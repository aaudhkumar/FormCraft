import { Skeleton } from "~/components/ui/skeleton";

export default function ResponseLoading() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
    </div>
  );
}
