"use client";

import Link from "next/link";
import { useCafes } from "@/lib/cafes-context";
import { MAX_COMPARE, useCompare } from "@/lib/compare-context";
import Icon from "./Icon";

export default function CompareTray() {
  const { ids, remove, clear } = useCompare();
  const { byId } = useCafes();
  const items = ids.map((id) => byId(id)).filter(Boolean);
  if (items.length === 0) return null;
  return (
    <div className="fixed inset-x-3 bottom-[4.25rem] z-30 md:bottom-5 md:left-auto md:right-5 md:w-[26rem]" role="region" aria-label="Compare selection">
      <div className="flex items-center gap-3 border-2 border-espresso bg-espresso px-4 py-3 text-cream shadow-[6px_6px_0_rgb(var(--terracotta))]">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-label text-ochre">Compare · {items.length}/{MAX_COMPARE}</p>
          <ul className="flex flex-wrap gap-x-2 text-[13px]">
            {items.map((s) => (
              <li key={s!.cafe.id} className="flex items-center gap-1">
                <span className="max-w-[9rem] truncate">{s!.cafe.name}</span>
                <button onClick={() => remove(s!.cafe.id)} aria-label={`Remove ${s!.cafe.name} from compare`} className="text-cream/60 hover:text-cream">
                  <Icon name="close" size={12} />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <button onClick={clear} className="text-[12px] text-cream/60 underline-offset-2 hover:text-cream hover:underline">Clear</button>
        <Link
          href="/compare"
          className={`btn btn-sm border-ochre bg-ochre text-espresso hover:bg-caramel ${items.length < 2 ? "pointer-events-none opacity-50" : ""}`}
          aria-disabled={items.length < 2}
        >
          Compare
        </Link>
      </div>
    </div>
  );
}
