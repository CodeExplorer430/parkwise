import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ApiError, settingsApi } from "@/lib/api";
import { Loader2, Save, Settings2 } from "lucide-react";

export const CampusSettingsCard = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data } = useQuery({ queryKey: ["settings"], queryFn: () => settingsApi.get() });

  const [campusName, setCampusName] = useState("");
  const [campusAddress, setCampusAddress] = useState("");
  const [defaultHoldMinutes, setDefaultHoldMinutes] = useState("30");
  const [lostTicketFee, setLostTicketFee] = useState("50");
  const [kioskLowThreshold, setKioskLowThreshold] = useState("5");
  const [barrierWebhookUrl, setBarrierWebhookUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const s = data?.settings;
    if (!s) return;
    setCampusName(s.campusName);
    setCampusAddress(s.campusAddress);
    setDefaultHoldMinutes(String(s.defaultHoldMinutes));
    setLostTicketFee(String(s.lostTicketFee));
    setKioskLowThreshold(String(s.kioskLowThreshold));
    setBarrierWebhookUrl(s.barrierWebhookUrl ?? "");
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await settingsApi.update({
        campusName: campusName.trim(),
        campusAddress: campusAddress.trim(),
        defaultHoldMinutes: Number(defaultHoldMinutes) || 30,
        lostTicketFee: Number(lostTicketFee) || 50,
        kioskLowThreshold: Number(kioskLowThreshold) || 5,
        barrierWebhookUrl: barrierWebhookUrl.trim(),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings"] }),
        queryClient.invalidateQueries({ queryKey: ["public-occupancy"] }),
      ]);
      toast({ title: "Operational settings saved", description: "Updated campus policies are live immediately." });
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof ApiError ? err.message : "Could not save campus settings.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const integrations = data?.settings?.integrations;

  return (
    <Card className="border border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-primary" aria-hidden="true" />
          Campus Operations &amp; Integration Settings
        </CardTitle>
        <CardDescription>
          Configure reservation holds, lost-stub penalties, kiosk thresholds, and optional hardware/webhook adapters
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="set-campus-name">Campus Title</Label>
              <Input id="set-campus-name" required value={campusName} onChange={(e) => setCampusName(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-campus-addr">Campus Address</Label>
              <Input id="set-campus-addr" required value={campusAddress} onChange={(e) => setCampusAddress(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <Label htmlFor="set-hold-mins">Default Reservation Hold (mins)</Label>
              <Input
                id="set-hold-mins"
                type="number"
                min={10}
                max={120}
                className="font-data"
                value={defaultHoldMinutes}
                onChange={(e) => setDefaultHoldMinutes(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-lost-fee">Lost Claim Stub Fee (₱)</Label>
              <Input
                id="set-lost-fee"
                type="number"
                min={0}
                max={2000}
                step="5"
                className="font-data"
                value={lostTicketFee}
                onChange={(e) => setLostTicketFee(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="set-kiosk-low">Kiosk Low-Space Alert (&le; bays)</Label>
              <Input
                id="set-kiosk-low"
                type="number"
                min={1}
                max={50}
                className="font-data"
                value={kioskLowThreshold}
                onChange={(e) => setKioskLowThreshold(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="set-barrier-url">Optional Boom-Barrier Relay Webhook URL</Label>
            <Input
              id="set-barrier-url"
              type="url"
              className="font-data text-xs"
              placeholder="Leave blank for manual gate, or e.g. http://192.168.1.50:8080/gate-relay"
              value={barrierWebhookUrl}
              onChange={(e) => setBarrierWebhookUrl(e.target.value)}
            />
          </div>

          {integrations && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <Badge variant="outline" className="font-data">
                Mailer: {integrations.mailerMode}
              </Badge>
              <Badge variant={integrations.paymentWebhookConfigured ? "default" : "secondary"} className="font-data">
                PayMongo Webhook: {integrations.paymentWebhookConfigured ? "Active" : "Env Secret Unset ($0 Manual Mode)"}
              </Badge>
              <Badge variant={integrations.barrierWebhookConfigured ? "default" : "secondary"} className="font-data">
                Barrier Relay: {integrations.barrierWebhookConfigured ? "Configured" : "Manual Gate"}
              </Badge>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4 mr-1.5" aria-hidden="true" />
              )}
              Save Operational Settings
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
