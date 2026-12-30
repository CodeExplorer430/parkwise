import { LoginForm } from "@/components/auth/LoginForm";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const Login = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main
        id="main-content"
        className="flex-1 py-12 px-4 flex flex-col items-center justify-center"
      >
        <div className="text-center mb-6 space-y-2">
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Logo"
            className="h-16 w-16 mx-auto object-contain"
          />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            ParkWise — BCP Campus Portal
          </h1>
          <p className="text-sm text-muted-foreground">
            Bestlink College of the Philippines — Millionaire&apos;s Village Campus
          </p>
        </div>
        <LoginForm />
      </main>
      <Footer />
    </div>
  );
};

export default Login;
