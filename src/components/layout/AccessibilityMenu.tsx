import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAccessibility, type TextScale } from "@/lib/accessibility";
import { isSoundEnabled, playCheckIn, setSoundEnabled } from "@/lib/sound";
import { Accessibility, RotateCcw } from "lucide-react";

const TEXT_SCALES: Array<{ value: TextScale; label: string }> = [
  { value: "normal", label: "100%" },
  { value: "lg", label: "112%" },
  { value: "xl", label: "124%" },
];

export const AccessibilityMenu = () => {
  const {
    textScale,
    highContrast,
    reducedMotion,
    setTextScale,
    setHighContrast,
    setReducedMotion,
    resetDefaults,
    announce,
  } = useAccessibility();

  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const hasCustom = textScale !== "normal" || highContrast || reducedMotion || !soundOn;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Accessibility preferences"
          className="gap-1.5"
        >
          <Accessibility className="h-4 w-4" aria-hidden="true" />
          <span className="hidden lg:inline">Accessibility</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Accessibility</h2>
            <p className="text-xs text-muted-foreground">Saved for this browser</p>
          </div>
          {hasCustom && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                resetDefaults();
                setSoundOn(true);
                setSoundEnabled(true);
                announce("Accessibility preferences reset to standard defaults.");
              }}
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>

        <div className="space-y-2">
          <Label className="text-xs font-medium">Text Size</Label>
          <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Text size scale">
            {TEXT_SCALES.map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={textScale === opt.value ? "default" : "outline"}
                onClick={() => {
                  setTextScale(opt.value);
                  announce(`Text size set to ${opt.label}.`);
                }}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <Label htmlFor="a11y-contrast" className="text-sm font-medium">
              High Contrast
            </Label>
            <p className="text-xs text-muted-foreground">Sharper daylight legibility</p>
          </div>
          <Switch
            id="a11y-contrast"
            checked={highContrast}
            onCheckedChange={(checked) => {
              setHighContrast(checked);
              announce(checked ? "High contrast mode enabled." : "High contrast mode disabled.");
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <Label htmlFor="a11y-motion" className="text-sm font-medium">
              Reduce Motion
            </Label>
            <p className="text-xs text-muted-foreground">Minimize UI transitions</p>
          </div>
          <Switch
            id="a11y-motion"
            checked={reducedMotion}
            onCheckedChange={(checked) => {
              setReducedMotion(checked);
              announce(checked ? "Reduced motion enabled." : "Reduced motion disabled.");
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div>
            <Label htmlFor="a11y-sound" className="text-sm font-medium">
              POS Sound Effects
            </Label>
            <p className="text-xs text-muted-foreground">Scan beep &amp; gate chimes</p>
          </div>
          <Switch
            id="a11y-sound"
            checked={soundOn}
            onCheckedChange={(checked) => {
              setSoundOn(checked);
              setSoundEnabled(checked);
              if (checked) playCheckIn();
              announce(checked ? "POS sound effects enabled." : "POS sound effects muted.");
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
};
