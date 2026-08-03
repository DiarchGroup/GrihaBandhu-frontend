import { Compass, Eye, Handshake, Heart, ShieldCheck, Users } from "lucide-react";
import EditorialPage from "@/components/marketing/EditorialPage";

export default function AboutPage() {
  return (
    <EditorialPage
      pageClassName="lux-about-page"
      eyebrow="About GrihaBandhu"
      title="A better way"
      accent="to build home."
      intro="GrihaBandhu was created to replace construction anxiety with clarity—bringing excellent design, disciplined execution, and homeowner confidence together."
      image="/images/luxury_villa_daylight.webp"
      imageAlt="A modern luxury villa exterior with daylight landscaping"
      imageClassName="lux-page-hero-image--card"
      statement="A home should carry your story—not the stress of how it was made."
      statementCopy="We are a multidisciplinary team of architects, engineers, project managers, and technology specialists. Our shared purpose is simple: make building a home feel as thoughtful as living in one."
      features={[
        { icon: Compass, title: "Design with purpose", copy: "Every plan begins with climate, context, Vastu, and the daily rhythms of your family." },
        { icon: Eye, title: "Radical visibility", copy: "Live cameras, clear milestones, and documented decisions keep you close to the work from anywhere." },
        { icon: ShieldCheck, title: "Built-in accountability", copy: "One team owns quality, cost, schedule, and communication from start to finish." },
        { icon: Heart, title: "Human at every step", copy: "Technology supports the relationship. A dedicated expert remains your single point of contact." },
        { icon: Users, title: "Specialists, together", copy: "Architects, engineers, designers, and builders collaborate within one coordinated system." },
        { icon: Handshake, title: "Long after handover", copy: "Our relationship continues with documentation, support, and dependable post-delivery care." },
      ]}
    />
  );
}
