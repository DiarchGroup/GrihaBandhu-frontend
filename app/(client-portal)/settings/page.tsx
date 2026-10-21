import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";

export default function Page() {
  return <OperationalUnavailable title="Project settings" description="Project automation and notification preferences are unavailable. Your account profile is available below." links={[{"href": "/profile", "label": "Account profile"}]} />;
}
