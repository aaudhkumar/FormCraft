import { relations } from "drizzle-orm";

import { apiKeys } from "./models/api-keys";
import { auditLogs } from "./models/audit-logs";
import { emailLogs } from "./models/email-logs";
import { fieldOptions } from "./models/field-options";
import { formFields } from "./models/form-fields";
import { formLogicRules } from "./models/form-logic-rules";
import { formPages } from "./models/form-pages";
import { formPublicStats } from "./models/form-public-stats";
import { formResponses } from "./models/form-responses";
import { formTags } from "./models/form-tags";
import { formThemes } from "./models/form-themes";
import { formVersions } from "./models/form-versions";
import { forms } from "./models/forms";
import { responseAnswers } from "./models/response-answers";
import { responseEvents } from "./models/response-events";
import { sessions } from "./models/sessions";
import { tags } from "./models/tags";
import { users } from "./models/users";

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  forms: many(forms),
  themes: many(formThemes),
  formVersions: many(formVersions),
  apiKeys: many(apiKeys),
  auditLogs: many(auditLogs),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const formsRelations = relations(forms, ({ one, many }) => ({
  owner: one(users, {
    fields: [forms.ownerId],
    references: [users.id],
  }),
  theme: one(formThemes, {
    fields: [forms.themeId],
    references: [formThemes.id],
  }),
  currentVersion: one(formVersions, {
    fields: [forms.currentVersionId],
    references: [formVersions.id],
    relationName: "current_form_version",
  }),
  versions: many(formVersions, {
    relationName: "form_versions",
  }),
  pages: many(formPages),
  fields: many(formFields),
  logicRules: many(formLogicRules),
  publicStats: one(formPublicStats, {
    fields: [forms.id],
    references: [formPublicStats.formId],
  }),
  responses: many(formResponses),
  tags: many(formTags),
  emailLogs: many(emailLogs),
}));

export const formThemesRelations = relations(formThemes, ({ one, many }) => ({
  creator: one(users, {
    fields: [formThemes.creatorId],
    references: [users.id],
  }),
  forms: many(forms),
}));

export const formVersionsRelations = relations(formVersions, ({ one }) => ({
  form: one(forms, {
    fields: [formVersions.formId],
    references: [forms.id],
    relationName: "form_versions",
  }),
  creator: one(users, {
    fields: [formVersions.createdBy],
    references: [users.id],
  }),
  activeForm: one(forms, {
    fields: [formVersions.id],
    references: [forms.currentVersionId],
    relationName: "current_form_version",
  }),
}));

export const formPagesRelations = relations(formPages, ({ one, many }) => ({
  form: one(forms, {
    fields: [formPages.formId],
    references: [forms.id],
  }),
  fields: many(formFields),
  incomingLogicRules: many(formLogicRules, {
    relationName: "target_page_rules",
  }),
}));

export const formFieldsRelations = relations(formFields, ({ one, many }) => ({
  form: one(forms, {
    fields: [formFields.formId],
    references: [forms.id],
  }),
  page: one(formPages, {
    fields: [formFields.pageId],
    references: [formPages.id],
  }),
  options: many(fieldOptions),
  sourceLogicRules: many(formLogicRules, {
    relationName: "source_field_rules",
  }),
  targetLogicRules: many(formLogicRules, {
    relationName: "target_field_rules",
  }),
  answers: many(responseAnswers),
}));

export const fieldOptionsRelations = relations(fieldOptions, ({ one }) => ({
  field: one(formFields, {
    fields: [fieldOptions.fieldId],
    references: [formFields.id],
  }),
}));

export const formLogicRulesRelations = relations(formLogicRules, ({ one }) => ({
  form: one(forms, {
    fields: [formLogicRules.formId],
    references: [forms.id],
  }),
  sourceField: one(formFields, {
    fields: [formLogicRules.sourceFieldId],
    references: [formFields.id],
    relationName: "source_field_rules",
  }),
  targetField: one(formFields, {
    fields: [formLogicRules.targetFieldId],
    references: [formFields.id],
    relationName: "target_field_rules",
  }),
  targetPage: one(formPages, {
    fields: [formLogicRules.targetPageId],
    references: [formPages.id],
    relationName: "target_page_rules",
  }),
}));

export const formPublicStatsRelations = relations(formPublicStats, ({ one }) => ({
  form: one(forms, {
    fields: [formPublicStats.formId],
    references: [forms.id],
  }),
}));

export const formResponsesRelations = relations(formResponses, ({ one, many }) => ({
  form: one(forms, {
    fields: [formResponses.formId],
    references: [forms.id],
  }),
  version: one(formVersions, {
    fields: [formResponses.formVersionId],
    references: [formVersions.id],
  }),
  answers: many(responseAnswers),
  events: many(responseEvents),
  emailLogs: many(emailLogs),
}));

export const responseAnswersRelations = relations(responseAnswers, ({ one }) => ({
  response: one(formResponses, {
    fields: [responseAnswers.responseId],
    references: [formResponses.id],
  }),
  field: one(formFields, {
    fields: [responseAnswers.fieldId],
    references: [formFields.id],
  }),
}));

export const responseEventsRelations = relations(responseEvents, ({ one }) => ({
  response: one(formResponses, {
    fields: [responseEvents.responseId],
    references: [formResponses.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  forms: many(formTags),
}));

export const formTagsRelations = relations(formTags, ({ one }) => ({
  form: one(forms, {
    fields: [formTags.formId],
    references: [forms.id],
  }),
  tag: one(tags, {
    fields: [formTags.tagId],
    references: [tags.id],
  }),
}));

export const apiKeysRelations = relations(apiKeys, ({ one }) => ({
  user: one(users, {
    fields: [apiKeys.userId],
    references: [users.id],
  }),
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  actor: one(users, {
    fields: [auditLogs.actorUserId],
    references: [users.id],
  }),
}));

export const emailLogsRelations = relations(emailLogs, ({ one }) => ({
  form: one(forms, {
    fields: [emailLogs.formId],
    references: [forms.id],
  }),
  response: one(formResponses, {
    fields: [emailLogs.responseId],
    references: [formResponses.id],
  }),
}));
