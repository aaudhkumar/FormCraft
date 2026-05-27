"use client";

import { useRef, useState } from "react";
import QRCode from "qrcode";
import { Download, Link2, Check } from "lucide-react";
import { Button } from "~/components/ui/button";

interface QRCodeShareProps {
  url: string;
  title?: string;
}

export function QRCodeShare({ url, title }: QRCodeShareProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);

  async function renderQR(canvas: HTMLCanvasElement | null) {
    if (!canvas) return;

    await QRCode.toCanvas(canvas, url, {
      width: 256,
      margin: 2,
      errorCorrectionLevel: "M",
    });
  }

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const link = document.createElement("a");
    link.download = `${title ?? "form"}-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-lg border bg-white p-2 shadow-sm">
        <canvas
          ref={(node) => {
            canvasRef.current = node;
            renderQR(node);
          }}
          className="block"
        />
      </div>

      <p className="max-w-xs break-all text-center text-xs text-muted-foreground">{url}</p>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? <Check className="size-4 text-emerald-600" /> : <Link2 className="size-4" />}
          {copied ? "Copied!" : "Copy link"}
        </Button>

        <Button size="sm" onClick={handleDownload}>
          <Download className="size-4" />
          Download QR
        </Button>
      </div>
    </div>
  );
}
