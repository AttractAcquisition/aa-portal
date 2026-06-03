import type { Session } from "@supabase/supabase-js";
import { supabase } from "../supabase";
import { Shell } from "../App";

export default function NotLinked({ session }: { session: Session }) {
  return (
    <Shell>
      <p className="font-mono text-xs tracking-widest text-warn uppercase mb-6">
        Account not linked
      </p>
      <h1 className="font-serif text-3xl text-paper">
        Not connected yet
      </h1>
      <p className="mt-3 text-sm text-paper-2 leading-relaxed">
        Your account ({session.user.email}) isn't linked to a client workspace
        yet. Please contact Attract Acquisition and we'll get you set up.
      </p>
      <a
        href="mailto:hello@attractacquisition.co.za"
        className="mt-6 inline-block rounded-xl border border-ink-50 px-4 py-3 text-sm text-paper-2 hover:border-teal hover:text-teal transition-colors"
      >
        hello@attractacquisition.co.za
      </a>
      <button
        onClick={() => supabase.auth.signOut()}
        className="mt-4 text-xs text-paper-3 underline"
      >
        Sign out
      </button>
    </Shell>
  );
}
