import type { HistoryDay } from "@/lib/receipt-ledger/history";

const stateClass: Record<HistoryDay["state"], string> = {
  logged: "bg-paper",
  missed: "bg-danger",
  empty: "border border-line bg-transparent",
  future: "bg-line/40"
};

export function HistoryGrid({ days }: { days: HistoryDay[] }) {
  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map((day) => (
        <div className={`aspect-square ${stateClass[day.state]}`} key={day.date} title={`${day.date} ${day.state}`} />
      ))}
    </div>
  );
}
