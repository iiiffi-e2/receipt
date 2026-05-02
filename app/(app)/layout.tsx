import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  return (
    <main className="min-h-screen bg-ink px-5 py-6 text-paper">
      <div className="mx-auto min-h-[calc(100vh-3rem)] w-full max-w-md border border-line bg-ink p-5">
        <header className="mb-8 border-b border-line pb-4">
          <p className="text-xs uppercase tracking-ledger text-muted">Receipt ledger</p>
          <h1 className="mt-2 text-2xl uppercase text-paper">Home</h1>
        </header>
        {children}
      </div>
    </main>
  );
}
