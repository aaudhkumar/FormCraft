import { Card, CardContent } from "~/components/ui/card";

export default function ResponseEmpty() {
  return (
    <Card className="rounded-lg">
      <CardContent className="p-6 text-sm text-muted-foreground">
        No responses yet. Once someone submits your form, they will appear here.
      </CardContent>
    </Card>
  );
}
