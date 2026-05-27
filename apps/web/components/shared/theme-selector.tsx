"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "~/lib/utils";
import { Card } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { THEME_PRESETS, type ThemePreset } from "./theme-presets";

interface ThemeSelectorProps {
  selectedId?: string | null;
  onSelect: (preset: ThemePreset) => void;
}

export default function ThemeSelector({ selectedId, onSelect }: ThemeSelectorProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const activeId = selectedId || "classic";

  const filteredPresets = THEME_PRESETS.filter((preset) => {
    const query = searchQuery.toLowerCase();
    return (
      preset.name.toLowerCase().includes(query) || preset.description.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Theme</p>
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search themes..."
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="pl-9 h-9 text-xs"
        />
      </div>

      <div className="grid gap-2 max-h-[300px] overflow-y-auto pr-1">
        {filteredPresets.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No themes found</p>
        ) : (
          filteredPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset)}
              className={cn(
                "text-left rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-primary/50",
                activeId === preset.id ? "ring-2 ring-primary" : "hover:opacity-90",
              )}
            >
              <Card className="rounded-lg p-3 border">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{preset.name}</p>
                    <p className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">
                      {preset.description}
                    </p>
                  </div>
                  <div
                    className="h-8 w-8 rounded-full border shadow-sm shrink-0"
                    style={{
                      background: (preset.config as any).colors?.primary ?? "hsl(var(--primary))",
                    }}
                  />
                </div>
              </Card>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
