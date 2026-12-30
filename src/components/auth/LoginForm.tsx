import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
          : "Unable to reach the ParkWise PHP API. Check your server connection.";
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
    <Card className="w-full max-w-md mx-auto border border-border bg-card">
      <CardHeader>
        <CardTitle>Campus Portal Sign In</CardTitle>
        <CardDescription>
          Enter your BCP email or gate attendant username to continue
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {errorMessage}
            </div>
          )}
          <div className="space-y-1.5">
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
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-primary hover:underline underline-offset-4"
              >
                Forgot password?
              </Link>
            </div>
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

          <details className="rounded-lg border border-border bg-muted/40 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-foreground">
              Local Campus Demo Accounts (Synthetic Seed Data)
            </summary>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("admin@bcp.edu.ph", "Admin@123")}
              >
                Fill Admin
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("attendant@bcp.edu.ph", "Attendant@123")}
              >
                Fill Gate Attendant
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("student.demo@bcp.edu.ph", "Student@123")}
              >
                Fill BSIT Driver
              </Button>
            </div>
          </details>
        </CardContent>
        <CardFooter className="flex flex-col space-y-3">
          <Button type="submit" disabled={isLoading} className="w-full">
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            New student, faculty member, or visitor?{" "}
            <Link to="/signup" className="font-medium text-primary hover:underline underline-offset-4">
              Create a campus account
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
};
