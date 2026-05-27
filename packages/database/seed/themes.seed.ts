import { db, eq } from "../index";
import { formThemes } from "../schema";

export type SeedTheme = {
  id: string;
  slug: string | null;
};

const THEMES = [
  {
    name: "Neon Cyberpunk",
    slug: "cyberpunk",
    category: "games",
    description: "Glowing terminal console with cyan and magenta accents",
    themeConfig: {
      colors: {
        primary: "#FF007F",
        background: "#050505",
        text: "#FFFFFF",
        card: "#0F0F12",
        border: "#1F1F2E",
        primaryForeground: "#FFFFFF",
        cardForeground: "#00F0FF",
      },
      typography: { fontFamily: "JetBrains Mono", headingWeight: 600 },
      button: { radius: "4px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Studio Ghibli",
    slug: "studio-ghibli",
    category: "anime",
    description: "Warm, soft, storybook colors",
    themeConfig: {
      colors: {
        primary: "#5a7a52",
        background: "#f0ead6",
        text: "#3b2e1e",
        card: "#faf6eb",
        border: "#d1c7ac",
      },
      typography: { fontFamily: "Nunito", headingWeight: 600 },
      button: { radius: "12px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Windows XP",
    slug: "windows-xp",
    category: "os",
    description: "Classic XP blues",
    themeConfig: {
      colors: {
        primary: "#00478f",
        background: "#3a6ea5",
        text: "#ffffff",
        card: "#ffffff",
        border: "#00478f",
      },
      typography: { fontFamily: "Trebuchet MS", headingWeight: 600 },
      button: { radius: "0px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Retrowave Sunset",
    slug: "retrowave-sunset",
    category: "retro",
    description: "Frosted glass elements over vibrant peach and violet gradients",
    themeConfig: {
      colors: {
        primary: "#FF6B8B",
        background: "#2E1E5B",
        text: "#FFFFFF",
        card: "rgba(255, 255, 255, 0.12)",
        border: "rgba(255, 255, 255, 0.20)",
        primaryForeground: "#FFFFFF",
        cardForeground: "#FFFFFF",
      },
      typography: { fontFamily: "Outfit", headingWeight: 600 },
      button: { radius: "24px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Terminal Hacker",
    slug: "terminal-hacker",
    category: "hacker",
    description: "Monospace matrix retro console",
    themeConfig: {
      colors: {
        primary: "#39ff14",
        background: "#000000",
        text: "#39ff14",
        card: "#050505",
        border: "#39ff14",
      },
      typography: { fontFamily: "Courier New", headingWeight: 600 },
      button: { radius: "0px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Cozy Forest",
    slug: "cozy-forest",
    category: "nature",
    description: "Warm sage and slate forest vibes",
    themeConfig: {
      colors: {
        primary: "#8fbc8f",
        background: "#2f4f4f",
        text: "#f5f5dc",
        card: "#365c5c",
        border: "#8fbc8f",
      },
      typography: { fontFamily: "Nunito", headingWeight: 600 },
      button: { radius: "16px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Obsidian Studio",
    slug: "minimal-dark",
    category: "minimal",
    description: "Sleek obsidian slate with high-performance highlights",
    themeConfig: {
      colors: {
        primary: "#FFFFFF",
        background: "#09090B",
        text: "#ECFDF5",
        card: "#121214",
        border: "rgba(255,255,255,0.08)",
        primaryForeground: "#09090B",
        cardForeground: "#ECFDF5",
      },
      typography: { fontFamily: "Outfit", headingWeight: 600 },
      button: { radius: "8px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Pastel Dreams",
    slug: "pastel-dreams",
    category: "pastel",
    description: "Soft dreamy purple and lavender pastel",
    themeConfig: {
      colors: {
        primary: "#a78bfa",
        background: "#faf5ff",
        text: "#581c87",
        card: "#ffffff",
        border: "#e9d5ff",
      },
      typography: { fontFamily: "Outfit", headingWeight: 600 },
      button: { radius: "12px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Zen Oasis",
    slug: "desert-atlas",
    category: "nature",
    description: "Calm organic sage and warm oatmeal tones",
    themeConfig: {
      colors: {
        primary: "#2D4B3E",
        background: "#F4F1EA",
        text: "#2B2927",
        card: "#FAF8F5",
        border: "#E5DFD3",
        primaryForeground: "#FAF8F5",
        cardForeground: "#2B2927",
      },
      typography: { fontFamily: "Lora", headingWeight: 500 },
      button: { radius: "16px" },
      layout: { maxWidth: "760px" },
    },
    isPublic: true,
  },
  {
    name: "Nordic Editorial",
    slug: "arctic-midnight",
    category: "minimal",
    description: "Tactile unbleached paper textures with editorial serif layout",
    themeConfig: {
      colors: {
        primary: "#1C1917",
        background: "#F7F6F3",
        text: "#1C1917",
        card: "#FFFFFF",
        border: "#D6D3D1",
        primaryForeground: "#FFFFFF",
        cardForeground: "#1C1917",
      },
      typography: { fontFamily: "Cormorant Garamond", headingWeight: 500 },
      button: { radius: "0px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
  {
    name: "Citrus Pop",
    slug: "citrus-pop",
    category: "bright",
    description: "High-energy citrus with punchy contrast",
    themeConfig: {
      colors: {
        primary: "#ff8a00",
        background: "#fff3e0",
        text: "#4e342e",
        card: "#ffffff",
        border: "#ffe0b2",
      },
      typography: { fontFamily: "Space Grotesk", headingWeight: 600 },
      button: { radius: "14px" },
      layout: { maxWidth: "720px" },
    },
    isPublic: true,
  },
];

export async function seedThemes(): Promise<Record<string, SeedTheme>> {
  const result: Record<string, SeedTheme> = {};

  for (const theme of THEMES) {
    const [existing] = await db.select().from(formThemes).where(eq(formThemes.slug, theme.slug));
    if (existing) {
      await db
        .update(formThemes)
        .set({
          name: theme.name,
          category: theme.category,
          description: theme.description,
          themeConfig: theme.themeConfig,
          isPublic: theme.isPublic,
        })
        .where(eq(formThemes.slug, theme.slug));
      result[theme.slug] = { id: existing.id, slug: existing.slug };
      continue;
    }

    const [created] = await db
      .insert(formThemes)
      .values({
        name: theme.name,
        slug: theme.slug,
        category: theme.category,
        description: theme.description,
        themeConfig: theme.themeConfig,
        isPublic: theme.isPublic,
      })
      .returning();

    if (!created) {
      throw new Error(`Failed to create theme ${theme.slug}`);
    }

    result[theme.slug] = { id: created.id, slug: created.slug };
  }

  return result;
}
