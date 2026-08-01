import type { Project } from "@/lib/projects";

// FNV-1a hash → non-negative int. Same seeding used by the documents/payments
// views so a project's generated team is stable across renders.
function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export const TEAM_ROLES = [
  "Site Manager",
  "Contract Manager",
  "Project Manager",
  "Site Engineer",
  "Architect",
  "Finance Manager",
] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];

export type TeamMember = {
  id: string;
  projectId: string;
  projectName: string;
  customerName: string;
  manager: string;
  role: TeamRole;
  progress: number;
  email: string;
  phone: string;
  location: string;
};

// Manager pool the generated rows draw from, until a members endpoint exists.
const MANAGERS = [
  { name: "Shreyansh", email: "shreyansh@grihabandhu.com", phone: "+91 80055 10570" },
  { name: "Saumya", email: "saumya@grihabandhu.com", phone: "+91 98765 43210" },
  { name: "Arun Kumar", email: "arun.kumar@grihabandhu.com", phone: "+91 91234 56789" },
  { name: "Neha Sharma", email: "neha.sharma@grihabandhu.com", phone: "+91 99876 54321" },
  { name: "Vikram Iyer", email: "vikram.iyer@grihabandhu.com", phone: "+91 90000 12345" },
  { name: "Priya Menon", email: "priya.menon@grihabandhu.com", phone: "+91 90011 22334" },
];

// One or two members per project, seeded so the list is stable per project.
export function toTeamMembers(p: Project, index: number): TeamMember[] {
  const seed = seedFrom(p.id || p.name || `p-${index}`);
  const count = 1 + (seed % 2);

  return Array.from({ length: count }, (_, i) => {
    const m = MANAGERS[(seed + i * 3) % MANAGERS.length];
    return {
      id: `${p.id}-member-${i}`,
      projectId: p.id,
      projectName: p.name,
      customerName: p.customerName?.trim() || "—",
      manager: m.name,
      role: TEAM_ROLES[(seed + i * 5) % TEAM_ROLES.length],
      progress: p.progressPercent ?? 0,
      email: m.email,
      phone: m.phone,
      location: p.location?.trim() || "—",
    };
  });
}

export type TeamRollup = {
  projects: number;
  teams: number;
  managers: number;
  roles: number;
};

export function rollup(members: TeamMember[]): TeamRollup {
  return {
    projects: new Set(members.map((m) => m.projectId)).size,
    teams: members.length,
    managers: new Set(members.map((m) => m.manager)).size,
    roles: new Set(members.map((m) => m.role)).size,
  };
}
