"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Copy,
  Eye,
  Globe2,
  Lock,
  QrCode,
  Send,
  Unlink,
  Download,
  Loader2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { QRCodeShare } from "./qr-code-share";
import { getFormStatusTone, getPublicFormUrl, getVisibilityTone } from "~/lib/forms";
import { useFormActions, useFormById } from "~/hooks/forms/use-forms";
import type { FormDetail } from "~/hooks/forms/use-forms";
import { cn } from "~/lib/utils";

interface FormWorkspaceHeaderProps {
  formId: string;
  form?: FormDetail["form"] | null;
  isSaving?: boolean;
  onExportCsv?: () => void;
  isExportingCsv?: boolean;
}

export function FormWorkspaceHeader({
  formId,
  form,
  isSaving,
  onExportCsv,
  isExportingCsv,
}: FormWorkspaceHeaderProps) {
  const pathname = usePathname();
  const formActions = useFormActions();
  const formQuery = useFormById(formId);
  const currentForm = form ?? formQuery.data?.form ?? null;

  const publicUrl = currentForm ? getPublicFormUrl(currentForm.slug) : "";
  const [qrOpen, setQrOpen] = useState(false);

  if (!currentForm) {
    return (
      <header className="flex h-14 items-center justify-between border-b bg-background px-4">
        <div className="flex items-center gap-2">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Loading form workspace...</span>
        </div>
      </header>
    );
  }

  const tabs: Array<{ id: string; label: React.ReactNode; path: string }> = [
    { id: "edit", label: "Build", path: `/forms/${formId}/edit` },
    {
      id: "responses",
      label: (
        <span className="flex items-center gap-1.5">
          Responses
          {typeof currentForm.responseCount === "number" && (
            <Badge
              variant="secondary"
              className="px-1.5 py-0 h-4 min-w-4 text-[9px] font-bold rounded-full flex items-center justify-center bg-primary/10 text-primary border-none select-none"
            >
              {currentForm.responseCount}
            </Badge>
          )}
        </span>
      ),
      path: `/forms/${formId}/responses`,
    },
    { id: "analytics", label: "Analytics", path: `/forms/${formId}/analytics` },
    { id: "settings", label: "Settings", path: `/forms/${formId}/settings` },
  ];

  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4 gap-4">
        {/* Left side: Back to dashboard & Title / Statuses */}
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild variant="ghost" size="icon-sm" className="shrink-0 hover:bg-muted">
            <Link href="/forms" title="Back to all forms">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-sm font-semibold text-foreground max-w-[160px] sm:max-w-[240px]">
              {currentForm.title}
            </h1>
            <div className="hidden items-center gap-1.5 sm:flex">
              <Badge
                variant="outline"
                className={cn("text-[10px] px-1.5 py-0.5", getFormStatusTone(currentForm.status))}
              >
                {currentForm.status}
              </Badge>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] px-1.5 py-0.5 gap-1",
                  getVisibilityTone(currentForm.visibility),
                )}
              >
                {currentForm.visibility === "public" ? (
                  <Globe2 className="size-2.5" />
                ) : (
                  <Lock className="size-2.5" />
                )}
                {currentForm.visibility}
              </Badge>
            </div>
            {isSaving && (
              <span className="text-[10px] text-muted-foreground animate-pulse ml-1">
                Saving...
              </span>
            )}
          </div>
        </div>

        {/* Center: Tabs with animated spring active pill */}
        <div className="flex justify-center">
          <nav className="flex items-center gap-0.5 rounded-full bg-muted/65 p-1 border border-muted-foreground/10">
            {tabs.map((tab) => {
              const isActive =
                pathname === tab.path || (tab.id === "edit" && pathname.endsWith("/edit"));
              return (
                <Link
                  key={tab.id}
                  href={tab.path}
                  className={cn(
                    "relative rounded-full px-3 py-1 text-[11px] sm:text-xs font-semibold transition-colors duration-200 outline-none select-none",
                    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-form-workspace-tab"
                      className="absolute inset-0 z-0 rounded-full bg-background shadow-sm border border-muted-foreground/10"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right side: Global Actions (Preview, Share, Publish) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* CSV Export Button */}
          {onExportCsv && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onExportCsv}
              disabled={isExportingCsv}
              className="text-xs h-8 px-2.5"
            >
              <Download className="size-3.5 mr-1" />
              <span className="hidden sm:inline">
                {isExportingCsv ? "Exporting..." : "Export CSV"}
              </span>
              <span className="sm:hidden">{isExportingCsv ? "..." : "CSV"}</span>
            </Button>
          )}

          {/* Quick Preview */}
          <Button type="button" variant="outline" size="sm" asChild className="text-xs h-8 px-2.5">
            <Link href={`/forms/${formId}/preview`}>
              <Eye className="size-3.5 mr-1" />
              <span className="hidden sm:inline">Preview</span>
            </Link>
          </Button>

          {/* Share links */}
          {currentForm.status === "published" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(publicUrl);
                  toast.success("Public link copied");
                }}
                className="text-xs h-8 px-2.5 hidden md:flex"
              >
                <Copy className="size-3.5 mr-1" />
                Copy link
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setQrOpen(true)}
                className="text-xs h-8 px-2.5"
                title="Share QR Code"
              >
                <QrCode className="size-3.5" />
                <span className="hidden sm:inline ml-1">QR code</span>
              </Button>
            </>
          )}

          {/* Publish Action toggle */}
          {currentForm.status === "published" ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => formActions.unpublish.mutate({ id: formId })}
              disabled={formActions.isMutating}
              className="text-xs h-8 px-2.5"
            >
              <Unlink className="size-3.5 mr-1" />
              <span className="hidden sm:inline">Unpublish</span>
              <span className="sm:hidden">Unpub</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() =>
                formActions.publish.mutate({
                  id: formId,
                  visibility:
                    currentForm.visibility === "private"
                      ? "unlisted"
                      : (currentForm.visibility as "public" | "unlisted"),
                })
              }
              disabled={formActions.isMutating}
              className="text-xs h-8 px-2.5"
            >
              <Send className="size-3.5 mr-1" />
              <span>Publish</span>
            </Button>
          )}
        </div>
      </header>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Share via QR code</DialogTitle>
          </DialogHeader>
          <div className="pt-2">
            <QRCodeShare url={publicUrl} slug={currentForm.slug} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
