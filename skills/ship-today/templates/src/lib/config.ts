// One source of truth: ship.json at the repo root. Edit that, not this.
import raw from "../../ship.json";

export type Plan = {
  key: string;
  name: string;
  /** Minor units: 900 is $9.00. 0 is free. */
  price: number;
  currency: string;
  interval: "month" | "year" | "once";
  features: string[];
  stripePriceId?: string;
};

export const product = {
  name: raw.name as string,
  tagline: raw.tagline as string,
  description: raw.description as string,
  features: raw.features as unknown as string[],
};

export const plans = raw.plans as unknown as Plan[];

export function formatPrice(plan: Plan) {
  if (plan.price === 0) return "Free";
  const amount = new Intl.NumberFormat("en", {
    style: "currency",
    currency: plan.currency,
    minimumFractionDigits: plan.price % 100 === 0 ? 0 : 2,
  }).format(plan.price / 100);
  return plan.interval === "once" ? amount : `${amount} / ${plan.interval}`;
}
