// Decorative dashboard-cards glyph for the AddProjectModal side panel.
// Inline SVG so it inherits the dark surface and stays crisp at any size.
export default function ProjectFormIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1101 1101"
      className={className}
      role="presentation"
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="pfi-card" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id="pfi-bar" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.30" />
        </linearGradient>
      </defs>

      {/* Ambient halo */}
      <circle cx="550" cy="550" r="530" fill="#ffffff" fillOpacity="0.022" />
      <circle cx="470" cy="500" r="360" fill="#C9A24D" fillOpacity="0.03" />

      {/* Back card — bar chart */}
      <g>
        <rect x="160" y="196" width="505" height="452" rx="28" fill="url(#pfi-card)" stroke="#ffffff" strokeOpacity="0.09" strokeWidth="3" />
        <circle cx="243" cy="271" r="19" fill="#ffffff" fillOpacity="0.16" />
        <rect x="286" y="258" width="196" height="26" rx="13" fill="#ffffff" fillOpacity="0.13" />
        <rect x="219" y="318" width="329" height="26" rx="13" fill="#ffffff" fillOpacity="0.09" />
        <rect x="232" y="516" width="42" height="60" rx="10" fill="url(#pfi-bar)" />
        <rect x="301" y="486" width="42" height="90" rx="10" fill="url(#pfi-bar)" />
        <rect x="371" y="466" width="42" height="110" rx="10" fill="url(#pfi-bar)" />
        <rect x="454" y="432" width="42" height="144" rx="10" fill="url(#pfi-bar)" />
        <rect x="524" y="404" width="42" height="172" rx="10" fill="url(#pfi-bar)" />
      </g>

      {/* Right card — donut + legend */}
      <g>
        <rect x="612" y="364" width="348" height="466" rx="28" fill="url(#pfi-card)" stroke="#ffffff" strokeOpacity="0.11" strokeWidth="3" />
        <circle cx="786" cy="540" r="110" fill="#ffffff" fillOpacity="0.11" />
        <circle cx="786" cy="540" r="46" fill="#ffffff" fillOpacity="0.05" />
        <path d="M786 430 A110 110 0 0 1 896 540 L786 540 Z" fill="#C9A24D" fillOpacity="0.4" />
        <circle cx="710" cy="691" r="13" fill="#ffffff" fillOpacity="0.2" />
        <rect x="744" y="678" width="150" height="26" rx="13" fill="#ffffff" fillOpacity="0.13" />
        <circle cx="710" cy="753" r="13" fill="#ffffff" fillOpacity="0.2" />
        <rect x="744" y="740" width="150" height="26" rx="13" fill="#ffffff" fillOpacity="0.13" />
      </g>

      {/* Front card — list rows */}
      <g>
        <rect x="234" y="672" width="430" height="222" rx="26" fill="#0B0A09" fillOpacity="0.75" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="3" />
        <circle cx="306" cy="746" r="17" fill="#ffffff" fillOpacity="0.22" />
        <rect x="348" y="733" width="266" height="26" rx="13" fill="#ffffff" fillOpacity="0.15" />
        <circle cx="306" cy="803" r="17" fill="#ffffff" fillOpacity="0.22" />
        <rect x="348" y="790" width="188" height="26" rx="13" fill="#ffffff" fillOpacity="0.11" />
      </g>

      {/* Sparkles */}
      <g fill="#ffffff" fillOpacity="0.3">
        <path d="M866 196c4 22 10 28 32 32-22 4-28 10-32 32-4-22-10-28-32-32 22-4 28-10 32-32Z" />
        <path d="M795 262c3 15 7 19 22 22-15 3-19 7-22 22-3-15-7-19-22-22 15-3 19-7 22-22Z" />
        <path d="M83 552c3 15 7 19 22 22-15 3-19 7-22 22-3-15-7-19-22-22 15-3 19-7 22-22Z" />
        <path d="M1000 796c3 13 6 16 19 19-13 3-16 6-19 19-3-13-6-16-19-19 13-3 16-6 19-19Z" />
      </g>
    </svg>
  );
}
