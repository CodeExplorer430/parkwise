import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { UserRole } from "@/types/parking";
import { ArrowRight, CheckCircle2, Compass } from "lucide-react";

interface TourStep {
  title: string;
  body: string;
  tip: string;
  viewId?: string;
  viewLabel?: string;
}

const ROLE_TOURS: Record<UserRole, { roleLabel: string; steps: TourStep[] }> = {
  customer: {
    roleLabel: "Campus Driver Guide",
    steps: [
      {
        title: "Check Live Campus Bays & Hold for 30 Minutes",
        body: "Green bays are open right now. Click any available bay in your vehicle zone to place a 30-minute hold before arriving at BCP Millionaire's Village Main Gate.",
        tip: "Other drivers' plates and details stay private under RA 10173 — you only see your own active sessions and holds.",
        viewId: "slots",
        viewLabel: "Open Live Bays",
      },
      {
        title: "Register Your Vehicle & Digital BCP Pass",
        body: "Add your LTO plate or e-bike tag in My Vehicles & Pass. Open QR Pass to display your personal scannable Digital Campus Pass with your profile photo.",
        tip: "BCP Sticker & VIP discounts are verified and activated by the Campus Security Office.",
        viewId: "vehicles",
        viewLabel: "Open My Vehicles",
      },
      {
        title: "Live Currently Parked Card & Zoomed Exit QR",
        body: "Whenever your vehicle is parked on campus, a live status card appears at the top showing your bay, elapsed stay, and estimated ₱ fee. Tap Show Exit QR → Zoom QR (Mobile) for a bright, wake-locked scan at the exit booth.",
        tip: "Use Save QR PNG inside the zoomed QR view to keep a backup in your phone gallery.",
        viewId: "history",
        viewLabel: "Open My Receipts",
      },
      {
        title: "Profile Photo, Password & Mobile App",
        body: "Upload your Campus ID photo and manage your password anytime in My Profile. On mobile, tap the Install ParkWise banner to launch ParkWise full-screen from your home screen.",
        tip: "Replay this walkthrough anytime from the ? Help button in the top bar.",
        viewId: "profile",
        viewLabel: "Open My Profile",
      },
    ],
  },
  attendant: {
    roleLabel: "Main Gate Attendant Guide",
    steps: [
      {
        title: "Split-Pane Main Gate Desk",
        body: "Record Vehicle Entry (Time-In) on the left and settle Active Parked vehicles on the right. Auto-Assign strictly selects compatible bays and auto-claims any 30-minute reservation for that plate.",
        tip: "Watch for amber/red Security Watchlist banners when typing or scanning a plate.",
        viewId: "gate",
        viewLabel: "Open Gate Desk",
      },
      {
        title: "USB Scanner Wedge, Camera & Image QR Scan",
        body: "USB handheld barcode scanners work anywhere on the Gate Desk without clicking an input. Click Scan in the top bar to use a tablet/laptop camera or upload a QR photo.",
        tip: "Press Ctrl+K anytime to jump across modules or look up an active parked plate.",
        viewId: "gate",
        viewLabel: "Stay on Gate Desk",
      },
      {
        title: "Thermal POS Printing & Hardware Self-Test",
        body: "Every Entry Stub and Official Receipt prints cleanly inside an isolated 58mm, 80mm, or A4 frame with zero page bleed. Use Simulate to preview ESC/POS output or click Hardware in the top bar to test scanner, camera, speaker, and printer before shift.",
        tip: "Toggle POS sound chimes anytime inside the Accessibility menu.",
        viewId: "slots",
        viewLabel: "Open Live Bays",
      },
      {
        title: "Exit Settlement, Lost Stub (+₱50) & Offline Queue",
        body: "Select Cash, GCash, or Maya before clicking Time-Out & Receipt. Toggle Lost Entry Claim Stub (+₱50) if a driver misplaced their stub. If campus Wi-Fi drops, Time-In entries queue safely and sync automatically once online.",
        tip: "Launch Kiosk Display from the sidebar to mirror live bay counts on the guardhouse TV.",
        viewId: "history",
        viewLabel: "Open Receipt Log",
      },
    ],
  },
  admin: {
    roleLabel: "Campus Administrator Guide",
    steps: [
      {
        title: "Executive Analytics & Calendar-Day Cash Reconciliation",
        body: "Monitor Daily, Weekly, and Monthly Cash, GCash, and Maya drawers anchored to Asia/Manila (PHT) midnight. Print an 80mm Shift Closing Z-Reading or export CSV reports in one click.",
        tip: "Click Gate Poster (A4) in Reports & Cash to print official BCP Main Gate rate signage.",
        viewId: "analytics",
        viewLabel: "Open Reports & Cash",
      },
      {
        title: "Campus Security Watchlist & Audit Trail",
        body: "Flag repeat overstayers or blocked plates in Security Watchlist. Blocked plates halt attendant check-in unless an Admin explicitly authorizes an audited override. Every sensitive action is logged in the immutable Audit Trail.",
        tip: "Export Audit CSV from Reports & Cash for campus treasury or security reviews.",
        viewId: "watchlist",
        viewLabel: "Open Security Watchlist",
      },
      {
        title: "Tariffs, Allowed Vehicles & Bay Inventory",
        body: "Adjust base rates, hourly rates, daily caps, free drop-off grace windows, and sticker discounts in Types & Rates, or add new campus bays in Live Bays.",
        tip: "Changes immediately reflect on the public Landing Page, Gate Poster, and Gate Desk.",
        viewId: "types",
        viewLabel: "Open Types & Rates",
      },
      {
        title: "Users, Staff & BCP Sticker Verification",
        body: "Create Attendant/Admin accounts, issue Admin Password Resets in Users & Staff, and verify/activate BCP Sticker or VIP pass discounts in Vehicles & Passes.",
        tip: "Self-registered drivers start as Guest until staff verify their official BCP sticker.",
        viewId: "customers",
        viewLabel: "Open Users & Staff",
      },
      {
        title: "Guardhouse Kiosk TV & Hardware Readiness",
        body: "Launch the zero-login /kiosk occupancy board from the sidebar for guardhouse TVs, switch between Admin Console and Gate Portal anytime, and run Hardware diagnostics before peak campus hours.",
        tip: "Replay this walkthrough anytime from the ? Help button in the top bar.",
        viewId: "gate",
        viewLabel: "Open Gate Desk",
      },
    ],
  },
};

function getOnboardingStorageKey(userId: number, role: UserRole): string {
  return `parkwise_onboarding_v1_${userId}_${role}`;
}

interface OnboardingTourProps {
  userId: number;
  role: UserRole;
  fullName: string;
  forceOpen: boolean;
  onForceOpenChange: (open: boolean) => void;
  onNavigateView: (viewId: string) => void;
}

export const OnboardingTour = ({
  userId,
  role,
  fullName,
  forceOpen,
  onForceOpenChange,
  onNavigateView,
}: OnboardingTourProps) => {
  const [autoOpen, setAutoOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  const storageKey = getOnboardingStorageKey(userId, role);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(storageKey) !== "done") {
        setStepIdx(0);
        setAutoOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  useEffect(() => {
    if (forceOpen) {
      setStepIdx(0);
    }
  }, [forceOpen]);

  const open = forceOpen || autoOpen;
  const tour = ROLE_TOURS[role];
  const current = tour.steps[stepIdx] ?? tour.steps[0];
  const isLast = stepIdx >= tour.steps.length - 1;

  const finishTour = () => {
    try {
      window.localStorage.setItem(storageKey, "done");
    } catch {
      // Ignore storage errors
    }
    setAutoOpen(false);
    onForceOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? finishTour() : undefined)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <Badge variant="secondary" className="gap-1 text-xs">
              <Compass className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {tour.roleLabel}
            </Badge>
            <span className="font-data text-xs text-muted-foreground">
              Step {stepIdx + 1} of {tour.steps.length}
            </span>
          </div>
          <DialogTitle className="pt-1">
            {stepIdx === 0 ? `Welcome, ${fullName.split(" ")[0]} — ` : ""}
            {current.title}
          </DialogTitle>
          <DialogDescription>
            Bestlink College of the Philippines — Millionaire&apos;s Village Campus
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="flex gap-1.5" aria-hidden="true">
            {tour.steps.map((s, idx) => (
              <div
                key={s.title}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx <= stepIdx ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>

          <p className="text-sm text-foreground leading-relaxed">{current.body}</p>

          <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-foreground">
            <strong className="text-primary">Quick Tip:</strong> {current.tip}
          </div>

          {current.viewId && current.viewLabel && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => {
                onNavigateView(current.viewId!);
              }}
            >
              {current.viewLabel}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>

        <DialogFooter className="flex flex-row items-center justify-between gap-2 sm:justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={finishTour}>
            Skip Tour
          </Button>
          <div className="flex items-center gap-2">
            {stepIdx > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                Back
              </Button>
            )}
            {isLast ? (
              <Button type="button" size="sm" onClick={finishTour} className="gap-1.5">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Get Started
              </Button>
            ) : (
              <Button type="button" size="sm" onClick={() => setStepIdx((i) => i + 1)}>
                Next
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
