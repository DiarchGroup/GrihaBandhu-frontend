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
          <div key={i} className="bg-white rounded-[32px] p-8 border border-[#ECE6DD] shadow-sm hover:shadow-[0_12px_40px_rgba(43,10,69,0.06)] transition-all duration-300 group flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-6">
                <div className="size-16 rounded-full bg-[#FCFAF6] border border-[#ECE6DD] flex items-center justify-center text-[#2B0A45] font-header text-[20px] shadow-sm group-hover:bg-[#2B0A45] group-hover:text-[#D4A34A] transition-colors">
                  {initials}
                </div>
                <span className="bg-purple-50 text-purple-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest border border-purple-100">
                  {person.role || "Member"}
                </span>
              </div>

              <h3 className="font-header text-[24px] text-[#0D0B0E] leading-tight mb-1">{person.name}</h3>
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#8F8A94] mb-8">
                <Building2 className="size-3.5" /> GrihaBandhu Construction
              </div>
            </div>

            <div className="space-y-3 border-t border-[#ECE6DD] pt-6">
              <div className="flex items-center gap-3 text-[13px] font-medium text-[#0D0B0E] group-hover:text-[#2B0A45] transition-colors">
                <Mail className="size-4 text-[#8F8A94]" />
                <span className="truncate">{person.email || "No email provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-[13px] font-medium text-[#0D0B0E] group-hover:text-[#2B0A45] transition-colors">
                <Phone className="size-4 text-[#8F8A94]" />
                <span>{person.phone || "No phone provided"}</span>
              </div>
              <div className="flex items-center gap-3 text-[13px] font-medium text-[#0D0B0E] group-hover:text-[#2B0A45] transition-colors">
                <MapPin className="size-4 text-[#8F8A94]" />
                <span>On Site - Active</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
