import Link from "next/link";
import { Button } from "~/components/ui/button";

export default function PricingPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-8 p-6 py-12">
      <div>
        <h1 className="text-4xl font-semibold tracking-tight">Simple pricing</h1>
        <p className="mt-3 text-muted-foreground">
          Real payments are intentionally out of scope for the hackathon demo.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {["Starter", "Creator", "Studio"].map((plan, index) => (
          <section key={plan} className="rounded-lg border bg-card p-6">
            <h2 className="text-lg font-semibold">{plan}</h2>
            <p className="mt-3 text-3xl font-semibold">{index === 0 ? "$0" : `$${index * 12}`}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Forms, sharing, themes, and response workflows.
            </p>
            <Button asChild className="mt-5 w-full" variant={index === 1 ? "default" : "outline"}>
              <Link href="/signup">Choose plan</Link>
            </Button>
          </section>
        ))}
      </div>
    </main>
  );
}
