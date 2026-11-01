import CatalogueTabs from "@/app/(orgadmin)/orgadmin-materials/_components/CatalogueTabs";
import { isPlatformAdmin } from "@/lib/server/platform-admin";

export const dynamic = "force-dynamic";

export default async function PlatformMaterialsPage() {
  return <CatalogueTabs canManageGst={await isPlatformAdmin()} />;
}
