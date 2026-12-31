import { NextResponse } from "next/server";
import { plans } from "@/lib/config";
import { stripe } from "@/lib/stripe";
import { getAccount } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const account = await getAccount();
  if (!account) return NextResponse.redirect(`${origin}/login`, 303);

  const form = await request.formData();
  const plan = plans.find((p) => p.key === form.get("plan"));
  if (!plan?.stripePriceId) return new Response("Unknown plan", { status: 400 });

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
    ...(subscription ? { subscription_data: { metadata } } : {}),
    success_url: `${origin}/app?checkout=success`,
    cancel_url: `${origin}/pricing?checkout=cancelled`,
  });
  if (!session.url) return new Response("Stripe returned no checkout page", { status: 502 });
  return NextResponse.redirect(session.url, 303);
}
