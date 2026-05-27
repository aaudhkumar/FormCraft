"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { useFormActions } from "~/hooks/forms/use-forms";

export default function NewFormPage() {
  const router = useRouter();
  const actions = useFormActions();
  const [title, setTitle] = useState("Untitled form");
  const [description, setDescription] = useState("");

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-xl rounded-lg">
        <CardHeader>
          <CardTitle>Create form</CardTitle>
          <CardDescription>Start with a clean builder canvas.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            aria-label="Form title"
          />
          <Textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional description"
          />
          <Button
            className="w-full"
            disabled={actions.create.isPending || !title.trim()}
            onClick={() =>
              actions.create.mutate(
                { title, description, visibility: "private" },
                { onSuccess: (form) => router.replace(`/forms/${form.id}/edit`) },
              )
            }
          >
            {actions.create.isPending ? "Creating..." : "Open builder"}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
