import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { product } from "@/lib/config";
import { getAccount } from "@/lib/supabase/server";

export const metadata = { title: "App" };

// The signed-in home. The build stage puts the product's core loop here.
// Anything that reads the session lives inside <Suspense>: with Cache
// Components on, request-time data outside it fails the build.
export default function App() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-2xl font-semibold">{product.name}</h1>
      <Suspense fallback={<p className="mt-6 opacity-60">Loading...</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const account = await getAccount();
  if (!account) redirect("/login");

  return (
    <>
      <p className="mt-6 opacity-80">
        Signed in as {account.user.email}. Plan: <strong>{account.plan}</strong>.
      </p>
      {account.subscriptionStatus === "past_due" ? (
        <p className="mt-3 text-sm text-red-600">
          Your last payment did not go through. Update your card under Manage billing to keep your plan.
        </p>
      ) : null}
      <div className="mt-4 flex gap-3">
        {account.stripeCustomerId ? (
          <form action="/api/portal" method="post">
            <button className="rounded-md border px-4 py-2">Manage billing</button>
          </form>
        ) : (
          <Link href="/pricing" className="rounded-md border px-4 py-2">
            Upgrade
          </Link>
        )}
        <form action="/auth/signout" method="post">
          <button className="rounded-md border px-4 py-2">Sign out</button>
        </form>
      </div>
    </>
  );
}
