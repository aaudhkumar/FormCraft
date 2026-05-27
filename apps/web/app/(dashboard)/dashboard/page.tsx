"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import FormCard from "~/components/dashboard/form-card";
import StatsBar from "~/components/dashboard/stats-bar";
import { Button } from "~/components/ui/button";
import { Skeleton } from "~/components/ui/skeleton";
import { useFormActions, useForms } from "~/hooks/forms/use-forms";

export default function DashboardPage() {
  const forms = useForms({ limit: 6 });
  const actions = useFormActions();
  const items = forms.data?.items ?? [];

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Create, publish, and monitor your forms.</p>
        </div>
        <Button asChild>
          <Link href="/forms/new">
            <Plus className="size-4" />
            New form
          </Link>
        </Button>
      </div>

      {forms.isLoading ? <Skeleton className="h-28 w-full" /> : <StatsBar forms={items} />}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent forms</h2>
          <Button asChild variant="outline" size="sm">
            <Link href="/forms">View all</Link>
          </Button>
        </div>
        {forms.isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-card p-10 text-center">
            <h3 className="text-lg font-semibold">No forms yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Start with a blank form and add fields in the builder.
            </p>
            <Button asChild className="mt-4">
              <Link href="/forms/new">Create your first form</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {items.map((form) => (
              <FormCard
                key={form.id}
                form={form}
                onPublish={() =>
                  actions.publish.mutate({
                    id: form.id,
                    visibility:
                      form.visibility === "private"
                        ? "unlisted"
                        : (form.visibility as "public" | "unlisted"),
                  })
                }
                onUnpublish={() => actions.unpublish.mutate({ id: form.id })}
                onArchive={() => actions.archive.mutate({ id: form.id })}
                onClone={() => actions.clone.mutate({ id: form.id })}
                onDelete={() => actions.delete.mutate({ id: form.id })}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
