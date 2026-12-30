import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useNavigate } from "react-router-dom";

export const Header = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-md"
        >
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Logo"
            className="h-10 w-10 object-contain"
          />
          <div>
            <span className="block text-lg font-bold leading-tight text-slate-900">ParkWise</span>
            <span className="block text-xs text-slate-600">
              BCP — Millionaire&apos;s Village Campus
            </span>
          </div>
        </button>

        <nav aria-label="Primary" className="flex items-center gap-3">
          {user ? (
            <Button onClick={() => navigate(user.role === "admin" ? "/admin" : "/dashboard")}>
              Open Portal
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => navigate("/login")}>
                Sign In
              </Button>
              <Button className="bg-blue-800 hover:bg-blue-900" onClick={() => navigate("/signup")}>
                Register Vehicle
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};
