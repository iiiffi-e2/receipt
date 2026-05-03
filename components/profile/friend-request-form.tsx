import { requestFriendAction } from "@/lib/actions/friendship-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function FriendRequestForm() {
  return (
    <form action={requestFriendAction} className="space-y-3 border border-line p-4">
      <p className="text-xs uppercase tracking-ledger text-muted">Add friend by email</p>
      <Input name="email" required type="email" />
      <Button className="w-full" type="submit">
        Request
      </Button>
    </form>
  );
}
