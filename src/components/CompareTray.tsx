"use client";

import Link from "next/link";
import { useCafes } from "@/lib/cafes-context";
import { MAX_COMPARE, useCompare } from "@/lib/compare-context";
import Icon from "./Icon";

/** One slim line at the foot of the page: who's being compared, and go. */
export default function CompareTray() {
  const { ids, remove, clear } = useCompare();
  const { byId } = useCafes();
  const items = ids.map((id) => byId(id)).filter(Boolean);
  if (items.length === 0) return null;
  return (
    <div className="fixed inset-x-2 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 md:bottom-4 md:left-auto md:right-4 md:w-[30rem]" role="region" aria-label="Compare selection">
      <div className="flex items-center gap-2 bg-espresso py-1.5 pl-3 pr-1.5 text-paper shadow-float">
        <span className="figure shrink-0 text-[20px] text-sage">{items.length}<span className="text-[14px] text-paper/60">/{MAX_COMPARE}</span></span>
        <ul className="flex min-w-0 flex-1 gap-x-2 overflow-x-auto text-[14px] [scrollbar-width:none]">
          {items.map((s) => (
            <li key={s!.cafe.id} className="flex shrink-0 items-center">
              <span className="voice max-w-[8rem] truncate text-[15px]">{s!.cafe.name}</span>
              <button onClick={() => remove(s!.cafe.id)} aria-label={`Remove ${s!.cafe.name} from compare`} className="inline-flex h-8 w-7 items-center justify-center text-paper/60 hover:text-paper">
                <Icon name="close" size={11} />
              </button>
            </li>
          ))}
        </ul>
        <button onClick={clear} className="dept shrink-0 px-1.5 text-[13px] text-paper/70 hover:text-paper">Clear</button>
        <Link
          href="/compare"
          className={`btn btn-sm shrink-0 border-sage bg-sage text-espresso hover:bg-sage-wash ${items.length < 2 ? "pointer-events-none opacity-60" : ""}`}
          aria-disabled={items.length < 2}
        >
          Compare
        </Link>
      </div>
    </div>
  );
}
