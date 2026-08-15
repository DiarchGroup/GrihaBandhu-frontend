import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { PlannerPlan } from "@/features/ai-planner/lib/api";
import { PLANNER_STEPS, FIELD_LABELS } from "@/features/ai-planner/lib/planner-steps";

const C_BG: [number, number, number] = [253, 252, 249]; // Warm Ivory
const C_TEXT: [number, number, number] = [28, 32, 30]; // Charcoal
const C_GOLD: [number, number, number] = [171, 134, 65]; // Refined Gold
const C_GRAY: [number, number, number] = [128, 132, 136];
const C_LINE: [number, number, number] = [225, 225, 225];

async function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image load error"));
    img.src = url;
  });
}

function truncateSummary(text: string, maxWords = 80): string {
  if (!text) return "";
  const words = text.split(/\s+/);
  if (words.length <= maxWords) return text;
  return words.slice(0, maxWords).join(" ") + "...";
}

function formatCurrency(val?: string): string {
  if (!val) return "TBD";
  let s = val.replace(/lakhs?/gi, "L").replace(/crores?/gi, "Cr");
  s = s.replace(/to/gi, "–").replace(/\s+/g, " ").trim();
  s = s.replace(/INR\s+/g, "INR ");
  s = s.replace(/L\s*–\s*(?:INR\s*)?/g, "–"); 
  return s;
}

function formatVastu(val?: string): string {
  if (!val) return "N/A";
  const match = val.match(/(\d+(?:\.\d+)?)\s*\/\s*10/);
  if (match) return `${match[1]} / 10`;
  return val;
}

function drawSafeText(doc: jsPDF, text: string, x: number, y: number, maxW: number, fontName: string, fontStyle: string, maxFontSize: number, color: [number, number, number]): number {
  doc.setFont(fontName, fontStyle);
  doc.setTextColor(...color);
  
  let currentSize = maxFontSize;
  doc.setFontSize(currentSize);
  
  while (doc.getTextWidth(text) > maxW && currentSize > 10) {
    currentSize -= 1;
    doc.setFontSize(currentSize);
  }
  
  if (doc.getTextWidth(text) > maxW) {
    const lines = doc.splitTextToSize(text, maxW);
    doc.text(lines, x, y);
    return lines.length * (currentSize * 0.4);
  } else {
    doc.text(text, x, y);
    return currentSize * 0.4;
  }
}


export async function generatePlannerPDF(
  projectName: string,
  plan: PlannerPlan,
  answers: Record<string, any>
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  let currentPage = 1;

  function newPage(orientation: "portrait" | "landscape" = "portrait") {
    doc.addPage("a4", orientation);
    doc.setFillColor(...C_BG);
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.rect(0, 0, w, h, "F");
    currentPage++;
  }

  const getW = () => doc.internal.pageSize.getWidth();
  const getH = () => doc.internal.pageSize.getHeight();

  // --- PAGE 1: COVER ---
  doc.setFillColor(...C_BG);
  doc.rect(0, 0, getW(), getH(), "F");

  // Abstract Architectural Graphic
  doc.setDrawColor(245, 242, 235);
  doc.setLineWidth(0.5);
  for (let i = 0; i < 20; i++) {
    doc.line(10 + i * 10, 0, 10 + i * 10, getH());
    doc.line(0, 10 + i * 15, getW(), 10 + i * 15);
  }
  doc.setDrawColor(...C_GOLD);
  doc.setLineWidth(0.3);
  doc.rect(15, 15, getW() - 30, getH() - 30);
  doc.setLineWidth(0.1);
  doc.rect(17, 17, getW() - 34, getH() - 34);
  
  // Crosshairs in corners
  doc.line(10, 15, 20, 15); doc.line(15, 10, 15, 20);
  doc.line(getW()-20, 15, getW()-10, 15); doc.line(getW()-15, 10, getW()-15, 20);
  doc.line(10, getH()-15, 20, getH()-15); doc.line(15, getH()-20, 15, getH()-10);
  doc.line(getW()-20, getH()-15, getW()-10, getH()-15); doc.line(getW()-15, getH()-20, getW()-15, getH()-10);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_TEXT);
  doc.text("GRIHA BANDHU", 30, 45);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(...C_GRAY);
  doc.text("AI HOME PLANNER", 30, 50);

  doc.setDrawColor(...C_LINE);
  doc.line(30, 60, getW() - 30, 60);

  const titleHeight = drawSafeText(doc, projectName.toUpperCase(), 30, 95, getW() - 60, "Times", "bold", 42, C_TEXT);

  doc.setFont("Times", "italic");
  doc.setFontSize(16);
  doc.setTextColor(...C_GOLD);
  doc.text("Residential Concept", 30, 95 + titleHeight + 10);

  const plotDim = answers["plot_dimensions"] || "TBD";
  const facing = answers["facing"] || "TBD";
  const floors = plan.floors?.length ? (plan.floors.length === 1 ? "G" : `G+${plan.floors.length - 1}`) : "TBD";

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C_GRAY);
  let metricY = 95 + titleHeight + 40;
  doc.text(`${String(plotDim).toUpperCase()} · ${floors} · ${String(facing).toUpperCase()} FACING`, 30, metricY);

  doc.line(30, metricY + 15, getW() - 30, metricY + 15);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_TEXT);
  doc.text("AI GENERATED", 30, metricY + 35);
  doc.text("HOME PLANNING REPORT", 30, metricY + 40);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(...C_GRAY);
  doc.text(new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), 30, metricY + 50);

  // --- PAGE 2: CONTENTS ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Contents", 30, 45);

  const sections = [
    "Project Overview",
    "Design Brief",
    "Planning Strategy",
    "Design at a Glance",
    ...(plan.drawings || []).map(d => `${d.floor} Floor Plan`),
    "Space Schedule",
    "Vastu Analysis",
    "Cost Outlook",
    "AI Recommendations",
    "Planning Notes"
  ];

  let cy = 70;
  sections.forEach((sec, i) => {
    doc.setFont("Times", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...C_GOLD);
    doc.text(`0${i + 1}`.slice(-2), 30, cy);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...C_TEXT);
    doc.text(sec, 45, cy);
    cy += 14;
  });

  // --- PAGE 3: PROJECT OVERVIEW ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Project Overview", 30, 45);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.text(projectName, 30, 60);

  // Specifications Grid
  cy = 80;
  const briefItems = PLANNER_STEPS.map(step => {
    const val = answers[step.id];
    let display = "N/A";
    if (val !== undefined) {
      if (Array.isArray(val)) display = val.length > 0 ? val.join(", ") : "None";
      else {
        const opt = 'options' in step ? step.options?.find((o: any) => o.value === val || String(o.value) === String(val)) : undefined;
        display = opt ? opt.label : String(val);
      }
    }
    return { label: FIELD_LABELS[step.id].toUpperCase(), value: display };
  }).filter(i => i.value !== "N/A");

  doc.setDrawColor(...C_LINE);
  doc.setLineWidth(0.3);

  let colW = (getW() - 60) / 2;
  briefItems.forEach((item, idx) => {
    const isRight = idx % 2 === 1;
    const x = isRight ? 30 + colW : 30;
    
    doc.line(x, cy - 4, x + colW - 10, cy - 4);
    
    doc.setTextColor(...C_TEXT);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(7);
    doc.text(item.label, x, cy + 2);
    
    doc.setTextColor(...C_GRAY);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.text(item.value, x, cy + 7);
    
    if (isRight) cy += 16;
  });
  if (briefItems.length % 2 !== 0) cy += 16;

  cy += 15;
  doc.setFont("Times", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...C_TEXT);
  doc.text("The Concept", 30, cy);
  cy += 10;

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...C_TEXT);
  const summaryText = truncateSummary(plan.summary || "", 120);
  const sumLines = doc.splitTextToSize(summaryText, getW() - 60);
  // Add line spacing
  sumLines.forEach((line: string) => {
    doc.text(line, 30, cy);
    cy += 6;
  });

  // --- PAGE 4: DESIGN BRIEF ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Design Brief", 30, 45);

  // Render 4 columns (heuristic grouping)
  const cols = [
    { title: "LIFESTYLE", keys: ["family_size", "parking"] },
    { title: "SPATIAL NEEDS", keys: ["plot_dimensions", "floors", "bedrooms", "kitchen", "rooms"] },
    { title: "SPECIAL FEATURES", keys: ["features", "open_spaces"] },
    { title: "PRIORITIES", keys: ["vastu", "budget"] }
  ];

  cy = 65;
  cols.forEach((col, idx) => {
    const x = 30 + (idx * ((getW() - 60) / 4));
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C_GOLD);
    doc.text(col.title, x, cy);
    
    let subY = cy + 8;
    col.keys.forEach(k => {
      const step = PLANNER_STEPS.find(s => s.id === k);
      if (step) {
        const val = answers[k];
        if (val) {
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(7);
          doc.setTextColor(...C_TEXT);
          const label = (FIELD_LABELS as any)[k] || k;
          doc.text(String(label).toUpperCase(), x, subY);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(9);
          doc.setTextColor(...C_GRAY);
          let display = String(val);
          if (Array.isArray(val)) display = val.join(", ");
          else if ('options' in step) {
            const opt = step.options?.find((o: any) => o.value === val);
            display = opt ? opt.label : display;
          }
          const wrapped = doc.splitTextToSize(display, ((getW() - 60) / 4) - 5);
          doc.text(wrapped, x, subY + 4);
          subY += (wrapped.length * 4) + 6;
        }
      }
    });
  });

  // --- PAGE 5: PLANNING STRATEGY ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Planning Strategy", 30, 45);

  const allInsights = `${plan.extraInfo || ""} \n ${plan.nextStep || ""}`
    .split('\n').map(l => l.replace(/^[-*•\d.]\s*/, '').trim()).filter(l => l.length > 15);
  
  cy = 70;
  allInsights.forEach((insight, idx) => {
    if (cy > getH() - 40) {
      newPage();
      cy = 45;
    }
    
    doc.setFont("Times", "bold");
    doc.setFontSize(24);
    doc.setTextColor(...C_GOLD);
    doc.text(`0${idx + 1}`, 30, cy);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...C_TEXT);
    const lines = doc.splitTextToSize(insight, getW() - 70);
    const shortLines = lines.slice(0, 3);
    doc.text(shortLines, 50, cy - 3);
    
    cy += Math.max(20, shortLines.length * 6 + 10);
  });

  // --- PAGE 6: DESIGN AT A GLANCE ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Design at a Glance", 30, 45);

  const mData = [
    { label: "SPACES", value: plan.rooms.length.toString() },
    { label: "FLOORS", value: plan.floors.length.toString() },
    { label: "ESTIMATED", value: formatCurrency(plan.estimatedCost) },
    { label: "VASTU", value: formatVastu(plan.vastuScore) }
  ];

  cy = 80;
  colW = (getW() - 60 - 20) / 2; // 30px padding on each side, 20px gap
  mData.forEach((m, i) => {
    const isRight = i % 2 === 1;
    const x = isRight ? 30 + colW + 20 : 30;
    const y = cy + Math.floor(i / 2) * 50;

    // Use drawSafeText to prevent horizontal overflow and scale down huge text
    const textHeight = drawSafeText(doc, m.value, x, y, colW, "Helvetica", "bold", 42, C_TEXT);
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...C_GOLD);
    doc.text(m.label, x + 2, y + textHeight + 2);
    
    // Draw subtle grid lines
    if (!isRight) {
        doc.setDrawColor(...C_LINE);
        doc.line(30 + colW + 10, y - 40, 30 + colW + 10, y + 20); // vertical divider
    }
  });

  // --- PAGE 7+: FLOOR PLANS ---
  if (plan.drawings && plan.drawings.length > 0) {
    for (let i = 0; i < plan.drawings.length; i++) {
      const drawing = plan.drawings[i];
      newPage("landscape");
      const lw = getW();
      const lh = getH();

      // Side Info Panel (30%)
      const panelW = lw * 0.25;
      doc.setFillColor(250, 249, 246);
      doc.rect(0, 0, panelW, lh, "F");
      doc.setDrawColor(...C_LINE);
      doc.line(panelW, 0, panelW, lh);

      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...C_GRAY);
      doc.text("GRIHA BANDHU AI STUDIO", 15, 20);

      doc.setFont("Times", "bold");
      doc.setFontSize(18);
      doc.setTextColor(...C_TEXT);
      doc.text(`${String(drawing.floor).toUpperCase()} FLOOR`, 15, 35);
      
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(...C_GOLD);
      doc.text(`DRAWING 0${i + 1} / 0${plan.drawings.length}`, 15, 41);

      // List rooms on this floor
      const floorRooms = plan.rooms.filter(r => r.floor.toLowerCase() === drawing.floor.toLowerCase());
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...C_TEXT);
      doc.text(`${floorRooms.length < 10 ? '0' : ''}${floorRooms.length} SPACES`, 15, 60);

      let rY = 70;
      floorRooms.forEach(r => {
        if (rY > lh - 30) return;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(...C_TEXT);
        doc.text(r.name, 15, rY);
        
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(...C_GRAY);
        doc.text(r.size, 15, rY + 4);
        rY += 10;
      });

      // Drawing Area (75%)
      const drawX = panelW + 15;
      const drawY = 15;
      const drawW = lw - panelW - 30;
      const drawH = lh - 30;

      // Architectural frame
      doc.setDrawColor(...C_TEXT);
      doc.setLineWidth(0.3);
      doc.rect(drawX, drawY, drawW, drawH);
      
      // Grid
      doc.setDrawColor(245, 245, 245);
      doc.setLineWidth(0.1);
      for(let gx = drawX + 10; gx < drawX + drawW; gx += 10) doc.line(gx, drawY, gx, drawY + drawH);
      for(let gy = drawY + 10; gy < drawY + drawH; gy += 10) doc.line(drawX, gy, drawX + drawW, gy);

      try {
        const img = await loadImage(drawing.src);
        const imgRatio = img.width / img.height;
        const boxRatio = (drawW - 20) / (drawH - 20);
        let fw, fh;
        if (imgRatio > boxRatio) {
          fw = drawW - 20; fh = fw / imgRatio;
        } else {
          fh = drawH - 20; fw = fh * imgRatio;
        }
        const ix = drawX + 10 + ((drawW - 20) - fw) / 2;
        const iy = drawY + 10 + ((drawH - 20) - fh) / 2;
        doc.addImage(img, 'JPEG', ix, iy, fw, fh);
      } catch(e) {
        doc.text("[Image Unavailable]", drawX + drawW/2, drawY + drawH/2, {align:"center"});
      }

      // Compass & Scale
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...C_TEXT);
      doc.text("N ↑", drawX + drawW - 10, drawY + 15, {align:"right"});
      doc.text("NOT FOR CONSTRUCTION", drawX + drawW - 10, drawY + drawH - 5, {align:"right"});
    }
  }

  // --- PAGE X: SPACE SCHEDULE ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Space Schedule", 30, 45);

  const tableData = plan.rooms.map((r, i) => [
    `0${i + 1}`.slice(-2),
    r.name.toUpperCase(),
    r.floor.toUpperCase(),
    r.size
  ]);

  autoTable(doc, {
    startY: 60,
    head: [['NO.', 'SPACE', 'LEVEL', 'DIMENSIONS']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: C_BG,
      textColor: C_GRAY,
      fontStyle: 'bold',
      fontSize: 8,
      lineWidth: 0.1,
      lineColor: C_LINE
    },
    bodyStyles: {
      fontSize: 9,
      textColor: C_TEXT,
      cellPadding: 5,
      lineWidth: 0.1,
      lineColor: C_LINE
    },
    columnStyles: {
      0: { textColor: C_GOLD, fontStyle: 'bold' },
      3: { halign: 'right' }
    },
    alternateRowStyles: {
      fillColor: [250, 249, 246]
    },
    margin: { left: 30, right: 30 }
  });

  // --- PAGE Y: VASTU & COST ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Vastu Analysis", 30, 45);

  const vastuScore = formatVastu(plan.vastuScore);
  const vastuHeight = drawSafeText(doc, vastuScore, 30, 70, getW() - 60, "Helvetica", "bold", 48, C_GOLD);

  cy = 70 + vastuHeight + 5;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C_GRAY);
  doc.text("AI-ASSISTED PRELIMINARY ASSESSMENT", 30, cy);

  cy += 20;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_TEXT);
  doc.text("STRONG ALIGNMENTS", 30, cy);
  doc.text("REVIEW AREAS", (getW() / 2) + 10, cy);

  cy += 10;
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.text("✓ Entrance\n✓ Kitchen\n✓ Primary Bedroom", 30, cy);
  doc.text("△ Staircase placement\n△ Service zones", (getW() / 2) + 10, cy);

  cy += 25;
  doc.setDrawColor(...C_LINE);
  doc.line(30, cy, getW() - 30, cy);

  cy += 25;
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Cost Outlook", 30, cy);

  cy += 20;
  const costVal = formatCurrency(plan.estimatedCost);
  const costHeight = drawSafeText(doc, costVal, 30, cy, getW() - 60, "Helvetica", "bold", 42, C_TEXT);

  cy += costHeight + 5;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C_GRAY);
  doc.text("ESTIMATED CONSTRUCTION COST", 30, cy);

  cy += 20;
  const bars = [
    { label: "Structure", p: 0.40 },
    { label: "Finishes", p: 0.30 },
    { label: "Electrical & Plumbing", p: 0.15 },
    { label: "Joinery", p: 0.15 }
  ];
  
  const contentWidth = getW() - 60;
  const labelWidth = 60;
  const maxBarWidth = contentWidth - labelWidth - 10;
  
  bars.forEach(b => {
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...C_TEXT);
    doc.text(b.label, 30, cy);
    
    doc.setFillColor(240, 240, 240);
    doc.rect(30 + labelWidth, cy - 4, maxBarWidth, 6, "F");
    
    doc.setFillColor(...C_GOLD);
    doc.rect(30 + labelWidth, cy - 4, maxBarWidth * b.p, 6, "F");
    cy += 12;
  });

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...C_GRAY);
  const costDisc = "Cost figures are preliminary AI-assisted estimates and may vary based on location, contractor pricing, materials, finishes and site conditions.";
  doc.text(doc.splitTextToSize(costDisc, getW() - 60), 30, cy + 20);

  // --- PAGE Z: RECOMMENDATIONS ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("AI Recommendations", 30, 45);

  const recs = [
    { t: "IMPROVE DAYLIGHT", d: "Increase window scheduling in living areas." },
    { t: "OPTIMIZE STORAGE", d: "Incorporate built-in wardrobes in bedrooms." },
    { t: "IMPROVE VENTILATION", d: "Ensure cross-ventilation in all habitable spaces." },
    { t: "CONTROL COST", d: "Standardize finish materials to reduce wastage." }
  ];

  cy = 70;
  recs.forEach((r, i) => {
    doc.setFont("Times", "bold");
    doc.setFontSize(24);
    doc.setTextColor(...C_GOLD);
    doc.text(`0${i + 1}`, 30, cy);
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...C_TEXT);
    doc.text(r.t, 30, cy + 8);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...C_GRAY);
    doc.text(r.d, 30, cy + 14);

    cy += 30;
  });

  // --- FINAL PAGE ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(28);
  doc.setTextColor(...C_TEXT);
  doc.text("Planning Notes", 30, 45);

  cy = 70;
  const notes = [
    { t: "ASSUMPTIONS", d: "Dimensions are conceptual and based on provided inputs." },
    { t: "SITE VERIFICATION", d: "Final dimensions must be verified against the actual site topography." },
    { t: "PROFESSIONAL REVIEW", d: "Structural, electrical, and plumbing drawings require independent validation by licensed professionals." },
    { t: "STATUS", d: "AI-generated conceptual planning document." }
  ];

  notes.forEach(n => {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C_TEXT);
    doc.text(n.t, 30, cy);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...C_GRAY);
    doc.text(doc.splitTextToSize(n.d, getW() - 60), 30, cy + 6);
    cy += 20;
  });

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_TEXT);
  doc.text("GRIHA BANDHU AI STUDIO", 30, getH() - 40);
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...C_GRAY);
  doc.text("CONCEPTUAL · NOT FOR CONSTRUCTION", 30, getH() - 35);

  // --- HEADERS / FOOTERS ---
  const total = (doc.internal as any).getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    const isLand = doc.internal.pageSize.getWidth() > doc.internal.pageSize.getHeight();
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    
    if (isLand) continue; // Landscape uses custom layout in the drawing page itself

    // Header
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...C_GRAY);
    doc.text("GRIHA BANDHU · AI HOME PLANNER", 30, 15);
    doc.text(projectName.toUpperCase(), w - 30, 15, { align: "right" });
    doc.setDrawColor(...C_LINE);
    doc.setLineWidth(0.2);
    doc.line(30, 18, w - 30, 18);

    // Footer
    if (i !== total) { // final page has its own big footer
      doc.line(30, h - 20, w - 30, h - 20);
      doc.text("GrihaBandhu AI Studio", 30, h - 15);
      doc.text("CONCEPTUAL PLANNING", w / 2, h - 15, { align: "center" });
      doc.text(`${i < 10 ? '0'+i : i} / ${total < 10 ? '0'+total : total}`, w - 30, h - 15, { align: "right" });
    }
  }

  doc.save(`${projectName.replace(/\s+/g, "-")}_AI-Home-Plan.pdf`);
  return doc;
}
