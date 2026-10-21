import OperationalUnavailable from "@/components/dashboard/OperationalUnavailable";
import type { DocumentProject } from "./documents-data";

export default function ProjectDocumentsView(_props: { project: DocumentProject }) {
  return <OperationalUnavailable title="Project documents" description="The project document library is currently unavailable." links={[{ href: "/orgadmin-documents", label: "Documents overview" }]} />;
}
