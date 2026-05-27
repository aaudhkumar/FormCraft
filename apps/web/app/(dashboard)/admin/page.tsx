"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import {
  useAdminOverview,
  useAdminRecentForms,
  useAdminUsers,
  useSuspendUser,
  useActivateUser,
  useAdminAllForms,
  useAdminUserDashboard,
  useUpdateUserRole,
  useToggleFormTemplate,
} from "~/hooks/admin/use-admin";
import { Button } from "~/components/ui/button";
import { useSession } from "~/hooks/auth/use-session";
import { Input } from "~/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { format } from "date-fns";
import { toast } from "sonner";

export default function AdminDashboardPage() {
  const { user, isLoading } = useSession();
  const overview = useAdminOverview();
  const recentForms = useAdminRecentForms(8);
  const [allFormsOpen, setAllFormsOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  if (isLoading) {
    return null;
  }

  if (user && user.role !== "admin") {
    return (
      <main className="space-y-6 p-6">
        <Card>
          <CardContent className="space-y-2 p-6">
            <h1 className="text-xl font-semibold">Access denied</h1>
            <p className="text-sm text-muted-foreground">
              You need admin permissions to view this page.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">Return to dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  const currentAdminId = user?.id ?? "";

  return (
    <main className="space-y-6 p-6">
      <Button asChild variant="ghost" size="sm">
        <Link href="/dashboard">
          <ArrowLeft className="size-4" />
          Back to dashboard
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin overview</h1>
        <p className="text-sm text-muted-foreground">Platform health and activity.</p>
      </div>

      {overview.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-28" />
          ))}
        </div>
      ) : overview.error ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Admin stats could not be loaded.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Users" value={overview.data?.totalUsers ?? 0} />
          <StatCard label="Active users" value={overview.data?.activeUsers ?? 0} />
          <StatCard label="Suspended" value={overview.data?.suspendedUsers ?? 0} />
          <StatCard label="Forms" value={overview.data?.totalForms ?? 0} />
          <StatCard label="Published" value={overview.data?.publishedForms ?? 0} />
          <StatCard label="Public" value={overview.data?.publicForms ?? 0} />
          <StatCard label="Responses" value={overview.data?.totalResponses ?? 0} />
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent forms</h2>
          <Button variant="outline" size="sm" onClick={() => setAllFormsOpen(true)}>
            View all
          </Button>
        </div>

        {recentForms.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24" />
            ))}
          </div>
        ) : recentForms.error ? (
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground">Recent forms could not be loaded.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {(recentForms.data ?? []).map((form) => (
              <a
                key={form.id}
                href={`/forms/${form.id}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="block hover:opacity-90 transition-opacity"
              >
                <Card className="rounded-lg h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold line-clamp-1">{form.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs text-muted-foreground space-y-1">
                    <div>/{form.slug}</div>
                    <div className="capitalize">
                      {form.status} · {form.visibility}
                    </div>
                    <div>{form.responseCount} responses</div>
                  </CardContent>
                </Card>
              </a>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">User management</h2>
        </div>
        <UsersTable
          currentAdminId={currentAdminId}
          onSelectUser={(userId) => setSelectedUserId(userId)}
        />
      </section>

      {/* Dialogs */}
      <AllFormsDialog open={allFormsOpen} onOpenChange={setAllFormsOpen} />

      {selectedUserId && (
        <UserDashboardDialog
          userId={selectedUserId}
          open={!!selectedUserId}
          onOpenChange={(open) => {
            if (!open) setSelectedUserId(null);
          }}
          currentAdminId={currentAdminId}
        />
      )}
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card className="rounded-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent className="text-2xl font-semibold">{value}</CardContent>
    </Card>
  );
}

// ─── All Forms Dialog ─────────────────────────────────────────────────────────

function AllFormsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 10;

  const { data, isLoading } = useAdminAllForms(limit, offset, search);
  const toggleTemplate = useToggleFormTemplate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col p-6">
        <DialogHeader>
          <DialogTitle>All platform forms</DialogTitle>
          <DialogDescription>
            View and manage all forms created across the platform.
          </DialogDescription>
        </DialogHeader>

        <div className="my-2 relative">
          <Input
            placeholder="Search forms..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOffset(0);
            }}
            className="w-full"
          />
        </div>

        <div className="flex-1 overflow-y-auto min-h-[300px] py-2">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">No forms found.</div>
          ) : (
            <div className="rounded-md border divide-y">
              {data.items.map((form) => (
                <a
                  key={form.id}
                  href={`/forms/${form.id}/edit`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 flex items-center justify-between hover:bg-muted/50 transition-colors block cursor-pointer"
                >
                  <div className="min-w-0 flex-1 pr-4">
                    <div className="font-medium text-sm truncate">{form.title}</div>
                    <div className="text-xs text-muted-foreground truncate flex items-center gap-1.5 mt-0.5">
                      <span>/{form.slug}</span>
                      <span>·</span>
                      <span className="capitalize">{form.status}</span>
                      <span>·</span>
                      <span className="capitalize">{form.visibility}</span>
                      <span>·</span>
                      <span className="font-medium text-primary">User: {form.owner?.name ?? "Unknown"}</span>
                      {form.isTemplate && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-500 ring-1 ring-inset ring-emerald-500/20">
                            Template
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-3">
                    <div>
                      <div className="text-xs font-semibold">{form.responseCount} responses</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        {format(new Date(form.createdAt), "MMM d, yyyy")}
                      </div>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="size-8 p-0 shrink-0 hover:bg-muted"
                      title={form.isTemplate ? "Remove from Templates" : "Mark as Template"}
                      disabled={toggleTemplate.isPending}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleTemplate.mutate(
                          {
                            formId: form.id,
                            isTemplate: !form.isTemplate,
                          },
                          {
                            onSuccess: () => {
                              toast.success(
                                form.isTemplate
                                  ? "Removed form from templates."
                                  : "Form successfully marked as template."
                              );
                            },
                            onError: (err) => {
                              toast.error(err.message || "Failed to update template status.");
                            },
                          }
                        );
                      }}
                    >
                      <Star
                        className={`size-4 ${
                          form.isTemplate
                            ? "fill-emerald-500 text-emerald-500 drop-shadow-[0_0_4px_rgba(16,185,129,0.3)]"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      />
                    </Button>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>

        {data && data.total > limit && (
          <div className="flex items-center justify-between pt-4 border-t mt-auto">
            <Button
              variant="outline"
              size="sm"
              disabled={offset === 0}
              onClick={() => setOffset((o) => Math.max(0, o - limit))}
            >
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Showing {offset + 1} to {Math.min(offset + limit, data.total)} of {data.total}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={offset + limit >= data.total}
              onClick={() => setOffset((o) => o + limit)}
            >
              Next
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── Users Table ──────────────────────────────────────────────────────────────

interface UsersTableProps {
  currentAdminId: string;
  onSelectUser: (userId: string) => void;
}

function UsersTable({ currentAdminId, onSelectUser }: UsersTableProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"creator" | "admin" | "moderator" | "all">("all");
  const [offset, setOffset] = useState(0);
  const limit = 10;

  const { data, isLoading, error } = useAdminUsers(
    limit,
    offset,
    search,
    roleFilter === "all" ? undefined : roleFilter,
  );

  const suspend = useSuspendUser();
  const activate = useActivateUser();
  const updateRole = useUpdateUserRole();

  return (
    <div className="space-y-4">
      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Input
            placeholder="Search users by name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setOffset(0);
            }}
            className="w-full"
          />
        </div>
        <div className="w-full sm:w-48">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as any);
              setOffset(0);
            }}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all">All Roles</option>
            <option value="admin">Admin</option>
            <option value="creator">Creator</option>
            <option value="moderator">Moderator</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : error || !data ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-muted-foreground">Unable to load users.</p>
          </CardContent>
        </Card>
      ) : data.items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">
            No users found matching the filter criteria.
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell
                      className="cursor-pointer hover:bg-muted/30 transition-colors"
                      onClick={() => onSelectUser(user.id)}
                    >
                      <div className="font-medium text-primary hover:underline">{user.name}</div>
                      <div className="text-sm text-muted-foreground">{user.email}</div>
                    </TableCell>
                    <TableCell className="capitalize">
                      <div className="flex items-center gap-1.5">
                        {user.role === "admin" ? (
                          <span className="font-bold bg-gradient-to-r from-purple-700 via-fuchsia-700 to-indigo-700 dark:from-purple-400 dark:via-fuchsia-400 dark:to-indigo-400 bg-clip-text text-transparent drop-shadow-[0_0_6px_rgba(168,85,247,0.25)] select-none tracking-wide">
                            {user.role}
                          </span>
                        ) : (
                          <span>{user.role}</span>
                        )}
                        {user.id !== currentAdminId && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="size-7 hover:bg-muted p-0 shrink-0"
                            title={`Change role to ${user.role === "admin" ? "creator" : "admin"}`}
                            disabled={updateRole.isPending}
                            onClick={(e) => {
                              e.stopPropagation();
                              const nextRole = user.role === "admin" ? "creator" : "admin";
                              updateRole.mutate(
                                { userId: user.id, role: nextRole },
                                {
                                  onSuccess: () => {
                                    toast.success(`Role updated to ${nextRole}`);
                                  },
                                },
                              );
                            }}
                          >
                            <RefreshCw className="size-3 text-muted-foreground hover:text-foreground" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.isActive ? (
                        <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10">
                          Suspended
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(user.createdAt), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      {user.isActive ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600"
                          disabled={
                            user.role === "admin" ||
                            (suspend.isPending && suspend.variables?.userId === user.id)
                          }
                          onClick={() =>
                            suspend.mutate(
                              { userId: user.id },
                              {
                                onSuccess: () => {
                                  toast.success("User account suspended.");
                                },
                                onError: (err) => {
                                  toast.error(err.message);
                                },
                              },
                            )
                          }
                        >
                          Suspend
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-green-600"
                          disabled={activate.isPending && activate.variables?.userId === user.id}
                          onClick={() =>
                            activate.mutate(
                              { userId: user.id },
                              {
                                onSuccess: () => {
                                  toast.success("User account activated.");
                                },
                              },
                            )
                          }
                        >
                          Activate
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Controls */}
          {data.total > limit && (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={offset === 0}
                onClick={() => setOffset((o) => Math.max(0, o - limit))}
              >
                Previous
              </Button>
              <span className="text-xs text-muted-foreground">
                Showing {offset + 1} to {Math.min(offset + limit, data.total)} of {data.total}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={offset + limit >= data.total}
                onClick={() => setOffset((o) => o + limit)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── User Dashboard Dialog ───────────────────────────────────────────────────

interface UserDashboardDialogProps {
  userId: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  currentAdminId: string;
}

function UserDashboardDialog({
  userId,
  open,
  onOpenChange,
  currentAdminId,
}: UserDashboardDialogProps) {
  const { data, isLoading } = useAdminUserDashboard(userId);
  const suspend = useSuspendUser();
  const activate = useActivateUser();
  const updateRole = useUpdateUserRole();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] flex flex-col p-6">
        <DialogHeader>
          <DialogTitle>User Dashboard</DialogTitle>
          <DialogDescription>
            Detailed overview of user activity, stats, and platform content.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : !data ? (
          <div className="text-center py-10 text-sm text-muted-foreground">
            Failed to load user details.
          </div>
        ) : (
          <div className="space-y-6 overflow-y-auto flex-1 py-2 pr-1">
            {/* User details card */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border p-4 rounded-lg bg-muted/20">
              <div>
                <div className="text-base font-semibold">{data.user.name}</div>
                <div className="text-sm text-muted-foreground">{data.user.email}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Joined {format(new Date(data.user.createdAt), "MMMM d, yyyy")}
                </div>
              </div>
              <div className="text-right flex flex-col items-start sm:items-end gap-2">
                <div className="flex gap-2">
                  {data.user.isActive ? (
                    <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10">
                      Suspended
                    </span>
                  )}
                  <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20 capitalize">
                    {data.user.role}
                  </span>
                </div>

                {/* Role Switcher Action */}
                {data.user.id !== currentAdminId && (
                  <div className="flex flex-wrap gap-2 mt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-8 py-1 px-3"
                      disabled={updateRole.isPending}
                      onClick={() => {
                        const nextRole = data.user.role === "admin" ? "creator" : "admin";
                        updateRole.mutate(
                          { userId: data.user.id, role: nextRole },
                          {
                            onSuccess: () => {
                              toast.success(`Role updated to ${nextRole}`);
                            },
                          },
                        );
                      }}
                    >
                      Make {data.user.role === "admin" ? "Creator" : "Admin"}
                    </Button>

                    {/* Suspension buttons */}
                    {data.user.isActive ? (
                      <Button
                        variant="destructive"
                        size="sm"
                        className="text-xs h-8 py-1 px-3"
                        disabled={data.user.role === "admin" || suspend.isPending}
                        onClick={() =>
                          suspend.mutate(
                            { userId: data.user.id },
                            {
                              onSuccess: () => {
                                toast.success("User account suspended.");
                              },
                              onError: (err) => {
                                toast.error(err.message);
                              },
                            },
                          )
                        }
                      >
                        Suspend
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-8 py-1 px-3 text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200"
                        disabled={activate.isPending}
                        onClick={() =>
                          activate.mutate(
                            { userId: data.user.id },
                            {
                              onSuccess: () => {
                                toast.success("User account activated.");
                              },
                            },
                          )
                        }
                      >
                        Activate
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="border rounded-lg p-3 text-center">
                <div className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate">
                  Forms Created
                </div>
                <div className="text-lg sm:text-xl font-semibold mt-1">{data.stats.totalForms}</div>
              </div>
              <div className="border rounded-lg p-3 text-center">
                <div className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate">
                  Published
                </div>
                <div className="text-lg sm:text-xl font-semibold mt-1">
                  {data.stats.publishedForms}
                </div>
              </div>
              <div className="border rounded-lg p-3 text-center">
                <div className="text-[10px] sm:text-xs text-muted-foreground font-medium truncate">
                  Responses
                </div>
                <div className="text-lg sm:text-xl font-semibold mt-1">
                  {data.stats.totalResponses}
                </div>
              </div>
            </div>

            {/* Forms section */}
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">User Forms</h4>
              {data.forms.length === 0 ? (
                <div className="text-center border border-dashed rounded-lg py-6 text-xs text-muted-foreground">
                  This user hasn't created any forms yet.
                </div>
              ) : (
                <div className="border rounded-lg divide-y max-h-[220px] overflow-y-auto">
                  {data.forms.map((form) => (
                    <a
                      key={form.id}
                      href={`/forms/${form.id}/edit`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 flex items-center justify-between text-xs hover:bg-muted/50 transition-colors block cursor-pointer"
                    >
                      <div className="min-w-0 flex-1 pr-3">
                        <div className="font-medium truncate">{form.title}</div>
                        <div className="text-[10px] text-muted-foreground truncate mt-0.5">
                          /{form.slug} · <span className="capitalize">{form.status}</span> ·{" "}
                          <span className="capitalize">{form.visibility}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-semibold">{form.responseCount} responses</div>
                        <div className="text-[9px] text-muted-foreground mt-0.5">
                          {format(new Date(form.createdAt), "MMM d, yyyy")}
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
