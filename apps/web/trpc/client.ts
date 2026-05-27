import { createTRPCClient, httpBatchLink } from "@repo/trpc/client";
import superjson from "superjson";
import type { ServerRouter } from "@repo/trpc/server";

export const trpcClient = createTRPCClient<ServerRouter>({
  links: [
    httpBatchLink({
      url: `${process.env.NEXT_PUBLIC_API_URL}/trpc`,
      transformer: superjson,
      // credentials: 'include' is critical — sends the session cookie cross-origin
      fetch: (url, options) => fetch(url, { ...options, credentials: "include" }),
    }),
  ],
});
