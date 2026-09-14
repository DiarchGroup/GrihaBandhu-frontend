import React from "react";

export interface ProjectTagProps {
  type?: "demo" | "regular";
  label?: string;
  className?: string;
}

export function ProjectTag({
  type = "demo",
  label,
  className = "",
}: ProjectTagProps) {
  const isRegular = type === "regular";
  const displayLabel = label || (isRegular ? "Regular" : "Demo");

  const borderColor = isRegular
    ? "rgba(16, 185, 129, 0.45)"
    : "rgba(245, 158, 11, 0.45)";

  const gradientBg = isRegular
    ? "radial-gradient(circle at 6.5px 50%, #000000 2.2px, rgba(16, 185, 129, 0.6) 2.4px, rgba(16, 185, 129, 0.4) 3.2px, rgba(16, 185, 129, 0.15) 3.5px, rgba(16, 185, 129, 0.15) 100%)"
    : "radial-gradient(circle at 6.5px 50%, #000000 2.2px, rgba(245, 158, 11, 0.6) 2.4px, rgba(245, 158, 11, 0.4) 3.2px, rgba(245, 158, 11, 0.15) 3.5px, rgba(245, 158, 11, 0.15) 100%)";

  const textColor = isRegular ? "text-emerald-400" : "text-amber-400";

  return (
    <span
      className={`inline-flex items-center select-none transition-transform duration-150 hover:scale-105 ${className}`}
      title={displayLabel}
    >
      {/* Outer wrapper provides the border */}
      <span
        style={{
          clipPath:
            "polygon(1px 50%, 11px 0%, calc(100% - 4px) 0%, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 11px 100%, 1px 50%)",
          backgroundColor: borderColor,
        }}
        className="inline-flex p-[1px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]"
      >
        {/* Inner tag with punch hole, colored background, padding, and text */}
        <span
          style={{
            clipPath:
              "polygon(1px 50%, 10.5px 0%, calc(100% - 3.5px) 0%, 100% 3.5px, 100% calc(100% - 3.5px), calc(100% - 3.5px) 100%, 10.5px 100%, 1px 50%)",
            background: gradientBg,
          }}
          className={`inline-flex items-center pl-5 pr-2.5 py-1 text-[10px] sm:text-[10.5px] font-semibold ${textColor} whitespace-nowrap leading-none tracking-wide`}
        >
          {displayLabel}
        </span>
      </span>
    </span>
  );
}

export function RegularProjectTag(props: Omit<ProjectTagProps, "type">) {
  return <ProjectTag type="regular" {...props} />;
}

export function DemoProjectTag(props: Omit<ProjectTagProps, "type">) {
  return <ProjectTag type="demo" {...props} />;
}

export default DemoProjectTag;
