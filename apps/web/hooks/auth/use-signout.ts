"use client";

import { useRouter } from "next/navigation";
import { trpc } from "../../trpc/create-client";

export function useSignout() {
  const router = useRouter();
  const utils = trpc.useUtils();

  return trpc.auth.signout.useMutation({
    onSuccess: async () => {
      // Wipe the entire TanStack Query cache so no stale user data
      // lingers in memory after logout
      await utils.invalidate();
      router.push("/login");
      router.refresh();
    },
    onError: async () => {
      // Even if the server call fails, clear local cache and redirect.
      // The cookie will expire server-side eventually.
      await utils.invalidate();
      router.push("/login");
      router.refresh();
    },
  });
}
