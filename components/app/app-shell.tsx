import type { ReactNode } from "react";
import { BottomNav } from "./bottom-nav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-ink text-paper">
      <div className="mx-auto min-h-dvh w-full max-w-md border-x border-line bg-ink pb-24">{children}</div>
      <BottomNav />
    </div>
  );
}
