"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sparkles, ArrowRight, Loader2, Search, Tag } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { trpc } from "~/trpc/create-client";
import { useAuth } from "~/providers/auth-provider";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Badge } from "~/components/ui/badge";
import { Skeleton } from "~/components/ui/skeleton";

export default function TemplatesPage() {
  const router = useRouter();
  const auth = useAuth();
  const utils = trpc.useUtils();

  const [search, setSearch] = useState("");
  const [cloningId, setCloningId] = useState<string | null>(null);

  // Fetch templates from public forms list where isTemplate is true
  const templatesQuery = trpc.forms.listPublic.useQuery({
    isTemplate: true,
    limit: 50,
  });

  const cloneMutation = trpc.forms.clone.useMutation({
    onSuccess: (newForm) => {
      toast.success("Template copied successfully! Opening form...");
      utils.forms.list.invalidate();
      router.push(`/forms/${newForm.id}/edit`);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to clone template");
      setCloningId(null);
    },
  });

  const handleUseTemplate = async (templateId: string) => {
    if (!auth.isAuthenticated) {
      toast.info("Please sign in to use this template");
      router.push(`/login?redirectTo=/templates`);
      return;
    }

    setCloningId(templateId);
    toast.loading("Creating your copy...", { id: "clone-template" });
    
    cloneMutation.mutate({
      id: templateId,
      visibility: "private",
    }, {
      onSettled: () => {
        toast.dismiss("clone-template");
      }
    });
  };

  const allTemplates = templatesQuery.data?.items ?? [];
  const filteredTemplates = allTemplates.filter((tpl) =>
    tpl.title.toLowerCase().includes(search.toLowerCase()) ||
    (tpl.description ?? "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#050507] text-white">
      {/* Background Cinematic Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.08)_0%,rgba(59,130,246,0.04)_25%,transparent_70%)] pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-6 py-20">
        {/* Header Section */}
        <div className="mb-16 text-center">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Badge className="mb-4 rounded-full border border-[#10B981]/20 bg-[#10B981]/5 px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#34D399] backdrop-blur-xl">
              <Sparkles className="mr-1.5 h-3.5 w-3.5 animate-pulse" />
              Pre-built layouts
            </Badge>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl font-light tracking-tight md:text-6xl"
          >
            Start with a <span className="bg-gradient-to-r from-[#10B981] via-white to-[#3B82F6] bg-clip-text font-serif italic text-transparent">Template</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mx-auto mt-6 max-w-xl text-lg font-light leading-relaxed text-white/40"
          >
            Deploy conversion-optimized forms instantly. Customize fields, conditional logic, and styles to fit your brand.
          </motion.p>

          {/* Search bar */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mx-auto mt-10 max-w-md"
          >
            <div className="relative flex items-center">
              <Search className="absolute left-4 h-4 w-4 text-white/30" />
              <Input
                type="text"
                placeholder="Search templates..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-12 w-full border-white/5 bg-[#111114]/50 pl-11 pr-4 text-sm text-white/80 placeholder-white/20 backdrop-blur-xl transition-all focus:border-[#10B981]/30 focus:bg-[#111114]/80"
              />
            </div>
          </motion.div>
        </div>

        {/* Gallery Section */}
        {templatesQuery.isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-3xl border border-white/5 bg-[#111114]/40 p-8">
                <Skeleton className="h-6 w-2/3 bg-white/5" />
                <Skeleton className="mt-4 h-16 w-full bg-white/5" />
                <Skeleton className="mt-8 h-10 w-full bg-white/5" />
              </div>
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-[#111114]/20 p-20 text-center">
            <h3 className="text-xl font-light text-white/60">No templates found</h3>
            <p className="mt-2 text-sm text-white/30">Try a different keyword or search query.</p>
          </div>
        ) : (
          <motion.div
            layout
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {filteredTemplates.map((template, idx) => (
                <motion.div
                  layout
                  key={template.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.4, delay: idx * 0.05 }}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/5 bg-[#111114]/30 p-8 transition-all duration-300 hover:border-white/10 hover:bg-[#111114]/50"
                >
                  {/* Subtle hover gradient background */}
                  <div className="absolute inset-0 bg-gradient-to-b from-[#10B981]/[0.02] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                  <div className="relative">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#10B981]">
                        Template
                      </span>
                      <div className="flex gap-1.5">
                        <Badge className="border-white/5 bg-white/[0.02] px-2 py-0.5 text-[9px] text-white/30">
                          {template.visibility}
                        </Badge>
                      </div>
                    </div>

                    <h3 className="text-xl font-medium tracking-tight text-white group-hover:text-[#34D399] transition-colors">
                      {template.title}
                    </h3>
                    
                    <p className="mt-3 text-sm leading-relaxed text-white/40">
                      {template.description || "A clean, responsive form workflow tailored for high completion rates."}
                    </p>
                  </div>

                  <div className="relative mt-8">
                    <Button
                      onClick={() => handleUseTemplate(template.id)}
                      disabled={cloningId !== null}
                      className="w-full h-11 rounded-full border border-white/5 bg-white/[0.02] hover:bg-[#10B981] hover:text-white transition-all text-[11px] font-bold uppercase tracking-wider text-white/70"
                    >
                      {cloningId === template.id ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Cloning...
                        </>
                      ) : (
                        <>
                          Use this template
                          <ArrowRight className="ml-2 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </>
                      )}
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </main>
  );
}
