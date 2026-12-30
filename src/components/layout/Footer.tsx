import { Link } from "react-router-dom";
import { Clock, MapPin, ShieldCheck } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="no-print border-t border-border bg-card text-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/bcp-logo.png"
                alt="Bestlink College of the Philippines Seal"
                className="h-11 w-auto object-contain"
              />
              <div>
                <div className="font-bold text-base tracking-tight text-foreground">ParkWise</div>
                <div className="text-xs text-muted-foreground">
                  Bestlink College of the Philippines — Millionaire&apos;s Village Campus
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              Campus gate operations, bay allocation, and automated Philippine Peso (₱) duration
              billing engineered for local campus reliability across XAMPP, LAMP, and Docker.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Campus Location &amp; Hours</h2>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Lot 762, cor. Topaz St. &amp; Sapphire St., Millionaire&apos;s Village, Brgy. San
                  Agustin, Novaliches, Quezon City, Metro Manila
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>Main Gate Operations: Mon–Sat, 06:00 AM – 09:00 PM</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
                <span>Campus Security &amp; Facilities Office • RA 10173 Data Minimization</span>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Portal Links</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/login" className="text-muted-foreground hover:text-primary underline-offset-4 hover:underline">
                  Campus Sign In
                </Link>
              </li>
              <li>
                <Link to="/signup" className="text-muted-foreground hover:text-primary underline-offset-4 hover:underline">
                  Register Driver Account
                </Link>
              </li>
              <li>
                <Link to="/forgot-password" className="text-muted-foreground hover:text-primary underline-offset-4 hover:underline">
                  Password Recovery
                </Link>
              </li>
              <li>
                <a
                  href="https://bcp.edu.ph"
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-primary underline-offset-4 hover:underline"
                >
                  Official BCP Website (bcp.edu.ph)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-muted-foreground">
          <p className="max-w-[58ch]">
            © 2024–2026 ParkWise Campus Parking System. Built for Bestlink College of the
            Philippines (BCP) — Millionaire&apos;s Village Campus (BSIT CCS1201/ADV02 Human-Computer
            Interaction project for Rodney B. Bagay &amp; team).
          </p>
          <p className="shrink-0">
            Campus building photo courtesy of{" "}
            <a
              href="https://bcp.edu.ph/about"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-primary"
            >
              bcp.edu.ph
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
};
