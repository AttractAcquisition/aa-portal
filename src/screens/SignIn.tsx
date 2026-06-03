import { useState } from "react";
import { supabase } from "../supabase";
import { Shell } from "../App";

type Mode = "signin" | "signup";

export default function SignIn() {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggle() {
    setMode((m) => (m === "signin" ? "signup" : "signin"));
    setError(null);
  }

  async function submit() {
    setError(null);
    const e = email.trim();
    if (!e || !password) return;
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: e,
          password,
        });
        if (err) throw err;
        // Session fires via onAuthStateChange — App.tsx takes over.
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: e,
          password,
        });
        if (err) throw err;
        // Email confirmation is disabled server-side, so signUp returns a
        // session immediately. If it doesn't (safety fallback), sign in now.
        if (!data.session) {
          const { error: signInErr } = await supabase.auth.signInWithPassword({
            email: e,
            password,
          });
          if (signInErr) throw signInErr;
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const isSignUp = mode === "signup";
  const canSubmit = !busy && email.trim().length > 0 && password.length >= 8;

  return (
    <Shell>
      <div className="mb-8">
        <p className="font-mono text-xs tracking-widest text-teal uppercase">
          Client Portal
        </p>
        <h1 className="mt-2 font-serif text-4xl text-paper">Your Results</h1>
        <p className="mt-2 text-sm text-paper-3">
          {isSignUp
            ? "Create your Attract Acquisition account"
            : "Sign in to your Attract Acquisition portal"}
        </p>
      </div>

      <label className="block text-xs text-paper-2 mb-1" htmlFor="email">
        Email address
      </label>
      <input
        id="email"
        type="email"
        placeholder="you@business.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        disabled={busy}
        className="w-full rounded-xl bg-ink-100 px-4 py-3 text-paper outline-none ring-1 ring-ink-50 focus:ring-teal placeholder:text-paper-3 disabled:opacity-50"
      />

      <label
        className="block text-xs text-paper-2 mb-1 mt-3"
        htmlFor="password"
      >
        Password
      </label>
      <input
        id="password"
        type="password"
        placeholder={isSignUp ? "At least 8 characters" : "Your password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        disabled={busy}
        className="w-full rounded-xl bg-ink-100 px-4 py-3 text-paper outline-none ring-1 ring-ink-50 focus:ring-teal placeholder:text-paper-3 disabled:opacity-50"
      />

      {error && (
        <p className="mt-3 text-sm text-neg">{error}</p>
      )}

      <button
        onClick={submit}
        disabled={!canSubmit}
        className="mt-4 w-full rounded-xl bg-teal py-3 font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {busy
          ? isSignUp
            ? "Creating account…"
            : "Signing in…"
          : isSignUp
            ? "Create account"
            : "Sign in"}
      </button>

      <p className="mt-6 text-center text-xs text-paper-3">
        {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
        <button
          onClick={toggle}
          disabled={busy}
          className="text-paper-2 underline hover:text-teal transition-colors disabled:opacity-50"
        >
          {isSignUp ? "Sign in" : "Create one"}
        </button>
      </p>
    </Shell>
  );
}
