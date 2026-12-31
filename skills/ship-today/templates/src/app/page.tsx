import Link from "next/link";
import { product } from "@/lib/config";

// Placeholder landing page. The build stage replaces this with the real one.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-8 px-6 py-24">
      <h1 className="text-5xl font-semibold tracking-tight">{product.name}</h1>
      <p className="text-xl opacity-80">{product.tagline}</p>
      {product.description ? <p className="opacity-70">{product.description}</p> : null}
      <ul className="list-disc space-y-1 pl-5 opacity-80">
        {product.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <div className="flex gap-3">
        <Link href="/login" className="rounded-md bg-foreground px-5 py-2.5 text-background">
          Get started
        </Link>
        <Link href="/pricing" className="rounded-md border px-5 py-2.5">
          Pricing
        </Link>
      </div>
    </main>
  );
}
