import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";

export const LoginForm = () => {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const user = await login(identifier.trim(), password);
      toast({
        title: "Signed in",
        description: `Welcome back, ${user.fullName}.`,
      });
      navigate(user.role === "admin" ? "/admin" : "/dashboard");
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to connect to the ParkWise backend API.";
      setErrorMessage(message);
      toast({
        title: "Sign-in failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemo = (demoId: string, demoPass: string) => {
    setIdentifier(demoId);
    setPassword(demoPass);
    setErrorMessage(null);
  };

  return (
    <Card className="w-full max-w-md mx-auto border-slate-200 shadow-sm">
      <CardHeader>
        <CardTitle>Campus Portal Sign In</CardTitle>
        <CardDescription>
          Sign in with your BCP email or gate attendant username
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="identifier">Email or Username</Label>
            <Input
              id="identifier"
              type="text"
              autoComplete="username"
              placeholder="e.g. attendant@bcp.edu.ph or attendant"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="rounded-md bg-slate-50 border border-slate-200 p-3 space-y-2">
            <p className="text-xs font-medium text-slate-700">
              Quick Demo Credentials (Synthetic Seed Accounts):
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("admin@bcp.edu.ph", "Admin@123")}
              >
                Admin
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("attendant@bcp.edu.ph", "Attendant@123")}
              >
                Gate Attendant
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("student.demo@bcp.edu.ph", "Student@123")}
              >
                BSIT Driver
              </Button>
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col space-y-3">
          <Button type="submit" disabled={isLoading} className="w-full bg-blue-800 hover:bg-blue-900">
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
          <Button type="button" variant="link" onClick={() => navigate("/signup")}>
            Need a student or visitor account? Create one
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
};
