import { CreditCard } from "lucide-react";
import { inr, type Payment } from "./data";
import { TabSection } from "./shared";

export default function PaymentsTab({ payments }: { payments: Payment[] }) {
  return (
    <TabSection title="Payment Schedule" icon={<CreditCard className="size-4" strokeWidth={1.75} />}>
      {/* Fixed height (header + the 6 installment rows) so the card holds its
          size regardless of how many rows the schedule has. */}
      <div className="h-[386px] overflow-auto px-4 pb-4">
        <table className="w-full min-w-[680px] border-separate border-spacing-0 text-left">
          <thead>
            <tr className="text-[12px] font-semibold text-[#C9A24D]">
              <Th className="rounded-l-xl pl-5">Installment</Th>
              <Th>Due Date</Th>
              <Th>Amount</Th>
              <Th className="rounded-r-xl pr-5">Status</Th>
            </tr>
          </thead>
          <tbody>
            {payments.map((pay, i) => {
              const cell = `transition-colors group-hover:bg-white/[0.05] ${i % 2 === 1 ? "bg-white/[0.022]" : ""}`;
              return (
                <tr key={i} className="group text-[12.5px]">
                  <Td className={`${cell} pl-5 font-medium text-white`}>{pay.title}</Td>
                  <Td className={`${cell} text-white/55`}>{pay.date}</Td>
                  <Td className={`${cell} font-semibold text-white`}>{inr(pay.amount)}</Td>
                  <Td className={`${cell} pr-5`}><PaymentBadge status={pay.status} /></Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </TabSection>
  );
}

function PaymentBadge({ status }: { status: Payment["status"] }) {
  const map = {
    paid: { text: "Paid", cls: "bg-[#22C55E]/10 text-[#22C55E] ring-[#22C55E]/25" },
    due: { text: "Due Now", cls: "bg-[#C9A24D]/10 text-[#C9A24D] ring-[#C9A24D]/30" },
    upcoming: { text: "Upcoming", cls: "bg-white/[0.05] text-white/45 ring-white/[0.10]" },
  }[status];
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${map.cls}`}>
      {map.text}
    </span>
  );
}

// Sticky so the column labels survive the table area's internal scroll.
function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`sticky top-0 z-10 bg-[#191817] px-3 py-3.5 font-semibold ${className}`}>{children}</th>;
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-4 align-middle ${className}`}>{children}</td>;
}
