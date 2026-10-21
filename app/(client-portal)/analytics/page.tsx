import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";

export default function Page() {
  return <OperationalUnavailable title="Project analytics" description="Consolidated analytics and market price feeds are unavailable. View your recorded payments, project schedule or material catalogue below. Price locks and balance synchronization are unavailable." links={[{"href": "/payments", "label": "Recorded payments"}, {"href": "/schedule", "label": "Project schedule"}, {"href": "/materials", "label": "Material catalogue"}]} />;
}
