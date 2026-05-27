"use client";

import { X, Clock, Mail, Calendar, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow, format } from "date-fns";
import { trpc } from "~/trpc/create-client";
import { Skeleton } from "~/components/ui/skeleton";
import { Separator } from "~/components/ui/separator";
import { Badge } from "~/components/ui/badge";

interface ResponseDetailDrawerProps {
  responseId: string | null;
  onClose: () => void;
}

export default function ResponseDetailDrawer({ responseId, onClose }: ResponseDetailDrawerProps) {
  const query = trpc.responses.getById.useQuery(
    { responseId: responseId ?? "" },
    { enabled: Boolean(responseId) },
  );

  const response = query.data;
  const error = query.error;

  const formatTimeTaken = (ms: number | null) => {
    if (ms === null) return "Unknown";
    const sec = Math.round(ms / 1000);
    if (sec < 60) return `${sec}s`;
    const min = Math.floor(sec / 60);
    const remSec = sec % 60;
    return `${min}m ${remSec}s`;
  };

  const formatValue = (value: any) => {
    if (value === null || value === undefined)
      return <span className="text-muted-foreground italic">No answer provided</span>;
    if (Array.isArray(value)) {
      return (
        <div className="flex flex-wrap gap-1 mt-1">
          {value.map((v, i) => (
            <Badge key={i} variant="secondary" className="capitalize text-xs font-normal">
              {String(v)}
            </Badge>
          ))}
        </div>
      );
    }
    if (typeof value === "boolean") {
      return (
        <Badge variant={value ? "default" : "outline"} className="mt-1 text-xs">
          {value ? "Yes / Checked" : "No / Unchecked"}
        </Badge>
      );
    }
    return <span className="text-sm font-medium leading-relaxed block mt-1">{String(value)}</span>;
  };

  return (
    <AnimatePresence>
      {responseId && (
        <>
          {/* Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-background/30 backdrop-blur-sm"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-card border-l border-muted/80 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 border-b border-muted flex items-center justify-between bg-muted/10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <Sparkles className="size-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold tracking-tight">Response Details</h2>
                  <p className="text-xs text-muted-foreground">ID: {responseId.slice(0, 8)}...</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center transition-colors border text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {query.isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-20 w-full" />
                  <Separator />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : error || !response ? (
                <div className="text-center text-muted-foreground p-6">
                  Unable to load response details.
                </div>
              ) : (
                <>
                  {/* Meta Information Cards */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-muted p-3 bg-muted/5 flex items-center gap-3">
                      <Mail className="size-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground uppercase font-medium">
                          Email
                        </p>
                        <p className="text-xs font-semibold truncate">
                          {response.respondentEmail ?? "Anonymous"}
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-muted p-3 bg-muted/5 flex items-center gap-3">
                      <Clock className="size-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground uppercase font-medium">
                          Time Taken
                        </p>
                        <p className="text-xs font-semibold truncate">
                          {formatTimeTaken(response.submissionTimeMs)}
                        </p>
                      </div>
                    </div>
                    <div className="col-span-2 rounded-xl border border-muted p-3 bg-muted/5 flex items-center gap-3">
                      <Calendar className="size-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground uppercase font-medium">
                          Submitted
                        </p>
                        <p className="text-xs font-semibold truncate">
                          {response.submittedAt
                            ? format(new Date(response.submittedAt), "PPP p")
                            : "In progress"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Separator className="bg-muted/80" />

                  {/* Answers List */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider pl-1">
                      Questions & Answers
                    </h3>

                    <div className="space-y-3">
                      {response.answers.map((answer) => (
                        <div
                          key={answer.fieldId}
                          className="rounded-xl border border-muted/70 bg-card p-4 hover:bg-muted/5 transition-all shadow-sm"
                        >
                          <div className="space-y-1">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block">
                              {answer.fieldType.replace("_", " ")}
                            </span>
                            <h4 className="text-sm font-semibold tracking-tight leading-snug">
                              {answer.fieldLabel}
                            </h4>
                          </div>
                          <div className="mt-2 text-foreground/95">{formatValue(answer.value)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
