"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "~/components/dashboard/sidebar";
import { Skeleton } from "~/components/ui/skeleton";
import { useSession } from "~/hooks/auth/use-session";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useSession();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace("/login");
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen bg-background overflow-hidden">
        <div className="w-64 border-r p-4 shrink-0">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="mt-6 h-9 w-full" />
        </div>
        <main className="flex-1 p-6 h-full overflow-y-auto">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="mt-6 h-64 w-full" />
        </main>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen bg-muted/20 overflow-hidden">
      <Sidebar />
      <div className="min-w-0 flex-1 h-full overflow-y-auto">{children}</div>
    </div>
  );
}
