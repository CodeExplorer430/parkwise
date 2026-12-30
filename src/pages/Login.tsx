import { LoginForm } from "@/components/auth/LoginForm";
import { Header } from "@/components/layout/Header";

const Login = () => {
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="pt-28 pb-12 px-4 flex flex-col items-center justify-center">
        <div className="text-center mb-6">
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Logo"
            className="h-16 w-16 mx-auto mb-3 object-contain"
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            ParkWise — BCP Campus Portal
          </h1>
          <p className="text-sm text-slate-600">
            Bestlink College of the Philippines — Millionaire&apos;s Village Campus
          </p>
        </div>
        <LoginForm />
      </main>
    </div>
  );
};

export default Login;
