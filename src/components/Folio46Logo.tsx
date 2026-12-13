import React from "react";

export function Folio46Mark({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Editorial porcelain plate */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="1.2"
      />

      {/* Signature 270° Open Radial Observatory Arc */}
      <path
        d="M 10.1 29.9 A 14 14 0 1 1 29.9 29.9"
        stroke="#0F4C81"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="2 3.2"
        opacity="0.45"
      />

      {/* Sculpted Sister Chromatids / Chromosome Silhouette */}
      <path
        d="M 15.2 10.5 C 15.2 15.2, 18.2 17.5, 20 19.6 C 21.8 17.5, 24.8 15.2, 24.8 10.5"
        stroke="#0F4C81"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M 14.5 29.5 C 14.5 24.2, 18.0 22.0, 20 19.6 C 22.0 22.0, 25.5 24.2, 25.5 29.5"
        stroke="#1E293B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Delicate G-band ticks */}
      <line x1="15.2" y1="13" x2="17.2" y2="14.2" stroke="#FAF9F6" strokeWidth="1.1" />
      <line x1="22.8" y1="14.2" x2="24.8" y2="13" stroke="#FAF9F6" strokeWidth="1.1" />
      <line x1="14.8" y1="26.5" x2="17.0" y2="25.2" stroke="#FAF9F6" strokeWidth="1.1" />
      <line x1="23.0" y1="25.2" x2="25.2" y2="26.5" stroke="#FAF9F6" strokeWidth="1.1" />

      {/* Terracotta Centromere Jewel */}
      <circle cx="20" cy="19.6" r="2.7" fill="#C2410C" stroke="#FFFFFF" strokeWidth="1" />
    </svg>
  );
}
