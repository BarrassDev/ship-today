import type Stripe from "stripe";
import { plans } from "@/lib/config";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

const id = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : (v?.id ?? null));

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook is not configured", { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  const db = createAdminClient();
  let failure: { message: string } | null = null;

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const userId = session.client_reference_id;
      const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
      // Other things can sell through the same Stripe account; only act on our own checkouts.
      const ours = plans.some((p) => p.price > 0 && p.key === session.metadata?.plan);
      if (!userId || !paid || !ours) break;
      const { error } = await db
        .from("profiles")
        .update({
          plan: session.metadata?.plan ?? "free",
          stripe_customer_id: id(session.customer),
          stripe_subscription_id: id(session.subscription),
          subscription_status: session.mode === "subscription" ? "active" : "paid",
        })
        .eq("id", userId);
      failure = error;
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      // past_due means a renewal failed and Stripe is still retrying the card:
      // the plan stays until Stripe gives up and the status becomes canceled or unpaid.
      const live = sub.status === "active" || sub.status === "trialing" || sub.status === "past_due";
      const item = sub.items.data[0];
      const plan = live ? plans.find((p) => p.stripePriceId === item?.price.id)?.key : undefined;
      // The period end moved from the subscription to its items in newer API versions.
      const end =
        (item as unknown as { current_period_end?: number } | undefined)?.current_period_end ??
        (sub as unknown as { current_period_end?: number }).current_period_end;
      const { error } = await db
        .from("profiles")
        .update({
          plan: plan ?? "free",
          stripe_subscription_id: sub.id,
          subscription_status: sub.status,
          current_period_end: end ? new Date(end * 1000).toISOString() : null,
        })
        .eq("stripe_customer_id", id(sub.customer));
      failure = error;
      break;
    }
  }

  // A 500 makes Stripe retry, so a failed write is not a lost payment.
  if (failure) {
    console.error("stripe webhook:", event.type, failure.message);
    return new Response("Could not record the event", { status: 500 });
  }
  return Response.json({ received: true });
}
