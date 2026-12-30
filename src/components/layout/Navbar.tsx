import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { LogOut, ShieldCheck, LayoutDashboard } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate(user?.role === "admin" ? "/admin" : "/dashboard")}
          className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
        >
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Logo"
            className="h-9 w-9 object-contain"
          />
          <div className="hidden sm:block">
            <span className="block text-base font-bold leading-tight text-slate-900">ParkWise</span>
            <span className="block text-xs text-slate-600">
              BCP Millionaire&apos;s Village Campus
            </span>
          </div>
        </button>

        <nav aria-label="Workspace navigation" className="flex items-center gap-2 sm:gap-3">
          <Button
            variant={location.pathname === "/dashboard" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => navigate("/dashboard")}
          >
            <LayoutDashboard className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Portal
          </Button>
          {user?.role === "admin" && (
            <Button
              variant={location.pathname === "/admin" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => navigate("/admin")}
            >
              <ShieldCheck className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Admin
            </Button>
          )}
          {user && (
            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200">
              <span className="text-sm font-medium text-slate-700">{user.fullName}</span>
              <Badge variant="outline" className="capitalize">
                {user.role}
              </Badge>
            </div>
          )}
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Sign Out
          </Button>
        </nav>
      </div>
    </header>
  );
};
