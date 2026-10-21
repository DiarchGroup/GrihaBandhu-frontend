import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";

export default function SettingsView(_props: { fullName: string; email: string; phone: string; orgName: string }) {
  return <OperationalUnavailable title="Organization settings" description="Editing organization details and notification preferences is currently unavailable." links={[{ href: "/orgadmin-profile", label: "Account profile" }]} />;
}
