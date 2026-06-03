import { useState } from "react";
import { supabase } from "../supabase";
import { Shell } from "../App";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [sending, setSending] = useState(false);

  async function send() {
    const trimmed = email.trim();
    if (!trimmed) return;
    setSending(true);
    setMsg(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          emailRedirectTo:
            window.location.origin + import.meta.env.BASE_URL,
        },
      });
      if (error) throw error;
      setMsg({ text: "Check your inbox — we've sent a sign-in link.", ok: true });
    } catch (e: unknown) {
      setMsg({
        text: e instanceof Error ? e.message : "Something went wrong.",
        ok: false,
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <Shell>
      <div className="mb-8">
        <p className="font-mono text-xs tracking-widest text-teal uppercase">
          Client Portal
        </p>
        <h1 className="mt-2 font-serif text-4xl text-paper">
          Your Results
        </h1>
        <p className="mt-2 text-sm text-paper-3">
          Sign in to your Attract Acquisition portal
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
        onKeyDown={(e) => e.key === "Enter" && send()}
        disabled={sending}
        className="w-full rounded-xl bg-ink-100 px-4 py-3 text-paper outline-none ring-1 ring-ink-50 focus:ring-teal placeholder:text-paper-3 disabled:opacity-50"
      />
      <button
        onClick={send}
        disabled={sending || !email.trim()}
        className="mt-3 w-full rounded-xl bg-teal py-3 font-medium text-ink transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {sending ? "Sending…" : "Send magic link"}
      </button>

      {msg && (
        <p
          className={`mt-4 text-sm ${msg.ok ? "text-teal" : "text-neg"}`}
        >
          {msg.text}
        </p>
      )}

      <p className="mt-8 text-xs text-paper-3 text-center">
        No password needed — we'll email you a secure link.
      </p>
    </Shell>
  );
}
