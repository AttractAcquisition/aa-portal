// src/App.tsx — AA Client Portal
// What the client logs into. Shows their (and only their) results via
// client-portal-sync, and lets them approve/reject queued content.
// RLS guarantees isolation: even a manipulated request returns only their rows.
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
);

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [entityId, setEntityId] = useState<string | null>(null);
  const [view, setView] = useState<any>(null);
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    supabase.from("team_members").select("client_entity_id")
      .eq("user_id", session.user.id).eq("role", "client").maybeSingle()
      .then(({ data }) => setEntityId(data?.client_entity_id ?? null));
  }, [session]);

  async function load() {
    if (!entityId) return;
    setLoading(true);
    try {
      // Aggregated, client-scoped view via the edge function.
      const { data } = await supabase.functions.invoke("client-portal-sync", { body: { entity_id: entityId } });
      setView(data);
      // Content awaiting review — RLS returns only this client's assets.
      const { data: q } = await supabase.from("assets").select("*").eq("status", "review").order("created_at", { ascending: false });
      setQueue(q ?? []);
    } finally { setLoading(false); }
  }
  useEffect(() => { if (entityId) load(); /* eslint-disable-next-line */ }, [entityId]);

  async function review(id: string, decision: "approved" | "draft") {
    await supabase.from("assets").update({ status: decision }).eq("id", id);
    setQueue((q) => q.filter((a) => a.id !== id));
  }

  if (!session) {
    return (
      <Shell>
        <h1 className="font-serif text-3xl text-paper">Your Results</h1>
        <p className="mt-1 text-paper-3">Sign in to your Attract Acquisition portal</p>
        <input type="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)}
          className="mt-6 w-full rounded-xl bg-ink-100 px-4 py-3 text-paper outline-none ring-1 ring-ink-50 focus:ring-teal" />
        <button onClick={async () => { try { await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } }); setMsg("Check your email for the sign-in link."); } catch (e: any) { setMsg(e.message); } }}
          className="mt-3 w-full rounded-xl bg-teal py-3 font-medium text-ink">Send magic link</button>
        {msg && <p className="mt-3 text-sm text-teal">{msg}</p>}
      </Shell>
    );
  }

  const m = view?.metrics ?? {};
  return (
    <Shell wide>
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-paper">{view?.business_name ?? "Your Results"}</h1>
        <button onClick={() => supabase.auth.signOut()} className="text-xs text-paper-3 underline">Sign out</button>
      </div>
      {loading && <p className="mt-4 text-paper-3">Loading…</p>}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Leads" value={m.leads ?? 0} />
        <Kpi label="Conversions" value={m.conversions ?? 0} />
        <Kpi label="Ad spend" value={`R${((m.spend_cents ?? 0) / 100).toFixed(0)}`} />
        <Kpi label="Campaigns" value={m.campaigns ?? 0} />
      </div>

      {view?.contract && (
        <p className="mt-4 text-sm text-paper-2">Plan: <span className="text-teal capitalize">{view.contract.tier?.replace("_", " ")}</span></p>
      )}

      <h2 className="mt-10 font-serif text-xl text-paper">Content awaiting your review</h2>
      {queue.length === 0 ? (
        <p className="mt-2 text-paper-3">Nothing to review right now.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {queue.map((a) => (
            <div key={a.id} className="flex items-center justify-between rounded-xl bg-ink-200 p-4">
              <div>
                <p className="text-paper">{a.title ?? a.kind}</p>
                <p className="text-xs text-paper-3">{a.kind}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => review(a.id, "approved")} className="rounded-lg bg-teal px-4 py-2 text-sm font-medium text-ink">Approve</button>
                <button onClick={() => review(a.id, "draft")} className="rounded-lg bg-ink-50 px-4 py-2 text-sm text-paper-2">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-ink-200 p-4">
      <p className="text-xs uppercase tracking-wide text-paper-3">{label}</p>
      <p className="mt-1 font-serif text-2xl text-paper">{value}</p>
    </div>
  );
}
function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={`mx-auto min-h-screen ${wide ? "max-w-3xl" : "max-w-sm"} flex flex-col justify-center bg-ink p-6`}>{children}</div>;
}
