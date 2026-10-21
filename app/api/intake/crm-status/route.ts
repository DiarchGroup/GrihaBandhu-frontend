import { readIntake } from "@/lib/server/intake";
export async function GET() { return readIntake("/api/v1/contact/crm-status"); }
