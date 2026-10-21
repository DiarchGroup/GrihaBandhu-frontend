import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";

export default function ProjectDocumentsLoader(_props: { projectId: string; myOrgId: string | null }) {
  return <OperationalUnavailable title="Project documents" description="The project document library and its upload, edit and deletion operations are currently unavailable." links={[{ href: "/orgadmin-documents", label: "Documents overview" }]} />;
}
