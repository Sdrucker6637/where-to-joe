"use client";

import { getStore } from "@/lib/data";
import { LocalStore } from "@/lib/data/localStore";
import { sampleCafes } from "@/lib/sampleData";

/** Local mode only: loads the fictional sample journal for exploration. */
export default function SampleDataButton() {
  const store = getStore();
  if (!(store instanceof LocalStore)) return null;
  return (
    <button
      className="btn-secondary"
      onClick={() => store.replaceAll({ cafes: sampleCafes(), visits: [], photos: [] })}
      data-testid="load-sample"
    >
      Leaf through a sample guide (fictional)
    </button>
  );
}
