import { Card, CardContent } from "~/components/ui/card";

interface AnalyticsStatsProps {
  views: number;
  starts: number;
  submissions: number;
  completionRate: string;
  avgCompletionTimeMs: number;
}

export default function AnalyticsStats({
  views,
  starts,
  submissions,
  completionRate,
  avgCompletionTimeMs,
}: AnalyticsStatsProps) {
  const avgSeconds = Math.round(avgCompletionTimeMs / 1000);

  const stats = [
    { label: "Views", value: views },
    { label: "Starts", value: starts },
    { label: "Submissions", value: submissions },
    { label: "Completion", value: `${completionRate}%` },
    { label: "Avg Time", value: `${avgSeconds}s` },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {stats.map((stat) => (
        <Card key={stat.label} className="rounded-lg py-4">
          <CardContent className="px-4">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
