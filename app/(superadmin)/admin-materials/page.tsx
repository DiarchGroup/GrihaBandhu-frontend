import MaterialsView from "./_components/MaterialsView";

export const dynamic = "force-dynamic";

// The material catalogue is platform-wide, not org-scoped, so superadmins and
// org-admins see the same list — no WorkInProgress split like documents/payments.
export default function AdminMaterialsPage() {
  return <MaterialsView />;
}
