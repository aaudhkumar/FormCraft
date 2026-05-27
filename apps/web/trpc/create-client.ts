import { createTRPCReact } from "@trpc/react-query";
import type { ServerRouter } from "@repo/trpc/server";

// This is the tRPC React hooks client.
// Import `trpc` from this file anywhere you need useQuery / useMutation in a client component.
// Example: const { data } = trpc.auth.getSession.useQuery()
export const trpc = createTRPCReact<ServerRouter>();
