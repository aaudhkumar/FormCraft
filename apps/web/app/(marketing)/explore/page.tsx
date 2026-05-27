"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useState } from "react";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Skeleton } from "~/components/ui/skeleton";
import { usePublicForms } from "~/hooks/forms/use-forms";

export default function ExplorePage() {
  const [search, setSearch] = useState("");
  const forms = usePublicForms({ search: search.trim() || undefined });

  return (
    <main className="min-h-screen bg-muted/20 p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Explore public forms</h1>
          <p className="mt-2 text-muted-foreground">Discover published forms from the community.</p>
        </div>
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search public forms"
            className="pl-9"
          />
        </div>
        {forms.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        ) : forms.error ? (
          <div className="rounded-lg border bg-card p-8 text-center">
            <h2 className="text-lg font-semibold">Public gallery unavailable</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Public forms could not be loaded. Please try again once the API is running.
            </p>
          </div>
        ) : (forms.data?.items ?? []).length === 0 ? (
          <div className="rounded-lg border border-dashed bg-card p-8 text-center">
            <h2 className="text-lg font-semibold">No public forms yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Published public forms will appear here. Unlisted forms stay hidden from this gallery.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {(forms.data?.items ?? []).map((form) => (
              <Link key={form.id} href={`/f/${form.slug}`}>
                <Card className="h-full rounded-lg transition hover:border-primary">
                  <CardHeader>
                    <CardTitle className="line-clamp-1 text-base">{form.title}</CardTitle>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{form.description}</p>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between">
                    <Badge variant="outline">{form.responseCount} responses</Badge>
                    <span className="text-xs text-muted-foreground">/{form.slug}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
