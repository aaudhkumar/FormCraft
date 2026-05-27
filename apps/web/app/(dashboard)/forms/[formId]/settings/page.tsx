"use client";

import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Switch } from "~/components/ui/switch";
import { FormWorkspaceHeader } from "~/components/forms/form-workspace-header";
import { useFormActions, useFormById } from "~/hooks/forms/use-forms";

function getLocalDatetimeString(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
}

export default function FormSettingsPage() {
  const params = useParams<{ formId: string }>();
  const form = useFormById(params.formId);
  const actions = useFormActions();
  const item = form.data?.form;

  const [isExpiryEnabled, setIsExpiryEnabled] = useState(false);
  const [isPasswordEnabled, setIsPasswordEnabled] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");

  useEffect(() => {
    if (item) {
      setIsExpiryEnabled(Boolean(item.expiresAt));
      setIsPasswordEnabled(Boolean(item.hasPassword));
    }
  }, [item]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <FormWorkspaceHeader formId={params.formId} form={item} />
      <main className="flex-1 space-y-6 p-6 overflow-y-auto max-w-7xl w-full mx-auto animate-in fade-in duration-300">
        <div className="grid gap-6 max-w-2xl">
          <Card className="rounded-lg shadow-sm border border-muted/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Response settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>Response limit</Label>
                <Input
                  type="number"
                  value={item?.responseLimit ?? ""}
                  placeholder="Leave blank for no limit"
                  onChange={(event) =>
                    actions.update.mutate({
                      id: params.formId,
                      responseSettings: {
                        responseLimit: event.target.value ? Number(event.target.value) : null,
                      },
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between rounded-md border p-3 border-muted/60">
                <div>
                  <Label>Allow multiple submissions</Label>
                  <p className="text-xs text-muted-foreground">
                    Useful for polls and event feedback.
                  </p>
                </div>
                <Switch
                  checked={item?.allowMultipleSubmissions ?? true}
                  onCheckedChange={(allowMultipleSubmissions) =>
                    actions.update.mutate({
                      id: params.formId,
                      responseSettings: { allowMultipleSubmissions },
                    })
                  }
                />
              </div>

              {/* Form Expiry Settings */}
              <div className="flex items-center justify-between rounded-md border p-3 border-muted/60">
                <div>
                  <Label>Form expiration date</Label>
                  <p className="text-xs text-muted-foreground">
                    Automatically close form at a specific date and time.
                  </p>
                </div>
                <Switch
                  checked={!!isExpiryEnabled}
                  onCheckedChange={(checked) => {
                    setIsExpiryEnabled(checked);
                    if (!checked) {
                      actions.update.mutate({
                        id: params.formId,
                        responseSettings: { expiresAt: null },
                      });
                    }
                  }}
                />
              </div>

              <AnimatePresence initial={false}>
                {isExpiryEnabled && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-1.5 rounded-md border border-muted/60 p-3 bg-muted/10">
                      <Label htmlFor="expires-at">Expiration date & time</Label>
                      <Input
                        id="expires-at"
                        type="datetime-local"
                        className="w-full"
                        value={getLocalDatetimeString(item?.expiresAt)}
                        onChange={(event) =>
                          actions.update.mutate({
                            id: params.formId,
                            responseSettings: {
                              expiresAt: event.target.value ? new Date(event.target.value) : null,
                            },
                          })
                        }
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>

          {/* Security Settings Card */}
          <Card className="rounded-lg shadow-sm border border-muted/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Security settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-md border p-3 border-muted/60">
                <div>
                  <Label>Password protection</Label>
                  <p className="text-xs text-muted-foreground">
                    Restrict access to this form with a password.
                  </p>
                </div>
                <Switch
                  checked={!!isPasswordEnabled}
                  onCheckedChange={(checked) => {
                    setIsPasswordEnabled(checked);
                    if (!checked) {
                      setPasswordValue("");
                      actions.update.mutate({
                        id: params.formId,
                        responseSettings: { password: null },
                      });
                    }
                  }}
                />
              </div>

              <AnimatePresence initial={false}>
                {isPasswordEnabled && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-2 rounded-md border border-muted/60 p-3 bg-muted/10">
                      <Label htmlFor="form-password">Form Password</Label>
                      <div className="flex gap-2">
                        <Input
                          id="form-password"
                          type="password"
                          placeholder={item?.hasPassword ? "••••••••" : "Enter a secure password"}
                          value={passwordValue}
                          onChange={(event) => setPasswordValue(event.target.value)}
                        />
                        <Button
                          type="button"
                          size="sm"
                          className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                          onClick={() => {
                            if (passwordValue.trim()) {
                              actions.update.mutate(
                                {
                                  id: params.formId,
                                  responseSettings: { password: passwordValue.trim() },
                                },
                                {
                                  onSuccess: () => {
                                    setPasswordValue("");
                                  },
                                },
                              );
                            }
                          }}
                        >
                          Save
                        </Button>
                      </div>
                      {item?.hasPassword && (
                        <p className="text-xs text-emerald-600 font-medium mt-1">
                          Form is currently password-protected.
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
