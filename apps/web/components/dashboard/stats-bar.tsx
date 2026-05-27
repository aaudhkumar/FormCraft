import { BarChart3, FileText, Globe2, Inbox } from "lucide-react";
import { Card, CardContent } from "~/components/ui/card";
import type { FormSummary } from "~/hooks/forms/use-forms";

interface StatsBarProps {
  forms: FormSummary[];
}

export default function StatsBar({ forms }: StatsBarProps) {
  const published = forms.filter((form) => form.status === "published").length;
  const publicForms = forms.filter((form) => form.visibility === "public").length;
  const responses = forms.reduce((sum, form) => sum + form.responseCount, 0);

  const stats = [
    { label: "Forms", value: forms.length, icon: FileText },
    { label: "Published", value: published, icon: Globe2 },
    { label: "Responses", value: responses, icon: Inbox },
    { label: "Public", value: publicForms, icon: BarChart3 },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} className="rounded-lg py-4">
            <CardContent className="flex items-center justify-between px-4">
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
              </div>
              <Icon className="size-5 text-muted-foreground" />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
