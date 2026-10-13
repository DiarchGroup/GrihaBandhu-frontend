import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { PlannerPlan } from "@/features/ai-planner/lib/api";
import { PLANNER_STEPS, FIELD_LABELS } from "@/features/ai-planner/lib/planner-steps";

const C_BG: [number, number, number] = [250, 250, 248]; // Lighter Ivory
const C_DARK_BG: [number, number, number] = [20, 22, 24]; // Deep Charcoal
const C_TEXT: [number, number, number] = [28, 32, 30]; // Charcoal
const C_GOLD: [number, number, number] = [181, 144, 75]; // Brighter Gold
const C_GRAY: [number, number, number] = [128, 132, 136];
const C_LIGHT_GRAY: [number, number, number] = [200, 204, 208];
const C_LINE: [number, number, number] = [225, 225, 225];
const C_WHITE: [number, number, number] = [255, 255, 255];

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
  s = s.replace(/to/gi, "-").replace(/\s+/g, " ").trim();
  s = s.replace(/INR\s+/g, "INR ");
  s = s.replace(/L\s*-\s*(?:INR\s*)?/g, "-"); 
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
  
  while (doc.getTextWidth(text) > maxW && currentSize > 8) {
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
  doc.setFillColor(...C_DARK_BG);
  doc.rect(0, 0, getW(), getH(), "F");

  // Premium Architectural Grid on Cover
  doc.setDrawColor(40, 44, 46);
  doc.setLineWidth(0.5);
  for (let i = 0; i < 20; i++) {
    doc.line(10 + i * 10, 0, 10 + i * 10, getH());
    doc.line(0, 10 + i * 15, getW(), 10 + i * 15);
  }
  
  // Outer Gold Frame
  doc.setDrawColor(...C_GOLD);
  doc.setLineWidth(0.4);
  doc.rect(15, 15, getW() - 30, getH() - 30);
  doc.setLineWidth(0.15);
  doc.rect(18, 18, getW() - 36, getH() - 36);
  
  // Precision Crosshairs
  const chLen = 8;
  doc.setLineWidth(0.3);
  doc.setDrawColor(...C_WHITE);
  // Top Left
  doc.line(10, 15, 10 + chLen, 15); doc.line(15, 10, 15, 10 + chLen);
  // Top Right
  doc.line(getW()-10-chLen, 15, getW()-10, 15); doc.line(getW()-15, 10, getW()-15, 10 + chLen);
  // Bottom Left
  doc.line(10, getH()-15, 10 + chLen, getH()-15); doc.line(15, getH()-10-chLen, 15, getH()-10);
  // Bottom Right
  doc.line(getW()-10-chLen, getH()-15, getW()-10, getH()-15); doc.line(getW()-15, getH()-10-chLen, getW()-15, getH()-10);

  // Branding
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_WHITE);
  doc.text("GRIHA BANDHU", 30, 45);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(...C_GOLD);
  doc.text("AI HOME PLANNER", 30, 50);

  doc.setDrawColor(...C_GOLD);
  doc.line(30, 60, getW() - 30, 60);

  // Main Title
  const titleHeight = drawSafeText(doc, projectName.toUpperCase(), 30, 105, getW() - 60, "Times", "bold", 46, C_WHITE);

  doc.setFont("Times", "italic");
  doc.setFontSize(18);
  doc.setTextColor(...C_GOLD);
  doc.text("Residential Concept", 30, 105 + titleHeight + 12);

  // Specs
  const plotDim = answers["plot_dimensions"] || "TBD";
  const facing = answers["facing"] || "TBD";
  const floors = plan.floors?.length ? (plan.floors.length === 1 ? "G" : `G+${plan.floors.length - 1}`) : "TBD";

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_LIGHT_GRAY);
  let metricY = 105 + titleHeight + 45;
  doc.text(`${String(plotDim).toUpperCase()} · ${floors} · ${String(facing).toUpperCase()} FACING`, 30, metricY);

  doc.setDrawColor(80, 84, 86);
  doc.line(30, metricY + 15, getW() - 30, metricY + 15);

  // Footer text on cover
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...C_WHITE);
  doc.text("AI GENERATED", 30, metricY + 40);
  doc.text("HOME PLANNING REPORT", 30, metricY + 46);
  
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(...C_LIGHT_GRAY);
  doc.text(new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), 30, metricY + 58);

  // --- PAGE 2: CONTENTS ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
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

  let cy = 80;
  sections.forEach((sec, i) => {
    // Number
    doc.setFont("Times", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...C_GOLD);
    doc.text(`0${i + 1}`.slice(-2), 30, cy);
    
    // Line leader
    doc.setDrawColor(...C_LINE);
    doc.setLineWidth(0.1);
    doc.line(45, cy - 1, getW() - 30, cy - 1);
    
    // Section Name (with white background to break the line)
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(...C_TEXT);
    const tw = doc.getTextWidth(sec);
    doc.setFillColor(...C_BG);
    doc.rect(42, cy - 5, tw + 6, 8, "F"); // mask line
    doc.text(sec, 45, cy);
    
    cy += 16;
  });

  // --- PAGE 3: PROJECT OVERVIEW ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Project Overview", 30, 45);

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...C_GOLD);
  doc.text(projectName, 30, 60);

  // Specifications Grid
  cy = 85;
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
  doc.setLineWidth(0.4);

  let colW = (getW() - 60) / 2;
  briefItems.forEach((item, idx) => {
    const isRight = idx % 2 === 1;
    const x = isRight ? 30 + colW + 10 : 30; // 10px gap
    const cellW = colW - 10;
    
    // Top border of cell
    doc.line(x, cy - 6, x + cellW, cy - 6);
    
    doc.setTextColor(...C_TEXT);
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.text(item.label, x, cy + 2);
    
    doc.setTextColor(...C_GRAY);
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.text(item.value, x, cy + 9);
    
    if (isRight) cy += 22;
  });
  if (briefItems.length % 2 !== 0) cy += 22;

  cy += 15;
  doc.setFont("Times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...C_TEXT);
  doc.text("The Concept", 30, cy);
  cy += 12;

  doc.setFont("Times", "normal");
  doc.setFontSize(14); // Larger, elegant text for the concept
  doc.setTextColor(...C_TEXT);
  const summaryText = truncateSummary(plan.summary || "", 120);
  const sumLines = doc.splitTextToSize(summaryText, getW() - 60);
  sumLines.forEach((line: string) => {
    if(cy > getH() - 30) {
        newPage();
        cy = 45;
    }
    doc.text(line, 30, cy);
    cy += 7; // Generous line height
  });

  // --- PAGE 4: DESIGN BRIEF ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Design Brief", 30, 45);

  const cols = [
    { title: "LIFESTYLE", keys: ["family_size", "parking"] },
    { title: "SPATIAL NEEDS", keys: ["plot_dimensions", "floors", "bedrooms", "kitchen", "rooms"] },
    { title: "FEATURES", keys: ["features", "open_spaces"] },
    { title: "PRIORITIES", keys: ["vastu", "budget"] }
  ];

  cy = 70;
  const colWidth = (getW() - 60) / 4;
  cols.forEach((col, idx) => {
    const x = 30 + (idx * colWidth);
    
    // Column Header
    doc.setFillColor(...C_DARK_BG);
    doc.rect(x, cy, colWidth - 5, 8, "F");
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...C_WHITE);
    doc.text(col.title, x + 3, cy + 5.5);
    
    let subY = cy + 18;
    col.keys.forEach(k => {
      const step = PLANNER_STEPS.find(s => s.id === k);
      if (step) {
        const val = answers[k];
        if (val) {
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(...C_GOLD);
          const label = (FIELD_LABELS as any)[k] || k;
          doc.text(String(label).toUpperCase(), x, subY);
          
          doc.setFont("Helvetica", "normal");
          doc.setFontSize(10);
          doc.setTextColor(...C_TEXT);
          let display = String(val);
          if (Array.isArray(val)) display = val.join(", ");
          else if ('options' in step) {
            const opt = step.options?.find((o: any) => o.value === val);
            display = opt ? opt.label : display;
          }
          const wrapped = doc.splitTextToSize(display, colWidth - 10);
          doc.text(wrapped, x, subY + 5);
          
          doc.setDrawColor(...C_LINE);
          doc.setLineWidth(0.1);
          doc.line(x, subY + (wrapped.length * 4.5) + 6, x + colWidth - 10, subY + (wrapped.length * 4.5) + 6);
          
          subY += (wrapped.length * 4.5) + 12;
        }
      }
    });
  });

  // --- PAGE 5: PLANNING STRATEGY ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Planning Strategy", 30, 45);

  const allInsights = `${plan.extraInfo || ""} \n ${plan.nextStep || ""}`
    .split('\n').map(l => l.replace(/^[-*•\d.]\s*/, '').trim()).filter(l => l.length > 15);
  
  cy = 80;
  allInsights.forEach((insight, idx) => {
    if (cy > getH() - 50) {
      newPage();
      cy = 45;
    }
    
    // Large elegant numbers
    doc.setFont("Times", "bold");
    doc.setFontSize(42);
    doc.setTextColor(240, 235, 225); // Very faint background number
    doc.text(`0${idx + 1}`, 30, cy + 6);
    
    doc.setFont("Times", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...C_GOLD);
    doc.text(`Phase 0${idx + 1}`, 50, cy - 2);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...C_TEXT);
    const lines = doc.splitTextToSize(insight, getW() - 80);
    const shortLines = lines.slice(0, 4);
    
    // Line height expansion
    let textY = cy + 4;
    shortLines.forEach((l: string) => {
        doc.text(l, 50, textY);
        textY += 6;
    });
    
    cy += Math.max(30, shortLines.length * 6 + 20);
  });

  // --- PAGE 6: DESIGN AT A GLANCE ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Design at a Glance", 30, 45);

  const mData = [
    { label: "TOTAL SPACES", value: plan.rooms.length.toString() },
    { label: "ELEVATION LEVELS", value: plan.floors.length.toString() },
    { label: "ESTIMATED BUDGET", value: formatCurrency(plan.estimatedCost) },
    { label: "VASTU COMPLIANCE", value: formatVastu(plan.vastuScore) }
  ];

  cy = 90;
  colW = (getW() - 60 - 20) / 2;
  mData.forEach((m, i) => {
    const isRight = i % 2 === 1;
    const x = isRight ? 30 + colW + 20 : 30;
    const y = cy + Math.floor(i / 2) * 60;

    // Big bold numbers/data
    const textHeight = drawSafeText(doc, m.value, x, y, colW, "Helvetica", "bold", 54, C_TEXT);
    
    // Clean subtitle
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C_GOLD);
    doc.text(m.label, x + 2, y + textHeight + 4);
    
    // Structured lines
    doc.setDrawColor(...C_LINE);
    doc.setLineWidth(0.5);
    doc.line(x, y + textHeight + 10, x + colW - 10, y + textHeight + 10);
    
    // Vertical divider
    if (!isRight && Math.floor(i / 2) === 0) {
        doc.line(30 + colW + 10, 80, 30 + colW + 10, getH() - 80); 
    }
  });

  // --- PAGE 7+: FLOOR PLANS ---
  if (plan.drawings && plan.drawings.length > 0) {
    for (let i = 0; i < plan.drawings.length; i++) {
      const drawing = plan.drawings[i];
      newPage("landscape");
      const lw = getW();
      const lh = getH();

      // Professional Architectural Title Block (Right Side)
      const tbW = 60;
      const tbX = lw - tbW - 15;
      const tbY = 15;
      const tbH = lh - 30;
      
      // Drawing Area
      const drawX = 15;
      const drawY = 15;
      const drawW = lw - tbW - 45; // 15 + 15 padding
      const drawH = lh - 30;

      // Draw frames
      doc.setDrawColor(...C_TEXT);
      doc.setLineWidth(0.5);
      doc.rect(drawX, drawY, drawW, drawH);
      doc.rect(tbX, tbY, tbW, tbH);
      
      // Grid inside drawing area
      doc.setDrawColor(240, 240, 240);
      doc.setLineWidth(0.1);
      for(let gx = drawX + 10; gx < drawX + drawW; gx += 10) doc.line(gx, drawY, gx, drawY + drawH);
      for(let gy = drawY + 10; gy < drawY + drawH; gy += 10) doc.line(drawX, gy, drawX + drawW, gy);

      // Render Image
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

      // Title Block Content
      let tY = tbY;
      
      // Box 1: Logo/Brand
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(...C_TEXT);
      doc.text("GRIHA", tbX + 5, tY + 10);
      doc.setFont("Helvetica", "normal");
      doc.text("BANDHU", tbX + 25, tY + 10);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(6);
      doc.setTextColor(...C_GOLD);
      doc.text("AI STUDIO", tbX + 5, tY + 14);
      tY += 20;
      doc.setDrawColor(...C_TEXT);
      doc.line(tbX, tY, tbX + tbW, tY);
      
      // Box 2: Project Name
      tY += 5;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(...C_GRAY);
      doc.text("PROJECT", tbX + 5, tY);
      doc.setFont("Times", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...C_TEXT);
      const pLines = doc.splitTextToSize(projectName, tbW - 10);
      doc.text(pLines, tbX + 5, tY + 6);
      tY += 20;
      doc.line(tbX, tY, tbX + tbW, tY);
      
      // Box 3: Drawing Title
      tY += 5;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(...C_GRAY);
      doc.text("DRAWING TITLE", tbX + 5, tY);
      
      let floorName = String(drawing.floor).toUpperCase();
      if (floorName.endsWith(" FLOOR")) {
          floorName = floorName.substring(0, floorName.length - 6);
      }
      
      drawSafeText(doc, `${floorName} FLOOR PLAN`, tbX + 5, tY + 7, tbW - 10, "Times", "bold", 14, C_TEXT);
      
      tY += 15;
      doc.line(tbX, tY, tbX + tbW, tY);
      
      // Box 4: Details Grid
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(6);
      doc.setTextColor(...C_GRAY);
      
      // Row 1
      doc.text("DATE", tbX + 5, tY + 5);
      doc.text("SCALE", tbX + tbW/2 + 5, tY + 5);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...C_TEXT);
      doc.text(new Date().toLocaleDateString(), tbX + 5, tY + 10);
      doc.text("NTS", tbX + tbW/2 + 5, tY + 10);
      
      tY += 14;
      doc.line(tbX, tY, tbX + tbW, tY);
      doc.line(tbX + tbW/2, tY - 14, tbX + tbW/2, tY); // vertical
      
      // Row 2
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(6);
      doc.setTextColor(...C_GRAY);
      doc.text("DRAWN BY", tbX + 5, tY + 5);
      doc.text("CHECKED BY", tbX + tbW/2 + 5, tY + 5);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...C_TEXT);
      doc.text("GB-AI", tbX + 5, tY + 10);
      doc.text("-", tbX + tbW/2 + 5, tY + 10);
      
      tY += 14;
      doc.line(tbX, tY, tbX + tbW, tY);
      doc.line(tbX + tbW/2, tY - 14, tbX + tbW/2, tY); // vertical
      
      // Box 5: Drawing No
      tY += 5;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(...C_GRAY);
      doc.text("DRAWING NO.", tbX + 5, tY);
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(...C_TEXT);
      doc.text(`A - 0${i + 1}`, tbX + 5, tY + 8);
      tY += 15;
      doc.line(tbX, tY, tbX + tbW, tY);
      
      // Space List Box (occupies rest of space)
      tY += 5;
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(...C_GOLD);
      doc.text("SPACES ON THIS LEVEL", tbX + 5, tY);
      
      const floorRooms = plan.rooms.filter(r => r.floor.toLowerCase() === drawing.floor.toLowerCase());
      let rY = tY + 8;
      floorRooms.forEach(r => {
        if (rY > tbY + tbH - 10) return;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(...C_TEXT);
        doc.text(r.name, tbX + 5, rY);
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(...C_GRAY);
        doc.text(r.size, tbX + 5, rY + 4);
        rY += 10;
      });
      
      // Compass in Drawing Area
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...C_TEXT);
      doc.text("N ↑", drawX + drawW - 10, drawY + 15, {align:"right"});
      doc.setFontSize(8);
      doc.setTextColor(...C_GRAY);
      doc.text("NOT FOR CONSTRUCTION", drawX + drawW - 10, drawY + drawH - 5, {align:"right"});
    }
  }

  // --- PAGE X: SPACE SCHEDULE ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Space Schedule", 30, 45);

  const tableData = plan.rooms.map((r, i) => [
    `0${i + 1}`.slice(-2),
    r.name.toUpperCase(),
    r.floor.toUpperCase(),
    r.size
  ]);

  autoTable(doc, {
    startY: 65,
    head: [['NO.', 'SPACE', 'LEVEL', 'DIMENSIONS']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: C_DARK_BG,
      textColor: C_WHITE,
      fontStyle: 'bold',
      fontSize: 9,
      lineWidth: 0,
      cellPadding: 6
    },
    bodyStyles: {
      fontSize: 10,
      textColor: C_TEXT,
      cellPadding: 6,
      lineWidth: 0.1,
      lineColor: C_LINE
    },
    columnStyles: {
      0: { textColor: C_GOLD, fontStyle: 'bold', cellWidth: 20 },
      3: { halign: 'right' }
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245]
    },
    margin: { left: 30, right: 30 }
  });

  // --- PAGE Y: VASTU & COST ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Vastu Analysis", 30, 45);

  const vastuScore = formatVastu(plan.vastuScore);
  // Large dramatic score
  const vastuHeight = drawSafeText(doc, vastuScore, 30, 75, getW() - 60, "Helvetica", "bold", 64, C_GOLD);

  cy = 75 + vastuHeight + 5;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_GRAY);
  doc.text("AI-ASSISTED PRELIMINARY ASSESSMENT", 30, cy);

  cy += 25;
  doc.setFillColor(...C_DARK_BG);
  doc.rect(30, cy, (getW() - 60) / 2 - 5, 8, "F");
  doc.rect((getW() / 2) + 5, cy, (getW() - 60) / 2 - 5, 8, "F");
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C_WHITE);
  doc.text("STRONG ALIGNMENTS", 33, cy + 6);
  doc.text("REVIEW AREAS", (getW() / 2) + 8, cy + 6);

  cy += 18;
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...C_TEXT);
  doc.text("+ Entrance alignment\n+ Kitchen placement\n+ Primary Bedroom zoning", 33, cy);
  doc.text("- Staircase orientation\n- Service/utility zones", (getW() / 2) + 8, cy);

  cy += 35;
  doc.setDrawColor(...C_LINE);
  doc.setLineWidth(0.5);
  doc.line(30, cy, getW() - 30, cy);

  if (cy > getH() - 160) {
    newPage();
    cy = 45;
  } else {
    cy += 30;
  }

  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Cost Outlook", 30, cy);

  cy += 25;
  const costVal = formatCurrency(plan.estimatedCost);
  const costHeight = drawSafeText(doc, costVal, 30, cy, getW() - 60, "Helvetica", "bold", 54, C_TEXT);

  cy += costHeight + 8;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...C_GRAY);
  doc.text("ESTIMATED CONSTRUCTION COST", 30, cy);

  cy += 25;
  const bars = [
    { label: "Structure", p: 0.40 },
    { label: "Finishes", p: 0.30 },
    { label: "Electrical & Plumbing", p: 0.15 },
    { label: "Joinery", p: 0.15 }
  ];
  
  const contentWidth = getW() - 60;
  const labelWidth = 60;
  const maxBarWidth = contentWidth - labelWidth - 15;
  
  bars.forEach(b => {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C_TEXT);
    doc.text(b.label, 30, cy);
    
    // Bar Background
    doc.setFillColor(235, 235, 235);
    doc.rect(30 + labelWidth, cy - 4, maxBarWidth, 8, "F");
    
    // Bar Fill
    doc.setFillColor(...C_GOLD);
    doc.rect(30 + labelWidth, cy - 4, maxBarWidth * b.p, 8, "F");
    
    // Percentage text inside bar
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...C_WHITE);
    doc.text(`${b.p * 100}%`, 30 + labelWidth + (maxBarWidth * b.p) - 8, cy + 1.5);
    
    cy += 16;
  });

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...C_GRAY);
  const costDisc = "Cost figures are preliminary AI-assisted estimates and may vary based on location, contractor pricing, materials, finishes and site conditions.";
  doc.text(doc.splitTextToSize(costDisc, getW() - 60), 30, cy + 20);

  // --- PAGE Z: RECOMMENDATIONS ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Recommendations", 30, 45);

  const recs = [
    { t: "IMPROVE DAYLIGHT", d: "Increase window scheduling in living areas to maximize natural light penetration and reduce energy usage." },
    { t: "OPTIMIZE STORAGE", d: "Incorporate built-in wardrobes and under-stair storage to maintain clean spatial lines." },
    { t: "IMPROVE VENTILATION", d: "Ensure cross-ventilation in all habitable spaces, particularly kitchens and bathrooms." },
    { t: "CONTROL COST", d: "Standardize finish materials and optimize structural spans to reduce material wastage and labor costs." }
  ];

  cy = 80;
  recs.forEach((r, i) => {
    // Number Box
    doc.setFillColor(...C_DARK_BG);
    doc.rect(30, cy - 6, 12, 12, "F");
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...C_WHITE);
    doc.text(`${i + 1}`, 36, cy + 2, { align: "center" });
    
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...C_TEXT);
    doc.text(r.t, 50, cy + 1);

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...C_GRAY);
    const dLines = doc.splitTextToSize(r.d, getW() - 80);
    doc.text(dLines, 50, cy + 8);

    cy += 25 + (dLines.length * 5);
  });

  // --- FINAL PAGE ---
  newPage();
  doc.setFont("Times", "bold");
  doc.setFontSize(36);
  doc.setTextColor(...C_TEXT);
  doc.text("Planning Notes", 30, 45);

  cy = 80;
  const notes = [
    { t: "ASSUMPTIONS", d: "Dimensions are conceptual and based on provided inputs." },
    { t: "SITE VERIFICATION", d: "Final dimensions must be verified against the actual site topography and boundary markers." },
    { t: "PROFESSIONAL REVIEW", d: "Structural, electrical, and plumbing drawings require independent validation by licensed professionals prior to construction." },
    { t: "STATUS", d: "AI-generated conceptual planning document. Not valid for statutory approvals." }
  ];

  notes.forEach(n => {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...C_GOLD);
    doc.text(n.t, 30, cy);
    
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...C_TEXT);
    const textLines = doc.splitTextToSize(n.d, getW() - 60);
    doc.text(textLines, 30, cy + 6);
    cy += 15 + (textLines.length * 5);
  });

  // Final Branding
  doc.setFillColor(...C_DARK_BG);
  doc.rect(0, getH() - 60, getW(), 60, "F");
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...C_WHITE);
  doc.text("GRIHA BANDHU", 30, getH() - 35);
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...C_GOLD);
  doc.text("AI STUDIO", 30, getH() - 28);
  
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...C_LIGHT_GRAY);
  doc.text("CONCEPTUAL DESIGN REPORT", getW() - 30, getH() - 35, { align: "right" });
  doc.text("NOT FOR CONSTRUCTION", getW() - 30, getH() - 28, { align: "right" });

  // --- HEADERS / FOOTERS ---
  const total = (doc.internal as any).getNumberOfPages();
  for (let i = 2; i <= total; i++) {
    doc.setPage(i);
    const isLand = doc.internal.pageSize.getWidth() > doc.internal.pageSize.getHeight();
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    
    if (isLand) continue; // Landscape uses title block

    // Header (Minimalist)
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...C_GRAY);
    doc.text("GRIHA BANDHU", 30, 20);
    doc.text(projectName.toUpperCase(), w - 30, 20, { align: "right" });
    
    // Top Border
    doc.setDrawColor(...C_LINE);
    doc.setLineWidth(0.2);
    doc.line(30, 25, w - 30, 25);

    // Footer
    if (i !== total) { // final page has its own big footer
      doc.line(30, h - 25, w - 30, h - 25);
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(8);
      doc.text("AI HOME PLANNER", 30, h - 18);
      doc.text(`PAGE ${i < 10 ? '0'+i : i} / ${total < 10 ? '0'+total : total}`, w - 30, h - 18, { align: "right" });
    }
  }

  doc.save(`${projectName.replace(/\s+/g, "-")}_AI-Home-Plan.pdf`);
  return doc;
}
