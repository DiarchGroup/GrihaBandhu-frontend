import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/server/prisma";

import { formatInrShort, nowIso } from "./shared";

export async function getPayments(projectId: string) {
  const rows = await prisma.payment_milestones.findMany({
    where: { project_id: projectId },
    orderBy: { sort_order: "asc" },
    select: { id: true, label: true, date_label: true, amount_inr: true, status: true, certification_note: true },
  });

  const milestones = rows.map((row) => ({
    id: row.id,
    label: row.label,
    date: row.date_label,
    amountInr: row.amount_inr,
    status: row.status,
    certificationNote: row.certification_note,
  }));
  const paidTotal = milestones.filter((row) => row.status === "Paid").reduce((sum, row) => sum + row.amountInr, 0);
  const due = milestones.find((row) => row.status === "Due") ?? null;
  const total = milestones.reduce((sum, row) => sum + row.amountInr, 0);

  return {
    milestones: milestones.map((row) => ({ ...row, amount: formatInrShort(row.amountInr) })),
    summary: {
      paidTotal,
      paidTotalLabel: formatInrShort(paidTotal),
      scheduleTotal: total,
      scheduleTotalLabel: formatInrShort(total),
      due,
    },
  };
}

export async function createPaymentIntent(projectId: string, input: { paymentMilestoneId?: string; method: string }) {
  const payments = await getPayments(projectId);
  const due = input.paymentMilestoneId
    ? payments.milestones.find((milestone) => milestone.id === input.paymentMilestoneId)
    : payments.summary.due;
  if (!due) throw new Error("No payable milestone found");
  if (due.status === "Locked") throw new Error("This milestone is locked");

  const id = `pi_${randomUUID()}`;
  await prisma.payment_intents.create({
    data: {
      id,
      project_id: projectId,
      payment_milestone_id: due.id,
      amount_inr: due.amountInr,
      method: input.method,
      status: "Pending",
      created_at: nowIso(),
    },
  });

  return { id, paymentMilestoneId: due.id, amountInr: due.amountInr, method: input.method, status: "Pending" };
}

export async function confirmMockPayment(projectId: string, input: { paymentIntentId: string }) {
  const intent = await prisma.payment_intents.findFirst({
    where: { id: input.paymentIntentId, project_id: projectId },
  });
  if (!intent) throw new Error("Payment intent not found");
  if (intent.status === "Paid") {
    const receipt = await prisma.receipts.findFirst({ where: { payment_intent_id: intent.id } });
    return { intent: { id: intent.id, status: "Paid" }, receipt };
  }

  const receiptId = `rcpt_${randomUUID()}`;
  const receiptNumber = `GRB-${new Date().getFullYear()}-${Math.floor(Math.random() * 90000 + 10000)}`;
  const html = `<strong>${receiptNumber}</strong><br/>Received ${formatInrShort(intent.amount_inr)} for project ${projectId}.`;

  await prisma.$transaction([
    prisma.payment_intents.update({ where: { id: intent.id }, data: { status: "Paid", confirmed_at: nowIso() } }),
    prisma.payment_milestones.update({ where: { id: intent.payment_milestone_id! }, data: { status: "Paid" } }),
    prisma.receipts.create({
      data: {
        id: receiptId,
        project_id: projectId,
        payment_intent_id: intent.id,
        receipt_number: receiptNumber,
        amount_inr: intent.amount_inr,
        html,
        created_at: nowIso(),
      },
    }),
  ]);

  return {
    intent: { id: intent.id, status: "Paid" },
    receipt: { id: receiptId, receiptNumber, amountInr: intent.amount_inr, html },
  };
}
