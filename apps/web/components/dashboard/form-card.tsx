"use client";

import Link from "next/link";
import {
  Archive,
  BarChart3,
  Copy,
  Edit3,
  Eye,
  Inbox,
  MoreHorizontal,
  Send,
  Settings,
  Trash2,
  Unlink,
} from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import type { FormSummary } from "~/hooks/forms/use-forms";
import { getFormStatusTone, getVisibilityTone } from "~/lib/forms";

interface FormCardProps {
  form: FormSummary;
  onPublish: () => void;
  onUnpublish: () => void;
  onArchive: () => void;
  onClone: () => void;
  onDelete: () => void;
}

export default function FormCard({
  form,
  onPublish,
  onUnpublish,
  onArchive,
  onClone,
  onDelete,
}: FormCardProps) {
  return (
    <Card className="rounded-lg">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="truncate text-base">{form.title}</CardTitle>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
              {form.description || "No description yet"}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Form actions">
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/forms/${form.id}/edit`}>
                  <Edit3 className="size-4" />
                  Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/forms/${form.id}/preview`}>
                  <Eye className="size-4" />
                  Preview
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onClone}>
                <Copy className="size-4" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onArchive}>
                <Archive className="size-4" />
                Archive
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className={getFormStatusTone(form.status)}>
            {form.status}
          </Badge>
          <Badge variant="outline" className={getVisibilityTone(form.visibility)}>
            {form.visibility}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{form.responseCount} responses</span>
          <span>/{form.slug}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" className="hover:bg-muted">
            <Link href={`/forms/${form.id}/edit`}>
              <Edit3 className="size-4" />
              Edit
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="hover:bg-muted">
            <Link href={`/forms/${form.id}/responses`}>
              <Inbox className="size-4" />
              Responses
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="hover:bg-muted">
            <Link href={`/forms/${form.id}/analytics`}>
              <BarChart3 className="size-4" />
              Analytics
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="hover:bg-muted">
            <Link href={`/forms/${form.id}/settings`}>
              <Settings className="size-4" />
              Settings
            </Link>
          </Button>
          {form.status === "published" ? (
            <Button type="button" variant="secondary" size="sm" onClick={onUnpublish}>
              <Unlink className="size-4" />
              Unpublish
            </Button>
          ) : (
            <Button type="button" size="sm" onClick={onPublish}>
              <Send className="size-4" />
              Publish
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
