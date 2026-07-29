import "dotenv/config";

import { prisma } from "../lib/server/prisma";

async function main() {
  const exists = await prisma.projects.findUnique({ where: { id: "GRB-2026-0412" } });
  if (exists) {
    console.log("Demo project already exists, skipping seed.");
    return;
  }

  await prisma.projects.create({
    data: {
      id: "GRB-2026-0412",
      customer_name: "Ranjan Ojha",
      project_name: "Villa Ranchi",
      location: "Ranchi",
      progress_percent: 42,
      days_on_site: 87,
      days_remaining: 210,
      amount_paid_inr: 4200000,
      total_budget_inr: 12000000,
      last_updated_at: "2026-06-26T18:02:00+05:30",
      alert_text:
        "Ground floor beam casting scheduled 1 Jul 2026. PM Amit Kumar will call you 48 hours before. Next payment INR 18L due 5 Jul 2026.",
    },
  });

  await prisma.project_team.createMany({
    data: [
      { id: "team-ak", project_id: "GRB-2026-0412", initials: "AK", name: "Amit Kumar", role: "Project Manager", phone: "+91 98765 43210", sort_order: 1 },
      { id: "team-sr", project_id: "GRB-2026-0412", initials: "SR", name: "Suresh Rao", role: "Site Engineer", phone: "+91 98765 43211", sort_order: 2 },
      { id: "team-pm", project_id: "GRB-2026-0412", initials: "PM", name: "Priya Mehta", role: "Lead Architect", phone: "+91 98765 43212", sort_order: 3 },
      { id: "team-rc", project_id: "GRB-2026-0412", initials: "RC", name: "Ramesh Contractors", role: "Civil Contractor", phone: "+91 98765 43213", sort_order: 4 },
    ],
  });

  await prisma.milestones.createMany({
    data: [
      { id: "ms-survey", project_id: "GRB-2026-0412", title: "Site survey and soil testing", date_label: "Completed 14 Feb 2026", status: "Done", sort_order: 1 },
      { id: "ms-foundation", project_id: "GRB-2026-0412", title: "Foundation and plinth", date_label: "Completed 18 Apr 2026", status: "Done", sort_order: 2 },
      { id: "ms-column", project_id: "GRB-2026-0412", title: "Ground floor column casting", date_label: "Completed 23 Jun 2026", status: "Done", sort_order: 3 },
      { id: "ms-slab", project_id: "GRB-2026-0412", title: "Ground floor beam and slab", date_label: "Estimated 15 Jul 2026", status: "Active", sort_order: 4 },
      { id: "ms-brick", project_id: "GRB-2026-0412", title: "Brick masonry", date_label: "Estimated Aug 2026", status: "Upcoming", sort_order: 5 },
    ],
  });

  await prisma.materials.createMany({
    data: [
      { id: "opc-53", name: "Ultratech OPC 53 Grade Cement", category: "cement", unit: "bag", rate_inr: 420, selected: 1, description: "BIS certified structural cement" },
      { id: "tmt-fe550", name: "TMT Fe 550 Steel", category: "steel", unit: "kg", rate_inr: 63, selected: 1, description: "ISI marked reinforcement steel" },
      { id: "river-sand", name: "Washed River Sand", category: "aggregate", unit: "cft", rate_inr: 54, selected: 1, description: "Clean river sand for RCC and masonry" },
      { id: "vitrified-tile", name: "Kajaria 600x600 Vitrified Floor Tile", category: "finish", unit: "sqft", rate_inr: 86, selected: 1, description: "Hall and bedroom flooring" },
      { id: "aac-block", name: "AAC Blocks", category: "aggregate", unit: "piece", rate_inr: 72, selected: 0, description: "Lightweight walling option" },
      { id: "asian-royale", name: "Asian Paints Royale Interior", category: "finish", unit: "litre", rate_inr: 440, selected: 1, description: "Silk finish interior paint" },
    ],
  });

  await prisma.boq_lines.createMany({
    data: [
      { id: "boq-opc-53", project_id: "GRB-2026-0412", material_id: "opc-53", label: "OPC 53 Grade Cement", category: "Civil and structural", quantity: 120, unit_rate_inr: 420, unit: "bag", sort_order: 1 },
      { id: "boq-tmt-fe550", project_id: "GRB-2026-0412", material_id: "tmt-fe550", label: "TMT Fe 550 Steel", category: "Civil and structural", quantity: 2600, unit_rate_inr: 63, unit: "kg", sort_order: 2 },
      { id: "boq-river-sand", project_id: "GRB-2026-0412", material_id: "river-sand", label: "Washed River Sand", category: "Civil and structural", quantity: 750, unit_rate_inr: 54, unit: "cft", sort_order: 3 },
      { id: "boq-vitrified-tile", project_id: "GRB-2026-0412", material_id: "vitrified-tile", label: "Vitrified Floor Tile", category: "Flooring and tiling", quantity: 1650, unit_rate_inr: 86, unit: "sqft", sort_order: 4 },
    ],
  });

  await prisma.site_cameras.createMany({
    data: [
      { id: "cam-1", project_id: "GRB-2026-0412", name: "Camera 1", location: "Front elevation", status: "live", active_viewers: 2, stream_url: "/placeholder-stream/front", archive_url: "/placeholder-archive/front", sort_order: 1 },
      { id: "cam-2", project_id: "GRB-2026-0412", name: "Camera 2", location: "GF column zone", status: "live", active_viewers: 1, stream_url: "/placeholder-stream/gf-column", archive_url: "/placeholder-archive/gf-column", sort_order: 2 },
      { id: "cam-3", project_id: "GRB-2026-0412", name: "Camera 3", location: "Site overview", status: "live", active_viewers: 0, stream_url: "/placeholder-stream/site-overview", archive_url: "/placeholder-archive/site-overview", sort_order: 3 },
      { id: "cam-4", project_id: "GRB-2026-0412", name: "Camera 4", location: "Material yard", status: "live", active_viewers: 0, stream_url: "/placeholder-stream/material-yard", archive_url: "/placeholder-archive/material-yard", sort_order: 4 },
    ],
  });

  await prisma.site_activity_logs.createMany({
    data: [
      { id: "log-1", project_id: "GRB-2026-0412", time_label: "6:02 PM", description: "Engineer Suresh Rao submitted daily report - all good, quality passed", badge: "Report", color_key: "success", sort_order: 1 },
      { id: "log-2", project_id: "GRB-2026-0412", time_label: "4:30 PM", description: "Shuttering work completed on GF columns C4 to C8 - ready for reinforcement", badge: "Progress", color_key: "info", sort_order: 2 },
      { id: "log-3", project_id: "GRB-2026-0412", time_label: "2:15 PM", description: "Quality inspection: reinforcement spacing verified - all within spec", badge: "QC Pass", color_key: "success", sort_order: 3 },
      { id: "log-4", project_id: "GRB-2026-0412", time_label: "11:30 AM", description: "River sand delivery: 30 cft from Kumar Traders - Challan uploaded", badge: "Delivery", color_key: "warning", sort_order: 4 },
      { id: "log-5", project_id: "GRB-2026-0412", time_label: "9:00 AM", description: "14 workers signed in - all verified. Attendance marked.", badge: "Attendance", color_key: "success", sort_order: 5 },
      { id: "log-6", project_id: "GRB-2026-0412", time_label: "8:30 AM", description: "Morning safety inspection done - site cleared for work start", badge: "Safety", color_key: "success", sort_order: 6 },
    ],
  });

  await prisma.design_documents.createMany({
    data: [
      { id: "design-floor", project_id: "GRB-2026-0412", title: "2D floor plans", status: "Approved", description: "Ground + 2 floors - Version 3 - Full set", file_type: "pdf", version: "v3", file_url: "/documents/grb-2026-0412/floor-plans.pdf", sort_order: 1 },
      { id: "design-elevation", project_id: "GRB-2026-0412", title: "3D elevation", status: "Approved", description: "North and South face - High-resolution", file_type: "jpg", version: "v2", file_url: "/documents/grb-2026-0412/elevation.jpg", sort_order: 2 },
      { id: "design-walkthrough", project_id: "GRB-2026-0412", title: "3D walkthrough", status: "In production", description: "4 minutes - 1080p - All floors - Ready 5 Jul", file_type: "soon", version: "draft", file_url: "", sort_order: 3 },
      { id: "design-electrical", project_id: "GRB-2026-0412", title: "Electrical layout", status: "Approved", description: "All floors - Load calculation included", file_type: "pdf", version: "v1", file_url: "/documents/grb-2026-0412/electrical.pdf", sort_order: 4 },
      { id: "design-plumbing", project_id: "GRB-2026-0412", title: "Plumbing layout", status: "Approved", description: "Water supply and drainage - All floors", file_type: "pdf", version: "v1", file_url: "/documents/grb-2026-0412/plumbing.pdf", sort_order: 5 },
      { id: "design-vastu", project_id: "GRB-2026-0412", title: "Vastu plan", status: "Approved", description: "East-facing - Full Vastu compliance", file_type: "pdf", version: "v2", file_url: "/documents/grb-2026-0412/vastu.pdf", sort_order: 6 },
    ],
  });

  await prisma.payment_milestones.createMany({
    data: [
      { id: "pay-booking", project_id: "GRB-2026-0412", label: "Booking amount", date_label: "10 Jan 2026", amount_inr: 500000, status: "Paid", certification_note: "", sort_order: 1 },
      { id: "pay-foundation", project_id: "GRB-2026-0412", label: "Foundation completion", date_label: "2 Mar 2026", amount_inr: 1200000, status: "Paid", certification_note: "", sort_order: 2 },
      { id: "pay-plinth", project_id: "GRB-2026-0412", label: "Plinth beam completion", date_label: "20 Apr 2026", amount_inr: 1000000, status: "Paid", certification_note: "", sort_order: 3 },
      { id: "pay-column", project_id: "GRB-2026-0412", label: "GF column milestone", date_label: "15 Jun 2026", amount_inr: 1500000, status: "Paid", certification_note: "", sort_order: 4 },
      { id: "pay-slab", project_id: "GRB-2026-0412", label: "GF slab milestone", date_label: "Due 5 Jul 2026 - Engineer-certified", amount_inr: 1800000, status: "Due", certification_note: "Engineer certified 23 Jun 2026 - GST invoice ready", sort_order: 5 },
      { id: "pay-brick", project_id: "GRB-2026-0412", label: "Brick masonry and plastering", date_label: "Est. Sept 2026", amount_inr: 1480000, status: "Locked", certification_note: "", sort_order: 6 },
      { id: "pay-finish", project_id: "GRB-2026-0412", label: "Flooring, finishes, handover", date_label: "Est. Jan-Mar 2027", amount_inr: 2000000, status: "Locked", certification_note: "", sort_order: 7 },
    ],
  });

  console.log("Seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
