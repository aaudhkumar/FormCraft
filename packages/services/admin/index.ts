import { and, or, count, desc, eq, isNull, sql, ilike } from "@repo/database";
import { db } from "@repo/database";
import { formResponses, forms, users } from "@repo/database/schema";
import { writeAuditLog } from "../audit";
import { TRPCError } from "@trpc/server";
export class AdminService {
  async getOverview() {
    const [usersRow] = await db
      .select({
        totalUsers: count(users.id),
        activeUsers: count(
          sql`CASE WHEN ${users.isActive} = true THEN 1 END`
        ),
        suspendedUsers: count(
          sql`CASE WHEN ${users.isActive} = false THEN 1 END`
        ),
      })
      .from(users);

    const [formsRow] = await db
      .select({
        totalForms: count(forms.id),
        publishedForms: count(
          sql`CASE WHEN ${forms.status} = 'published' THEN 1 END`
        ),
        publicForms: count(
          sql`CASE WHEN ${forms.visibility} = 'public' THEN 1 END`
        ),
      })
      .from(forms);

    const [responsesRow] = await db
      .select({
        totalResponses: count(),
      })
      .from(formResponses);

    return {
      totalUsers: usersRow?.totalUsers ?? 0,
      activeUsers: usersRow?.activeUsers ?? 0,
      suspendedUsers: usersRow?.suspendedUsers ?? 0,

      totalForms: formsRow?.totalForms ?? 0,
      publishedForms: formsRow?.publishedForms ?? 0,
      publicForms: formsRow?.publicForms ?? 0,

      totalResponses: responsesRow?.totalResponses ?? 0,
    };
  }
  async listRecentForms(limit: number) {
    return await db
      .select({
        id: forms.id,
        title: forms.title,
        slug: forms.slug,
        status: forms.status,
        visibility: forms.visibility,
        responseCount: forms.responseCount,
        createdAt: forms.createdAt,
      })
      .from(forms)
      .where(isNull(forms.deletedAt))
      .orderBy(desc(forms.createdAt))
      .limit(limit);
  }
  async listAllForms(limit: number, offset: number, search?: string, visibility?: string) {
    const conditions = [isNull(forms.deletedAt)];
    if (search) {
      conditions.push(ilike(forms.title, `%${search}%`));
    }
    if (visibility && visibility !== "all") {
      conditions.push(eq(forms.visibility, visibility as "public" | "unlisted" | "private"));
    }
    const [totalRow] = await db
      .select({ count: count() })
      .from(forms)
      .where(and(...(conditions.filter(Boolean) as any[])));
    const items = await db
      .select({
        id: forms.id,
        title: forms.title,
        slug: forms.slug,
        status: forms.status,
        visibility: forms.visibility,
        responseCount: forms.responseCount,
        createdAt: forms.createdAt,
        ownerName: users.name,
        ownerEmail: users.email,
        isTemplate: forms.isTemplate,
      })
      .from(forms)
      .leftJoin(users, eq(forms.ownerId, users.id))
      .where(and(...(conditions.filter(Boolean) as any[])))
      .orderBy(desc(forms.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      items: items.map((item) => ({
        id: item.id,
        title: item.title,
        slug: item.slug,
        status: item.status,
        visibility: item.visibility,
        responseCount: item.responseCount,
        createdAt: item.createdAt,
        isTemplate: item.isTemplate,
        owner: item.ownerEmail
          ? {
              name: item.ownerName,
              email: item.ownerEmail,
            }
          : null,
      })),
      total: totalRow?.count ?? 0,
    };
  }
  async listUsers(limit: number, offset: number, search?: string, role?: string) {
    const conditions = [isNull(users.deletedAt)];
    if (search) {
      conditions.push(or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`)) as any);
    }
    if (role) {
      conditions.push(eq(users.role, role as "creator" | "admin" | "moderator"));
    }
    const [totalRow] = await db
      .select({ count: count() })
      .from(users)
      .where(and(...(conditions.filter(Boolean) as any[])));
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        totalForms: sql<number>`cast(count(${forms.id}) as integer)`,
      })
      .from(users)
      .leftJoin(forms, and(eq(users.id, forms.ownerId), isNull(forms.deletedAt)))
      .where(and(...(conditions.filter(Boolean) as any[])))
      .groupBy(users.id)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);
    return { items: rows, total: totalRow?.count ?? 0 };
  }
  async getUserDashboard(userId: string) {
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!user) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "User not found",
      });
    }
    const userForms = await db
      .select({
        id: forms.id,
        title: forms.title,
        slug: forms.slug,
        status: forms.status,
        visibility: forms.visibility,
        responseCount: forms.responseCount,
        createdAt: forms.createdAt,
      })
      .from(forms)
      .where(and(eq(forms.ownerId, userId), isNull(forms.deletedAt)))
      .orderBy(desc(forms.createdAt));
    const totalForms = userForms.length;
    const publishedForms = userForms.filter((f) => f.status === "published").length;
    const totalResponses = userForms.reduce((sum, f) => sum + f.responseCount, 0);
    return {
      user,
      stats: {
        totalForms,
        publishedForms,
        totalResponses,
      },
      forms: userForms,
    };
  }
  async suspendUser(actorId: string, userId: string) {
    const [targetUser] = await db
      .select({ role: users.role })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (targetUser && targetUser.role === "admin") {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Cannot suspend another administrator account.",
      });
    }
    await db.transaction(async (tx) => {
      await tx.update(users).set({ isActive: false }).where(eq(users.id, userId));
      await writeAuditLog(tx, {
        actorUserId: actorId,
        entityType: "user",
        entityId: userId,
        action: "user.suspend",
      });
    });
  }
  async activateUser(actorId: string, userId: string) {
    await db.transaction(async (tx) => {
      await tx.update(users).set({ isActive: true }).where(eq(users.id, userId));
      await writeAuditLog(tx, {
        actorUserId: actorId,
        entityType: "user",
        entityId: userId,
        action: "user.activate",
      });
    });
  }
  async updateUserRole(actorId: string, userId: string, role: "creator" | "admin" | "moderator") {
    if (actorId === userId) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "You cannot change your own role.",
      });
    }
    await db.transaction(async (tx) => {
      await tx.update(users).set({ role }).where(eq(users.id, userId));
      await writeAuditLog(tx, {
        actorUserId: actorId,
        entityType: "user",
        entityId: userId,
        action: `user.role_update.${role}`,
      });
    });
  }
  async toggleFormTemplate(actorId: string, formId: string, isTemplate: boolean) {
    const [form] = await db
      .select({ id: forms.id })
      .from(forms)
      .where(eq(forms.id, formId))
      .limit(1);

    if (!form) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Form not found",
      });
    }

    await db.transaction(async (tx) => {
      await tx
        .update(forms)
        .set({
          isTemplate,
          updatedAt: new Date(),
        })
        .where(eq(forms.id, formId));

      await writeAuditLog(tx, {
        actorUserId: actorId,
        entityType: "form",
        entityId: formId,
        action: `form.template_update.${isTemplate}`,
      });
    });
  }
}
export const adminService = new AdminService();
export default AdminService;
