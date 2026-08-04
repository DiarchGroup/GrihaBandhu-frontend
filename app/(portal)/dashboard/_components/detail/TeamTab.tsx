import type { TeamMember } from "./data";
import { EmptyState } from "./shared";

// Team shape is unconfirmed, so a missing field renders blank.
export default function TeamTab({ team }: { team: TeamMember[] }) {
  return (
    <section className="rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="px-6 py-4 border-b border-[var(--lux-line)]">
        <h2 className="text-[15px] font-medium text-[var(--lux-deep)]">Team</h2>
      </header>
      {team.length === 0 ? <EmptyState message="No team members have been assigned to this project yet." /> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="text-[12px] font-semibold uppercase tracking-wider text-[var(--lux-moss)] opacity-70 border-b border-[var(--lux-line)]">
                <th className="px-6 py-4">Role</th>
                <th className="px-3 py-4">Name</th>
                <th className="px-3 py-4">Email</th>
                <th className="px-6 py-4">Phone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lux-line)]">
              {team.map((person, i) => (
                <tr key={i} className="text-[13px] hover:bg-[var(--lux-paper)] transition-colors">
                  <td className="px-6 py-3.5 font-medium text-[var(--lux-deep)]">{person.role}</td>
                  <td className="px-3 py-3.5 font-medium text-[var(--lux-deep)]">{person.name}</td>
                  <td className="px-3 py-3.5 text-[var(--lux-moss)] opacity-80">{person.email}</td>
                  <td className="px-6 py-3.5 text-[var(--lux-moss)] opacity-80">{person.phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
