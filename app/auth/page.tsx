import { AuthForm } from "@/components/auth/auth-form";

export default function AuthPage() {
  return (
    <main className="min-h-screen bg-ink px-5 py-8 text-paper">
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center">
        <AuthForm />
      </section>
    </main>
  );
}
