"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import { ArrowRight } from "lucide-react";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";

type NavItem = {
  name: string;
  link: string;
};

export default function HomePage(): React.JSX.Element {
  return (
    <main className="bg-[#050507] text-white">
      <ResizableNavbar />
      <LandingHero />
      <FeaturesSection />
      <AnalyticsSection />
      <ProcessTimeline />
      <TestimonialsSection />
      <CTASection />
      <FormCraftFooter />
    </main>
  );
}

export function ResizableNavbar(): React.JSX.Element {
  const { scrollY } = useScroll();

  const [isCompact, setIsCompact] = useState<boolean>(false);
  const [isHidden, setIsHidden] = useState<boolean>(false);
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const lastScrollY = useRef<number>(0);

  useMotionValueEvent(scrollY, "change", (latest: number) => {
    setIsCompact(latest > 80);

    const previous = lastScrollY.current;

    if (latest > previous && latest > 120) {
      setIsHidden(true);
    } else {
      setIsHidden(false);
    }

    lastScrollY.current = latest;
  });

  const navItems: NavItem[] = [
    { name: "Features", link: "#features" },
    { name: "Templates", link: "/templates" },
    { name: "Pricing", link: "/pricing" },
  ];

  return (
    <div className="fixed inset-x-0 top-0 z-[100]">
      <motion.div
        animate={{
          width: isCompact ? "70%" : "100%",
          y: isHidden ? -120 : isCompact ? 10 : 0,
          opacity: isHidden ? 0 : 1,
          scale: isHidden ? 0.98 : 1,
        }}
        transition={{
          type: "spring",
          stiffness: 140,
          damping: 22,
        }}
        className={`mx-auto ${isCompact ? "max-w-[1100px]" : "max-w-none"}`}
      >
        <motion.div
          animate={{
            paddingLeft: isCompact ? 24 : 32,
            paddingRight: isCompact ? 24 : 32,
            paddingTop: isCompact ? 12 : 16,
            paddingBottom: isCompact ? 12 : 16,
            borderRadius: isCompact ? 999 : 0,
            backgroundColor: isCompact ? "rgba(11,11,14,0.72)" : "rgba(0,0,0,0)",
            borderColor: isCompact ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0)",
            backdropFilter: isCompact ? "blur(24px)" : "blur(0px)",
            boxShadow: isCompact
              ? "0 0 0 1px rgba(255,255,255,0.03), 0 12px 40px rgba(0,0,0,0.45)"
              : "0 0 0 rgba(0,0,0,0)",
          }}
          transition={{
            type: "spring",
            stiffness: 140,
            damping: 22,
          }}
          className="relative flex items-center justify-between border"
        >
          {/* BRAND */}
          <Link href="/" className="flex items-center gap-3 font-serif italic tracking-tighter">
            <div className="relative flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-[#9F5FFE] animate-pulse" />
              <div className="absolute h-5 w-5 rounded-full bg-[#9F5FFE]/20 blur-md" />
            </div>

            <span className="text-xl text-white/95">
              Form
              <span className="text-white/45">Craft</span>
            </span>
          </Link>

          {/* DESKTOP NAV */}
          <div className="relative hidden items-center gap-2 lg:flex">
            {navItems.map((item, idx) => (
              <a
                key={item.name}
                href={item.link}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="relative px-4 py-2 text-[13px] font-medium text-white/45 transition-colors hover:text-white"
              >
                {hoveredIndex === idx && (
                  <motion.span
                    layoutId="nav-hover"
                    className="absolute inset-0 rounded-full border border-white/[0.04] bg-white/[0.03]"
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 30,
                    }}
                  />
                )}

                <span className="relative z-10">{item.name}</span>
              </a>
            ))}
          </div>

          {/* DESKTOP ACTIONS */}
          <div className="hidden items-center gap-4 lg:flex">
            <Link
              href="/login"
              className="text-[11px] uppercase tracking-[0.22em] text-white/35 transition-colors hover:text-white"
            >
              Sign In
            </Link>

            <Link href="/signup">
              <Button className="relative h-10 overflow-hidden rounded-full border border-white/10 bg-[#FFFFFF] px-6 text-[11px] font-bold uppercase tracking-[0.12em] text-black transition-all hover:bg-[#E5E5E5]">
                <span className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.18),transparent_70%)] opacity-60" />
                <span className="relative z-10">Start Building</span>
              </Button>
            </Link>
          </div>

          {/* MOBILE BUTTON */}
          <button
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.02] text-white/70 transition-colors hover:border-white/20 hover:text-white lg:hidden"
          >
            <div className="flex flex-col gap-[4px]">
              <span className="block h-[2px] w-4 rounded-full bg-current" />
              <span className="block h-[2px] w-4 rounded-full bg-current" />
            </div>
          </button>
        </motion.div>

        {/* MOBILE MENU */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mt-3 overflow-hidden rounded-[28px] border border-white/10 bg-[#0B0B0E]/90 p-6 shadow-2xl backdrop-blur-2xl lg:hidden"
            >
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(159,95,254,0.06)_0%,transparent_70%)]" />

              <div className="relative flex flex-col gap-4">
                {navItems.map((item) => (
                  <a
                    key={item.name}
                    href={item.link}
                    onClick={() => setIsMenuOpen(false)}
                    className="text-sm uppercase tracking-[0.22em] text-white/55 transition-colors hover:text-white"
                  >
                    {item.name}
                  </a>
                ))}
              </div>

              <div className="relative mt-8 flex flex-col gap-3 border-t border-white/5 pt-6">
                <Link
                  href="/login"
                  className="text-[11px] uppercase tracking-[0.22em] text-white/35 transition-colors hover:text-white"
                >
                  Sign In
                </Link>

                <Link href="/signup">
                  <Button className="h-11 w-full rounded-full border border-white/10 bg-[#FFFFFF] text-[11px] font-bold uppercase tracking-[0.14em] text-black hover:bg-[#E5E5E5]">
                    Start Building
                  </Button>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* =========================================================
   HERO SECTION — FORMCRAFT
   Same cinematic structure / motion / density preserved
========================================================= */

export function LandingHero(): React.JSX.Element {
  return (
    <section className="relative min-h-screen overflow-hidden px-6 pb-20 pt-32">
      {/* Background Glow */}
      <div className="absolute -top-48 left-1/2 h-full w-full -translate-x-1/2 bg-[radial-gradient(circle_at_top,rgba(159,95,254,0.08)_0%,rgba(59,130,246,0.04)_25%,transparent_70%)]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-16 lg:grid-cols-2">
        {/* LEFT CONTENT */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.8,
            ease: "easeOut",
          }}
          className="relative z-10"
        >
          <Badge className="mb-8 rounded-full border border-[#9F5FFE]/10 bg-white/[0.03] px-4 py-1.5 text-[10px] uppercase tracking-[0.22em] text-white/50 backdrop-blur-xl">
            <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[#9F5FFE] animate-pulse" />
            Builder Active
          </Badge>

          <h1 className="mb-8 text-6xl font-light leading-[0.9] tracking-tighter md:text-8xl">
            Build Forms <br />
            <span className="bg-gradient-to-r from-[#9F5FFE] via-white/90 to-[#3B82F6] bg-clip-text font-serif italic text-transparent">
              With Intelligence
            </span>
          </h1>

          <p className="mb-10 max-w-md text-lg font-light leading-relaxed text-white/40">
            Generate elegant forms with AI, optimize completion flows, and analyze submissions in
            real time with cinematic precision.
          </p>

          <div className="flex flex-wrap gap-4">
            <Link href="/signup">
              <Button className="h-14 rounded-full border border-white/10 bg-[#FFFFFF] px-10 text-sm font-bold text-black transition-transform hover:scale-[1.03] hover:bg-[#E5E5E5]">
                Start Building
              </Button>
            </Link>

            <Button
              variant="ghost"
              className="group h-14 rounded-full border border-white/10 px-8 text-white/60 hover:text-white"
            >
              Live Demo
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
        </motion.div>

        {/* RIGHT MOCKUP */}
        <motion.div
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{
            duration: 0.9,
            delay: 0.65,
            ease: [0.25, 0.46, 0.45, 0.94],
          }}
          className="relative"
        >
          <CircularWorkflow />
        </motion.div>
      </div>
    </section>
  );
}

/* =========================================================
   FEATURES SECTION
   Same asymmetry / cinematic density preserved
========================================================= */

export function FeaturesSection(): React.JSX.Element {
  return (
    <section id="features" className="px-6 py-32">
      <div className="relative mx-auto max-w-7xl overflow-hidden">
        <div className="absolute -top-32 left-1/2 h-full w-full -translate-x-1/2 bg-[radial-gradient(circle_at_top,rgba(159,95,254,0.06)_0%,transparent_70%)]" />

        {/* Header */}
        <div className="relative max-w-2xl">
          <div className="mb-6 text-[10px] font-bold uppercase tracking-[0.4em] text-[#9F5FFE]">
            Features
          </div>

          <h2 className="text-5xl font-light leading-tight tracking-tighter md:text-6xl">
            Everything needed <br />
            <span className="font-serif italic text-white/40">to build better forms</span>
          </h2>
        </div>

        {/* Grid */}
        <div className="relative mt-16 grid auto-rows-[220px] grid-cols-1 gap-6 md:grid-cols-3">
          {/* Large */}
          <FeatureCard
            large
            icon="AI"
            title="AI Form Builder"
            body="Generate polished forms instantly from natural language prompts with intelligent structure."
            accent="amethyst"
          />

          <FeatureCard
            icon="CL"
            title="Conditional Logic"
            body="Adaptive workflows reveal the right questions at the right time."
            accent="sapphire"
          />

          <FeatureCard
            tall
            icon="LA"
            title="Live Analytics"
            body="Track submissions, drop-offs, and completion insight in real time."
            accent="emerald"
          />

          <FeatureCard
            icon="TC"
            title="Team Collaboration"
            body="Create together with multi-editor workflows and shared ownership."
            accent="sapphire"
          />

          <FeatureCard
            icon="PW"
            title="Password Protection"
            body="Secure private forms with protected access and gated workflows."
            accent="ruby"
          />

          <FeatureCard
            large
            icon="TH"
            title="Theme Presets"
            body="Beautiful pre-built styles crafted for modern brands and conversion-focused experiences."
            accent="amethyst"
          />
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────── CIRCULAR WORKFLOW HELPERS & COMPONENT ──────────────────────────── */
const CIRCULAR_WORKFLOW_CSS = `
@keyframes ping {
  0% { transform: scale(1); opacity: .8; }
  100% { transform: scale(2.8); opacity: 0; }
}
`;

type LivePingProps = {
  size?: number;
  color?: string;
};

function LivePing({ size = 8, color = "#fff" }: LivePingProps): React.JSX.Element {
  return (
    <span style={{ position: "relative", display: "inline-block", width: size, height: size, flexShrink: 0 }}>
      <span style={{
        position: "absolute", inset: 0, borderRadius: "50%", background: color,
        animation: "ping 1.4s ease-out infinite",
      }} />
      <span style={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", background: color }} />
    </span>
  );
}

const WIcon = {
  publish: (): React.JSX.Element => (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <rect x="8" y="16" width="32" height="26" rx="2" />
      <path d="M16 10 L24 4 L32 10" /><path d="M24 4 L24 28" />
      <path d="M13 32 L22 32 M13 38 L28 38" />
      <circle cx="38" cy="10" r="5" /><path d="M38 7 L38 13 M35 10 L41 10" />
    </svg>
  ),
  submit: (): React.JSX.Element => (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <circle cx="24" cy="16" r="9" />
      <path d="M10 42 C10 33 38 33 38 42" />
      <path d="M34 37 L42 29 L50 37" /><path d="M42 29 L42 46" />
    </svg>
  ),
  responses: (): React.JSX.Element => (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <rect x="4" y="8" width="34" height="24" rx="2" />
      <path d="M4 26 L12 32 L4 38" />
      <path d="M14 16 L30 16 M14 22 L24 22" />
      <circle cx="42" cy="12" r="5" strokeWidth="1.5" />
      <circle cx="42" cy="12" r="2.5" fill="currentColor" />
    </svg>
  ),
  analytics: (): React.JSX.Element => (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4 44 L4 8" strokeWidth="2" /><path d="M4 44 L44 44" strokeWidth="2" />
      <path d="M8 34 L16 22 L24 28 L32 14 L40 20" strokeWidth="2" />
      <circle cx="8" cy="34" r="2.5" fill="currentColor" /><circle cx="16" cy="22" r="2.5" fill="currentColor" />
      <circle cx="24" cy="28" r="2.5" fill="currentColor" /><circle cx="32" cy="14" r="2.5" fill="currentColor" />
      <circle cx="40" cy="20" r="2.5" fill="currentColor" />
    </svg>
  ),
};

function CircularWorkflow(): React.JSX.Element {
  const [active, setActive] = useState<number>(0);
  const cards = [
    { num: "01", label: "PUBLISH FORM", detail: "Deploy instantly with one click", Icon: WIcon.publish },
    { num: "02", label: "SUBMIT FORM", detail: "Users fill and submit seamlessly", Icon: WIcon.submit },
    { num: "03", label: "LIVE RESPONSES", detail: "Watch data flow in real-time", Icon: WIcon.responses },
    { num: "04", label: "ANALYTICS", detail: "Transform responses into insights", Icon: WIcon.analytics },
  ];

  useEffect(() => {
    const t = setInterval(() => setActive(a => (a + 1) % 4), 2800);
    return () => clearInterval(t);
  }, []);

  const getPos = (idx: number) => {
    const rel = ((idx - active) + 4) % 4;
    const angle = (90 - rel * 90) * (Math.PI / 180);
    const rx = 178, ry = 74;
    const x = rx * Math.cos(angle);
    const y = ry * Math.sin(angle);
    const depth = (y + ry) / (2 * ry);
    return {
      x,
      y,
      scale: 0.5 + depth * 0.56,
      opacity: 0.12 + depth * 0.88,
      blur: (1 - depth) * 4,
      zIndex: Math.round(depth * 10) + 1,
      isActive: rel === 0,
    };
  };

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 528, height: 600, margin: "auto" }}>
      <style dangerouslySetInnerHTML={{ __html: CIRCULAR_WORKFLOW_CSS }} />
      {/* Orbit ellipse */}
      <svg viewBox="-202 -96 404 192" style={{
        position: "absolute", left: "50%", top: "44%",
        transform: "translate(-50%, -50%)", width: "90%", overflow: "visible", opacity: .35,
      }}>
        <ellipse cx="0" cy="0" rx="178" ry="74" stroke="#fff" strokeWidth=".6"
          strokeDasharray="3 9" fill="none" />
        {[0, 1, 2, 3].map(i => {
          const angle = (90 - i * 90) * Math.PI / 180;
          return <circle key={i} cx={178 * Math.cos(angle)} cy={74 * Math.sin(angle)}
            r="2.5" fill={i === active ? "#fff" : "none"} stroke="#fff" strokeWidth="1" />;
        })}
      </svg>

      {/* Cards */}
      {cards.map((card, i) => {
        const p = getPos(i);
        const { Icon } = card;
        return (
          <motion.div key={i}
            animate={{ x: p.x, y: p.y, scale: p.scale, opacity: p.opacity, filter: `blur(${p.blur}px)` }}
            transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }}
            style={{
              position: "absolute", left: "50%", top: "44%",
              marginLeft: -96, marginTop: -132,
              zIndex: p.zIndex, width: 192, height: 264,
            }}
          >
            <div style={{
              border: "1px solid rgba(255, 255, 255, 0.08)",
              background: "rgba(10, 10, 12, 0.8)",
              backdropFilter: "blur(12px)",
              borderRadius: "24px",
              padding: "24px 18px",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              boxShadow: p.isActive 
                ? "0 12px 40px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.15)"
                : "0 8px 30px rgba(0, 0, 0, 0.5)",
              transition: "border-color 0.5s, box-shadow 0.5s",
            }}>
              <div>
                <div style={{ fontSize: 9, opacity: .3, letterSpacing: 2, marginBottom: 12, fontWeight: 600 }}>
                  {card.num} ── WORKFLOW
                </div>
                <div style={{ color: "#fff", width: 34, height: 34, marginBottom: 14, opacity: p.isActive ? 1 : 0.6 }}><Icon /></div>
                <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: 0.5, marginBottom: 6, color: "#fff" }}>{card.label}</div>
                <div style={{ fontSize: 11, opacity: .45, lineHeight: 1.6, fontWeight: 400, color: "#ccc" }}>{card.detail}</div>
              </div>
              {p.isActive ? (
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10 }}>
                  <LivePing size={6} color="#fff" />
                  <span style={{ fontSize: 8, opacity: .65, letterSpacing: 2, fontWeight: 750 }}>ACTIVE</span>
                </div>
              ) : (
                <div className="h-3" />
              )}
            </div>
          </motion.div>
        );
      })}

      {/* Dots */}
      <div style={{ position: "absolute", bottom: 0, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 8 }}>
        {cards.map((_, i) => (
          <motion.button key={i} onClick={() => setActive(i)}
            animate={{ opacity: i === active ? 1 : .22, scale: i === active ? 1 : .65 }}
            style={{ width: 6, height: 6, borderRadius: "50%", background: "#fff", border: "none", cursor: "pointer", padding: 0 }} />
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   HELPERS
========================================================= */

type MockupBarProps = {
  label: string;
  percentage: number;
  color: string;
};

function MockupBar({ label, percentage, color }: MockupBarProps): React.JSX.Element {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-[11px] font-medium text-white/40">
        <span>{label}</span>
        <span>{percentage}%</span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
        <motion.div
          initial={{ width: 0 }}
          whileInView={{ width: `${percentage}%` }}
          transition={{
            duration: 1.4,
            ease: "circOut",
          }}
          className="h-full"
          style={{
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

type StatBoxProps = {
  label: string;
  value: string;
};

function StatBox({ label, value }: StatBoxProps): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-4 backdrop-blur-xl">
      <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-white/20">
        {label}
      </div>

      <div className="text-lg font-bold tracking-tight">{value}</div>
    </div>
  );
}

type FeatureCardProps = {
  icon: string;
  title: string;
  body: string;
  accent: "amethyst" | "sapphire" | "emerald" | "ruby";
  large?: boolean;
  tall?: boolean;
};

function FeatureCard({ icon, title, body, accent, large, tall }: FeatureCardProps): React.JSX.Element {
  const accents = {
    amethyst: "bg-[#9F5FFE]/10 border-[#9F5FFE]/30 text-[#C4A3FF]",
    sapphire: "bg-[#3B82F6]/10 border-[#3B82F6]/30 text-[#93C5FD]",
    emerald: "bg-[#10B981]/10 border-[#10B981]/30 text-[#6EE7B7]",
    ruby: "bg-[#F43F5E]/10 border-[#F43F5E]/30 text-[#FDA4AF]",
  };

  return (
    <div
      className={`
        rounded-[32px]
        border
        border-white/10
        bg-[#111114]
        p-10
        transition-all
        hover:border-white/20
        ${large ? "md:col-span-2" : ""}
        ${tall ? "md:row-span-2 flex flex-col justify-center" : ""}
      `}
    >
      <div
        className={`mb-6 flex h-11 w-11 items-center justify-center rounded-2xl border text-xs ${accents[accent]}`}
      >
        {icon}
      </div>

      <h3 className="mb-3 text-xl font-bold tracking-tight">{title}</h3>

      <p className="text-sm leading-relaxed text-white/40">{body}</p>
    </div>
  );
}

/* =========================================================
   ANALYTICS SECTION — FORMCRAFT
   Same cinematic weight / hierarchy / motion preserved
========================================================= */

type AnalyticsCounts = {
  submissions: number;
  active: number;
  completion: number;
  completionTime: number;
};

const submissionData = [
  { day: "D1", submissions: 120 },
  { day: "D2", submissions: 180 },
  { day: "D3", submissions: 240 },
  { day: "D4", submissions: 210 },
  { day: "D5", submissions: 320 },
  { day: "D6", submissions: 280 },
  { day: "D7", submissions: 460 },
  { day: "D8", submissions: 350 },
  { day: "D9", submissions: 520 },
  { day: "D10", submissions: 410 },
  { day: "D11", submissions: 560 },
  { day: "D12", submissions: 430 },
  { day: "D13", submissions: 610 },
  { day: "D14", submissions: 480 },
  { day: "D15", submissions: 660 },
  { day: "D16", submissions: 510 },
  { day: "D17", submissions: 720 },
  { day: "D18", submissions: 560 },
  { day: "D19", submissions: 690 },
  { day: "D20", submissions: 540 },
  { day: "D21", submissions: 760 },
];

const completionData = [
  {
    name: "Lead Qualification",
    completion: 91,
  },
  {
    name: "Product Feedback",
    completion: 82,
  },
  {
    name: "Customer Intake",
    completion: 74,
  },
];

export function AnalyticsSection(): React.JSX.Element {
  const [analyticsCounts, setAnalyticsCounts] = useState<AnalyticsCounts>({
    submissions: 0,
    active: 0,
    completion: 0,
    completionTime: 0,
  });

  /* Animated KPI count-up */
  useEffect(() => {
    const targets = {
      submissions: 64291,
      active: 342,
      completion: 91,
      completionTime: 38,
    };

    const duration = 2000;
    const start = performance.now();
    let frameId: number;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);

      setAnalyticsCounts({
        submissions: Math.floor(targets.submissions * progress),
        active: Math.floor(targets.active * progress),
        completion: Math.floor(targets.completion * progress),
        completionTime: Math.floor(targets.completionTime * progress),
      });

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <section id="analytics" className="px-6 py-32">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[48px] border border-white/5 bg-[#111114] p-12 lg:p-20">
        {/* Glow */}
        <div className="absolute left-1/2 top-0 h-full w-full -translate-x-1/2 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.06)_0%,rgba(159,95,254,0.04)_30%,transparent_70%)]" />

        {/* Header */}
        <div className="relative z-10 mb-20 grid items-end gap-20 lg:grid-cols-2">
          <div>
            <div className="mb-4 text-[10px] font-black uppercase tracking-[0.4em] text-[#3B82F6]">
              Insights Engine
            </div>

            <h2 className="text-5xl font-light leading-tight tracking-tighter md:text-6xl">
              Conversion <br />
              <span className="font-serif italic text-white/40">Intelligence</span>
            </h2>
          </div>

          <p className="text-lg font-light leading-relaxed text-white/40">
            Every submission becomes measurable. Track completion performance, conversion friction,
            and form behavior through cinematic real-time insight.
          </p>
        </div>

        {/* KPI GRID */}
        <div className="relative z-10 mb-12 grid grid-cols-2 gap-6 md:grid-cols-4">
          <AnalyticCard
            label="Total Submissions"
            value={`${(analyticsCounts.submissions / 1000).toFixed(1)}k`}
            delta="+18%"
            color="text-[#9F5FFE]"
          />

          <AnalyticCard
            label="Active Forms"
            value={analyticsCounts.active.toString()}
            delta="+12"
            color="text-[#10B981]"
          />

          <AnalyticCard
            label="Completion Rate"
            value={`${analyticsCounts.completion}%`}
            delta="+6%"
            color="text-[#3B82F6]"
          />

          <AnalyticCard
            label="Avg Completion Time"
            value={`${analyticsCounts.completionTime}s`}
            delta="-8s"
            color="text-[#F43F5E]"
          />
        </div>

        <AnalyticsDashboard />
      </div>
    </section>
  );
}

/* =========================================================
   KPI CARD
========================================================= */

type AnalyticCardProps = {
  label: string;
  value: string;
  delta: string;
  color: string;
};

function AnalyticCard({ label, value, delta, color }: AnalyticCardProps): React.JSX.Element {
  return (
    <div className="rounded-3xl border border-white/5 bg-[#18181B] p-8 transition-colors hover:border-white/10">
      <div className="mb-4 text-[10px] font-bold uppercase tracking-widest text-white/30">
        {label}
      </div>

      <div className="mb-2 text-4xl font-light">{value}</div>

      <div className={`text-[10px] font-bold ${color}`}>{delta}</div>
    </div>
  );
}

export function AnalyticsDashboard(): React.JSX.Element {
  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 30,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{ once: true }}
      transition={{
        duration: 0.8,
        ease: "easeOut",
      }}
      className="relative z-10 rounded-3xl border border-white/5 bg-[#08080A] p-8"
    >
      <div className="mb-10 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-widest text-white/20">
          Live Form Analytics
        </span>

        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-2 w-2 rounded-full bg-white/5" />
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.9fr]">
        <motion.div
          initial={{
            opacity: 0,
            scale: 0.96,
          }}
          whileInView={{
            opacity: 1,
            scale: 1,
          }}
          viewport={{ once: true }}
          transition={{
            duration: 0.7,
            delay: 0.1,
          }}
          className="rounded-[28px] border border-white/10 bg-[#0B0B0E] p-6"
        >
          <div className="mb-8 flex items-start justify-between">
            <div>
              <div className="text-sm font-medium text-white/90">Submission Flow</div>
              <div className="mt-1 text-[11px] text-white/40">Real-time conversion volume</div>
            </div>

            <div className="rounded-full border border-[#10B981]/10 bg-white/[0.03] px-3 py-1 text-[10px] uppercase tracking-widest text-white/60">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#10B981] animate-pulse" />
              Live
            </div>
          </div>

          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={submissionData}>
                <defs>
                  <linearGradient id="formcraftArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9F5FFE" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={false} />

                <XAxis
                  dataKey="day"
                  tick={{
                    fill: "rgba(255,255,255,0.35)",
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={{
                    background: "#111114",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 16,
                    color: "white",
                  }}
                />

                <Area
                  type="natural"
                  dataKey="submissions"
                  stroke="#9F5FFE"
                  strokeWidth={2}
                  fill="url(#formcraftArea)"
                  animationDuration={1800}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <div className="space-y-6">
          <motion.div
            initial={{
              opacity: 0,
              y: 24,
            }}
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{ once: true }}
            transition={{
              duration: 0.7,
              delay: 0.15,
            }}
            className="rounded-[28px] border border-white/10 bg-[#0B0B0E] p-6"
          >
            <div className="mb-6">
              <div className="text-sm font-medium text-white/90">Completion Performance</div>
              <div className="mt-1 text-[11px] text-white/40">Form conversion efficiency</div>
            </div>

            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={completionData}>
                  <XAxis
                    dataKey="name"
                    tick={{
                      fill: "rgba(255,255,255,0.28)",
                      fontSize: 10,
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#111114",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 16,
                    }}
                  />

                  <Bar
                    dataKey="completion"
                    fill="#3B82F6"
                    radius={[8, 8, 0, 0]}
                    animationDuration={1200}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          <motion.div
            animate={{
              y: [0, -5, 0],
            }}
            transition={{
              repeat: Infinity,
              duration: 4,
              ease: "easeInOut",
            }}
            className="rounded-[28px] border border-white/10 bg-[#0B0B0E] p-6"
          >
            <div className="text-[10px] font-bold uppercase tracking-widest text-white/25">
              Live Conversion
            </div>

            <div className="mt-4 text-4xl font-light">91%</div>

            <div className="mt-2 text-[11px] text-[#10B981]">+6% this week</div>

            <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/5">
              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: "91%",
                }}
                transition={{
                  duration: 1.4,
                  ease: "easeOut",
                }}
                className="h-full bg-gradient-to-r from-[#10B981] to-[#3B82F6]"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

/* =========================================================
   PROCESS TIMELINE — FORMCRAFT
   Same sticky progression / animated line / pacing preserved
========================================================= */

type TimelineItem = {
  title: string;
  heading: string;
  body: string;
};

export function ProcessTimeline(): React.JSX.Element {
  const items: TimelineItem[] = [
    {
      title: "01",
      heading: "Create",
      body: "Describe your form with natural language and let AI generate structure, fields, and conversion-ready layouts instantly.",
    },
    {
      title: "02",
      heading: "Publish",
      body: "Share instantly across links, embeds, and campaigns with premium experiences optimized for frictionless completion.",
    },
    {
      title: "03",
      heading: "Analyze",
      body: "Watch conversion insights, completion behavior, and submission performance update live inside your dashboard.",
    },
  ];

  return (
    <TimelineSection
      title="Three steps to conversion"
      subtitle="A compact flow from creation to intelligence."
      items={items}
    />
  );
}

/* =========================================================
   CORE TIMELINE
========================================================= */

type TimelineSectionProps = {
  title: string;
  subtitle: string;
  items: TimelineItem[];
};

function TimelineSection({ title, subtitle, items }: TimelineSectionProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const contentRef = useRef<HTMLDivElement | null>(null);

  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (contentRef.current) {
      const rect = contentRef.current.getBoundingClientRect();

      setHeight(rect.height);
    }
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 10%", "end 60%"],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);

  const opacityTransform = useTransform(scrollYProgress, [0, 0.1], [0, 1]);

  return (
    <section className="px-6 py-32">
      <div ref={containerRef} className="relative mx-auto max-w-7xl">
        {/* Glow */}
        <div className="absolute -top-32 left-1/2 h-full w-full -translate-x-1/2 bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.05)_0%,rgba(159,95,254,0.03)_30%,transparent_70%)]" />

        {/* Header */}
        <div className="mb-16 max-w-2xl">
          <div className="mb-6 text-[10px] font-bold uppercase tracking-[0.4em] text-[#10B981]">
            Process
          </div>

          <h2 className="text-5xl font-light tracking-tighter md:text-6xl">
            Three steps <br />
            <span className="font-serif italic text-white/40">to conversion</span>
          </h2>

          <p className="mt-6 max-w-md text-sm text-white/40">{subtitle}</p>
        </div>

        {/* Timeline Content */}
        <div ref={contentRef} className="relative">
          {items.map((item) => (
            <div key={item.title} className="flex justify-start pt-10 md:gap-6 md:pt-24">
              {/* Sticky Number */}
              <div className="sticky top-40 z-40 flex max-w-xs flex-col self-start md:w-full md:max-w-sm md:flex-row md:items-center">
                <div className="absolute left-16 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black">
                  <div className="h-3 w-3 rounded-full bg-[#10B981]/40" />
                </div>

                <h3 className="hidden pl-28 text-6xl font-bold text-white/60 md:block">
                  {item.title}
                </h3>
              </div>

              {/* Card */}
              <div className="relative w-full pl-20 pr-4 md:pl-2">
                <h3 className="mb-4 block text-2xl font-bold text-white/60 md:hidden">
                  {item.title}
                </h3>

                <div className="rounded-3xl border border-white/10 bg-[#111114] p-8 backdrop-blur-xl">
                  <h4 className="text-xl font-bold tracking-tight">{item.heading}</h4>

                  <p className="mt-4 text-sm leading-relaxed text-white/40">{item.body}</p>
                </div>
              </div>
            </div>
          ))}

          {/* Animated Vertical Line */}
          <div
            style={{
              height: `${height}px`,
            }}
            className="absolute left-[83px] top-0 w-[2px] overflow-hidden bg-gradient-to-b from-transparent via-[#10B981]/20 to-transparent"
          >
            <motion.div
              style={{
                height: heightTransform,
                opacity: opacityTransform,
              }}
              className="absolute inset-x-0 top-0 w-[2px] rounded-full bg-gradient-to-t from-[#10B981] via-[#6EE7B7] to-transparent"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

const NAMES = ["CHAICODE","HITESH CHAUDHARY","PIYUSH GARG","ANIRUDH","AKASH KADLAG","NIKHIL RATHOR"];

export function TestimonialsSection(): React.JSX.Element {
  const doubled = [...NAMES, ...NAMES, ...NAMES, ...NAMES];
  return (
    <section style={{ padding:"80px 0", borderTop:"1px solid rgba(255,255,255,.06)", borderBottom:"1px solid rgba(255,255,255,.06)", overflow:"hidden", background: "#000" }}>
      <div className="M" style={{ textAlign:"center", fontSize:9, letterSpacing:4, opacity:.22, marginBottom:36, fontFamily: "'Space Mono', monospace" }}>
        TRUSTED BY BUILDERS
      </div>
      <div style={{ overflow:"hidden", maskImage:"linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)" }}>
        <div className="animate-marquee" style={{ display:"flex", width:"max-content" }}>
          {doubled.map((n,i) => (
            <div key={i} className="D" style={{
              padding:"0 52px", fontSize:22, opacity:.22, whiteSpace:"nowrap",
              borderRight:"1px solid rgba(255,255,255,.07)", letterSpacing:2,
              transition:"opacity .2s", cursor:"default",
              fontFamily: "'Bebas Neue', sans-serif"
            }}
              onMouseEnter={e=>e.currentTarget.style.opacity=".7"}
              onMouseLeave={e=>e.currentTarget.style.opacity=".22"}
            >{n}</div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   CTA SECTION — FORMCRAFT
   Same dramatic scale / spacing / cinematic composition preserved
========================================================= */

export function CTASection(): React.JSX.Element {
  return (
    <section className="px-6 py-40 text-center">
      <div className="relative mx-auto max-w-6xl overflow-hidden">
        {/* Cinematic Glow */}
        <div className="absolute -top-40 left-1/2 h-full w-full -translate-x-1/2 bg-[radial-gradient(circle_at_top,rgba(159,95,254,0.05)_0%,rgba(59,130,246,0.03)_30%,transparent_70%)]" />

        {/* Content */}
        <motion.div
          initial={{
            opacity: 0,
            y: 30,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          viewport={{ once: true }}
          transition={{
            duration: 0.8,
            ease: "easeOut",
          }}
          className="relative z-10"
        >
          <h2 className="mb-12 text-7xl font-light leading-none tracking-tighter md:text-9xl">
            Turn Forms <br />
            <span className="font-serif italic text-white/40">Into Conversion</span>
          </h2>

          <div className="mt-6 flex justify-center">
            <Link href="/signup">
              <Button className="h-12 rounded-full border border-white/10 bg-[#FFFFFF] px-10 text-sm font-bold text-black shadow-2xl transition-transform hover:scale-[1.04] hover:bg-[#E5E5E5]">
                Start Building Free
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* =========================================================
   FOOTER — FORMCRAFT
   Same architecture / giant wordmark / premium black finish preserved
========================================================= */

const footerLinks = {
  Product: [
    { label: "Features", href: "#" },
    { label: "Templates", href: "#" },
    { label: "Analytics", href: "#" },
    { label: "Pricing", href: "#" },
  ],

  Resources: [
    { label: "Docs", href: "#" },
    { label: "Blog", href: "#" },
    { label: "Guides", href: "#" },
  ],

  Company: [
    { label: "About", href: "#" },
    { label: "Careers", href: "#" },
    { label: "Contact", href: "#" },
  ],

  Legal: [
    { label: "Privacy", href: "#" },
    { label: "Terms", href: "#" },
    { label: "Cookies", href: "#" },
  ],
};

/* =========================================================
   FOOTER EXPORT
========================================================= */

export function FormCraftFooter(): React.JSX.Element {
  return (
    <footer
      className="relative w-full overflow-hidden bg-black"
      style={{
        fontFamily: "'DM Sans','Sora','Manrope',sans-serif",
      }}
    >
      {/* Top Border */}
      <div className="h-px w-full bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.1)_20%,rgba(255,255,255,0.1)_80%,transparent_100%)]" />

      {/* Content */}
      <div className="footer-inner relative z-[2] mx-auto flex max-w-[1280px] flex-col justify-between gap-10 px-8 pb-12 pt-20 lg:flex-row lg:items-start">
        {/* Brand */}
        <div className="flex max-w-[320px] min-w-[220px] flex-col gap-4">
          <div className="flex items-center gap-3">
            <LogoIcon />

            <span className="text-[1.05rem] font-semibold tracking-[-0.01em] text-white/90">
              FormCraft
            </span>
          </div>

          <p className="m-0 text-[0.8rem] leading-6 tracking-[0.01em] text-white/30">
            © 2026 FormCraft. Intelligent forms, cinematic analytics, and conversion-first
            experiences.
          </p>
        </div>

        {/* Columns */}
        <div className="footer-cols flex flex-row flex-wrap justify-start gap-10 lg:justify-end lg:gap-20">
          {Object.entries(footerLinks).map(([section, links]) => (
            <div key={section} className="flex min-w-[110px] flex-col">
              <span className="mb-3 text-[0.88rem] font-semibold text-white/75">{section}</span>

              <div className="flex flex-col">
                {links.map((link) => (
                  <FooterLink key={link.label} label={link.label} href={link.href} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Giant Wordmark */}
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-[-0.9em] left-1/2 z-[1] -translate-x-1/2 select-none whitespace-nowrap leading-none"
      >
        <span
          style={{
            fontSize: "clamp(80px,16vw,220px)",
            fontWeight: 800,
            letterSpacing: "-0.04em",
            lineHeight: 0.88,
            background: "linear-gradient(to top, rgba(148,148,148,0.22) 40%, rgba(0,0,0,0) 100%)",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
          className="block"
        >
          FORMCRAFT
        </span>
      </div>

      {/* Spacer */}
      <div className="relative z-0 h-28" />
    </footer>
  );
}

/* =========================================================
   LOGO
   Same scale + premium feel preserved
========================================================= */

function LogoIcon(): React.JSX.Element {
  return (
    <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[10px] border border-[#9F5FFE]/15 bg-white">
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path
          d="M3 10 Q5 4 10 4 Q15 4 17 10 Q15 16 10 16 Q5 16 3 10Z"
          stroke="#111"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
        />

        <circle cx="10" cy="10" r="2" fill="#111" />
      </svg>
    </div>
  );
}

/* =========================================================
   FOOTER LINK
========================================================= */

type FooterLinkProps = {
  label: string;
  href: string;
};

function FooterLink({ label, href }: FooterLinkProps): React.JSX.Element {
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={href}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="cursor-pointer py-[0.7rem] text-[0.9rem] leading-none transition-colors"
      style={{
        color: hovered ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.38)",
      }}
    >
      {label}
    </Link>
  );
}
