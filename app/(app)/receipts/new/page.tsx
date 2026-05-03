import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CreateReceiptForm } from "@/components/receipt/create-receipt-form";

export default async function NewReceiptPage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { count } = await supabase
    .from("receipts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "active");

  const activeCount = count ?? 0;

  return (
    <div className="space-y-6 px-5 py-6">
      <Link className="text-xs uppercase tracking-ledger text-muted hover:text-paper" href="/home">
        ← Back
      </Link>
      <header className="border-b border-line pb-6">
        <h1 className="text-3xl uppercase text-paper">New Receipt</h1>
      </header>
      <CreateReceiptForm activeCount={activeCount} />
    </div>
  );
}
