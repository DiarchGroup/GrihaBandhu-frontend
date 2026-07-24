import { inr, type Payment } from "./data";

export default function PaymentsTab({ payments }: { payments: Payment[] }) {
  return (
    <section className="rounded-lg border border-[#E8EAED] bg-white overflow-hidden shadow-[0_1px_3px_rgba(17,17,17,0.04)]">
      <header className="px-5 py-3.5 border-b border-[#F0F1F3]">
        <h2 className="text-[15px] font-bold text-[#111111]">Payment Schedule</h2>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="text-[12px] font-semibold uppercase tracking-wide text-[#9CA3AF] border-b border-[#F0F1F3]">
              <th className="px-5 py-3">Installment</th>
              <th className="px-3 py-3">Due Date</th>
              <th className="px-3 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F2F4]">
            {payments.map((pay, i) => (
              <tr key={i} className="text-[13px] hover:bg-[#FAFBFC] transition-colors">
                <td className="px-5 py-4 font-bold text-[#111111]">{pay.title}</td>
                <td className="px-3 py-4 text-[#9CA3AF]">{pay.date}</td>
                <td className="px-3 py-4 font-semibold text-[#111111]">{inr(pay.amount)}</td>
                <td className="px-5 py-4"><PaymentBadge status={pay.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PaymentBadge({ status }: { status: Payment["status"] }) {
  const map = {
    paid: { text: "Paid", cls: "bg-[#ECFDF5] text-[#059669]" },
    due: { text: "Due Now", cls: "bg-[#FEF6E7] text-[#B45309]" },
    upcoming: { text: "Upcoming", cls: "bg-[#F3F4F6] text-[#9CA3AF]" },
  }[status];
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-semibold ${map.cls}`}>
      {map.text}
    </span>
  );
}
