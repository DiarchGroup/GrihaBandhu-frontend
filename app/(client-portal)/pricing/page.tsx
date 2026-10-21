import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";

export default function PricingPage() {
  return <OperationalUnavailable title="Service packages" description="Published service packages are currently unavailable. Request a consultation to discuss project scope and pricing with the team." links={[{ href: "/contact", label: "Request a consultation" }]} />;
}
