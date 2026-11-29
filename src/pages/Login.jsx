import React, { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogIn, Mail, Lock, Loader2 } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import GoogleIcon from "@/components/GoogleIcon";

function returnPath() {
  const next = new URLSearchParams(window.location.search).get('returnTo') || '';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/';
  try {
    const url = new URL(next, window.location.origin);
    if (url.origin !== window.location.origin || /^\/(?:api|login|register)(?:\/|$)/i.test(url.pathname)) return '/';
    return url.pathname + url.search + url.hash;
  } catch { return '/'; }
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [requiresReset, setRequiresReset] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setRequiresReset(false);
    setLoading(true);
    try {
      await base44.auth.loginViaEmailPassword(email, password);
      window.location.assign(returnPath());
    } catch (err) {
      if (err.message === "password_reset_required") {
        setRequiresReset(true);
        setError("To konto zostało przeniesione ze poprzedniej wersji serwisu. Ze względów bezpieczeństwa ustaw nowe hasło.");
      } else {
        setError(err.message === "invalid_credentials" ? "Nieprawidłowy e-mail lub hasło." : (err.message || "Nie udało się zalogować."));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    base44.auth.loginWithProvider("google", returnPath());
  };

  return (
    <AuthLayout
      icon={LogIn}
      title="Zaloguj się"
      subtitle="Uzyskaj dostęp do swojego konta"
      footer={
        <>
          Nie masz konta?{" "}
          <Link to="/register" className="text-primary font-medium hover:underline">
            Zarejestruj się
          </Link>
        </>
      }
    >
      <div className="mb-5 rounded-xl border border-[#c4a77d]/40 bg-[#c4a77d]/10 p-3 text-sm text-foreground">
        <p className="font-semibold text-[#c4a77d]">Masz konto ze poprzedniej wersji serwisu?</p>
        <p className="mt-1 text-xs text-muted-foreground">Stare hasło nie zostało przeniesione. Ustaw nowe hasło, korzystając z opcji resetowania.</p>
        <Link to="/forgot-password" className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">Ustaw nowe hasło →</Link>
      </div>
      <Button
        variant="outline"
        className="w-full h-12 text-sm font-medium mb-6"
        onClick={handleGoogle}
      >
        <GoogleIcon className="w-5 h-5 mr-2" />
        Kontynuuj z Google
      </Button>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-3 text-muted-foreground">lub</span>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          <p>{error}</p>
          {requiresReset && <Link to={`/forgot-password?email=${encodeURIComponent(email)}`} className="mt-2 inline-block font-semibold underline">Przejdź do ustawienia nowego hasła</Link>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              placeholder="adres@przyklad.pl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Hasło</Label>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              Nie pamiętasz hasła?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-10 h-12"
              required
            />
          </div>
        </div>
        <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Logowanie…
            </>
          ) : (
            "Zaloguj się"
          )}
        </Button>
      </form>
    </AuthLayout>
  );
}
