export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  config: Record<string, unknown>;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "classic",
    name: "Classic",
    description: "Clean neutral palette",
    config: {
      colors: {
        background: "oklch(1 0 0)",
        text: "oklch(0.145 0 0)",
        primary: "oklch(0.205 0 0)",
        card: "oklch(1 0 0)",
        border: "oklch(0.922 0 0)",
      },
    },
  },
  {
    id: "zen-oasis",
    name: "Zen Oasis",
    description: "Calm organic sage and warm oatmeal tones",
    config: {
      colors: {
        primary: "#2D4B3E",
        background: "#F4F1EA",
        text: "#2B2927",
        card: "#FAF8F5",
        border: "#E5DFD3",
        primaryForeground: "#FAF8F5",
        cardForeground: "#2B2927",
      },
      typography: {
        fontFamily: "Lora, Georgia, serif",
      },
      button: {
        radius: "16px",
      },
    },
  },
  {
    id: "obsidian-studio",
    name: "Obsidian Studio",
    description: "Sleek obsidian slate with high-performance highlights",
    config: {
      colors: {
        primary: "#FFFFFF",
        background: "#09090B",
        text: "#ECFDF5",
        card: "#121214",
        border: "rgba(255,255,255,0.08)",
        primaryForeground: "#09090B",
        cardForeground: "#ECFDF5",
      },
      typography: {
        fontFamily: '"Outfit", system-ui, sans-serif',
      },
      button: {
        radius: "8px",
      },
    },
  },
  {
    id: "retrowave-sunset",
    name: "Retrowave Sunset",
    description: "Frosted glass elements over vibrant gradients",
    config: {
      colors: {
        primary: "#FF6B8B",
        background: "#2E1E5B",
        text: "#FFFFFF",
        card: "rgba(255, 255, 255, 0.12)",
        border: "rgba(255, 255, 255, 0.20)",
        primaryForeground: "#FFFFFF",
        cardForeground: "#FFFFFF",
      },
      typography: {
        fontFamily: '"Outfit", system-ui, sans-serif',
      },
      button: {
        radius: "24px",
      },
    },
  },
  {
    id: "nordic-editorial",
    name: "Nordic Editorial",
    description: "Tactile unbleached paper textures with editorial serif layout",
    config: {
      colors: {
        primary: "#1C1917",
        background: "#F7F6F3",
        text: "#1C1917",
        card: "#FFFFFF",
        border: "#D6D3D1",
        primaryForeground: "#FFFFFF",
        cardForeground: "#1C1917",
      },
      typography: {
        fontFamily: '"Cormorant Garamond", Georgia, serif',
      },
      button: {
        radius: "0px",
      },
    },
  },
  {
    id: "neon-cyberpunk",
    name: "Neon Cyberpunk",
    description: "Glowing terminal console with cyan and magenta accents",
    config: {
      colors: {
        primary: "#FF007F",
        background: "#050505",
        text: "#FFFFFF",
        card: "#0F0F12",
        border: "#1F1F2E",
        primaryForeground: "#FFFFFF",
        cardForeground: "#00F0FF",
      },
      typography: {
        fontFamily: '"JetBrains Mono", monospace',
      },
      button: {
        radius: "4px",
      },
    },
  },
  {
    id: "indigo",
    name: "Indigo",
    description: "Bold purple highlights",
    config: {
      colors: {
        background: "oklch(0.98 0.01 260)",
        text: "oklch(0.2 0.02 260)",
        primary: "oklch(0.52 0.2 275)",
        card: "oklch(1 0 0)",
        border: "oklch(0.9 0.02 260)",
      },
      typography: {
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      },
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    description: "Warm coral accent",
    config: {
      colors: {
        background: "oklch(0.99 0.02 40)",
        text: "oklch(0.2 0.04 30)",
        primary: "oklch(0.67 0.19 30)",
        card: "oklch(1 0 0)",
        border: "oklch(0.92 0.03 30)",
      },
      typography: {
        fontFamily: '"Space Grotesk", system-ui, sans-serif',
      },
    },
  },
  {
    id: "forest",
    name: "Forest",
    description: "Calm green tones",
    config: {
      colors: {
        background: "oklch(0.98 0.02 140)",
        text: "oklch(0.2 0.04 140)",
        primary: "oklch(0.52 0.18 140)",
        card: "oklch(1 0 0)",
        border: "oklch(0.9 0.03 140)",
      },
      typography: {
        fontFamily: '"Manrope", system-ui, sans-serif',
      },
    },
  },
];
