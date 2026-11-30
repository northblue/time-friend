"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ThemeId } from "@/lib/theme";
import { useTranslations } from "./language-provider";

const themes: { id: ThemeId; label: string; description: string; swatches: string[] }[] = [
  { id: "earthy", label: "Earthy", description: "Quiet forest greens and natural stone.", swatches: ["#dad7cd", "#a3b18a", "#588157", "#3a5a40", "#344e41"] },
  { id: "ocean", label: "Ocean", description: "Clear coastal blues with a coral signal.", swatches: ["#e63946", "#f1faee", "#a8dadc", "#457b9d", "#1d3557"] },
  { id: "summer", label: "Summer", description: "Sky blue, sunshine yellow and warm orange.", swatches: ["#8ecae6", "#219ebc", "#023047", "#ffb703", "#fb8500"] },
  { id: "dusk", label: "Dusk", description: "Soft lavender neutrals and deep indigo.", swatches: ["#22223b", "#4a4e69", "#9a8c98", "#c9ada7", "#f2e9e4"] },
  { id: "energy", label: "Energy", description: "Watermelon, gold and fresh aqua.", swatches: ["#ef476f", "#ffd166", "#06d6a0", "#118ab2", "#073b4c"] },
];

export function ThemePicker({ theme }: { theme: ThemeId }) {
  const t = useTranslations();
  const router = useRouter();
  const [selected, setSelected] = useState(theme);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    document.documentElement.dataset.theme = selected;
  }, [selected]);

  async function choose(next: ThemeId) {
    if (next === selected || saving) return;
    const previous = selected;
    setSelected(next);
    setError(false);
    setSaving(true);
    try {
      const response = await fetch("/api/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: next }),
      });
      if (!response.ok) throw new Error("Unable to save theme");
      startTransition(() => router.refresh());
    } catch {
      setSelected(previous);
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return <div className="theme-picker" aria-busy={saving || pending}>
    <div className="theme-options" role="group" aria-label={t("Color theme")}>
      {themes.map(option => <button
        key={option.id}
        type="button"
        className="theme-option"
        aria-pressed={selected === option.id}
        disabled={saving || pending}
        onClick={() => choose(option.id)}
      >
        <span className="theme-swatches" aria-hidden="true">
          {option.swatches.map(color => <i key={color} style={{ backgroundColor: color }}/>) }
        </span>
        <span><strong>{t(option.label)}</strong><small>{t(option.description)}</small></span>
        <span className="theme-choice" aria-hidden="true">{selected === option.id ? "✓" : ""}</span>
      </button>)}
    </div>
    {error && <p className="theme-error" role="alert">{t("Couldn’t save theme. Please try again.")}</p>}
  </div>;
}
