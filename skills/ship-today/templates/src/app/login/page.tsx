"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      {/* Reading the address needs a Suspense boundary for the page to prerender. */}
      <Suspense>
        <Form />
      </Suspense>
    </main>
  );
}

function Form() {
  // The sign-in link sends people back here with ?error=link when it did not work.
  const badLink = useSearchParams().get("error") === "link";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("sending");
    try {
      const { error } = await createClient().auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
      setState("sent");
    } catch (error) {
      // The service's own error text is not shown: it is written for developers.
      const limited = (error as { status?: number } | null)?.status === 429;
      setState("error");
      setMessage(
        limited
          ? "Too many tries. Wait a minute, then try again."
          : "The link could not be sent. Check the address and try again.",
      );
    }
  }

  if (state === "sent") return <p>Check {email} for a sign-in link.</p>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      {badLink && state === "idle" ? (
        <p className="text-sm text-red-600">
          That link did not work. It may be old, or opened in a different browser from the one that asked for it. Ask
          for a new one here.
        </p>
      ) : null}
      <input
        type="email"
        required
        autoFocus
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded-md border bg-transparent px-3 py-2"
      />
      <button disabled={state === "sending"} className="rounded-md bg-foreground px-4 py-2 text-background disabled:opacity-60">
        {state === "sending" ? "Sending..." : "Email me a link"}
      </button>
      {state === "error" ? <p className="text-sm text-red-600">{message}</p> : null}
    </form>
  );
}
