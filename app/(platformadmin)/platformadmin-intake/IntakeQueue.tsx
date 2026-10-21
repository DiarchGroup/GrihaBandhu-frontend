"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { crmStatusSchema, deliveryLabels, intakeHistorySchema, intakeSchema } from "@/lib/intake";

async function read(path: string) {
  const res = await fetch(path, { credentials: "include", cache: "no-store" });
  if (!res.ok) throw new Error("Enquiry records could not be loaded");
  return res.json();
}

export default function IntakeQueue() {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const enquiries = useQuery({ queryKey: ["intake", page], queryFn: async () => intakeSchema.parse(await read(`/api/intake?page=${page}`)), retry: false });
  const status = useQuery({ queryKey: ["intake-crm-status"], queryFn: async () => crmStatusSchema.parse(await read("/api/intake/crm-status")), retry: false });
  const history = useQuery({ queryKey: ["intake-history", selected], queryFn: async () => intakeHistorySchema.parse(await read(`/api/intake/${encodeURIComponent(selected!)}/history`)), enabled: !!selected, retry: false });

  async function sync(id: string) {
    setBusy(id); setMessage("");
    try {
      const res = await fetch(`/api/intake/${encodeURIComponent(id)}/crm-sync`, { method: "POST", credentials: "include" });
      const body = await res.json().catch(() => null);
      if (!res.ok || body?.status !== "synced") throw new Error(typeof body?.error === "string" ? body.error : "CRM handoff is unconfirmed. The enquiry remains saved.");
      setMessage("Enquiry saved in Diarch360. Manage sales stages, ownership and follow-up there.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "CRM handoff is unconfirmed."); }
    finally { await enquiries.refetch(); if (selected === id) await history.refetch(); setBusy(null); }
  }

  return <section className="space-y-5 text-white">
    <h1 className="text-3xl font-semibold">Enquiry intake</h1>
    <p className="max-w-3xl text-white/75">Public enquiries are saved here before one-way handoff. Diarch360 owns sales stages, assignment, follow-up tasks and their history.</p>
    {status.data?.enabled === false && <p role="status" className="rounded-xl border border-amber-400/40 p-4 text-amber-200">CRM handoff is disabled. Enquiries remain saved here.</p>}
    {status.isError && <p role="alert">CRM availability could not be checked. Handoff controls are unavailable.</p>}
    {enquiries.isPending && <p role="status">Loading enquiries…</p>}
    {enquiries.isError && <p role="alert">Enquiries could not be loaded. <button className="underline" onClick={() => enquiries.refetch()}>Retry</button></p>}
    {message && <p role="status" className="rounded-xl border border-white/30 p-4">{message}</p>}
    {enquiries.data?.length === 0 && <p>No enquiries on this page.</p>}
    <div className="grid gap-4">{enquiries.data?.map(item => <article key={item.id} className="space-y-3 rounded-2xl border border-white/20 bg-[#121214] p-5">
      <h2 className="text-xl font-semibold">{item.name}</h2><p className="break-all text-xs text-white/60">Reference: {item.id}</p>
      <p>{item.phone}{item.email ? ` · ${item.email}` : ""}</p>
      <p>{item.help_type} · {item.city ?? "City not provided"} · {item.plot_size ?? "Plot size not provided"}</p>
      <p className="text-sm text-white/70">Intent: {item.intent} · Timeframe: {item.timeframe ?? "Not provided"} · Source (self-reported): {item.source}</p>
      {item.message && <p className="whitespace-pre-wrap">{item.message}</p>}
      <p>CRM: {item.crm_delivery ? deliveryLabels[item.crm_delivery.status] ?? "Unknown handoff status" : "No handoff scheduled"} · Attempts: {item.crm_delivery?.attempts ?? 0}</p>
      {item.crm_delivery?.crm_lead_id && <p className="break-all text-sm">Diarch360 lead ID: {item.crm_delivery.crm_lead_id}</p>}
      <p className="text-sm text-white/60">Permission to respond and hand off: {item.consent_to_contact ? "Provided" : "Not recorded"}</p>
      <div className="flex flex-wrap gap-3">
        {item.crm_delivery && item.crm_delivery.status !== "synced" && <button disabled={!status.data?.enabled || !item.consent_to_contact || busy !== null} onClick={() => sync(item.id)} className="rounded-xl border border-amber-300 px-4 py-2 disabled:cursor-not-allowed disabled:opacity-40">{busy === item.id ? "Checking handoff…" : "Send to Diarch360"}</button>}
        <button onClick={() => setSelected(selected === item.id ? null : item.id)} className="rounded-xl border border-white/30 px-4 py-2">{selected === item.id ? "Hide intake history" : "View intake history"}</button>
      </div>
      {selected === item.id && <div className="space-y-2 border-t border-white/20 pt-3">
        {history.isPending && <p>Loading history…</p>}{history.isError && <p role="alert">History could not be loaded.</p>}
        {history.data?.map(event => <p key={event.id} className="break-all text-sm">{event.created_at} · {event.action}</p>)}
      </div>}
    </article>)}</div>
    <nav aria-label="Enquiry pages" className="flex items-center gap-4"><button disabled={page === 1} onClick={() => { setPage(p => p - 1); setSelected(null); }} className="rounded-xl border px-4 py-2 disabled:opacity-40">Previous</button><span>Page {page}</span><button disabled={!enquiries.data || enquiries.data.length < 20} onClick={() => { setPage(p => p + 1); setSelected(null); }} className="rounded-xl border px-4 py-2 disabled:opacity-40">Next</button></nav>
  </section>;
}
