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
      <div className="flex items-center gap-3 rounded-sm bg-espresso px-4 py-3 text-paper shadow-float">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-caramel">Comparing {items.length} of {MAX_COMPARE}</p>
          <ul className="flex flex-wrap gap-x-2 text-[13px]">
            {items.map((s) => (
              <li key={s!.cafe.id} className="flex items-center gap-1">
                <span className="max-w-[9rem] truncate text-[14px]">{s!.cafe.name}</span>
                <button onClick={() => remove(s!.cafe.id)} aria-label={`Remove ${s!.cafe.name} from compare`} className="inline-flex h-7 w-7 items-center justify-center text-paper/70 hover:text-paper">
                  <Icon name="close" size={12} />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <button onClick={clear} className="min-h-[2.25rem] px-1 text-[14px] text-paper/75 underline-offset-2 hover:text-paper hover:underline">Clear</button>
        <Link
          href="/compare"
          className={`btn btn-sm border-sage bg-sage text-espresso hover:bg-sage-wash ${items.length < 2 ? "pointer-events-none opacity-60" : ""}`}
          aria-disabled={items.length < 2}
        >
          Compare
        </Link>
      </div>
    </div>
  );
}
