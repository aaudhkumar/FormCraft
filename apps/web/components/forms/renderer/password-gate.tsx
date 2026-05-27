"use client";

import { useState } from "react";
import { Lock, Unlock, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { buildThemeStyle } from "~/lib/theme";

interface PasswordGateProps {
  formTitle: string;
  themeConfig?: any;
  onSubmit: (password: string) => Promise<void>;
  isSubmitting?: boolean;
}

export default function PasswordGate({
  formTitle,
  themeConfig,
  onSubmit,
  isSubmitting = false,
}: PasswordGateProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;

    setError(null);
    try {
      await onSubmit(password);
    } catch (err: any) {
      setError(err?.message ?? "Incorrect password. Please try again.");
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  const shakeVariants = {
    shake: {
      x: [-10, 10, -10, 10, -5, 5, -2, 2, 0],
      transition: { duration: 0.4 },
    },
    idle: { x: 0 },
  };

  return (
    <main
      className="min-h-screen flex items-center justify-center bg-[linear-gradient(180deg,var(--background),var(--muted))] p-4 md:p-8"
      style={buildThemeStyle(themeConfig)}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="w-full max-w-md"
      >
        <motion.div animate={shake ? "shake" : "idle"} variants={shakeVariants}>
          <Card className="rounded-2xl shadow-xl border border-muted/60 bg-card/90 backdrop-blur-md overflow-hidden relative">
            <CardHeader className="pb-3 text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 text-primary shadow-inner relative">
                <motion.div
                  initial={{ rotate: -15, scale: 0.9 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
                  className="absolute"
                >
                  {isSubmitting ? (
                    <Unlock className="size-6 animate-pulse text-emerald-500" />
                  ) : (
                    <Lock className="size-6" />
                  )}
                </motion.div>
              </div>
              <div className="space-y-1">
                <CardTitle className="text-xl font-bold tracking-tight">{formTitle}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  This form is protected. Enter the password below to access the questions.
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                  <Input
                    type="password"
                    placeholder="Form Password"
                    className="h-11 rounded-xl text-center tracking-widest text-lg font-medium border-muted-foreground/30 focus-visible:ring-primary focus-visible:border-primary"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    disabled={isSubmitting}
                    autoFocus
                  />
                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, y: -5 }}
                        animate={{ opacity: 1, height: "auto", y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -5 }}
                        className="flex items-center gap-1.5 text-xs text-destructive font-medium pl-1 mt-1 overflow-hidden"
                      >
                        <AlertCircle className="size-3.5 shrink-0" />
                        <span>{error}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting || !password.trim()}
                  className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold tracking-wide transition-all shadow-md active:scale-[0.98]"
                >
                  {isSubmitting ? "Unlocking form..." : "Decrypt & Open"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </main>
  );
}
