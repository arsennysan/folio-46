"use client";

import React from "react";
import { motion } from "framer-motion";
import { ORGAN_NODES, OrganNode } from "@/data/visual-atlas-data";

interface AnatomicalBodyMapProps {
  selectedOrganId: string | null;
  onSelectOrgan: (organ: OrganNode | null) => void;
}

export function AnatomicalBodyMap({
  selectedOrganId,
  onSelectOrgan,
}: AnatomicalBodyMapProps) {
  const activeOrgan = ORGAN_NODES.find((o) => o.id === selectedOrganId) || null;

  return (
    <div className="rounded-3xl border border-[#CBD5E1] bg-white p-4 shadow-2xs">
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81]">
            Органы ↔ Хромосомы
          </span>
          <p className="text-[11px] text-[#64748B]">
            Нажмите на орган, чтобы подсветить его хромосомы в ядре
          </p>
        </div>
        {selectedOrganId && (
          <button
            onClick={() => onSelectOrgan(null)}
            className="rounded-lg border border-[#CBD5E1] bg-[#FAF9F6] px-2 py-1 text-[10px] font-medium text-[#475569] hover:border-[#0F4C81] hover:text-[#0F4C81]"
          >
            Сброс
          </button>
        )}
      </div>

      <div className="grid grid-cols-12 items-center gap-2">
        {/* Minimalist Editorial Human Silhouette SVG */}
        <div className="col-span-5 flex justify-center">
          <svg
            viewBox="0 0 160 250"
            className="h-[225px] w-auto select-none overflow-visible"
          >
            {/* Head */}
            <ellipse
              cx="80"
              cy="32"
              rx="18"
              ry="22"
              fill="#FAF9F6"
              stroke="#94A3B8"
              strokeWidth="1.4"
            />
            {/* Neck & Shoulders & Torso */}
            <path
              d="M 71 53 L 71 62 L 45 72 Q 36 76 34 88 L 28 152 Q 28 158 35 158 Q 41 158 43 150 L 49 102 L 52 162 L 54 236 Q 54 244 63 244 Q 71 244 72 236 L 77 174 L 83 174 L 88 236 Q 89 244 97 244 Q 106 244 106 236 L 108 162 L 111 102 L 117 150 Q 119 158 125 158 Q 132 158 132 152 L 126 88 Q 124 76 115 72 L 89 62 L 89 53 Z"
              fill="#FAF9F6"
              stroke="#94A3B8"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            {/* Subtle anatomical centerline */}
            <line
              x1="80"
              y1="62"
              x2="80"
              y2="168"
              stroke="#E2E8F0"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Interactive Organ Hotspots */}
            {ORGAN_NODES.map((organ) => {
              const isSelected = selectedOrganId === organ.id;
              return (
                <g
                  key={organ.id}
                  onClick={() => onSelectOrgan(isSelected ? null : organ)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <motion.circle
                      cx={organ.x}
                      cy={organ.y}
                      r={13}
                      fill="#DC2626"
                      initial={{ opacity: 0.35, scale: 0.7 }}
                      animate={{ opacity: [0.35, 0.1, 0.35], scale: [0.85, 1.25, 0.85] }}
                      transition={{ duration: 1.8, repeat: Infinity }}
                    />
                  )}
                  <circle
                    cx={organ.x}
                    cy={organ.y}
                    r={isSelected ? 6.5 : 4.8}
                    fill={isSelected ? "#DC2626" : "#0F4C81"}
                    stroke="#FFFFFF"
                    strokeWidth={1.6}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Clickable Organ Chips & Active Summary */}
        <div className="col-span-7 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            {ORGAN_NODES.map((organ) => {
              const isSelected = selectedOrganId === organ.id;
              return (
                <button
                  key={organ.id}
                  onClick={() => onSelectOrgan(isSelected ? null : organ)}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-all ${
                    isSelected
                      ? "border-[#DC2626] bg-[#FEF2F2] text-[#B91C1C] shadow-2xs"
                      : "border-[#E2E8F0] bg-[#FAF9F6] text-[#334155] hover:border-[#0F4C81] hover:text-[#0F4C81]"
                  }`}
                >
                  {organ.label}
                </button>
              );
            })}
          </div>

          {activeOrgan ? (
            <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2]/60 p-2.5 text-[11px]">
              <div className="font-semibold text-[#B91C1C]">
                {activeOrgan.label} · Хр. {activeOrgan.chromosomes.join(", ")}
              </div>
              <p className="mt-1 leading-relaxed text-[#334155]">{activeOrgan.summaryRu}</p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9F6] p-2.5 text-[11px] text-[#64748B]">
              Выберите любой орган на силуэте: в пространстве ядра сразу подсветятся отвечающие за
              него хромосомы и их связующая сеть.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
