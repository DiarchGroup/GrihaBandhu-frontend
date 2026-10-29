import type { DrawingDetailGroup } from "@/features/ai-planner/components/drawing-detail-modal";
type RecordedDocument = {
  id: string;
  source?: string;
  version?: string;
  status?: string;
  floor?: string;
  drawingType?: string;
  fileType?: string;
  createdAt?: string;
  bytes?: number;
};
export function recordedDrawingDetails(
  doc: RecordedDocument,
  category: string,
): DrawingDetailGroup[] {
  const ai = doc.source === "ai-planner";
  const date = doc.createdAt ? new Date(doc.createdAt) : null;
  const size =
    typeof doc.bytes === "number" &&
    Number.isFinite(doc.bytes) &&
    doc.bytes >= 0
      ? doc.bytes < 1024
        ? `${doc.bytes} B`
        : doc.bytes < 1024 * 1024
          ? `${(doc.bytes / 1024).toFixed(1)} KiB`
          : `${(doc.bytes / (1024 * 1024)).toFixed(1)} MiB`
      : "Not recorded";
  return [
    {
      title: "Identification",
      rows: [
        { label: "Drawing ID", value: doc.id, mono: true, wide: true },
        { label: "Revision", value: doc.version || "Not recorded", mono: true },
        { label: "Source", value: ai ? "AI Studio" : "Project documents" },
        { label: "Status", value: doc.status || "Not recorded" },
      ],
    },
    {
      title: "Placement",
      rows: [
        ...(doc.floor ? [{ label: "Floor", value: doc.floor }] : []),
        ...(doc.drawingType
          ? [
              {
                label: "Drawing type",
                value: doc.drawingType.replace(/-/g, " "),
              },
            ]
          : []),
        { label: "Category", value: category },
      ],
    },
    {
      title: "File",
      rows: [
        {
          label: ai ? "Generated" : "Recorded",
          value:
            date && !Number.isNaN(date.getTime())
              ? date.toLocaleString()
              : "Not recorded",
        },
        {
          label: "Format",
          value: doc.fileType?.toUpperCase() || "Not recorded",
        },
        { label: "Size", value: size },
      ],
    },
  ];
}
