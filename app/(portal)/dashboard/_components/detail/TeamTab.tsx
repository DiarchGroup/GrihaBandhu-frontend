import type { TeamMember } from "./data";
import { EmptyState } from "./shared";
import { Phone, Mail, Users, MapPin, Building2 } from "lucide-react";

export default function TeamTab({ team }: { team: TeamMember[] }) {
  if (team.length === 0) {
    return (
      <EmptyState 
        icon={<Users className="size-6" />}
        message="No team members have been assigned to this project yet." 
      />
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {team.map((person, i) => {
        const initials = person.name ? person.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '?';
        return (
          <div key={i} className="overflow-hidden rounded-2xl border border-[#C9A24D]/40 bg-[#0D0C0B] p-5 shadow-[0_0_22px_-6px_rgba(201,162,77,0.20)] transition-all duration-300 group flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-6">
                <div className="size-14 rounded-full bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#C9A24D] font-[Canela,serif] text-[18px] font-bold">
                  {initials}
                </div>
                <span className="bg-[#C9A24D]/10 text-[#C9A24D] text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest ring-1 ring-inset ring-[#C9A24D]/30">
                  {person.role || "Member"}
                </span>
              </div>

              <h3 className="font-[Canela,serif] text-[18px] font-bold text-white! leading-tight mb-1">{person.name}</h3>
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/45 mb-8">
                <Building2 className="size-3.5" /> GrihaBandhu Construction
              </div>
            </div>

            <div className="space-y-3 border-t border-white/[0.08] pt-6">
              <div className="flex items-center gap-3 text-[13px] font-medium text-white/80">
                <Mail className="size-4 text-[#C9A24D]" />
                <span className="truncate">{person.email || "No email provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-[13px] font-medium text-white/80">
                <Phone className="size-4 text-[#C9A24D]" />
                <span>{person.phone || "No phone provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-[13px] font-medium text-white/80">
                <MapPin className="size-4 text-[#C9A24D]" />
                <span>On Site - Active</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
