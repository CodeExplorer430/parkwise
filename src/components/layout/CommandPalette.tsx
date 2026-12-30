import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { sessionsApi } from "@/lib/api";
import type { LucideIcon } from "lucide-react";
import { CarFront, QrCode } from "lucide-react";

export interface PaletteNavItem {
  id: string;
  label: string;
  group: string;
  icon: LucideIcon;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  navItems: PaletteNavItem[];
  isStaff: boolean;
  onSelectView: (viewId: string) => void;
  onSelectSessionLookup?: (query: string) => void;
  onOpenScanner?: () => void;
}

export const CommandPalette = ({
  open,
  onOpenChange,
  navItems,
  isStaff,
  onSelectView,
  onSelectSessionLookup,
  onOpenScanner,
}: CommandPaletteProps) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const { data: activeData } = useQuery({
    queryKey: ["sessions", "parked"],
    queryFn: () => sessionsApi.list({ status: "parked" }),
    enabled: open && isStaff,
  });

  const activeSessions = activeData?.sessions ?? [];

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder={
          isStaff
            ? "Jump to module, scan ticket, or search active plate..."
            : "Jump to Live Bays, Digital Pass, Receipts, or Profile..."
        }
      />
      <CommandList>
        <CommandEmpty>No matching module or active parked vehicle.</CommandEmpty>

        {isStaff && onOpenScanner && (
          <>
            <CommandGroup heading="Quick Actions">
              <CommandItem
                onSelect={() => {
                  onOpenChange(false);
                  onOpenScanner();
                }}
              >
                <QrCode className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
                <span>Open Camera QR / Barcode Scanner</span>
              </CommandItem>
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Workspace Views">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <CommandItem
                key={item.id}
                value={`${item.label} ${item.group}`}
                onSelect={() => {
                  onSelectView(item.id);
                  onOpenChange(false);
                }}
              >
                <Icon className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span>{item.label}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        {isStaff && activeSessions.length > 0 && onSelectSessionLookup && (
          <>
            <CommandSeparator />
            <CommandGroup heading={`Currently Parked (${activeSessions.length})`}>
              {activeSessions.slice(0, 8).map((s) => (
                <CommandItem
                  key={s.id}
                  value={`${s.plateNumber} ${s.referenceNumber} ${s.slotCode} ${s.driverName}`}
                  onSelect={() => {
                    onSelectSessionLookup(s.referenceNumber);
                    onOpenChange(false);
                  }}
                >
                  <CarFront className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="font-data font-semibold mr-2">{s.plateNumber}</span>
                  <span className="text-xs text-muted-foreground font-data mr-2">
                    Bay {s.slotCode}
                  </span>
                  <span className="text-xs text-muted-foreground truncate">
                    {s.referenceNumber}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
};
