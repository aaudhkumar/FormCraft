"use client";

import { QRCodeSVG } from "qrcode.react";
import { Download, Copy, Check } from "lucide-react";
import { useState, useRef } from "react";
import { Button } from "~/components/ui/button";
import { toast } from "sonner";
import { getPublicFormUrl } from "~/lib/forms";
import type { FormSummary } from "~/hooks/forms/use-forms";

interface QRCodeShareProps {
  url: string;
  slug?: string;
}

export function QRCodeShare({ url, slug = "form" }: QRCodeShareProps) {
  const [copied, setCopied] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadQRCode = () => {
    if (!svgRef.current) return;

    // Create a canvas to draw the SVG on
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    // Get SVG data
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const DOMURL = window.URL || window.webkitURL || window;
    const blobUrl = DOMURL.createObjectURL(blob);

    img.onload = () => {
      // Set canvas size (with some padding)
      canvas.width = img.width + 40;
      canvas.height = img.height + 40;

      if (ctx) {
        // Fill white background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw image in center
        ctx.drawImage(img, 20, 20);

        // Convert to PNG and download
        const pngUrl = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.href = pngUrl;
        downloadLink.download = `${slug}-qr.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      }

      DOMURL.revokeObjectURL(blobUrl);
      toast.success("QR Code downloaded");
    };

    img.src = blobUrl;
  };

  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-6">
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <QRCodeSVG value={url} size={200} level="H" includeMargin={false} ref={svgRef} />
      </div>

      <div className="flex w-full flex-col gap-3 min-w-0">
        <div className="flex min-w-0 items-center gap-2 rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
          <span className="truncate flex-1 select-all">{url}</span>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 shrink-0"
            onClick={copyToClipboard}
          >
            {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>

        <Button onClick={downloadQRCode} className="w-full gap-2">
          <Download className="h-4 w-4" />
          Download QR Code
        </Button>
      </div>
    </div>
  );
}
