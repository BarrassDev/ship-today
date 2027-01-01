/**
 * True when a request comes from this site's own pages. Call it first in every
 * route handler that trusts the sign-in cookie and changes something.
 * Not for the Stripe webhook (its signature is the check) or routes that take a key.
 */
export function sameOrigin(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  // No header at all is not proof of a same-origin request.
  if (!origin || origin === "null") return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
