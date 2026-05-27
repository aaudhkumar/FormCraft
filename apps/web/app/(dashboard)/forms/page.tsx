"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import FormCard from "~/components/dashboard/form-card";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useFormActions, useForms } from "~/hooks/forms/use-forms";

export default function FormsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "draft" | "published" | "archived">("all");
  const forms = useForms({
    search: search.trim() || undefined,
    status: status === "all" ? undefined : status,
    includeArchived: status === "archived",
    limit: 50,
  });
  const actions = useFormActions();
  const items = forms.data?.items ?? [];

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Forms</h1>
          <p className="text-sm text-muted-foreground">
            Manage drafts, public links, and archived forms.
          </p>
        </div>
        <Button asChild>
          <Link href="/forms/new">
            <Plus className="size-4" />
            New form
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border bg-card p-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search forms"
            className="pl-9"
          />
        </div>
        <Select value={status} onValueChange={(value) => setStatus(value as typeof status)}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All active</SelectItem>
            <SelectItem value="draft">Drafts</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {forms.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card p-10 text-center">
          <h2 className="text-lg font-semibold">No forms found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Try a different filter or create a new form.
          </p>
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
    </main>
  );
}
