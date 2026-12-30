import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TicketModal } from "@/components/dashboard/TicketModal";
import { sessionsApi } from "@/lib/api";
import { formatDuration, formatPeso, getZoneLabel } from "@/lib/formatters";
import type { ParkingSession } from "@/types/parking";
import { AlertTriangle, Clock, MapPin, QrCode } from "lucide-react";

export const ActiveParkingBanner = () => {
  const [ticketSession, setTicketSession] = useState<ParkingSession | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const { data, dataUpdatedAt } = useQuery({
    queryKey: ["sessions", "my-parked"],
    queryFn: () => sessionsApi.list({ status: "parked" }),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const active = data?.sessions ?? [];
  if (active.length === 0) return null;

  const extraMinsSinceSync =
    dataUpdatedAt > 0 ? Math.max(0, Math.floor((nowMs - dataUpdatedAt) / 60_000)) : 0;

  return (
    <div className="space-y-3">
      {active.map((session) => {
        const liveMinutes = session.durationMinutes + extraMinsSinceSync;
        return (
          <Card
            key={session.id}
            className={`border-l-4 bg-card ${
              session.isOverstay ? "border-l-destructive border-destructive/40" : "border-l-primary"
            }`}
          >
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-primary text-primary-foreground">Currently Parked</Badge>
                  <span className="font-data font-bold text-foreground text-base">
                    {session.plateNumber}
                  </span>
                  <Badge variant="outline" className="font-data text-xs gap-1">
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    Bay {session.slotCode}
                  </Badge>
                  {session.isOverstay && (
                    <Badge variant="destructive" className="gap-1 text-xs">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      Overstay
                    </Badge>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span>{getZoneLabel(session.zone)}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <strong className="font-data text-foreground">
                      {formatDuration(liveMinutes)}
                    </strong>
                  </span>
                  <span>
                    Est. Due:{" "}
                    <strong className="font-data text-foreground">
                      {formatPeso(session.amountDue)}
                    </strong>
                  </span>
                  <span className="font-data">Ref: {session.referenceNumber}</span>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                className="shrink-0 h-10 gap-1.5"
                onClick={() => setTicketSession(session)}
              >
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Show Exit QR
              </Button>
            </CardContent>
          </Card>
        );
      })}

      <TicketModal session={ticketSession} onClose={() => setTicketSession(null)} />
    </div>
  );
};
