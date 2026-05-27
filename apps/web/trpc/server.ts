import "server-only";

import { cookies } from "next/headers";
import { cache } from "react";

import { serverRouter } from "@repo/trpc/server";
import { createContext } from "@repo/trpc/server";

// Creates and memoizes the tRPC context for the current request.
// Multiple Server Components during the same render share this context.
export const getTRPCContext = cache(async () => {
  const cookieStore = await cookies();

  const sessionToken = cookieStore.get("sid")?.value ?? null;

  // Minimal Express-like request object
  const req = {
    headers: {
      cookie: sessionToken ? `sid=${sessionToken}` : "",
      "user-agent": "",
    },
  } as any;

  // Minimal Express-like response object
  const res = {
    getHeader: () => undefined,
    setHeader: () => {},
  } as any;

  return createContext({ req, res });
});

// Typed server-side tRPC caller
// Usage:
// const client = await serverClient();
// const session = await client.auth.getSession();
export const serverClient = cache(async () => {
  const ctx = await getTRPCContext();

  return serverRouter.createCaller(ctx);
});
