"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { getStore } from "@/lib/data";
import { newId } from "@/lib/cafeFactory";
import { compressImage } from "@/lib/photos";
import type { Cafe, CafePhoto, Visit } from "@/lib/types";
import Icon from "./Icon";
import { ErrorNote } from "./States";

const today = () => new Date().toISOString().slice(0, 10);
const blank = () => ({ date: today(), notes: "", observations: "", reasonsToReturn: "" });

function fmtDate(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

/** Visit history, personal observations and photos for one cafe. */
export default function Visits({ cafe }: { cafe: Cafe }) {
  const store = useMemo(() => getStore(), []);
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [photos, setPhotos] = useState<CafePhoto[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [lightbox, setLightbox] = useState<CafePhoto | null>(null);

  useEffect(() => {
    const onErr = (e: Error) => {
      console.error(e);
      setErr("Couldn't load visit notes.");
      setVisits((v) => v ?? []);
    };
    const u1 = store.subscribeVisits(cafe.id, (v) => setVisits(v.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)), onErr);
    const u2 = store.subscribePhotos(cafe.id, (p) => setPhotos(p.sort((a, b) => b.createdAt - a.createdAt)), onErr);
    return () => {
      u1();
      u2();
    };
  }, [store, cafe.id]);

  function startEdit(v: Visit) {
    setEditingId(v.id);
    setForm({ date: v.date, notes: v.notes, observations: v.observations, reasonsToReturn: v.reasonsToReturn });
    setFiles([]);
    setOpen(true);
  }

  function reset() {
    setForm(blank());
    setFiles([]);
    setEditingId(null);
    setOpen(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const existing = visits?.find((v) => v.id === editingId);
      const visit: Visit = {
        id: editingId || newId("v"),
        cafeId: cafe.id,
        date: form.date || today(),
        notes: form.notes.trim(),
        observations: form.observations.trim(),
        reasonsToReturn: form.reasonsToReturn.trim(),
        createdAt: existing?.createdAt ?? Date.now(),
      };
      await store.saveVisit(visit);
      for (const f of files) {
        const dataUrl = await compressImage(f);
        await store.addPhoto({ id: newId("ph"), cafeId: cafe.id, visitId: visit.id, dataUrl, caption: "", createdAt: Date.now() });
      }
      reset();
    } catch (x) {
      console.error(x);
      setErr(x instanceof Error ? x.message : "Couldn't save the visit.");
    } finally {
      setBusy(false);
    }
  }

  async function removeVisit(v: Visit) {
    if (!confirm(`Delete the visit from ${fmtDate(v.date)}? Its photos stay in the gallery.`)) return;
    try {
      await store.deleteVisit(v.id);
    } catch {
      setErr("Couldn't delete that visit.");
    }
  }

  async function removePhoto(p: CafePhoto) {
    if (!confirm("Delete this photo?")) return;
    try {
      await store.deletePhoto(p.id);
      setLightbox(null);
    } catch {
      setErr("Couldn't delete that photo.");
    }
  }

  const field = (k: keyof ReturnType<typeof blank>, label: string, placeholder: string, rows = 2) => (
    <label className="block">
      <span className="label mb-1 block">{label}</span>
      <textarea className="input min-h-[3.5rem]" rows={rows} value={form[k]} placeholder={placeholder} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} />
    </label>
  );

  return (
    <section aria-labelledby="visits-title">
      <div className="heavy-rule flex flex-wrap items-end justify-between gap-3 pt-4">
        <h2 id="visits-title" className="section-title">Visits & <em className="text-terracotta">observations</em></h2>
        {!open && (
          <button className="btn-secondary btn-sm" onClick={() => { reset(); setOpen(true); }} data-testid="add-visit">
            <Icon name="plus" size={14} /> Log a visit
          </button>
        )}
      </div>
      {err && <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>}

      {open && (
        <form onSubmit={submit} className="mt-6 space-y-3 border-2 border-espresso bg-paper p-5" data-testid="visit-form">
          <p className="font-serif text-[30px] leading-none">{editingId ? "Edit visit" : "New visit"}</p>
          <label className="block max-w-[12rem]">
            <span className="label mb-1 block">Date visited</span>
            <input type="date" className="input" value={form.date} max={today()} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} required />
          </label>
          {field("notes", "Visit notes", "What you ordered, who you were with…")}
          {field("observations", "Personal observations", "The light at 4pm, the playlist, the regulars…", 3)}
          {field("reasonsToReturn", "Reasons to return", "The seasonal cortado; the back table by the window")}
          <label className="block">
            <span className="label mb-1 block">Photos</span>
            <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 6))} className="text-sm file:mr-3 file:rounded file:border file:border-line file:bg-ivory file:px-3 file:py-1.5 file:text-sm" />
            {files.length > 0 && <span className="mt-1 block text-[12.5px] text-muted">{files.length} photo{files.length > 1 ? "s" : ""} will be resized and attached.</span>}
          </label>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save visit"}</button>
            <button type="button" className="btn-ghost" onClick={reset}>Cancel</button>
          </div>
        </form>
      )}

      {visits === null ? (
        <p className="py-6 text-sm text-muted">Loading visits…</p>
      ) : visits.length === 0 && !open ? (
        <p className="mt-6 bg-crema px-5 py-6 text-[15px] text-roast">No visits logged yet. Record what you noticed — it makes the ratings worth trusting.</p>
      ) : (
        <ol className="divide-y-2 divide-espresso/10" data-testid="visit-list">
          {visits.map((v) => {
            const vp = photos.filter((p) => p.visitId === v.id);
            return (
              <li key={v.id} className="grid gap-2 py-5 sm:grid-cols-[9rem_1fr]">
                <div>
                  <p className="num font-serif text-[26px] leading-none text-terracotta-ink">{fmtDate(v.date)}</p>
                  <div className="mt-1 flex gap-1">
                    <button className="text-[12.5px] text-sage-ink underline underline-offset-2" onClick={() => startEdit(v)}>Edit</button>
                    <span className="text-muted">·</span>
                    <button className="text-[12.5px] text-muted underline underline-offset-2 hover:text-danger" onClick={() => removeVisit(v)}>Delete</button>
                  </div>
                </div>
                <div className="space-y-2 text-[14.5px]">
                  {v.notes && <p>{v.notes}</p>}
                  {v.observations && (
                    <p className="border-l-4 border-ochre pl-4 font-serif text-[22px] italic leading-snug text-espresso">“{v.observations}”</p>
                  )}
                  {v.reasonsToReturn && (
                    <p><span className="mr-2 rounded-full bg-forest px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-label text-cream">Return for</span>{v.reasonsToReturn}</p>
                  )}
                  {vp.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {vp.map((p) => (
                        <button key={p.id} onClick={() => setLightbox(p)} className="overflow-hidden rounded" aria-label="Open photo">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.dataUrl} alt={`Visit photo at ${cafe.name}`} className="h-20 w-24 object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-espresso/80 p-4" role="dialog" aria-label="Photo" onClick={() => setLightbox(null)}>
          <div className="max-h-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox.dataUrl} alt={`Photo at ${cafe.name}`} className="max-h-[80vh] w-auto" />
            <div className="mt-2 flex justify-between">
              <button className="btn btn-sm border-ivory/40 text-ivory" onClick={() => removePhoto(lightbox)}><Icon name="trash" size={14} /> Delete</button>
              <button className="btn btn-sm border-ivory bg-ivory text-espresso" onClick={() => setLightbox(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
