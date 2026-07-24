import {
  Brain,
  DraftingCompass,
  Video,
  Boxes,
  CircleDollarSign,
  Network,
  Home,
  LayoutDashboard,
  Camera,
  ClipboardList,
  Sparkles,
} from "lucide-react";

export { ADMIN_EMAIL } from "./roles";

export const MARKETING_STATS = [
  ["500+", "Projects managed"],
  ["12", "Active cities"],
  ["₹120 Cr", "GMV delivered"],
  ["4.9 ★", "Customer rating"],
];

export const MARKETING_FEATURES = [
  {
    href: "/ai-planner",
    icon: Brain,
    title: "AI home planner",
    desc: "Answer simple lifestyle questions — our AI generates your home concept, room layout, and preliminary cost estimate in seconds.",
    tags: ["AI-powered", "Free"],
  },
  {
    href: "/designs",
    icon: DraftingCompass,
    title: "Architecture and design",
    desc: "2D floor plans, 3D elevations, structural drawings, electrical, plumbing, Vastu — all delivered digitally and approved online.",
    tags: ["3 free revisions"],
  },
  {
    href: "/live-monitor",
    icon: Video,
    title: "24×7 live cameras",
    desc: "HD cameras installed on Day 1 of construction. Watch your home being built from anywhere in the world — live, always.",
    tags: ["Live", "90-day archive"],
  },
  {
    href: "/materials",
    icon: Boxes,
    title: "Material selection",
    desc: "Browse 500+ verified materials — cement, tiles, kitchen, sanitary, paint, doors. BOQ cost updates instantly with each selection.",
    tags: ["500+ products"],
  },
  {
    href: "/payments",
    icon: CircleDollarSign,
    title: "Milestone payments",
    desc: "Pay only when milestones are certified by our engineer. No advance diversion. GST-compliant invoices auto-generated.",
    tags: ["100% transparent"],
  },
  {
    href: "/franchise",
    icon: Network,
    title: "Franchise network",
    desc: "50 cities by 2030. Become a franchise partner — exclusive territory, Grihabandhu brand and platform, 70% revenue share.",
    tags: ["₹25L entry"],
  },
];

export const MARKETING_STEPS = [
  { title: "Register and submit land details", desc: "GPS-pinned plot, documents, budget — takes 10 minutes" },
  { title: "AI home planning questionnaire", desc: "Lifestyle questions → AI generates home concept" },
  { title: "Site visit and survey", desc: "Engineer surveys, soil testing, feasibility report" },
  { title: "Architecture and design approval", desc: "2D, 3D, structural — all approved online" },
  { title: "BOQ, pricing and finance", desc: "Transparent cost, home loan assistance, EMI options" },
  { title: "Digital agreement — construction begins", desc: "E-sign, PM assigned, cameras installed, work starts" },
  { title: "Live monitoring — daily reports", desc: "Watch every day on app. Daily engineer updates." },
  { title: "Interior and fit-out", desc: "Modular kitchen, tiles, paint, fixtures coordinated" },
  { title: "Smart home and solar setup", desc: "EV charging, solar, IoT, security systems" },
  { title: "Handover and annual maintenance", desc: "Completion certificate, warranty, AMC contract" },
];

export const MARKETING_PACKAGES = [
  {
    name: "Essential",
    price: "₹25L+",
    desc: "Construction management only",
    points: ["Site engineer assigned", "Daily progress reports", "2 HD live cameras", "Basic 2D floor plans", "Milestone payments"],
  },
  {
    name: "Complete",
    price: "₹45L+",
    desc: "Design to handover — all included",
    points: ["Everything in Essential", "AI home planner", "3D design and walkthrough", "4 HD live cameras", "Home loan assistance", "Vastu advisory", "3 free design revisions"],
  },
  {
    name: "NRI Signature",
    price: "₹1.2Cr+",
    desc: "Fully managed remotely",
    points: ["Everything in Complete", "Dedicated project manager", "Interior and smart home", "NRI remittance support", "WhatsApp PM hotline", "Drone milestone videos", "AMC 2 years included"],
  },
];

export const MARKETING_TESTIMONIALS = [
  {
    name: "Sunil Agarwal",
    text: "I am in Dubai and my house in Ranchi is being built. I watch the cameras every morning with my chai. Grihabandhu is magic — total peace of mind.",
    loc: "Dubai UAE — Project in Ranchi",
    avatar: "SA",
  },
  {
    name: "Priya Devi",
    text: "I was scared of contractors stealing money. With Grihabandhu, I pay only after the milestone is certified with photos. Building my 3 BHK has been stress-free.",
    loc: "Muzaffarpur, Bihar",
    avatar: "PD",
  },
  {
    name: "Rahul Kumar",
    text: "The AI planner gave me a Vastu-compliant 4 BHK design in 2 minutes. The architect then refined it perfectly. From land to handover in 14 months — unbelievable.",
    loc: "Patna, Bihar",
    avatar: "RK",
  },
];

export const PORTAL_NAVIGATION = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/designs", label: "Designs", icon: DraftingCompass },
  { href: "/materials", label: "Material Hub", icon: Boxes },
  { href: "/payments", label: "Payments", icon: CircleDollarSign },
  { href: "/live-monitor", label: "Live Monitor", icon: Camera },
  { href: "/ai-planner", label: "AI Planner", icon: Sparkles },
  { href: "/boq", label: "BOQ Estimator", icon: ClipboardList },
];



export const STATS = [
  ["500+", "Projects managed"],
  ["12", "Active cities"],
  ["₹120 Cr", "GMV delivered"],
  ["4.9 ★", "Customer rating"],
];

 export const FEATURES = [
  {
    href: "/ai-planner",
    icon: Brain,
    title: "AI home planner",
    desc: "Answer simple lifestyle questions — our AI generates your home concept, room layout, and preliminary cost estimate in seconds.",
    tags: ["AI-powered", "Free"],
  },
  {
    href: "/designs",
    icon: DraftingCompass,
    title: "Architecture and design",
    desc: "2D floor plans, 3D elevations, structural drawings, electrical, plumbing, Vastu — all delivered digitally and approved online.",
    tags: ["3 free revisions"],
  },
  {
    href: "/live-monitor",
    icon: Video,
    title: "24×7 live cameras",
    desc: "HD cameras installed on Day 1 of construction. Watch your home being built from anywhere in the world — live, always.",
    tags: ["Live", "90-day archive"],
  },
  {
    href: "/materials",
    icon: Boxes,
    title: "Material selection",
    desc: "Browse 500+ verified materials — cement, tiles, kitchen, sanitary, paint, doors. BOQ cost updates instantly with each selection.",
    tags: ["500+ products"],
  },
  {
    href: "/payments",
    icon: CircleDollarSign,
    title: "Milestone payments",
    desc: "Pay only when milestones are certified by our engineer. No advance diversion. GST-compliant invoices auto-generated.",
    tags: ["100% transparent"],
  },
  {
    href: "/franchise",
    icon: Network,
    title: "Franchise network",
    desc: "50 cities by 2030. Become a franchise partner — exclusive territory, Grihabandhu brand and platform, 70% revenue share.",
    tags: ["₹25L entry"],
  },
];

export const STEPS = [
  { title: "Register and submit land details", desc: "GPS-pinned plot, documents, budget — takes 10 minutes" },
  { title: "AI home planning questionnaire", desc: "Lifestyle questions → AI generates home concept" },
  { title: "Site visit and survey", desc: "Engineer surveys, soil testing, feasibility report" },
  { title: "Architecture and design approval", desc: "2D, 3D, structural — all approved online" },
  { title: "BOQ, pricing and finance", desc: "Transparent cost, home loan assistance, EMI options" },
  { title: "Digital agreement — construction begins", desc: "E-sign, PM assigned, cameras installed, work starts" },
  { title: "Live monitoring — daily reports", desc: "Watch every day on app. Daily engineer updates." },
  { title: "Interior and fit-out", desc: "Modular kitchen, tiles, paint, fixtures coordinated" },
  { title: "Smart home and solar setup", desc: "EV charging, solar, IoT, security systems" },
  { title: "Handover and annual maintenance", desc: "Completion certificate, warranty, AMC contract" },
];

export const PACKAGES = [
  {
    name: "Essential",
    price: "₹25L+",
    desc: "Construction management only",
    points: ["Site engineer assigned", "Daily progress reports", "2 HD live cameras", "Basic 2D floor plans", "Milestone payments"],
  },
  {
    name: "Complete",
    price: "₹45L+",
    desc: "Design to handover — all included",
    points: ["Everything in Essential", "AI home planner", "3D design and walkthrough", "4 HD live cameras", "Home loan assistance", "Vastu advisory", "3 free design revisions"],
  },
  {
    name: "NRI Signature",
    price: "₹1.2Cr+",
    desc: "Fully managed remotely",
    points: ["Everything in Complete", "Dedicated project manager", "Interior and smart home", "NRI remittance support", "WhatsApp PM hotline", "Drone milestone videos", "AMC 2 years included"],
  },
];

export const TESTIMONIALS = [
  {
    name: "Sunil Agarwal",
    text: "I am in Dubai and my house in Ranchi is being built. I watch the cameras every morning with my chai. Grihabandhu is magic — total peace of mind.",
    loc: "Dubai UAE — Project in Ranchi",
    avatar: "SA",
  },
  {
    name: "Priya Devi",
    text: "I was scared of contractors stealing money. With Grihabandhu, I pay only after the milestone is certified with photos. Building my 3 BHK has been stress-free.",
    loc: "Muzaffarpur, Bihar",
    avatar: "PD",
  },
  {
    name: "Rahul Kumar",
    text: "The AI planner gave me a Vastu-compliant 4 BHK design in 2 minutes. The architect then refined it perfectly. From land to handover in 14 months — unbelievable.",
    loc: "Patna, Bihar",
    avatar: "RK",
  },
];



export const PORTAL_METADATA: Record<string, { title: string; description: string }> = {
  "/dashboard": {
    title: "Dashboard",
    description: "Real-time updates, construction metrics, and quick actions for your home build.",
  },
  "/ai-planner": {
    title: "AI Planner",
    description: "Answer simple lifestyle questions to generate a custom concept and room layout.",
  },
  "/boq": {
    title: "BOQ Estimator",
    description: "Live quantity and cost estimation based on your current material selections.",
  },
  "/designs": {
    title: "Designs and Drawings",
    description: "View, download, and request revisions for 2D plans, 3D elevations, and structural drawings.",
  },
  "/live-monitor": {
    title: "Live Monitor",
    description: "24×7 live HD cameras active on-site providing full construction transparency.",
  },
  "/materials": {
    title: "Material Hub",
    description: "Browse verified materials. Select products and watch your BOQ cost update instantly.",
  },
  "/payments": {
    title: "Payment Schedule",
    description: "Milestone-linked disbursements. Pay only after engineer certification.",
  },
};
