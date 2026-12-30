import { Button } from "@/components/ui/button";
import { AccessibilityMenu } from "@/components/layout/AccessibilityMenu";
import { useAuth } from "@/lib/auth";
import { useNavigate } from "react-router-dom";

export const Header = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <header className="no-print sticky top-0 z-50 bg-card/95 backdrop-blur-sm border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 sm:gap-3 text-left rounded-md py-1 shrink-0"
        >
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Official Seal"
            className="h-9 sm:h-10 w-auto object-contain shrink-0"
          />
          <div>
            <span className="block text-base sm:text-lg font-bold leading-none text-foreground">
              ParkWise
            </span>
            <span className="hidden sm:block text-xs text-muted-foreground mt-0.5">
              BCP — Millionaire&apos;s Village Campus
            </span>
          </div>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <AccessibilityMenu />
          {user ? (
            <Button size="sm" onClick={() => navigate(user.role === "admin" ? "/admin" : "/dashboard")}>
              Open Portal
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="sm:h-10 sm:px-4" onClick={() => navigate("/login")}>
                Sign In
              </Button>
              <Button size="sm" className="sm:h-10 sm:px-4" onClick={() => navigate("/signup")}>
                <span className="hidden sm:inline">Register Vehicle</span>
                <span className="sm:hidden">Register</span>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
