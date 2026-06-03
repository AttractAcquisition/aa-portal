import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import SignIn from "./screens/SignIn";
import NotLinked from "./screens/NotLinked";
import StaffGate from "./screens/StaffGate";
import Dashboard from "./screens/Dashboard";

type AppRole = "admin" | "distribution" | "delivery" | "client";

interface MemberRow {
  role: AppRole;
  client_entity_id: string | null;
}

export default function App() {
  // undefined = still resolving, null = no session
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [member, setMember] = useState<MemberRow | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) =>
      setSession(data.session ?? null),
    );
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setSession(s ?? null),
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === undefined) return;
    if (!session) { setMember(null); return; }

    supabase
      .from("team_members")
      .select("role, client_entity_id")
      .eq("user_id", session.user.id)
      .then(({ data }) => {
        const rows = (data as MemberRow[]) ?? [];
        // For this portal, prefer the client row; fall back to any row
        const clientRow = rows.find((r) => r.role === "client");
        setMember(clientRow ?? rows[0] ?? null);
      });
  }, [session]);

  const loading = session === undefined || (session !== null && member === undefined);

  if (loading) {
    return (
      <Shell>
        <div className="flex items-center gap-3">
          <span className="h-2 w-2 animate-pulse rounded-full bg-teal" />
          <p className="text-sm text-paper-3">Loading…</p>
        </div>
      </Shell>
    );
  }

  if (!session) return <SignIn />;

  if (!member) return <NotLinked session={session} />;

  if (member.role !== "client") return <StaffGate session={session} />;

  if (!member.client_entity_id) return <NotLinked session={session} />;

  return <Dashboard session={session} entityId={member.client_entity_id} />;
}

export function Shell({
  children,
  wide,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`mx-auto min-h-screen bg-ink p-6 ${wide ? "max-w-3xl" : "max-w-sm"} flex flex-col justify-center`}
    >
      {children}
    </div>
  );
}
