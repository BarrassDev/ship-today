import { NextResponse } from "next/server";
import { plans } from "@/lib/config";
import { sameOrigin } from "@/lib/csrf";
import { stripe } from "@/lib/stripe";
import { getAccount } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const origin = new URL(request.url).origin;
  const account = await getAccount();
  if (!account) return NextResponse.redirect(`${origin}/login`, 303);

  const form = await request.formData();
  const plan = plans.find((p) => p.key === form.get("plan"));
  if (!plan?.stripePriceId) return new Response("Unknown plan", { status: 400 });
  // Nobody pays twice for the plan they are on.
  if (account.plan === plan.key) return NextResponse.redirect(`${origin}/app`, 303);

  const metadata = { user_id: account.user.id, plan: plan.key };
  const subscription = plan.interval !== "once";
  const session = await stripe().checkout.sessions.create({
    mode: subscription ? "subscription" : "payment",
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    client_reference_id: account.user.id,
    ...(account.stripeCustomerId
      ? { customer: account.stripeCustomerId }
      : { customer_email: account.user.email }),
    metadata,
    // A one-time payment makes no Stripe customer unless asked, and without one
    // there is no billing page, and no way to find the buyer for a refund.
    ...(subscription
      ? { subscription_data: { metadata } }
      : account.stripeCustomerId
        ? {}
        : { customer_creation: "always" as const }),
    success_url: `${origin}/app?checkout=success`,
    cancel_url: `${origin}/pricing?checkout=cancelled`,
  });
  if (!session.url) return new Response("Stripe returned no checkout page", { status: 502 });
  return NextResponse.redirect(session.url, 303);
}
