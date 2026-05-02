"use client";

import { type FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-up");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      setError(null);

      const email = String(formData.get("email") ?? "").trim();
      const password = String(formData.get("password") ?? "");
      const name = String(formData.get("name") ?? "").trim();
      const supabase = createClient();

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
        disabled={isPending}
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
