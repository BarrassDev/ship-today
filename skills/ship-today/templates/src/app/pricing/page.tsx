import Link from "next/link";
import { formatPrice, plans } from "@/lib/config";

export const metadata = { title: "Pricing" };

export default function Pricing() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">Pricing</h1>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {plans.map((plan) => (
          <section key={plan.key} className="flex flex-col gap-4 rounded-xl border p-6">
            <h2 className="text-xl font-medium">{plan.name}</h2>
            <p className="text-3xl font-semibold">{formatPrice(plan)}</p>
            <ul className="flex-1 list-disc space-y-1 pl-5 opacity-80">
              {plan.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            {plan.price === 0 ? (
              <Link href="/login" className="rounded-md border px-4 py-2 text-center">
                Start free
              </Link>
            ) : (
              <form action="/api/checkout" method="post">
                <input type="hidden" name="plan" value={plan.key} />
                <button className="w-full rounded-md bg-foreground px-4 py-2 text-background">
                  Choose {plan.name}
                </button>
              </form>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
