
export type PlannerFieldId =
  | "bhk"
  | "floors"
  | "kitchen"
  | "specials"
  | "features"
  | "vastu"
  | "plotSize"
  | "budget";

export type ChipOption = { value: string; label: string; hint?: string };

// Short names for the progress rail and for "still need: …" messages, where the
// full question text would not fit.
export const FIELD_LABELS: Record<PlannerFieldId, string> = {
  bhk: "Bedrooms",
  floors: "Floors",
  kitchen: "Kitchen",
  specials: "Special rooms",
  features: "Features",
  vastu: "Vastu",
  plotSize: "Plot size",
  budget: "Budget",
};

export type PlannerStep =
  | {
      id: PlannerFieldId;
      kind: "single";
      required: boolean;
      question: string;
      options: ChipOption[];
      numeric?: true;
    }
  | {
      id: PlannerFieldId;
      kind: "multi";
      required: boolean;
      question: string;
      options: ChipOption[];
      noneLabel?: string;
    }
  | {
      id: PlannerFieldId;
      kind: "text";
      required: boolean;
      question: string;
      placeholder: string;
    };

// The five the backend's PlannerPreferencesDto declares without @IsOptional().
// Generate stays locked until each has an answer — note "answered", not
// "non-empty": choosing None on a multi step yields [] and is a real answer.
export const REQUIRED_FIELDS = [
  "bhk",
  "kitchen",
  "specials",
  "features",
  "vastu",
] as const satisfies readonly PlannerFieldId[];

export const PLANNER_STEPS: readonly PlannerStep[] = [
  {
    id: "bhk",
    kind: "single",
    required: true,
    question: "How many bedrooms are we planning for?",
    // value is sent verbatim; the backend treats bhk as a free string.
    options: [
      { value: "1", label: "1 BHK", hint: "Compact living" },
      { value: "2", label: "2 BHK", hint: "Balanced family home" },
      { value: "3", label: "3 BHK", hint: "Flexible family living" },
      { value: "4", label: "4 BHK", hint: "Spacious living" },
      { value: "5", label: "5+ BHK", hint: "Large residence" },
    ],
  },
  {
    id: "floors",
    kind: "single",
    required: false,
    numeric: true,
    question: "How many floors should the design cover?",
    options: [
      { value: "1", label: "1", hint: "Ground only" },
      { value: "2", label: "2", hint: "G+1" },
      { value: "3", label: "3", hint: "G+2" },
      { value: "4", label: "4", hint: "G+3" },
      { value: "5", label: "5", hint: "G+3 + roof" },
    ],
  },
  {
    id: "kitchen",
    kind: "single",
    required: true,
    question: "What kind of kitchen do you want?",
    options: [
      { value: "open modular", label: "Open modular" },
      { value: "closed L-shape", label: "Closed L-shape" },
      { value: "parallel with utility", label: "Parallel + utility" },
      { value: "island", label: "Island" },
      { value: "U-shape", label: "U-shape" },
      { value: "open with breakfast counter", label: "Breakfast counter" },
    ],
  },
  {
    id: "specials",
    kind: "multi",
    required: true,
    question: "Any special rooms or amenities?",
    noneLabel: "None",
    // Every value here becomes a named room on exactly one floor (see the
    // backend's allocateRoomsToFloors), so only real spaces belong in this list.
    options: [
      { value: "pooja room", label: "Pooja room" },
      { value: "home office", label: "Home office" },
      { value: "guest bedroom", label: "Guest bedroom" },
      { value: "servant room", label: "Servant room" },
      { value: "store room", label: "Store room" },
      { value: "laundry room", label: "Laundry / utility" },
      { value: "walk-in closet", label: "Walk-in closet" },
      { value: "library", label: "Library" },
      { value: "kids playroom", label: "Kids' playroom" },
      { value: "home theatre", label: "Home theatre" },
      { value: "games room", label: "Games room" },
      { value: "music room", label: "Music room" },
      { value: "home bar", label: "Home bar" },
      { value: "wine cellar", label: "Wine cellar" },
      { value: "gym", label: "Gym" },
      { value: "yoga room", label: "Yoga / meditation" },
      { value: "sauna", label: "Sauna" },
      { value: "steam room", label: "Steam room" },
      { value: "jacuzzi", label: "Jacuzzi" },
      { value: "swimming pool", label: "Swimming pool" },
      { value: "balcony", label: "Balcony" },
      { value: "courtyard", label: "Courtyard" },
      { value: "rooftop deck", label: "Rooftop deck" },
      { value: "garage", label: "Garage" },
    ],
  },
  {
    id: "features",
    kind: "multi",
    required: true,
    question: "Which features matter to you?",
    noneLabel: "None",
    options: [
      { value: "solar water heating", label: "Solar water heating" },
      { value: "rainwater harvesting", label: "Rainwater harvesting" },
      { value: "lift", label: "Lift" },
      { value: "covered parking", label: "Covered parking" },
      { value: "terrace garden", label: "Terrace garden" },
      { value: "modular wardrobes", label: "Modular wardrobes" },
      { value: "false ceiling", label: "False ceiling" },
      { value: "solar panels", label: "Solar panels" },
      { value: "home automation", label: "Home automation" },
      { value: "EV charging", label: "EV charging" },
      { value: "central air conditioning", label: "Central AC" },
      { value: "skylights", label: "Skylights" },
      { value: "security system", label: "Security system" },
    ],
  },
  {
    id: "vastu",
    kind: "single",
    required: true,
    question: "How closely should we follow Vastu?",
    options: [
      { value: "strict", label: "Strict" },
      { value: "balanced", label: "Balanced" },
      { value: "not required", label: "Not required" },
    ],
  },
  {
    id: "plotSize",
    kind: "text",
    required: false,
    question: "What's your plot size?",
    placeholder: "e.g. 30x50 ft",
  },
  {
    id: "budget",
    kind: "text",
    required: false,
    question: "What's your budget?",
    placeholder: "e.g. 85 lakh",
  },
  // No drawingTypes step: the planner gathers requirements and renders the floor
  // plans, full stop. Electrical, plumbing, vastu and elevation are requested per
  // floor from the Designs page instead, because each is an EDIT of that floor's
  // finished plan — asking for them up front meant one request had to sit through
  // the whole matrix, which is what kept timing out.
];

export function stepIndexOf(field: PlannerFieldId): number {
  return PLANNER_STEPS.findIndex((step) => step.id === field);
}
