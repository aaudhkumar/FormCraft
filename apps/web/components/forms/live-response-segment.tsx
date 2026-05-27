"use client";

import { useEffect, useState, useRef } from "react";
import { formatDistanceToNow } from "date-fns";
import { Badge } from "~/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { trpc } from "~/trpc/create-client";

interface LiveResponseSegmentProps {
  formId: string;
}

export default function LiveResponseSegment({ formId }: LiveResponseSegmentProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [animatedCount, setAnimatedCount] = useState(0);
  const [isPulsing, setIsPulsing] = useState(false);
  const prevCountRef = useRef(0);

  const stats = trpc.analytics.getFormStats.useQuery(
    { formId },
    {
      enabled: Boolean(formId),
      refetchInterval: 5000,
      refetchOnWindowFocus: true,
    },
  );

  const totalSubmissions = stats.data?.totalSubmissions ?? 0;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (totalSubmissions > prevCountRef.current) {
      setIsPulsing(true);
      setAnimatedCount(totalSubmissions);
      const timer = setTimeout(() => setIsPulsing(false), 1000);
      prevCountRef.current = totalSubmissions;
      return () => clearTimeout(timer);
    } else if (totalSubmissions !== prevCountRef.current) {
      setAnimatedCount(totalSubmissions);
      prevCountRef.current = totalSubmissions;
    }
  }, [totalSubmissions]);

  if (stats.isLoading && animatedCount === 0) {
    return (
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            Live responses
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </CardContent>
      </Card>
    );
  }

  if (stats.isError) {
    return (
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle className="text-base">Live responses</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Unable to load live responses.
        </CardContent>
      </Card>
    );
  }

  const updatedAt = stats.data?.updatedAt;
  const lastSubmissionAt = stats.data?.lastSubmissionAt;

  return (
    <Card className="rounded-lg">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          Live responses
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </span>
        </CardTitle>
        <Badge
          variant="outline"
          className="border-green-200 bg-green-50 text-green-700 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-400"
        >
          Live
        </Badge>
      </CardHeader>
      <CardContent className="space-y-2">
        <p
          className={`text-3xl font-semibold transition-colors duration-500 ${isPulsing ? "text-green-600 dark:text-green-400 scale-105" : ""}`}
        >
          {animatedCount}
        </p>
        <div className="text-sm text-muted-foreground min-h-5">
          {isMounted && lastSubmissionAt
            ? `Last submission ${formatDistanceToNow(new Date(lastSubmissionAt), {
                addSuffix: true,
              })}`
            : isMounted
              ? "No submissions yet"
              : ""}
        </div>
        {updatedAt && (
          <div className="text-xs text-muted-foreground min-h-4">
            {isMounted
              ? `Updated ${formatDistanceToNow(new Date(updatedAt), { addSuffix: true })}`
              : ""}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
