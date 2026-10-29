"use client";

import { useState } from "react";
import { Package, Percent, Truck } from "lucide-react";
import MaterialsView from "./MaterialsView";
import SuppliersView from "./SuppliersView";
import GstView from "./GstView";

const TABS = [
  { key: "materials", label: "Materials", icon: Package },
  { key: "suppliers", label: "Suppliers", icon: Truck },
  { key: "gst", label: "GST", icon: Percent },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function CatalogueTabs({ canManageGst = false }: { canManageGst?: boolean }) {
  const [tab, setTab] = useState<TabKey>("materials");

  // Handed to the active view so it can place the bar under its own KPI row —
  // the stat values track that view's filtered rows, so the cards can't be
  // hoisted up here without hoisting the fetching with them.
  const tabBar = (
    <div className="min-w-0 shrink rounded-full border border-[#C9A24D]/40 bg-[#0F0E0D] p-1.5 shadow-[0_0_26px_-8px_rgba(201,162,77,0.35)] sm:self-start">
      <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none" aria-label="Catalogue sections">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 select-none items-center gap-2 rounded-full px-4 py-2 text-[12.5px] transition-colors cursor-pointer ${
                active
                  ? "bg-[#241E12] text-[#C9A24D] ring-1 ring-inset ring-[#C9A24D]/60"
                  : "text-white/70 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <Icon className="size-3.5 shrink-0" strokeWidth={1.75} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="py-2">
        <h1 className="font-[Canela,serif] text-[26px] font-bold leading-none tracking-tight text-white! lg:text-[30px]">
          Materials
        </h1>
      </div>

      {/* Unmounted rather than hidden, so switching back refetches — the other
          tabs' lists may have gone stale while they were away. */}
      {tab === "materials" ? <MaterialsView tabBar={tabBar} />
        : tab === "suppliers" ? <SuppliersView tabBar={tabBar} />
        : <GstView tabBar={tabBar} canManage={canManageGst} />}
    </div>
  );
}
