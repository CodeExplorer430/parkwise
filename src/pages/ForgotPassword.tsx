import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useToast } from "@/hooks/use-toast";
import { ApiError, authApi } from "@/lib/api";

const ForgotPassword = () => {
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    setErrorMessage(null);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setIssuedCode(res.localResetCode ?? null);
      if (res.localResetCode) {
        setCode(res.localResetCode);
      }
      setStep("reset");
      toast({ title: "Recovery code issued", description: res.message });
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : "Could not request reset code.");
    } finally {
      setIsBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }
    setIsBusy(true);
    try {
      const res = await authApi.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
        confirmPassword,
      });
      toast({ title: "Password updated", description: res.message });
      navigate("/login");
    } catch (error) {
      setErrorMessage(error instanceof ApiError ? error.message : "Could not reset password.");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main id="main-content" className="flex-1 py-12 px-4 flex items-center justify-center">
        <Card className="w-full max-w-md border border-border bg-card">
          <CardHeader>
            <CardTitle>Password Recovery</CardTitle>
            <CardDescription>
              {step === "request"
                ? "Generate a single-use 15-minute recovery code for your BCP ParkWise account."
                : "Enter your recovery code and choose a new password (min. 8 characters)."}
            </CardDescription>
          </CardHeader>

          {step === "request" ? (
            <form onSubmit={handleRequestCode}>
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
                  <Label htmlFor="recovery-email">Registered Email</Label>
                  <Input
                    id="recovery-email"
                    type="email"
                    required
                    placeholder="student.demo@bcp.edu.ph"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col space-y-3">
                <Button type="submit" disabled={isBusy} className="w-full">
                  {isBusy ? "Issuing Recovery Code..." : "Generate Recovery Code"}
                </Button>
                <Link to="/login" className="text-xs text-primary hover:underline underline-offset-4">
                  Back to Sign In
                </Link>
              </CardFooter>
            </form>
          ) : (
            <form onSubmit={handleReset}>
              <CardContent className="space-y-4">
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {errorMessage}
                  </div>
                )}
                {issuedCode && (
                  <div
                    role="status"
                    className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-xs text-emerald-950 space-y-1"
                  >
                    <div className="font-semibold">Local Campus Recovery Code (No SMTP Required)</div>
                    <div className="font-data text-base font-bold tracking-wider">{issuedCode}</div>
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="reset-code">8-Character Recovery Code</Label>
                  <Input
                    id="reset-code"
                    required
                    className="font-data uppercase"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reset-new-pw">New Password</Label>
                  <Input
                    id="reset-new-pw"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reset-confirm-pw">Confirm New Password</Label>
                  <Input
                    id="reset-confirm-pw"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col space-y-3">
                <Button type="submit" disabled={isBusy} className="w-full">
                  {isBusy ? "Updating Password..." : "Reset Password"}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep("request")}>
                  Request a new code
                </Button>
              </CardFooter>
            </form>
          )}
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default ForgotPassword;
