"use client";

import { useState } from "react";
import { 
  Users, 
  Search, 
  Phone, 
  MessageSquare, 
  ShieldCheck, 
  Check, 
  Calendar, 
  Star, 
  MapPin, 
  HardHat, 
  FileText, 
  Sparkles,
  ExternalLink,
  Plus
} from "lucide-react";

type Contractor = {
  id: string;
  name: string;
  role: string;
  rating: number;
  phone: string;
  avatar: string;
  status: "active" | "available" | "busy";
  projectsCompleted: number;
  specialty: string;
  compliance: {
    rera: boolean;
    laborLicense: boolean;
    insurance: boolean;
    gst: boolean;
  };
};

const initialContractors: Contractor[] = [
  {
    id: "c-1",
    name: "Ramesh Contractors",
    role: "Civil & Structural Contractor",
    rating: 4.8,
    phone: "+91 98765 43213",
    avatar: "RC",
    status: "active",
    projectsCompleted: 24,
    specialty: "Reinforced Concrete, Excavations, Masonry",
    compliance: { rera: true, laborLicense: true, insurance: true, gst: true }
  },
  {
    id: "c-2",
    name: "Verma Electrics",
    role: "Electrical Systems Engineer",
    rating: 4.9,
    phone: "+91 98765 43214",
    avatar: "VE",
    status: "available",
    projectsCompleted: 42,
    specialty: "Conduit wiring, Panel boards, Smart home sync",
    compliance: { rera: true, laborLicense: true, insurance: true, gst: true }
  },
  {
    id: "c-3",
    name: "Sinha Plumbing & Sanitary",
    role: "Plumbing & Drainage Contractor",
    rating: 4.7,
    phone: "+91 98765 43215",
    avatar: "SP",
    status: "active",
    projectsCompleted: 18,
    specialty: "High-pressure piping, Vastu sewage layout, Water lines",
    compliance: { rera: false, laborLicense: true, insurance: true, gst: true }
  },
  {
    id: "c-4",
    name: "Elite Interior Finishes",
    role: "Premium Woodwork & Finishes",
    rating: 4.9,
    phone: "+91 98765 43216",
    avatar: "EF",
    status: "available",
    projectsCompleted: 35,
    specialty: "Veneer cabinetry, Italian marble install, Wall textures",
    compliance: { rera: true, laborLicense: true, insurance: true, gst: true }
  }
];

export default function ContractorsPage() {
  const [contractors, setContractors] = useState<Contractor[]>(initialContractors);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<"all" | "active" | "available">("all");
  const [toastText, setToastText] = useState<string | null>(null);
  const [showConsultModal, setShowConsultModal] = useState(false);
  const [consultName, setConsultName] = useState("");
  const [consultTrade, setConsultTrade] = useState("Civil");

  const showToast = (msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3000);
  };

  const filteredContractors = contractors.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.specialty.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (selectedFilter === "all") return matchesSearch;
    return matchesSearch && c.status === selectedFilter;
  });

  const getStatusBadge = (status: Contractor["status"]) => {
    if (status === "active") {
      return "bg-[#22C55E]/10 border-[#22C55E]/20 text-[#22C55E]";
    }
    if (status === "available") {
      return "bg-[#D6A34A]/10 border-[#D6A34A]/20 text-[#D6A34A]";
    }
    return "bg-neutral-500/10 border-neutral-500/20 text-neutral-600";
  };

  const handleRequestConsult = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultName.trim()) return;
    showToast(`Request submitted for ${consultTrade} dispatch. Assisting...`);
    setShowConsultModal(false);
    setConsultName("");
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
            VERIFIED PARTNER NETWORK
          </span>
          <h1 className="mt-2 text-[48px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none">Contractor Network</h1>
          <p className="mt-2 text-base text-[#6B7280]">
            Review certified specialists, safety audits, labor compliance, and instant communication dispatch.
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
            <span>All Audited</span>
          </div>
        </div>
      </div>

      {/* FILTER & CONTROL BAR */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white border border-[#E5E7EB] rounded-[20px] p-5 shadow-[0_8px_30px_rgba(0,0,0,0.02)]">
        {/* Search */}
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#6B7280]" />
          <input
            type="text"
            placeholder="Search contractors, trades, specialties..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-[16px] border border-[#E5E7EB] bg-white text-xs font-inter outline-none focus:border-[#D6A34A] transition-all placeholder-[#6B7280] shadow-sm"
          />
        </div>

        {/* Filters and Dispatch Button */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto justify-end">
          <div className="inline-flex items-center gap-1 bg-[#FAFAF8] border border-[#E5E7EB] rounded-xl p-1 shrink-0">
            {[
              { id: "all", label: "All Network" },
              { id: "active", label: "On Site" },
              { id: "available", label: "Available" }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedFilter(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-lg text-[10px] font-bold font-inter cursor-pointer transition-all whitespace-nowrap uppercase tracking-wider ${
                  selectedFilter === tab.id 
                    ? "bg-[#111111] text-white shadow-sm" 
                    : "text-[#6B7280] hover:text-[#111111]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowConsultModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] text-white text-xs font-bold font-inter px-4.5 h-11 hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
          >
            <Plus className="size-4" /> Dispatch Request
          </button>
        </div>
      </div>

      {/* CONTRACTORS GRID */}
      <div className="grid gap-6 md:grid-cols-2">
        {filteredContractors.map((c) => (
          <div 
            key={c.id}
            className="bg-white border border-[#E5E7EB] rounded-[24px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.02)] transition-all duration-300 hover:shadow-[0_20px_40px_rgba(0,0,0,0.05)] hover:-translate-y-1 flex flex-col justify-between"
          >
            {/* Header info */}
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-[#D6A34A]/10 border border-[#D6A34A]/15 text-sm font-bold text-[#D6A34A] shadow-sm">
                    {c.avatar}
                  </span>
                  <div>
                    <h3 className="font-sans text-base font-bold text-[#111111] leading-snug">{c.name}</h3>
                    <p className="text-xs text-[#6B7280] font-inter mt-0.5">{c.role}</p>
                  </div>
                </div>

                <span className={`px-2.5 py-0.5 border text-[9px] font-bold rounded-full select-none capitalize ${getStatusBadge(c.status)}`}>
                  {c.status === "active" ? "On Site" : c.status}
                </span>
              </div>

              {/* Specialty & Stats */}
              <div className="space-y-2 pt-2 border-t border-neutral-100">
                <p className="text-xs text-[#111111] font-inter leading-relaxed">
                  <span className="font-bold text-[#6B7280]">Focus:</span> {c.specialty}
                </p>
                
                <div className="flex items-center gap-4 text-[10px] font-mono font-bold text-[#6B7280] uppercase mt-2">
                  <div className="flex items-center gap-1">
                    <Star className="size-3.5 fill-[#D6A34A] text-[#D6A34A]" />
                    <span className="text-[#111111]">{c.rating}</span>
                  </div>
                  <span>·</span>
                  <div>
                    <span>{c.projectsCompleted} Projects Completed</span>
                  </div>
                </div>
              </div>

              {/* Compliance dossier */}
              <div className="bg-[#FAFAF8] rounded-xl p-3 border border-[#E5E7EB] mt-3 space-y-1.5 text-[9px] font-mono font-bold uppercase tracking-wider text-[#6B7280]">
                <span className="block text-[8px] text-[#6B7280] mb-1 font-bold">Labor & Legal Dossier</span>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`size-2.5 rounded-full flex items-center justify-center text-[7px] text-white ${c.compliance.rera ? "bg-[#22C55E]" : "bg-[#6B7280]/20"}`}>
                      {c.compliance.rera ? "✓" : "—"}
                    </span>
                    <span>RERA Compliant</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`size-2.5 rounded-full flex items-center justify-center text-[7px] text-white ${c.compliance.laborLicense ? "bg-[#22C55E]" : "bg-[#6B7280]/20"}`}>
                      {c.compliance.laborLicense ? "✓" : "—"}
                    </span>
                    <span>Labor License</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`size-2.5 rounded-full flex items-center justify-center text-[7px] text-white ${c.compliance.insurance ? "bg-[#22C55E]" : "bg-[#6B7280]/20"}`}>
                      {c.compliance.insurance ? "✓" : "—"}
                    </span>
                    <span>CAR Insurance</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className={`size-2.5 rounded-full flex items-center justify-center text-[7px] text-white ${c.compliance.gst ? "bg-[#22C55E]" : "bg-[#6B7280]/20"}`}>
                      {c.compliance.gst ? "✓" : "—"}
                    </span>
                    <span>GST Registered</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2.5 mt-6 pt-4 border-t border-neutral-100">
              <a 
                href={`tel:${c.phone}`}
                onClick={() => showToast(`Dialing contractor ${c.name}...`)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold font-inter text-[#111111] h-10 hover:bg-neutral-50 cursor-pointer transition-colors shadow-sm"
              >
                <Phone className="size-3.5 text-[#6B7280]" />
                Call Agent
              </a>
              <a 
                href={`https://wa.me/${c.phone.replace(/[^0-9]/g, "")}`}
                onClick={() => showToast(`Opening secure WhatsApp chat with ${c.name}...`)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold font-inter text-[#111111] h-10 hover:bg-neutral-50 cursor-pointer transition-colors shadow-sm"
              >
                <MessageSquare className="size-3.5 text-[#6B7280]" />
                Message
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* DISPATCH REQUEST MODAL */}
      {showConsultModal && (
        <div className="fixed inset-0 z-[10000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl border border-[#E5E7EB] p-6 space-y-6 text-left">
            <div className="space-y-1 border-b border-[#E5E7EB] pb-4">
              <h3 className="font-sans text-lg font-bold text-[#111111]">Request Contractor Dispatch</h3>
              <p className="text-xs text-[#6B7280] font-inter">Let AI source, interview, and match local audited contractors.</p>
            </div>

            <form onSubmit={handleRequestConsult} className="space-y-4">
              <div className="space-y-2">
                <label className="block font-inter text-xs font-bold text-[#111111]">Scope / Category</label>
                <select
                  value={consultTrade}
                  onChange={(e) => setConsultTrade(e.target.value)}
                  className="w-full h-11 border border-[#E5E7EB] rounded-xl px-4 text-xs font-inter text-[#111111] bg-white outline-none focus:border-[#D6A34A]"
                >
                  <option value="Civil & Concrete">Civil & Concrete</option>
                  <option value="Electrical Systems">Electrical Systems</option>
                  <option value="Plumbing & Sanitary">Plumbing & Sanitary</option>
                  <option value="Finishings & Paints">Finishings & Paints</option>
                  <option value="Carpentry & Woodwork">Carpentry & Woodwork</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="block font-inter text-xs font-bold text-[#111111]">Site Manager Note</label>
                <textarea
                  placeholder="e.g. Need immediate concrete casting team for GF slab slab reinforcements..."
                  value={consultName}
                  onChange={(e) => setConsultName(e.target.value)}
                  className="w-full h-24 border border-[#E5E7EB] rounded-xl p-4 text-xs font-inter text-[#111111] outline-none focus:border-[#D6A34A] placeholder-[#6B7280]"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowConsultModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-[#6B7280] hover:text-[#111111] hover:bg-neutral-50 rounded-xl border border-[#E5E7EB] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#111111] hover:opacity-90 text-xs font-bold text-white rounded-xl transition-colors cursor-pointer shadow-sm"
                >
                  Dispatch Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
