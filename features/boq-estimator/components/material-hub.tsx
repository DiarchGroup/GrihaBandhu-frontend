"use client";

import { useState, useEffect } from "react";
import {
  Boxes,
  Grid3x3,
  ShowerHead,
  PaintRoller,
  DoorOpen,
  Sofa,
  HardHat,
  ChevronRight,
  Download,
  Headphones,
  ShieldCheck,
  Tag,
  Truck,
  BadgeCheck,
  Loader2,
} from "lucide-react";
import { Select } from "@/components/ui/select";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

// ─── Category list rows ─────────────────────────────────────────────────────
const categoryRows = [
  { icon: Boxes, title: "Structural materials", desc: "Bricks, blocks, cement, steel, TMT", items: 12 },
  { icon: Grid3x3, title: "Flooring", desc: "Tiles, marble, granite, kota stone", items: 48 },
  { icon: ShowerHead, title: "Sanitary and bath", desc: "Fittings, sanitaryware, accessories", items: 36 },
  { icon: PaintRoller, title: "Paint and finishes", desc: "Paints, textures, primers, coatings", items: 28 },
  { icon: DoorOpen, title: "Doors and windows", desc: "UPVC, aluminium, hardware", items: 24 },
  { icon: Sofa, title: "Modular and interior", desc: "Modular kitchen, wardrobes, décor", items: 16 },
  { icon: HardHat, title: "Other materials", desc: "Adhesives, chemicals, misc.", items: 20 },
];

// ─── Live BOQ estimate line items ───────────────────────────────────────────
const boqLines = [
  { label: "Civil and structural", value: "₹38.4L", dot: "bg-[#0B3B25]" },
  { label: "Flooring and tiling", value: "₹8.2L", dot: "bg-emerald-500" },
  { label: "Sanitary and plumbing", value: "₹6.8L", dot: "bg-teal-500" },
  { label: "Electrical and wiring", value: "₹5.4L", dot: "bg-blue-500" },
  { label: "Modular kitchen", value: "₹9.6L", dot: "bg-amber-500" },
  { label: "Doors and windows (UPVC)", value: "₹7.8L", dot: "bg-purple-500" },
  { label: "Paint and finishes", value: "₹4.2L", dot: "bg-pink-500" },
  { label: "Interior design", value: "₹4.4L", dot: "bg-orange-500" },
  { label: "Architect and PM fees", value: "₹5.4L", dot: "bg-neutral-600" },
];

// ─── Trust badges ───────────────────────────────────────────────────────────
const trustBadges = [
  { icon: ShieldCheck, title: "Verified Quality", desc: "Lab tested & certified" },
  { icon: Tag, title: "Best Prices", desc: "Direct from suppliers" },
  { icon: Truck, title: "Timely Delivery", desc: "On-site assurance" },
  { icon: BadgeCheck, title: "Warranty Support", desc: "Up to 10 years" },
];

const categories = ["All", "Cement", "Steel", "Aggregate", "Finish"] as const;

export function MaterialHub() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const categoryParam = searchParams ? searchParams.get("category") : null;
  const initialCategory = categories.find(c => c.toLowerCase() === categoryParam?.toLowerCase()) || "All";
  const [activeCategory, setActiveCategory] = useState<string>(initialCategory);

  useEffect(() => {
    if (categoryParam) {
      const matched = categories.find(c => c.toLowerCase() === categoryParam.toLowerCase());
      if (matched) setActiveCategory(matched);
    } else {
      setActiveCategory("All");
    }
  }, [categoryParam]);

  const handleCategoryClick = (cat: string) => {
    setActiveCategory(cat);
    
    const currentSearch = typeof window !== "undefined" ? window.location.search : "";
    const params = new URLSearchParams(currentSearch);
    
    if (cat === "All") {
      params.delete("category");
    } else {
      params.set("category", cat.toLowerCase());
    }
    
    const newQuery = params.toString();
    const newPath = newQuery ? `${pathname}?${newQuery}` : pathname;
    
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", newPath);
    }
    router.push(newPath);
  };

  const { data: materialsData, isLoading } = useQuery({
    queryKey: ["materials", activeCategory],
    queryFn: async () => {
      const res = await fetch(`/api/materials?category=${activeCategory.toLowerCase()}`);
      if (!res.ok) throw new Error("Failed to fetch materials");
      return res.json();
    },
    enabled: activeCategory !== "All",
  });

  return (
    <div className="font-sans text-[#111111] pb-8 animate-fadeIn">
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_380px]">

        {/* ── LEFT: Header + chips + category list ─────────────────────────── */}
        <div className="space-y-4 sm:space-y-5">
          {/* Header */}
          <div>
            <h1 className="font-sans text-[18px] sm:text-[29px] lg:text-[30px] font-extrabold tracking-[-0.04em] text-[#111111] leading-none uppercase">
              Material Hub
            </h1>
            <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#6B7280] leading-relaxed max-w-lg">
              Browse verified materials. Select products and watch your BOQ cost update instantly.
            </p>
          </div>

          {/* Category selector — dropdown on mobile, chips on sm+ */}
          <div className="sm:hidden">
            <Select
              options={categories.map((c) => ({ value: c, label: c }))}
              value={activeCategory}
              onChange={handleCategoryClick}
              aria-label="Category"
              buttonClassName="rounded-sm border-[#E5E7EB] text-[12px] font-semibold text-[#111111] focus:border-[#0B3B25] focus:ring-[#0B3B25]/10"
            />
          </div>
          <div className="hidden sm:flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleCategoryClick(cat)}
                  type="button"
                  className={`shrink-0 rounded-sm border px-3 py-1.5 text-[12px] font-semibold transition-all cursor-pointer ${
                    active
                      ? "border-[#0B3B25] bg-[#F0FDF4] text-[#0B3B25]"
                      : "border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#0B3B25]/40 hover:text-[#0B3B25]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Filtered Catalog or Category List */}
          {activeCategory !== "All" ? (
            <div className="space-y-4">
              <h2 className="text-[16px] sm:text-[18px] font-extrabold text-[#111111] uppercase tracking-wider">
                Filtered Catalog
              </h2>
              {isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="size-6 animate-spin text-[#0B3B25]" />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {materialsData?.materials?.map((mat: any) => (
                    <div key={mat.id} className="p-4 bg-white border border-[#E5E7EB] rounded-2xl shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold text-[#111111]">{mat.name}</h4>
                          <span className="text-[10px] font-bold text-[#0B3B25] bg-[#F0FDF4] px-2 py-0.5 rounded-md uppercase shrink-0">
                            ₹{mat.rateInr}/{mat.unit}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B7280] mt-1.5 leading-relaxed">{mat.description}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-[#FAFAF8] pt-3">
                        <span className="text-[10px] font-mono text-[#9CA3AF] uppercase">ID: {mat.id}</span>
                        <button type="button" className="text-xs font-bold text-[#0B3B25] hover:underline cursor-pointer">
                          Select Brand
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Category list rows */
            <div className="space-y-2 sm:space-y-3">
              {categoryRows.map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.title}
                    type="button"
                    className="w-full flex items-center gap-3 sm:gap-4 bg-white border border-[#E5E7EB] rounded-2xl px-3.5 sm:px-5 py-3.5 sm:py-4 text-left shadow-sm hover:border-[#0B3B25]/30 hover:shadow-md transition-all cursor-pointer group"
                  >
                    <span className="grid size-10 sm:size-11 place-items-center rounded-xl bg-[#F0FDF4] text-[#0B3B25] shrink-0">
                      <Icon className="size-[18px] sm:size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] sm:text-[14px] font-bold text-[#111111] truncate">{row.title}</p>
                      <p className="text-[11px] sm:text-[11.5px] text-[#9CA3AF] truncate">{row.desc}</p>
                    </div>
                    <span className="text-[11px] sm:text-[11.5px] font-medium text-[#6B7280] whitespace-nowrap shrink-0 hidden min-[420px]:block">
                      {row.items} items
                    </span>
                    <ChevronRight className="size-4 text-[#9CA3AF] group-hover:text-[#0B3B25] shrink-0 transition-colors" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ── RIGHT: Live BOQ estimate + help card ─────────────────────────── */}
        <div className="space-y-4 sm:space-y-6 lg:sticky lg:top-4 self-start">
          {/* Live BOQ estimate */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h2 className="text-[14px] sm:text-[15px] font-extrabold text-[#111111]">Live BOQ estimate</h2>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[10px] sm:text-[11px] font-bold text-[#111111] px-2.5 sm:px-3 py-1 sm:py-1.5 hover:bg-[#F9FAFB] transition-colors cursor-pointer shadow-sm"
              >
                <Download className="size-3.5 text-[#6B7280]" /> Export
              </button>
            </div>

            {/* Line items */}
            <div className="space-y-2 sm:space-y-3">
              {boqLines.map((line) => (
                <div key={line.label} className="flex items-center gap-2.5">
                  <span className={`size-2 rounded-full shrink-0 ${line.dot}`} />
                  <span className="text-[11px] sm:text-[12px] text-[#6B7280] flex-1 truncate">{line.label}</span>
                  <strong className="text-[11px] sm:text-[12px] font-bold text-[#111111] whitespace-nowrap">{line.value}</strong>
                </div>
              ))}
            </div>

            {/* GST line */}
            <div className="flex items-center justify-between border-t border-[#E5E7EB] mt-3 sm:mt-4 pt-3">
              <span className="text-[11px] sm:text-[12px] text-[#9CA3AF]">GST (18%)</span>
              <strong className="text-[11px] sm:text-[12px] font-bold text-[#111111]">₹14.4L</strong>
            </div>

            {/* Total project cost */}
            <div className="mt-3 sm:mt-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[12px] sm:text-[13px] font-bold text-[#111111]">Total project cost</p>
                <p className="text-[9px] sm:text-[10px] text-[#6B7280] mt-0.5">Based on current material selection</p>
              </div>
              <span className="text-[18px] sm:text-[22px] font-extrabold text-[#0B3B25] tracking-tight whitespace-nowrap">₹94.8L</span>
            </div>
          </div>

          {/* Need help choosing materials */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 shadow-sm">
            <h3 className="text-[14px] sm:text-[15px] font-extrabold text-[#111111]">Need help choosing materials?</h3>
            <p className="text-[11px] sm:text-[12px] text-[#6B7280] mt-1 leading-relaxed">
              Connect with our experts for recommendations.
            </p>
            <button
              type="button"
              className="mt-3 sm:mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white text-[12px] sm:text-[13px] font-bold text-[#111111] py-1.5 sm:py-2 hover:bg-[#F0FDF4] hover:border-[#0B3B25]/30 transition-colors cursor-pointer shadow-sm"
            >
              <Headphones className="size-4 text-[#0B3B25]" /> Talk to Expert
            </button>
          </div>
        </div>
      </div>

      {/* ── BOTTOM: Trust badges strip ─────────────────────────────────────── */}
      <div className="mt-4 sm:mt-6 bg-white border border-[#E5E7EB] rounded-2xl shadow-sm grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#F3F4F6] overflow-hidden">
        {trustBadges.map((b) => {
          const Icon = b.icon;
          return (
            <div key={b.title} className="flex items-center gap-2.5 sm:gap-3 bg-white px-3 sm:px-5 py-3 sm:py-4">
              <span className="grid size-8 sm:size-9 place-items-center rounded-lg bg-[#F0FDF4] text-[#0B3B25] shrink-0">
                <Icon className="size-3.5 sm:size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-[12px] font-bold text-[#111111] leading-tight">{b.title}</p>
                <p className="text-[10px] sm:text-[10.5px] text-[#9CA3AF] leading-tight mt-0.5">{b.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
