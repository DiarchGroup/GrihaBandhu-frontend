"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { ArrowLeft, Check, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Phase = "details" | "verify";

const inputClassName = "h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#C9A24D]/60 focus:ring-2 focus:ring-[#C9A24D]/20";

async function post(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? `Request failed (${response.status})`);
  return data;
}

export default function DemoProjectPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("details");
  const [phone, setPhone] = useState("+91");
  const [projectName, setProjectName] = useState("My Demo Home");
  const [location, setLocation] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await post("/api/demo-project/otp", { phone, projectName, location });
      setPhase("verify");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send the verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const data = await post("/api/demo-project/otp/verify", { phone, code });
      if (typeof data?.projectId !== "string") throw new Error("The demo project was created without an id.");
      router.replace(`/dashboard?project=${encodeURIComponent(data.projectId)}`);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the demo project.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="relative isolate flex min-h-[calc(100dvh-92px)] flex-1 items-center justify-center overflow-hidden rounded-[26px] bg-[#1B0D22] px-4 py-7 font-sans sm:px-6">
      <div className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(180deg,rgba(32,13,42,0.12)_0%,rgba(25,12,31,0.35)_48%,rgba(14,7,18,0.68)_100%)]" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_40%,rgba(255,247,232,0.28),transparent_42%)]" aria-hidden="true" />

      <div className="w-full max-w-[600px] rounded-[24px] border border-white/10 bg-[#0a0a0a]/80 px-6 py-9 text-left shadow-[0_18px_50px_rgba(0,0,0,0.5)] backdrop-blur-md sm:px-12 sm:py-10">
        <div className="grid size-12 place-items-center rounded-full bg-[#C9A24D]/10 text-[#C9A24D]" aria-hidden="true">
          <Sparkles className="size-[22px]" strokeWidth={1.5} />
        </div>
        <h1 className="mt-6 text-[30px] font-medium leading-[1.12] tracking-[-0.035em] text-white sm:text-[36px]">
          Create your demo project
        </h1>
        <p className="mt-4 max-w-[470px] text-[13px] leading-6 text-white/60 sm:text-sm">
          Create a private project for trying the dashboard, AI Planner, and BOQ estimator. We verify your phone before adding you as the project homeowner.
        </p>

        {phase === "details" ? (
          <form className="mt-8 space-y-4" onSubmit={sendCode}>
            <Field label="Project name">
              <input value={projectName} onChange={(event) => setProjectName(event.target.value)} maxLength={120} required className={inputClassName} />
            </Field>
            <Field label="Location">
              <input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={160} required placeholder="Pune, Maharashtra" className={inputClassName} />
            </Field>
            <Field label="Indian mobile number">
              <input value={phone} onChange={(event) => setPhone(event.target.value.replace(/[^+\d]/g, ""))} inputMode="tel" placeholder="+919876543210" required className={inputClassName} />
            </Field>
            <Action error={error} busy={busy} label="Send verification code" />
          </form>
        ) : (
          <form className="mt-8 space-y-4" onSubmit={createProject}>
            <Field label={`Verification code sent to ${phone}`}>
              <input value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" required className={`${inputClassName} tracking-[0.35em]`} />
            </Field>
            <p className="text-xs leading-5 text-white/45">For local development, the code is printed in the backend terminal. A production deployment requires a configured SMS provider.</p>
            <Action error={error} busy={busy} label="Create demo project" />
            <button type="button" onClick={() => { setPhase("details"); setError(null); }} className="w-full text-xs text-[#C9A24D] hover:text-[#e5c66f]">Edit project details</button>
          </form>
        )}

        <Link href="/dashboard" className="mt-7 inline-flex items-center gap-2 text-[13px] text-white/55 hover:text-white">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to dashboard
        </Link>
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block text-[12px] font-medium text-white/75"><span className="mb-2 block">{label}</span>{children}</label>;
}

function Action({ error, busy, label }: { error: string | null; busy: boolean; label: string }) {
  return <>
    {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200">{error}</p>}
    <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[13px] bg-[#C9A24D] px-5 text-[13px] font-semibold text-black transition hover:bg-[#d9b556] disabled:cursor-not-allowed disabled:opacity-60">
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Check className="size-4" aria-hidden="true" />}
      {busy ? "Please wait…" : label}
    </button>
  </>;
}
