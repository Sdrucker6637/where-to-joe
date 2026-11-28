"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import PageHeader from "@/components/PageHeader";
import GoogleCafeSearch from "@/components/GoogleCafeSearch";
import { ErrorNote } from "@/components/States";
import { useCafes } from "@/lib/cafes-context";

export default function AddCafePage() {
  const { addManual } = useCafes();
  const router = useRouter();
  const [manual, setManual] = useState({ name: "", address: "", neighborhood: "", city: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!manual.name.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const cafe = await addManual({
        name: manual.name.trim(),
        address: manual.address.trim(),
        neighborhood: manual.neighborhood.trim(),
        city: manual.city.trim(),
      });
      router.push(`/cafe/${cafe.id}/rate`);
    } catch (x) {
      console.error(x);
      setErr("Couldn't add the cafe. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={<>Add <span className="voice">a cafe</span></>}
        intro="Find it on Google Places to bring in its address, location, hours and photos. Your ratings stay entirely your own."
      />
      <div className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
      <div className="mt-10">
        <GoogleCafeSearch />
      </div>

      <details className="mt-12 border border-sage-deep/40 bg-sage-wash p-5">
        <summary className="cursor-pointer font-serif text-[22px] leading-tight">Can&apos;t find it? Add it by hand</summary>
        <p className="mt-2 text-[15px] text-muted">Manual entries won't appear on the map until they have coordinates (link them to Google later from the edit screen).</p>
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["name", "Cafe name", true],
              ["address", "Street address", false],
              ["neighborhood", "Neighborhood", false],
              ["city", "City", false],
            ] as const
          ).map(([k, label, req]) => (
            <label key={k} className={k === "name" || k === "address" ? "sm:col-span-2" : ""}>
              <span className="mb-1 block text-[14px] font-semibold text-espresso">{label}{req && " (required)"}</span>
              <input className="input" required={req} value={manual[k]} onChange={(e) => setManual((m) => ({ ...m, [k]: e.target.value }))} />
            </label>
          ))}
          {err && <div className="sm:col-span-2"><ErrorNote>{err}</ErrorNote></div>}
          <div className="sm:col-span-2">
            <button className="btn-primary" disabled={busy || !manual.name.trim()}>{busy ? "Adding…" : "Add & rate"}</button>
          </div>
        </form>
      </details>
      </div>
    </div>
  );
}
