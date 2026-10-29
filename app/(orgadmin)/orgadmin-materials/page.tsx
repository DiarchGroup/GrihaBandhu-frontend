import { isPlatformAdmin } from "@/lib/server/platform-admin";
import CatalogueTabs from "./_components/CatalogueTabs";

export const dynamic = "force-dynamic";

// The material catalogue is platform-wide, not org-scoped, so platform admins and
// org-admins see the same list — no WorkInProgress split like documents/payments.
// Suppliers sit on a sibling tab but are org-scoped by the backend.
export default async function AdminMaterialsPage() {
  return <CatalogueTabs canManageGst={await isPlatformAdmin()} />;
}
