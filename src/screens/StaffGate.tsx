import type { Session } from "@supabase/supabase-js";
import { supabase } from "../supabase";
import { Shell } from "../App";

export default function StaffGate({ session }: { session: Session }) {
  return (
    <Shell>
      <p className="font-mono text-xs tracking-widest text-paper-3 uppercase mb-6">
        Wrong portal
      </p>
      <h1 className="font-serif text-3xl text-paper">
        This portal is for clients
      </h1>
      <p className="mt-3 text-sm text-paper-2 leading-relaxed">
        {session.user.email} is a staff account. The client portal is only
        for client-role accounts. Head to the internal cockpit instead.
      </p>
      <button
        onClick={() => supabase.auth.signOut()}
        className="mt-6 text-xs text-paper-3 underline"
      >
        Sign out
      </button>
    </Shell>
  );
}
