export type DemoPlannerDrawing = {
  id: string;
  floor: string;
  drawingType: string;
  url: string;
};

export type DemoPlannerRoom = {
  name: string;
  size: string;
  floor: string;
};

export type DemoPlannerPlan = {
  summary: string;
  rooms: DemoPlannerRoom[];
  extraInfo: string;
  estimatedCost: string;
  vastuScore: string;
  nextStep: string;
  floors: string[];
  drawings: DemoPlannerDrawing[];
};

export type DemoPlannerSession = {
  sessionId: string;
  createdAt: string;
  plan: DemoPlannerPlan | null;
  messages: Array<{
    id: string;
    sender: "user" | "bot";
    message: string;
    createdAt: string;
  }>;
  preferences: Record<string, unknown>;
};

// Global in-memory storage for demo sessions across hot-reloads and requests
const demoSessions = new Map<string, DemoPlannerSession>();

function getFloorImage(floor: string, drawingType: string): string {
  const type = drawingType.toLowerCase();
  const f = floor.toLowerCase();

  if (type === "electrical") return "/images/electrical_layout.webp";
  if (type === "plumbing") return "/images/plumbing_layout.webp";
  if (type === "vastu") return "/images/vastu_plan.webp";
  if (type === "elevation") return "/images/villa_render.webp";

  // floor-plan
  if (f.includes("first") || f.includes("1") || f.includes("upper")) {
    return "/images/floor_plan_3d.webp";
  }
  return "/images/floor_plan.webp";
}

export function generateDemoPlan(
  projectId: string,
  payload: {
    sessionId?: string;
    bhk?: string;
    kitchen?: string;
    specials?: string[];
    features?: string[];
    vastu?: string;
    plotSize?: string;
    budget?: string;
    floors?: number;
    floorSpecs?: Array<{ floor: string; rooms: string[] }>;
  }
): { sessionId: string; plan: DemoPlannerPlan } {
  const sessionId = payload.sessionId || `demo-session-${Date.now()}`;
  const bhk = payload.bhk || "3 BHK";
  const floorCount = Math.max(1, Math.min(3, payload.floors ?? (bhk.includes("4") || bhk.includes("5") ? 2 : 2)));
  
  const floorNames =
    floorCount === 1
      ? ["Ground Floor"]
      : floorCount === 2
        ? ["Ground Floor", "First Floor"]
        : ["Ground Floor", "First Floor", "Second Floor"];

  const rooms: DemoPlannerRoom[] = [];

  // Ground Floor Rooms
  rooms.push({ name: "Entrance Foyer & Verandah", size: "8'0\" x 6'0\"", floor: "Ground Floor" });
  rooms.push({ name: "Living & Formal Dining", size: "22'0\" x 16'0\"", floor: "Ground Floor" });
  rooms.push({
    name: `${payload.kitchen || "Modular"} Kitchen with Utility`,
    size: "13'6\" x 10'6\"",
    floor: "Ground Floor",
  });
  rooms.push({ name: "Primary Master Suite (with Ensuite Bath)", size: "16'0\" x 14'0\"", floor: "Ground Floor" });
  rooms.push({ name: "Powder Room / Guest Bath", size: "6'0\" x 5'0\"", floor: "Ground Floor" });

  if (payload.specials?.some((s) => /puja|pooja/i.test(s)) || /vastu/i.test(payload.vastu || "")) {
    rooms.push({ name: "Pooja Sanctum (Ishanya North-East)", size: "6'6\" x 6'0\"", floor: "Ground Floor" });
  }

  // First Floor Rooms
  if (floorCount >= 2) {
    rooms.push({ name: "Family Lounge & Study", size: "16'6\" x 12'0\"", floor: "First Floor" });
    rooms.push({ name: "Bed Room 2 (with Attached Bath & Wardrobe)", size: "14'6\" x 13'0\"", floor: "First Floor" });
    rooms.push({ name: "Bed Room 3 / Kids Suite", size: "13'0\" x 12'6\"", floor: "First Floor" });
    rooms.push({ name: "Open Landscape Terrace & Sit-out", size: "18'0\" x 12'0\"", floor: "First Floor" });

    if (payload.specials?.some((s) => /theater|theatre|cinema/i.test(s))) {
      rooms.push({ name: "Acoustic Home Theater", size: "17'0\" x 14'0\"", floor: "First Floor" });
    }
  }

  // Second Floor Rooms (if 3 floors)
  if (floorCount >= 3) {
    rooms.push({ name: "Penthouse Studio / Guest Suite", size: "16'0\" x 14'0\"", floor: "Second Floor" });
    rooms.push({ name: "Rooftop Party Deck & Gazebo", size: "24'0\" x 18'0\"", floor: "Second Floor" });
  }

  const specialList = payload.specials?.filter(Boolean) ?? [];
  const featureList = payload.features?.filter(Boolean) ?? [];

  const summary = `Custom ${bhk} Architectural Concept with ${payload.kitchen || "Modern"} Kitchen${
    specialList.length ? ` & ${specialList.slice(0, 2).join(", ")}` : ""
  }`;

  const extraInfo = `Designed for optimal cross-ventilation and natural daylight. Includes structural column grid spacing optimized for RCC frame construction${
    featureList.length ? `, featuring ${featureList.join(", ")}.` : "."
  }`;

  const estimatedCost = payload.budget
    ? payload.budget
    : bhk.includes("4") || bhk.includes("5")
      ? "₹68,50,000 - ₹82,00,000 (Turnkey Construction + Finishes)"
      : "₹48,00,000 - ₹58,50,000 (Turnkey Construction + Finishes)";

  const isStrictVastu = !payload.vastu || !payload.vastu.toLowerCase().includes("non");
  const vastuScore = isStrictVastu
    ? "96% (Vastu Compliant - North-East Entry & Agni Kitchen)"
    : "88% (Standard Modern Architectural Alignment)";

  const nextStep = "Detailed architectural drawings generated. Ready for structural engineering BOQ estimation.";

  const plan: DemoPlannerPlan = {
    summary,
    rooms,
    extraInfo,
    estimatedCost,
    vastuScore,
    nextStep,
    floors: floorNames,
    drawings: [], // Sequential drawing fills this in
  };

  const existing = demoSessions.get(sessionId);
  demoSessions.set(sessionId, {
    sessionId,
    createdAt: existing?.createdAt || new Date().toISOString(),
    plan,
    messages: existing?.messages || [
      {
        id: `msg-${Date.now()}`,
        sender: "bot",
        message: `Welcome to your AI Demo Home Planner! I've prepared a comprehensive plan for your ${bhk} home.`,
        createdAt: new Date().toISOString(),
      },
    ],
    preferences: payload,
  });

  return { sessionId, plan };
}

export function generateDemoDrawing(
  projectId: string,
  input: { sessionId: string; floor: string; drawingType: string }
): DemoPlannerDrawing {
  const { sessionId, floor, drawingType } = input;
  const url = getFloorImage(floor, drawingType);
  const drawing: DemoPlannerDrawing = {
    id: `demo-draw-${drawingType}-${floor.replace(/\s+/g, "_").toLowerCase()}-${Date.now()}`,
    floor,
    drawingType,
    url,
  };

  // Add to session plan drawings if session exists
  const session = demoSessions.get(sessionId);
  if (session && session.plan) {
    const existingIndex = session.plan.drawings.findIndex(
      (d) => d.floor === floor && d.drawingType === drawingType
    );
    if (existingIndex >= 0) {
      session.plan.drawings[existingIndex] = drawing;
    } else {
      session.plan.drawings.push(drawing);
    }
  }

  return drawing;
}

export function generateDemoChat(
  projectId: string,
  input: { sessionId?: string; message: string }
): { sessionId: string; reply: string } {
  const sessionId = input.sessionId || `demo-session-${Date.now()}`;
  const query = input.message.toLowerCase();

  let reply = "That's a great consideration for your home plan! In this demo layout, structural column spans, natural daylighting, and Vastu orientations have been harmonized for cost efficiency.";

  if (query.includes("cost") || query.includes("budget") || query.includes("price") || query.includes("rate")) {
    reply = "Construction costs are estimated between ₹1,850 to ₹2,450 per sq. ft. depending on finish specifications (Standard vs Luxury). The AI BOQ estimator provides line-item material schedules.";
  } else if (query.includes("vastu") || query.includes("direction") || query.includes("facing") || query.includes("entry")) {
    reply = "This demo design positions the Main Entrance in the North-East (Ishanya), Kitchen in South-East (Agni), and Master Bedroom in South-West (Nairutya) for optimal positive energy flow.";
  } else if (query.includes("bedroom") || query.includes("room") || query.includes("bhk") || query.includes("floor")) {
    reply = "The room proportions follow golden architectural ratios (1:1.4 to 1:1.6) ensuring spacious circulation and cross-ventilation across both floors.";
  } else if (query.includes("material") || query.includes("cement") || query.includes("steel")) {
    reply = "We recommend Fe 550D TMT steel rebar and OPC 53 grade structural cement with M25 concrete grade for long-term seismic resilience.";
  }

  const session = demoSessions.get(sessionId);
  if (session) {
    session.messages.push({
      id: `msg-user-${Date.now()}`,
      sender: "user",
      message: input.message,
      createdAt: new Date().toISOString(),
    });
    session.messages.push({
      id: `msg-bot-${Date.now() + 1}`,
      sender: "bot",
      message: reply,
      createdAt: new Date().toISOString(),
    });
  } else {
    demoSessions.set(sessionId, {
      sessionId,
      createdAt: new Date().toISOString(),
      plan: null,
      messages: [
        {
          id: `msg-user-${Date.now()}`,
          sender: "user",
          message: input.message,
          createdAt: new Date().toISOString(),
        },
        {
          id: `msg-bot-${Date.now() + 1}`,
          sender: "bot",
          message: reply,
          createdAt: new Date().toISOString(),
        },
      ],
      preferences: {},
    });
  }

  return { sessionId, reply };
}

export function getDemoSessions(projectId: string): {
  sessions: Array<{
    id: string;
    createdAt: string;
    summary: string;
    hasPlan: boolean;
    drawingCount: number;
    messageCount: number;
  }>;
} {
  const sessions = Array.from(demoSessions.values()).map((s) => ({
    id: s.sessionId,
    createdAt: s.createdAt,
    summary: s.plan?.summary || "AI Home Planner Demo Session",
    hasPlan: !!s.plan,
    drawingCount: s.plan?.drawings.length || 0,
    messageCount: s.messages.length,
  }));

  if (sessions.length === 0) {
    // Return a default demo session summary if none created yet
    return {
      sessions: [
        {
          id: "demo-session-default",
          createdAt: new Date().toISOString(),
          summary: "Custom 3 BHK Vastu-Compliant Home Plan",
          hasPlan: false,
          drawingCount: 0,
          messageCount: 0,
        },
      ],
    };
  }

  return { sessions };
}

export function getDemoSessionDetail(
  projectId: string,
  sessionId: string
): DemoPlannerSession {
  const session = demoSessions.get(sessionId);
  if (session) return session;

  // If session not found, generate a fresh demo plan
  const fresh = generateDemoPlan(projectId, { sessionId, bhk: "3 BHK" });
  const created = demoSessions.get(fresh.sessionId)!;
  // Pre-seed comprehensive suite of drawings
  created.plan!.drawings = [
    {
      id: `demo-draw-floor-plan-ground-${Date.now()}`,
      floor: "Ground Floor",
      drawingType: "floor-plan",
      url: "/images/floor_plan.webp",
    },
    {
      id: `demo-draw-floor-plan-first-${Date.now() + 1}`,
      floor: "First Floor",
      drawingType: "floor-plan",
      url: "/images/floor_plan_3d.webp",
    },
    {
      id: `demo-draw-electrical-ground-${Date.now() + 2}`,
      floor: "Ground Floor",
      drawingType: "electrical",
      url: "/images/electrical_layout.webp",
    },
    {
      id: `demo-draw-plumbing-ground-${Date.now() + 3}`,
      floor: "Ground Floor",
      drawingType: "plumbing",
      url: "/images/plumbing_layout.webp",
    },
    {
      id: `demo-draw-vastu-ground-${Date.now() + 4}`,
      floor: "Ground Floor",
      drawingType: "vastu",
      url: "/images/vastu_plan.webp",
    },
    {
      id: `demo-draw-elevation-ground-${Date.now() + 5}`,
      floor: "Ground Floor",
      drawingType: "elevation",
      url: "/images/villa_render.webp",
    },
  ];
  return created;
}

export function getDemoDesigns(projectId: string): {
  documents: Array<{
    id: string;
    title: string;
    status: string;
    description: string;
    fileType: string;
    version?: string;
    fileUrl: string;
    sortOrder?: number;
    source?: "catalog" | "ai-planner";
    floor?: string;
    drawingType?: string;
    sessionId?: string;
    createdAt?: string;
  }>;
  revisions: { freeLimit: number; used: number; remaining: number };
} {
  // Check if there are active session drawings
  const sessions = Array.from(demoSessions.values());
  const activeSession = sessions.find((s) => s.plan && s.plan.drawings.length > 0) || sessions[0];
  const activeDrawings = activeSession?.plan?.drawings || [];

  const defaultDocuments = [
    {
      id: "demo-doc-2d-floor",
      title: "2D Floor Plans",
      status: "Approved",
      description: "Ground + 1 Floors Architectural Layout - Full dimensional set",
      fileType: "pdf",
      version: "v3",
      fileUrl: "/images/floor_plan.webp",
      sortOrder: 1,
      source: "ai-planner" as const,
      floor: "Ground Floor",
      drawingType: "floor-plan",
      sessionId: activeSession?.sessionId,
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-doc-3d-elevation",
      title: "3D Elevation",
      status: "Approved",
      description: "North & East Facade - Photorealistic Architectural Render",
      fileType: "jpg",
      version: "v2",
      fileUrl: "/images/villa_render.webp",
      sortOrder: 2,
      source: "ai-planner" as const,
      floor: "Ground Floor",
      drawingType: "elevation",
      sessionId: activeSession?.sessionId,
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-doc-electrical-gf",
      title: "Electrical Layout",
      status: "Approved",
      description: "Ground Floor Conduit, DB & Switchboard Load Distribution",
      fileType: "pdf",
      version: "v1",
      fileUrl: "/images/electrical_layout.webp",
      sortOrder: 3,
      source: "ai-planner" as const,
      floor: "Ground Floor",
      drawingType: "electrical",
      sessionId: activeSession?.sessionId,
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-doc-electrical-ff",
      title: "Electrical Layout",
      status: "Approved",
      description: "First Floor Lighting & Power Circuits Layout",
      fileType: "pdf",
      version: "v1",
      fileUrl: "/images/electrical_layout.webp",
      sortOrder: 4,
      source: "ai-planner" as const,
      floor: "First Floor",
      drawingType: "electrical",
      sessionId: activeSession?.sessionId,
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-doc-plumbing-gf",
      title: "Plumbing Layout",
      status: "Approved",
      description: "Water Supply & Soil Waste Drainage Network - Ground Floor",
      fileType: "pdf",
      version: "v1",
      fileUrl: "/images/plumbing_layout.webp",
      sortOrder: 5,
      source: "ai-planner" as const,
      floor: "Ground Floor",
      drawingType: "plumbing",
      sessionId: activeSession?.sessionId,
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-doc-plumbing-ff",
      title: "Plumbing Layout",
      status: "Approved",
      description: "First Floor Toilet & Balcony Drainage Routing",
      fileType: "pdf",
      version: "v1",
      fileUrl: "/images/plumbing_layout.webp",
      sortOrder: 6,
      source: "ai-planner" as const,
      floor: "First Floor",
      drawingType: "plumbing",
      sessionId: activeSession?.sessionId,
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-doc-vastu",
      title: "Vastu Plan",
      status: "Approved",
      description: "East-Facing Ishanya Compliant Energy Grid Plan",
      fileType: "pdf",
      version: "v2",
      fileUrl: "/images/vastu_plan.webp",
      sortOrder: 7,
      source: "ai-planner" as const,
      floor: "Ground Floor",
      drawingType: "vastu",
      sessionId: activeSession?.sessionId,
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-doc-walkthrough",
      title: "3D Walkthrough",
      status: "In production",
      description: "4K Cinematic Exterior & Interior Walkthrough Tour",
      fileType: "soon",
      version: "draft",
      fileUrl: "/images/walkthrough_preview.webp",
      sortOrder: 8,
      source: "catalog" as const,
    },
  ];

  // Merge any dynamic drawings from the live session
  const dynamicDocuments = activeDrawings.map((draw, idx) => ({
    id: draw.id || `live-doc-${idx}`,
    title:
      draw.drawingType === "electrical"
        ? "Electrical Layout"
        : draw.drawingType === "plumbing"
          ? "Plumbing Layout"
          : draw.drawingType === "vastu"
            ? "Vastu Plan"
            : draw.drawingType === "elevation"
              ? "3D Elevation"
              : "2D Floor Plans",
    status: "AI Generated",
    description: `${draw.floor} ${draw.drawingType.toUpperCase()} Plan generated by AI Studio`,
    fileType: draw.drawingType === "elevation" ? "jpg" : "pdf",
    version: "v1",
    fileUrl: draw.url,
    sortOrder: idx + 1,
    source: "ai-planner" as const,
    floor: draw.floor,
    drawingType: draw.drawingType,
    sessionId: activeSession?.sessionId,
    createdAt: new Date().toISOString(),
  }));

  const allDocuments =
    dynamicDocuments.length > 0 ? dynamicDocuments : defaultDocuments;

  return {
    documents: allDocuments,
    revisions: {
      freeLimit: 3,
      used: 0,
      remaining: 3,
    },
  };
}

