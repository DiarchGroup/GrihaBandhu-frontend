export const dynamic = "force-dynamic";

export default function AdminPaymentsPage() {
  return (
    <div className="flex flex-1 flex-col gap-2">
      <h1 className="text-[22px] lg:text-[26px] font-extrabold tracking-tight text-[#111111] leading-tight">
        Payments
      </h1>
      <p className="text-sm text-[#6B7280] leading-relaxed">
        Platform-wide payments across every organization and project. Track invoices,
        payouts, and outstanding balances here.
      </p>
    </div>
  );
}
