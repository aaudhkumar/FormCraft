import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";

interface FieldEntry {
  value: unknown;
  count: number;
}

interface FieldBreakdownProps {
  fields: Array<{
    fieldId: string;
    fieldLabel: string;
    fieldType: string;
    entries: FieldEntry[];
  }>;
}

function formatValue(value: unknown) {
  if (value === null || value === undefined) return "No response";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function AnalyticsFieldBreakdown({ fields }: FieldBreakdownProps) {
  if (fields.length === 0) {
    return (
      <Card className="rounded-lg">
        <CardHeader>
          <CardTitle className="text-base">Field breakdown</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Responses will appear here once people start submitting.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {fields.map((field) => (
        <Card key={field.fieldId} className="rounded-lg">
          <CardHeader>
            <CardTitle className="text-base">{field.fieldLabel}</CardTitle>
            <p className="text-xs text-muted-foreground">{field.fieldType}</p>
          </CardHeader>
          <CardContent className="space-y-2">
            {field.entries.map((entry, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{formatValue(entry.value)}</span>
                <span className="font-medium">{entry.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
