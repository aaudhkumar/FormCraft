"use client";

import { trpc } from "~/trpc/create-client";

export function useAdminOverview() {
  return trpc.admin.getOverview.useQuery();
}

export function useAdminRecentForms(limit = 8) {
  return trpc.admin.listRecentForms.useQuery({ limit });
}

export function useAdminAllForms(limit = 20, offset = 0, search = "") {
  return trpc.admin.listAllForms.useQuery({ limit, offset, search });
}

export function useAdminUsers(
  limit = 20,
  offset = 0,
  search = "",
  role?: "creator" | "admin" | "moderator",
) {
  return trpc.admin.listUsers.useQuery({ limit, offset, search: search || undefined, role });
}

export function useAdminUserDashboard(userId: string) {
  return trpc.admin.getUserDashboard.useQuery({ userId }, { enabled: !!userId });
}

export function useSuspendUser() {
  const utils = trpc.useUtils();
  return trpc.admin.suspendUser.useMutation({
    onSuccess: (_, variables) => {
      void utils.admin.listUsers.invalidate();
      void utils.admin.getOverview.invalidate();
      if (variables.userId) {
        void utils.admin.getUserDashboard.invalidate({ userId: variables.userId });
      }
    },
  });
}

export function useActivateUser() {
  const utils = trpc.useUtils();
  return trpc.admin.activateUser.useMutation({
    onSuccess: (_, variables) => {
      void utils.admin.listUsers.invalidate();
      void utils.admin.getOverview.invalidate();
      if (variables.userId) {
        void utils.admin.getUserDashboard.invalidate({ userId: variables.userId });
      }
    },
  });
}

export function useUpdateUserRole() {
  const utils = trpc.useUtils();
  return trpc.admin.updateUserRole.useMutation({
    onSuccess: (_, variables) => {
      void utils.admin.listUsers.invalidate();
      if (variables.userId) {
        void utils.admin.getUserDashboard.invalidate({ userId: variables.userId });
      }
    },
  });
}

export function useToggleFormTemplate() {
  const utils = trpc.useUtils();
  return trpc.admin.toggleFormTemplate.useMutation({
    onSuccess: () => {
      void utils.admin.listAllForms.invalidate();
      void utils.admin.listRecentForms.invalidate();
      void utils.admin.getOverview.invalidate();
    },
  });
}

