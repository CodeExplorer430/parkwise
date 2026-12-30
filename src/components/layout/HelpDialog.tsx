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
import { BookOpen, Compass, Keyboard, Monitor } from "lucide-react";

interface HelpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: UserRole;
  onReplayTour: () => void;
}

export const HelpDialog = ({ open, onOpenChange, role, onReplayTour }: HelpDialogProps) => {
  const isStaff = role === "admin" || role === "attendant";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[88dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
            ParkWise Quick Reference &amp; Help
          </DialogTitle>
          <DialogDescription>
            Role-tailored shortcuts and campus guidance for{" "}
            <span className="capitalize font-medium text-foreground">{role}</span> workspace.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-foreground text-sm">
              <Keyboard className="h-4 w-4 text-primary" aria-hidden="true" />
              Keyboard &amp; Navigation Shortcuts
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Command Search / Jump</span>
                <Badge variant="outline" className="font-data">
                  Ctrl + K
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Toggle Sidebar Rail</span>
                <Badge variant="outline" className="font-data">
                  Ctrl + B
                </Badge>
              </div>
              {isStaff && (
                <div className="flex items-center justify-between gap-2 sm:col-span-2">
                  <span className="text-muted-foreground">USB Barcode / QR Wedge</span>
                  <Badge variant="outline" className="font-data">
                    Scan Anytime on Gate Desk
                  </Badge>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-semibold text-foreground text-sm">Your Role Capabilities</div>
            {role === "customer" && (
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>View live open campus bays and hold an available bay for 30 minutes.</li>
                <li>Register your own vehicles, upload a Campus ID photo, and display your Digital BCP Pass.</li>
                <li>Tap any QR code for high-contrast Mobile Zoom with Screen Wake Lock &amp; Save PNG.</li>
                <li>Track live stay duration/fees, view Official Receipts, and change your password in My Profile.</li>
              </ul>
            )}
            {role === "attendant" && (
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Process Time-In &amp; Time-Out with strict compatible-zone Auto-Assign and reservation auto-claim.</li>
                <li>Scan passes/stubs via USB wedge, camera, or QR image upload; check Security Watchlist alerts.</li>
                <li>Print isolated 58mm/80mm/A4 stubs &amp; receipts, test Virtual ESC/POS Simulator, and run Hardware checks.</li>
                <li>Settle Cash/GCash/Maya, toggle Lost Stub (+₱50), and auto-sync offline check-ins.</li>
              </ul>
            )}
            {role === "admin" && (
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Full Executive Analytics, Asia/Manila calendar-day Cash Reconciliation, 80mm Z-Reading &amp; A4 Gate Poster.</li>
                <li>Manage Security Plate Watchlist (including Admin overrides), Audit Trail CSV, Vehicle/Bay Types &amp; Tariffs.</li>
                <li>Create/edit Users &amp; Staff, reset passwords, verify BCP Sticker/VIP discounts, and operate Gate Desk.</li>
              </ul>
            )}
          </div>

          {isStaff && (
            <div className="rounded-lg border border-border p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-foreground">Guardhouse Live Kiosk TV</div>
                  <div className="text-muted-foreground">Zero-login 15s auto-refresh occupancy board</div>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => window.open("/kiosk", "_blank", "noopener,noreferrer")}
              >
                Open /kiosk
              </Button>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => {
              onOpenChange(false);
              onReplayTour();
            }}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Replay Role Walkthrough
          </Button>
          <Button type="button" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
