"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Search, Filter, HelpCircle, ArrowUpDown } from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import ResponseEmpty from "~/components/forms/response-empty";
import ResponseLoading from "~/components/forms/response-loading";
import ResponseDetailDrawer from "~/components/forms/response-detail-drawer";
import { useResponses } from "~/hooks/forms/use-responses";

interface ResponseTableProps {
  formId: string;
}

export default function ResponseTable({ formId }: ResponseTableProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortBy, setSortBy] = useState<"submitted_at" | "anonymous" | "email">("submitted_at");
  const [selectedResponseId, setSelectedResponseId] = useState<string | null>(null);

  // Pass active status filter and sort selection to useResponses hook
  const responses = useResponses(
    formId,
    statusFilter === "all" ? undefined : statusFilter,
    sortBy,
  );

  if (responses.isLoading) {
    return <ResponseLoading />;
  }

  // Frontend real-time email search filtering
  const filteredItems = responses.items.filter((item) => {
    const email = item.respondentEmail ?? "anonymous";
    return email.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-4">
      {/* Search & Filter Header Panel */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search respondent email..."
            className="pl-9 h-10 rounded-xl border-muted/70 focus-visible:ring-primary"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-muted-foreground shrink-0" />
            <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val)}>
              <SelectTrigger className="w-[160px] h-10 rounded-xl border-muted/70 focus-visible:ring-primary">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Submissions</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="started">In Progress</SelectItem>
                <SelectItem value="spam">Spam</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="size-4 text-muted-foreground shrink-0" />
            <Select value={sortBy} onValueChange={(val) => setSortBy(val as any)}>
              <SelectTrigger className="w-[180px] h-10 rounded-xl border-muted/70 focus-visible:ring-primary">
                <SelectValue placeholder="Sort responses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="submitted_at">Most Recent</SelectItem>
                <SelectItem value="anonymous">Anonymous First</SelectItem>
                <SelectItem value="email">Email Provided First</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {!filteredItems.length ? (
        <ResponseEmpty />
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-muted/70 overflow-hidden bg-card/60 backdrop-blur-sm shadow-sm">
            <Table>
              <TableHeader className="bg-muted/5 font-semibold text-xs tracking-wider">
                <TableRow>
                  <TableHead className="py-3.5">Respondent</TableHead>
                  <TableHead className="py-3.5">Status</TableHead>
                  <TableHead className="py-3.5">Submitted</TableHead>
                  <TableHead className="py-3.5 text-right pr-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((response) => (
                  <TableRow
                    key={response.id}
                    onClick={() => setSelectedResponseId(response.id)}
                    className="cursor-pointer group hover:bg-muted/10 transition-colors"
                  >
                    <TableCell className="font-semibold py-4 pl-4 text-foreground/90 group-hover:text-primary transition-colors">
                      {response.respondentEmail ?? "Anonymous"}
                    </TableCell>
                    <TableCell className="py-4">
                      <Badge
                        variant={
                          response.responseStatus === "submitted"
                            ? "default"
                            : response.responseStatus === "started"
                              ? "secondary"
                              : "destructive"
                        }
                        className="capitalize text-xs font-normal"
                      >
                        {response.responseStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm py-4">
                      {response.submittedAt
                        ? formatDistanceToNow(new Date(response.submittedAt), { addSuffix: true })
                        : "In progress"}
                    </TableCell>
                    <TableCell className="text-right pr-6 py-4">
                      <span className="text-xs text-primary font-semibold opacity-0 group-hover:opacity-100 transition-opacity pl-2 underline decoration-primary underline-offset-2">
                        View details
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex justify-center">
            <Button
              variant="outline"
              className="rounded-xl h-10 px-6 border-muted/70 hover:bg-muted/10 transition-colors font-medium text-xs text-muted-foreground hover:text-foreground"
              onClick={responses.loadMore}
              disabled={!responses.hasMore || responses.isFetching}
            >
              {responses.isFetching
                ? "Loading..."
                : responses.hasMore
                  ? "Load more"
                  : "No more responses"}
            </Button>
          </div>
        </div>
      )}

      {/* Response Detail slide-out drawer */}
      <ResponseDetailDrawer
        responseId={selectedResponseId}
        onClose={() => setSelectedResponseId(null)}
      />
    </div>
  );
}
