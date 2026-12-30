import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

export type TextScale = "normal" | "lg" | "xl";

interface AccessibilityState {
  textScale: TextScale;
  highContrast: boolean;
  reducedMotion: boolean;
  setTextScale: (scale: TextScale) => void;
  setHighContrast: (enabled: boolean) => void;
  setReducedMotion: (enabled: boolean) => void;
  resetDefaults: () => void;
  announce: (message: string) => void;
}

const STORAGE_KEY = "parkwise_a11y_prefs_v1";
const AccessibilityContext = createContext<AccessibilityState | undefined>(undefined);

function loadStoredPrefs(): { textScale: TextScale; highContrast: boolean; reducedMotion: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { textScale: "normal", highContrast: false, reducedMotion: false };
    }
    const parsed = JSON.parse(raw) as Partial<{
      textScale: TextScale;
      highContrast: boolean;
      reducedMotion: boolean;
    }>;
    return {
      textScale:
        parsed.textScale === "lg" || parsed.textScale === "xl" ? parsed.textScale : "normal",
      highContrast: Boolean(parsed.highContrast),
      reducedMotion: Boolean(parsed.reducedMotion),
    };
  } catch {
    return { textScale: "normal", highContrast: false, reducedMotion: false };
  }
}

export const AccessibilityProvider = ({ children }: { children: ReactNode }) => {
  const [prefs, setPrefs] = useState(loadStoredPrefs);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.textScale === "normal") {
      root.removeAttribute("data-text-scale");
    } else {
      root.setAttribute("data-text-scale", prefs.textScale);
    }
    root.setAttribute("data-contrast", prefs.highContrast ? "high" : "standard");
    root.setAttribute("data-reduced-motion", prefs.reducedMotion ? "true" : "false");

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  const setTextScale = useCallback((textScale: TextScale) => {
    setPrefs((prev) => ({ ...prev, textScale }));
  }, []);

  const setHighContrast = useCallback((highContrast: boolean) => {
    setPrefs((prev) => ({ ...prev, highContrast }));
  }, []);

  const setReducedMotion = useCallback((reducedMotion: boolean) => {
    setPrefs((prev) => ({ ...prev, reducedMotion }));
  }, []);

  const resetDefaults = useCallback(() => {
    setPrefs({ textScale: "normal", highContrast: false, reducedMotion: false });
  }, []);

  const announce = useCallback((message: string) => {
    setAnnouncement("");
    window.setTimeout(() => setAnnouncement(message), 40);
  }, []);

  return (
    <AccessibilityContext.Provider
      value={{
        ...prefs,
        setTextScale,
        setHighContrast,
        setReducedMotion,
        resetDefaults,
        announce,
      }}
    >
      <a
        href="#main-content"
        className="fixed top-3 left-3 z-[100] px-4 py-2 rounded-md bg-primary text-primary-foreground font-semibold -translate-y-24 focus:translate-y-0 transition-transform"
      >
        Skip to main content
      </a>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
      {children}
    </AccessibilityContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useAccessibility(): AccessibilityState {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error("useAccessibility must be used inside AccessibilityProvider");
  }
  return ctx;
}
