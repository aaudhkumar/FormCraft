"use client";

import dynamic from "next/dynamic";
import "@scalar/api-reference-react/style.css";

// Dynamically import ApiReferenceReact with SSR disabled to prevent hydration errors
// since it relies heavily on client-side browser APIs and custom elements.
const ApiReferenceReact = dynamic(
  () => import("@scalar/api-reference-react").then((mod) => mod.ApiReferenceReact),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
          <p className="text-sm font-semibold tracking-wide text-muted-foreground animate-pulse">
            Loading API Documentation...
          </p>
        </div>
      </div>
    ),
  }
);

interface DocsClientProps {
  spec: any;
}

export default function DocsClient({ spec }: DocsClientProps) {
  return (
    <main className="scalar-container min-h-screen w-full bg-background" id="scalar-docs-wrapper">
      {/* Inject premium emerald theme styles to override Scalar CSS variables globally within the docs wrapper */}
      <style>{`
        #scalar-docs-wrapper {
          --scalar-color-accent: #10b981 !important;
        }
        #scalar-docs-wrapper .scalar-api-reference {
          --scalar-color-accent: #10b981 !important;
        }
        /* Custom focus rings and selection accents in Scalar console */
        .scalar-api-reference .accent-color {
          color: #10b981 !important;
        }
      `}</style>
      <ApiReferenceReact
        configuration={{
          spec: {
            content: spec,
          },
          theme: "default",
          showSidebar: true,
          hideModels: false,
          hideDownloadButton: false,
          metaData: {
            title: "Streamyst API Documentation",
          },
        }}
      />
    </main>
  );
}
