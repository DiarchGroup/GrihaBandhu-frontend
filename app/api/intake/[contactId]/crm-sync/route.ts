import { syncIntake } from "@/lib/server/intake";
export async function POST(_request: Request, { params }: { params: Promise<{ contactId: string }> }) {
  return syncIntake((await params).contactId);
}
