"use client";

import { type FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/public-env";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-up");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const envOk = isSupabaseConfigured();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      setError(null);

      const email = String(formData.get("email") ?? "").trim();
      const password = String(formData.get("password") ?? "");
      const name = String(formData.get("name") ?? "").trim();

      let supabase;
      try {
        supabase = createClient();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Supabase is not configured.");
        return;
      }

      const result =
        mode === "sign-up"
          ? await supabase.auth.signUp({ email, password, options: { data: { name } } })
          : await supabase.auth.signInWithPassword({ email, password });

      if (result.error) {
        setError(result.error.message);
        return;
      }

      router.push("/home");
      router.refresh();
    });
  }

  return (
    <form
      aria-label="Receipt authentication"
      className="space-y-5 border border-line bg-ink p-5 shadow-[0_0_80px_rgba(216,255,99,0.08)]"
      onSubmit={submit}
    >
      <div>
        <p className="text-xs uppercase tracking-ledger text-muted">Receipt - Auth</p>
        <h1 className="mt-3 text-3xl uppercase text-paper">Sign & commit</h1>
        <p className="mt-3 text-sm leading-6 text-bone">
          Proof starts with identity. Enter the ledger only if you intend to be counted.
        </p>
      </div>

      {!envOk ? (
        <div className="space-y-2 border border-danger/50 bg-danger/10 p-4 text-sm leading-6 text-bone">
          <p className="font-medium text-danger">Supabase is not configured in this environment.</p>
          <p>
            In the project root (the folder that contains <code className="text-paper">package.json</code>), create{" "}
            <code className="text-paper">.env.local</code> with:
          </p>
          <pre className="overflow-x-auto border border-line bg-ink/80 p-3 text-xs text-paper">
            {`NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here`}
          </pre>
          <p>
            Copy <strong>Project URL</strong> and the <strong>anon</strong> <strong>public</strong> key from{" "}
            <a
              className="text-paper underline"
              href="https://supabase.com/dashboard/project/_/settings/api"
              rel="noreferrer"
              target="_blank"
            >
              Supabase → Settings → API
            </a>
            . Then stop and restart <code className="text-paper">npm run dev</code> so Next.js reloads env vars.
          </p>
        </div>
      ) : null}

      {mode === "sign-up" ? (
        <label className="block space-y-2 text-xs uppercase tracking-ledger text-muted">
          <span>Name</span>
          <input
            className="w-full border border-line bg-transparent p-3 text-base normal-case tracking-normal text-paper outline-none placeholder:text-muted focus:border-paper"
            name="name"
            placeholder="Name"
            required
          />
        </label>
      ) : null}

      <label className="block space-y-2 text-xs uppercase tracking-ledger text-muted">
        <span>Email</span>
        <input
          className="w-full border border-line bg-transparent p-3 text-base normal-case tracking-normal text-paper outline-none placeholder:text-muted focus:border-paper"
          name="email"
          type="email"
          placeholder="Email"
          required
        />
      </label>

      <label className="block space-y-2 text-xs uppercase tracking-ledger text-muted">
        <span>Password</span>
        <input
          className="w-full border border-line bg-transparent p-3 text-base normal-case tracking-normal text-paper outline-none placeholder:text-muted focus:border-paper"
          name="password"
          type="password"
          placeholder="Password"
          required
        />
      </label>

      {error ? <p className="border border-danger/50 bg-danger/10 p-3 text-sm text-danger">{error}</p> : null}

      <button
        className="w-full border border-paper bg-paper p-3 text-sm uppercase tracking-ledger text-ink disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending || !envOk}
      >
        {isPending ? "Working" : mode === "sign-up" ? "Create account" : "Enter ledger"}
      </button>

      <button
        className="w-full text-xs uppercase tracking-ledger text-muted transition hover:text-paper"
        type="button"
        onClick={() => {
          setError(null);
          setMode(mode === "sign-up" ? "sign-in" : "sign-up");
        }}
      >
        {mode === "sign-up" ? "I already have an account" : "Start your first receipt"}
      </button>
    </form>
  );
}
