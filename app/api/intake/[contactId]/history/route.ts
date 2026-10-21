import { readIntake } from "@/lib/server/intake";
export async function GET(_request: Request, { params }: { params: Promise<{ contactId: string }> }) {
  const { contactId } = await params;
  return readIntake(`/api/v1/contact/${encodeURIComponent(contactId)}/history`);
}
