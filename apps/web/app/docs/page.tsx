import DocsClient from "./DocsClient";

// Force dynamic rendering so that any backend router updates are instantly captured
export const dynamic = "force-dynamic";

export const metadata = {
  title: "API Reference | Streamyst Docs",
  description: "Interactive API documentation and developer sandbox.",
};

async function getOpenApiSpec() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  const openApiUrl = `${apiUrl}/openapi.json`;

  try {
    const res = await fetch(openApiUrl, {
      cache: "no-store", // Do not cache to ensure schema modifications are visible instantly
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch OpenAPI spec: ${res.statusText}`);
    }

    return await res.json();
  } catch (error) {
    console.error("Error fetching OpenAPI spec in DocsPage:", error);
    return null;
  }
}

export default async function DocsPage() {
  const spec = await getOpenApiSpec();

  // Gracefully handle backend availability/offline errors with a high-fidelity error UI
  if (!spec) {
    return (
      <main className="flex min-h-screen w-full flex-col items-center justify-center bg-background px-4 text-center text-foreground">
        <div className="flex max-w-md flex-col items-center gap-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">API Documentation Unreachable</h1>
            <p className="text-sm text-muted-foreground">
              We were unable to connect to the backend server to fetch the OpenAPI specification.
              Please ensure your backend services are active.
            </p>
          </div>
          <a
            href="/docs"
            className="inline-flex h-9 items-center justify-center rounded-md bg-emerald-600 px-4 text-sm font-medium text-white shadow-md transition-colors hover:bg-emerald-500 focus-visible:outline-hidden"
          >
            Retry Connection
          </a>
        </div>
      </main>
    );
  }

  return <DocsClient spec={spec} />;
}
