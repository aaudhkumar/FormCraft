"use client";

import Link from "next/link";
import { Copy, Eye, Globe2, Lock, QrCode, Send, Unlink } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "~/components/ui/dialog";
import { QRCodeShare } from "../qr-code-share";
import { getFormStatusTone, getPublicFormUrl, getVisibilityTone } from "~/lib/forms";
import type { FormDetail } from "~/hooks/forms/use-forms";

interface PublishControlsProps {
  form: FormDetail["form"] | null;
  isSaving?: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
}

export function PublishControls({ form, isSaving, onPublish, onUnpublish }: PublishControlsProps) {
  const publicUrl = form ? getPublicFormUrl(form.slug) : "";
  const [qrOpen, setQrOpen] = useState(false);

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b bg-background px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="outline" className={getFormStatusTone(form?.status ?? "draft")}>
            {form?.status ?? "draft"}
          </Badge>
          <Badge variant="outline" className={getVisibilityTone(form?.visibility ?? "private")}>
            {form?.visibility === "public" ? (
              <Globe2 className="size-3" />
            ) : (
              <Lock className="size-3" />
            )}
            {form?.visibility ?? "private"}
          </Badge>
          {isSaving && <span className="text-xs text-muted-foreground">Saving...</span>}
        </div>
        <div className="flex items-center gap-2">
          {form && (
            <Button type="button" variant="outline" size="sm" asChild>
              <Link href={`/forms/${form.id}/preview`}>
                <Eye className="size-4" />
                Preview
              </Link>
            </Button>
          )}
          {form?.status === "published" && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(publicUrl);
                  toast.success("Public link copied");
                }}
              >
                <Copy className="size-4" />
                Copy link
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setQrOpen(true)}>
                <QrCode className="size-4" />
                QR code
              </Button>
            </>
          )}
          {form?.status === "published" ? (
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
      </header>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Share via QR code</DialogTitle>
          </DialogHeader>
          <div className="pt-2">
            <QRCodeShare url={publicUrl} slug={form?.slug} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
