import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";

export default function Page() {
  return <OperationalUnavailable title="Contractor directory" description="Contractor availability, credentials and dispatch are unavailable. Send a project enquiry to discuss your requirements with the team." links={[{"href": "/contact", "label": "Contact the team"}]} />;
}
