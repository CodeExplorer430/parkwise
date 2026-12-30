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

const SignUp = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [departmentOrCourse, setDepartmentOrCourse] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.signup({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        departmentOrCourse: departmentOrCourse.trim(),
        password,
        confirmPassword,
      });

      toast({
        title: "Account created",
        description: "You can now sign in to register your vehicle and track campus parking.",
      });
      navigate("/login");
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Unable to create account right now.";
      setErrorMessage(message);
      toast({
        title: "Registration failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main id="main-content" className="flex-1 py-12 px-4 flex items-center justify-center">
        <Card className="w-full max-w-md border border-border bg-card">
          <CardHeader className="text-center">
            <img
              src="/bcp-logo.png"
              alt="Bestlink College of the Philippines Logo"
              className="h-14 w-14 mx-auto mb-2 object-contain"
            />
            <CardTitle>Create Campus Driver Account</CardTitle>
            <CardDescription>
              Register for BCP Millionaire&apos;s Village Campus parking access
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
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Paolo Santos"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@bcp.edu.ph"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="phone">Mobile Number (Optional)</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0917-000-0000"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="departmentOrCourse">Course / Department</Label>
                  <Input
                    id="departmentOrCourse"
                    type="text"
                    value={departmentOrCourse}
                    onChange={(e) => setDepartmentOrCourse(e.target.value)}
                    placeholder="e.g. BSIT 2B"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password (min. 8 characters)</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-3">
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? "Creating Account..." : "Create Account"}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Already registered?{" "}
                <Link to="/login" className="font-medium text-primary hover:underline underline-offset-4">
                  Sign in here
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </main>
      <Footer />
    </div>
  );
};

export default SignUp;
