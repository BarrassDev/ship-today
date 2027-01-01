import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/csrf";
import { stripe } from "@/lib/stripe";
import { getAccount } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
  const origin = new URL(request.url).origin;
  const account = await getAccount();
  if (!account) return NextResponse.redirect(`${origin}/login`, 303);
  if (!account.stripeCustomerId) return NextResponse.redirect(`${origin}/pricing`, 303);

  const session = await stripe().billingPortal.sessions.create({
    customer: account.stripeCustomerId,
    return_url: `${origin}/app`,
  });
  return NextResponse.redirect(session.url, 303);
}
