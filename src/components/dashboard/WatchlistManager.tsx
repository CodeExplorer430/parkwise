import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ApiError, watchlistApi } from "@/lib/api";
import { playAlert, playCheckIn } from "@/lib/sound";
import type { WatchlistEntry, WatchlistSeverity } from "@/types/parking";
import { Loader2, ShieldAlert, Trash2 } from "lucide-react";

const SEVERITY_BADGE: Record<WatchlistSeverity, "destructive" | "secondary" | "outline"> = {
  blocked: "destructive",
  warning: "secondary",
  notice: "outline",
};

export const WatchlistManager = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [plateNumber, setPlateNumber] = useState("");
  const [severity, setSeverity] = useState<WatchlistSeverity>("warning");
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["watchlist"],
    queryFn: () => watchlistApi.list(),
  });

  const entries = data?.entries ?? [];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await watchlistApi.create({
        plateNumber: plateNumber.trim().toUpperCase(),
        severity,
        reason: reason.trim(),
      });
      await queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      setPlateNumber("");
      setReason("");
      playCheckIn();
      toast({ title: "Plate flagged", description: "Added to campus security watchlist." });
    } catch (err) {
      playAlert();
      toast({
        title: "Could not add plate",
        description: err instanceof ApiError ? err.message : "Watchlist update failed.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (entry: WatchlistEntry) => {
    try {
      await watchlistApi.update({ id: entry.id, active: !entry.active });
      await queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      toast({
        title: entry.active ? "Alert cleared" : "Alert re-activated",
        description: `${entry.plateNumber} updated.`,
      });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof ApiError ? err.message : "Could not update entry.",
        variant: "destructive",
      });
    }
  };

  const removeEntry = async (entry: WatchlistEntry) => {
    try {
      await watchlistApi.remove(entry.id);
      await queryClient.invalidateQueries({ queryKey: ["watchlist"] });
      toast({ title: "Entry deleted", description: `${entry.plateNumber} removed from watchlist.` });
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof ApiError ? err.message : "Could not remove entry.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-destructive" aria-hidden="true" />
          Campus Security Plate Watchlist
        </CardTitle>
        <CardDescription>
          Flag repeat overstayers, unpaid runners, or suspended plates. Blocked plates halt Gate
          Time-In unless overridden by an Administrator.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-lg border border-border bg-muted/30 items-end"
        >
          <div className="md:col-span-3 space-y-1">
            <Label htmlFor="wl-plate" className="text-xs">
              Plate Number
            </Label>
            <Input
              id="wl-plate"
              required
              placeholder="e.g. NCB-8812"
              className="font-data uppercase"
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
            />
          </div>
          <div className="md:col-span-2 space-y-1">
            <Label htmlFor="wl-sev" className="text-xs">
              Severity
            </Label>
            <Select value={severity} onValueChange={(v) => setSeverity(v as WatchlistSeverity)}>
              <SelectTrigger id="wl-sev">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="notice">Notice</SelectItem>
                <SelectItem value="warning">Warning</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-5 space-y-1">
            <Label htmlFor="wl-reason" className="text-xs">
              Security Note / Instruction
            </Label>
            <Input
              id="wl-reason"
              required
              placeholder="e.g. Unpaid prior balance — escort to Security Office"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit" className="w-full" disabled={isSaving || !plateNumber.trim()}>
              {isSaving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />}
              Flag Plate
            </Button>
          </div>
        </form>

        {isLoading ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Loading watchlist...</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center border border-dashed rounded-lg">
            No plates are currently flagged on the BCP security watchlist.
          </p>
        ) : (
          <div className="rounded-lg border border-border overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                  <th className="py-2.5 px-3">Plate</th>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Reason</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {entries.map((entry) => (
                  <tr key={entry.id} className={!entry.active ? "opacity-60" : ""}>
                    <td className="py-2.5 px-3 font-data font-bold text-foreground">
                      {entry.plateNumber}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge variant={SEVERITY_BADGE[entry.severity]} className="capitalize">
                        {entry.severity}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-foreground">{entry.reason}</td>
                    <td className="py-2.5 px-3">
                      <Badge variant={entry.active ? "default" : "outline"} className="text-[11px]">
                        {entry.active ? "Active" : "Cleared"}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs"
                          onClick={() => void toggleActive(entry)}
                        >
                          {entry.active ? "Clear" : "Re-Flag"}
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-destructive"
                          aria-label={`Remove ${entry.plateNumber}`}
                          onClick={() => void removeEntry(entry)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
