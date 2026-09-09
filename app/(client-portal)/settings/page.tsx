"use client";

import { useState, useEffect } from "react";
import { Settings, User, Bell, ShieldAlert, Check, Calendar, ShieldCheck, Smartphone, Eye, HelpCircle, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentUser } from "@/lib/me";
import { markProjectDetailsFilled } from "@/lib/demo";

type ProjectSettingsData = {
  projectName: string;
  projectLocation: string;
  autoDisbursement: boolean;
  approvalLimit: number;
  notifyWhatsapp: boolean;
  notifyWeather: boolean;
  notifySurveillance: boolean;
  vastuLevel: "strict" | "moderate" | "none";
};

export default function SettingsPage() {
  const [toastText, setToastText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Load user data
  const { data: user } = useQuery<any>({
    queryKey: ["auth-me"],
    queryFn: fetchCurrentUser,
  });

  // Settings states
  const [settings, setSettings] = useState<ProjectSettingsData>({
    projectName: "Villa Patna Phase 1 Concept",
    projectLocation: "Ranchi, Jharkhand",
    autoDisbursement: false,
    approvalLimit: 500000,
    notifyWhatsapp: true,
    notifyWeather: true,
    notifySurveillance: false,
    vastuLevel: "strict"
  });

  // Load from localstorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("grihabandhu_project_settings");
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse settings", e);
      }
    }
  }, []);

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      localStorage.setItem("grihabandhu_project_settings", JSON.stringify(settings));
      markProjectDetailsFilled();
      setSaving(false);
      showToast("Project Configuration & Details Saved! Demo restriction unlocked.");
    }, 800);
  };

  return (
    <div className="space-y-8 font-sans pb-12 text-[#111111] animate-fadeIn">
      {/* TOAST SYSTEM */}
      {toastText && (
        <div className="fixed top-6 right-6 z-[9999] flex max-w-[360px] items-center gap-3 bg-white text-[#111111] px-5 py-4 rounded-[16px] border border-[#E5E7EB] shadow-[0_20px_40px_rgba(0,0,0,0.08)] animate-fadeIn">
          <span className="grid size-6 place-items-center rounded-full bg-[#22C55E]/10 text-[#22C55E]">
            <Check className="size-3.5" />
          </span>
          <span className="font-inter text-sm font-semibold">{toastText}</span>
        </div>
      )}

      {/* HEADER COMMAND BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E5E7EB] pb-6">
        <div>
          <span className="font-mono text-[9px] font-bold text-[#D6A34A] bg-[#D6A34A]/10 px-2.5 py-0.5 rounded-full border border-[#D6A34A]/20 uppercase tracking-widest">
            PROJECT OPERATIONS PROFILE
          </span>
          <h1 className="mt-2 text-[48px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none">Project Settings</h1>
          <p className="mt-2 text-base text-[#6B7280]">
            Customize escrow automations, milestone certifications, WhatsApp alerts, and drone telemetry permissions.
          </p>
        </div>

        {/* METADATA CORNER widgets */}
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase text-[#6B7280] font-bold">
          <div className="flex items-center gap-1.5 bg-[#FAFAF8] border border-[#E5E7EB] px-3.5 py-2.5 rounded-[16px] shadow-sm">
            <Calendar className="size-3.5 text-[#D6A34A]" />
            <span>02 Jul 2026</span>
          </div>
          <div className="flex items-center gap-1.5 bg-[#22C55E]/10 border border-[#22C55E]/20 px-3.5 py-2.5 rounded-[16px] text-[#22C55E] shadow-sm">
            <ShieldCheck className="size-3.5 text-[#22C55E] shrink-0" />
            <span>Encrypted</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        {/* LEFT COLUMN: PRIMARY SETTINGS GROUPS */}
        <div className="space-y-8">
          {/* PROFILE INFO CARD */}
          <div className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-6">
            <h3 className="font-sans text-base font-bold text-[#111111] flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
              <User className="size-4.5 text-[#D6A34A]" />
              <span>Project Identity Parameters</span>
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Project Owner Name</label>
                <input
                  type="text"
                  value={user?.name || "Ranjan Ojha"}
                  disabled
                  className="w-full h-11 border border-[#E5E7EB] bg-[#FAFAF8] rounded-xl px-4 text-xs font-inter text-[#6B7280] outline-none cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Email Coordinates</label>
                <input
                  type="text"
                  value={user?.email || "ranjan@example.com"}
                  disabled
                  className="w-full h-11 border border-[#E5E7EB] bg-[#FAFAF8] rounded-xl px-4 text-xs font-inter text-[#6B7280] outline-none cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Project Title</label>
                <input
                  type="text"
                  value={settings.projectName}
                  onChange={(e) => setSettings({ ...settings, projectName: e.target.value })}
                  className="w-full h-11 border border-[#E5E7EB] bg-white rounded-xl px-4 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Site Coordinates (Location)</label>
                <input
                  type="text"
                  value={settings.projectLocation}
                  onChange={(e) => setSettings({ ...settings, projectLocation: e.target.value })}
                  className="w-full h-11 border border-[#E5E7EB] bg-white rounded-xl px-4 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A]"
                  required
                />
              </div>
            </div>
          </div>

          {/* ESCROW DISBURSEMENT AUTOMATIONS */}
          <div className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-6">
            <h3 className="font-sans text-base font-bold text-[#111111] flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
              <ShieldAlert className="size-4.5 text-[#D6A34A]" />
              <span>Smart Escrow Disbursement Automations</span>
            </h3>

            <div className="space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="block font-inter text-xs font-bold text-[#111111]">Auto-Disburse Certified Milestones</span>
                  <p className="text-[11px] text-[#6B7280] leading-relaxed max-w-md">
                    Automatically disburse funds from Escrow pool to contractors once photo logs are certified by structural audits.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, autoDisbursement: !settings.autoDisbursement })}
                  className={`w-11 h-6 rounded-full p-0.5 cursor-pointer transition-colors duration-200 shrink-0 ${
                    settings.autoDisbursement ? "bg-[#111111]" : "bg-neutral-200"
                  }`}
                >
                  <div className={`size-5 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                    settings.autoDisbursement ? "translate-x-5" : "translate-x-0"
                  }`} />
                </button>
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="block font-inter text-[10px] font-bold uppercase tracking-wider text-[#6B7280]">Automatic Approval Threshold limit</label>
                <select
                  value={settings.approvalLimit}
                  onChange={(e) => setSettings({ ...settings, approvalLimit: Number(e.target.value) })}
                  className="w-full h-11 border border-[#E5E7EB] rounded-xl px-4 text-xs font-inter text-[#111111] bg-white outline-none focus:border-[#D6A34A]"
                  disabled={!settings.autoDisbursement}
                >
                  <option value={100000}>₹1.0 Lakh limit</option>
                  <option value={500000}>₹5.0 Lakh limit</option>
                  <option value={1000000}>₹10.0 Lakh limit</option>
                </select>
                <p className="text-[9px] text-[#6B7280] font-mono leading-relaxed uppercase">
                  Any disbursement above this value will require multi-signature manual project owner clearance.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ADDITIONAL FLAGS */}
        <div className="space-y-8">
          {/* VASTU AND COMMUNICATIONS */}
          <div className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-6">
            <h3 className="font-sans text-base font-bold text-[#111111] flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
              <Bell className="size-4.5 text-[#D6A34A]" />
              <span>Surveillance & Telemetry Alerts</span>
            </h3>

            <div className="space-y-4">
              {[
                { key: "notifyWhatsapp", label: "WhatsApp PDF Reports", desc: "Weekly summaries sent to registered mobile." },
                { key: "notifyWeather", label: "Meteorological Alerts", desc: "High temperature/precipitation risk warnings." },
                { key: "notifySurveillance", label: "Surveillance Clip Sync", desc: "Clips of delivery trucks or visitor entry." }
              ].map((flag) => (
                <div key={flag.key} className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="block font-inter text-[11px] font-bold text-[#111111]">{flag.label}</span>
                    <p className="text-[9px] text-[#6B7280] leading-relaxed max-w-[180px]">{flag.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, [flag.key]: !settings[flag.key as keyof ProjectSettingsData] })}
                    className={`w-9 h-5 rounded-full p-0.5 cursor-pointer transition-colors duration-200 shrink-0 ${
                      settings[flag.key as keyof ProjectSettingsData] ? "bg-[#111111]" : "bg-neutral-200"
                    }`}
                  >
                    <div className={`size-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                      settings[flag.key as keyof ProjectSettingsData] ? "translate-x-4" : "translate-x-0"
                    }`} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* VASTU RIGOR LIMITS */}
          <div className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] space-y-4">
            <span className="text-[10px] font-mono font-bold text-[#6B7280] uppercase tracking-wider block">Vastu Audit Rigor level</span>
            
            <div className="grid grid-cols-3 gap-2 pt-1">
              {[
                { id: "strict", label: "Strict" },
                { id: "moderate", label: "Moderate" },
                { id: "none", label: "Disabled" }
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSettings({ ...settings, vastuLevel: v.id as any })}
                  className={`py-2 rounded-xl text-[10px] font-bold font-inter cursor-pointer transition-all border ${
                    settings.vastuLevel === v.id 
                      ? "bg-[#111111] border-transparent text-white shadow-sm" 
                      : "border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-neutral-50"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {/* ACTION BUTTON */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] text-white text-xs font-bold font-inter h-11 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-sm disabled:opacity-60"
            >
              {saving ? "Saving Profile..." : "Save Settings Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
