import { inr, type Payment } from "./data";

export default function PaymentsTab({ payments }: { payments: Payment[] }) {
  return (
    <section className="rounded-[20px] border border-[var(--lux-line)] bg-white overflow-hidden shadow-sm">
      <header className="px-6 py-4 border-b border-[var(--lux-line)]">
        <h2 className="text-[15px] font-medium text-[var(--lux-deep)]">Payment Schedule</h2>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left">
          <thead>
            <tr className="text-[12px] font-semibold uppercase tracking-wider text-[var(--lux-moss)] opacity-70 border-b border-[var(--lux-line)]">
              <th className="px-6 py-4">Installment</th>
              <th className="px-3 py-4">Due Date</th>
              <th className="px-3 py-4">Amount</th>
              <th className="px-6 py-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--lux-line)]">
            {payments.map((pay, i) => (
              <tr key={i} className="text-[13px] hover:bg-[var(--lux-paper)] transition-colors">
                <td className="px-6 py-4 font-medium text-[var(--lux-deep)]">{pay.title}</td>
                <td className="px-3 py-4 text-[var(--lux-moss)] opacity-80">{pay.date}</td>
                <td className="px-3 py-4 font-semibold text-[var(--lux-deep)]">{inr(pay.amount)}</td>
                <td className="px-6 py-4"><PaymentBadge status={pay.status} /></td>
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
    paid: { text: "Paid", cls: "bg-[var(--lux-paper)] text-[var(--lux-moss)] ring-[var(--lux-line)]" },
    due: { text: "Due Now", cls: "bg-[var(--lux-ivory)] text-[var(--lux-deep)] ring-[var(--lux-line)]" },
    upcoming: { text: "Upcoming", cls: "bg-white text-[var(--lux-moss)] opacity-60 ring-[var(--lux-line)]" },
  }[status];
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-medium ring-1 ring-inset ${map.cls}`}>
      {map.text}
    </span>
  );
}
