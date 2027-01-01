import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** The signed-in person's client. Row level security applies. */
export async function createClient() {
  if (!url || !key) throw new Error("Supabase is not configured: run `ship-today env`");
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** The signed-in user and their profile row, or null. Safe before Supabase is configured. */
export async function getAccount() {
  // Always a request-time read, so a build behaves the same before and after Supabase is configured.
  await cookies();
  if (!url || !key) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan, stripe_customer_id, subscription_status, current_period_end")
    .eq("id", user.id)
    .maybeSingle();
  return {
    user,
    plan: (profile?.plan as string | undefined) ?? "free",
    stripeCustomerId: (profile?.stripe_customer_id as string | null | undefined) ?? null,
    /** Stripe's subscription status ("active", "past_due"...), or "paid" after a one-time purchase. */
    subscriptionStatus: (profile?.subscription_status as string | null | undefined) ?? null,
    currentPeriodEnd: (profile?.current_period_end as string | null | undefined) ?? null,
  };
}

/** Bypasses row level security. Server only: webhooks and trusted jobs. */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error("SUPABASE_SECRET_KEY is not set");
  return createPlainClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
