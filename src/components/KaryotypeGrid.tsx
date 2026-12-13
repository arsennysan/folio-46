"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  GitMerge,
  Orbit,
  Pause,
  Play,
  Scissors,
  Sparkles,
} from "lucide-react";
import {
  HUMAN_CHROMOSOMES,
  MAX_CHROMOSOME_LENGTH,
  formatBp,
} from "@/data/chromosomes";
import { getBandColor, getCytoBands } from "@/data/cytobands";
import { getCuratedGenesByChromosome } from "@/data/curated-genes-ru";
import { DISEASE_FILTERS, ORGAN_NODES, OrganNode } from "@/data/visual-atlas-data";
import { AnatomicalBodyMap } from "@/components/AnatomicalBodyMap";
import { ChromosomeMeta } from "@/types/genome";

interface KaryotypeGridProps {
  onSelectChromosome: (chrId: string) => void;
  onJumpToGene: (chrId: string, symbol: string) => void;
  onOpenAberrations: () => void;
  onOpenEvolutionLab: () => void;
}

interface FloatingLayout {
  xPct: number; // 0..100
  yPct: number; // 0..100
  baseRotate: number;
  driftX: number;
  driftY: number;
  driftRot: number;
  duration: number;
  delay: number;
  depth: number; // 0.85..1.08 for organic spatial depth
}

/**
 * Deterministic organic spatial layout inspired by real 3D nuclear chromosome territories:
 * gene-dense smaller chromosomes (19, 17, 22, 16) drift closer to the luminous nuclear center,
 * while larger chromosomes (1–8, X) gracefully orbit the outer nuclear territory without overlapping.
 */
const NUCLEAR_COORDS: Record<string, [number, number, number]> = {
  // [xPct, yPct, baseRotateDeg]
  "1": [10, 26, -16],
  "2": [21, 18, 12],
  "3": [34, 15, -8],
  "4": [48, 14, 15],
  "5": [62, 16, -14],
  "6": [75, 19, 10],
  "7": [88, 25, -18],
  "8": [92, 50, 14],
  "9": [83, 74, -12],
  "10": [70, 82, 18],
  "11": [56, 84, -10],
  "12": [42, 83, 14],
  "13": [28, 80, -16],
  "14": [15, 74, 12],
  "15": [8, 52, -11],
  "16": [24, 43, 20],
  "17": [36, 36, -14],
  "18": [25, 62, 16],
  "19": [50, 44, -9],
  "20": [63, 38, 18],
  "21": [44, 62, -20],
  "22": [58, 61, 14],
  X: [76, 46, -15],
  Y: [72, 64, 22],
  MT: [38, 52, 0],
};

function getFloatingSpec(chrId: string, index: number): FloatingLayout {
  const [xPct, yPct, baseRotate] = NUCLEAR_COORDS[chrId] || [50, 50, 0];
  const signX = index % 2 === 0 ? 1 : -1;
  const signY = index % 3 === 0 ? -1 : 1;
  return {
    xPct,
    yPct,
    baseRotate,
    driftX: signX * (8 + (index % 5) * 2.5),
    driftY: signY * (9 + (index % 4) * 3),
    driftRot: signX * (3.5 + (index % 4) * 1.4),
    duration: 7.5 + (index % 6) * 1.6,
    delay: (index % 7) * 0.35,
    depth: 0.92 + (index % 4) * 0.04,
  };
}

function FloatingChromosomeSculpture({
  chr,
  isHovered,
}: {
  chr: ChromosomeMeta;
  isHovered: boolean;
}) {
  if (chr.isMitochondrial) {
    return (
      <div className="relative flex flex-col items-center">
        <svg width="64" height="64" viewBox="0 0 64 64" className="overflow-visible">
          <circle
            cx="32"
            cy="32"
            r="24"
            fill="rgba(255,255,255,0.88)"
            stroke={isHovered ? "#0F4C81" : "#CBD5E1"}
            strokeWidth={isHovered ? 2 : 1.2}
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            fill="none"
            stroke="#0F4C81"
            strokeWidth="5.5"
            strokeDasharray="34 90"
            strokeDashoffset="-6"
            strokeLinecap="round"
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            fill="none"
            stroke="#C2410C"
            strokeWidth="5.5"
            strokeDasharray="14 110"
            strokeDashoffset="14"
            strokeLinecap="round"
          />
          <circle
            cx="32"
            cy="32"
            r="19"
            fill="none"
            stroke="#475569"
            strokeWidth="5.5"
            strokeDasharray="24 100"
            strokeDashoffset="-54"
            strokeLinecap="round"
          />
          <text
            x="32"
            y="35"
            textAnchor="middle"
            className="font-mono text-[10px] font-bold fill-[#111827]"
          >
            мтДНК
          </text>
        </svg>
      </div>
    );
  }

  const bands = getCytoBands(chr.id);
  const genes = getCuratedGenesByChromosome(chr.id);
  const height = Math.max(
    46,
    Math.min(132, Math.round((chr.length / MAX_CHROMOSOME_LENGTH) * 132))
  );
  const width = 18;
  const xOffset = 10;
  const clipId = `space-clip-${chr.id}`;
  const hatchId = `space-hatch-${chr.id}`;
  const r = width / 2;

  const cenStartY = (chr.centromereStart / chr.length) * height;
  const cenEndY = (chr.centromereEnd / chr.length) * height;
  const cenMidY = (cenStartY + cenEndY) / 2;
  const topArmEnd = Math.max(r + 2, cenMidY);
  const bottomArmStart = Math.min(height - r - 2, cenMidY);
  const pinch = 3.2;

  const pPath = `
    M ${xOffset},${r}
    A ${r},${r} 0 0,1 ${xOffset + width},${r}
    L ${xOffset + width},${Math.max(r, cenStartY)}
    Q ${xOffset + width - pinch},${topArmEnd} ${xOffset + width - pinch * 1.4},${topArmEnd}
    L ${xOffset + pinch * 1.4},${topArmEnd}
    Q ${xOffset + pinch},${topArmEnd} ${xOffset},${Math.max(r, cenStartY)}
    Z
  `;

  const qPath = `
    M ${xOffset + pinch * 1.4},${bottomArmStart}
    L ${xOffset + width - pinch * 1.4},${bottomArmStart}
    Q ${xOffset + width - pinch},${bottomArmStart} ${xOffset + width},${Math.min(height - r, cenEndY)}
    L ${xOffset + width},${height - r}
    A ${r},${r} 0 0,1 ${xOffset},${height - r}
    L ${xOffset},${Math.min(height - r, cenEndY)}
    Q ${xOffset + pinch},${bottomArmStart} ${xOffset + pinch * 1.4},${bottomArmStart}
    Z
  `;

  return (
    <svg
      width={38}
      height={height + 6}
      viewBox={`0 0 38 ${height + 6}`}
      className="overflow-visible drop-shadow-[0_6px_12px_rgba(15,23,42,0.09)]"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={pPath} />
          <path d={qPath} />
        </clipPath>
        <pattern
          id={hatchId}
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="4" stroke="#94A3B8" strokeWidth="1.2" />
        </pattern>
      </defs>

      <g transform="translate(0, 3)">
        {isHovered && (
          <g opacity={0.22}>
            <path d={pPath} fill="#0F4C81" stroke="#0F4C81" strokeWidth="5" />
            <path d={qPath} fill="#0F4C81" stroke="#0F4C81" strokeWidth="5" />
          </g>
        )}

        <g clipPath={`url(#${clipId})`}>
          <rect x={xOffset} y={0} width={width} height={height} fill="#FFFFFF" />
          {bands.map((band) => {
            const y1 = (band.start / chr.length) * height;
            const h = Math.max(0.8, ((band.end - band.start) / chr.length) * height);
            const fill =
              band.stain === "gvar" || band.stain === "stalk"
                ? `url(#${hatchId})`
                : getBandColor(band.stain);
            return (
              <rect
                key={band.fullName}
                x={xOffset}
                y={y1}
                width={width}
                height={h}
                fill={fill}
              />
            );
          })}
        </g>

        <path
          d={pPath}
          fill="none"
          stroke={isHovered ? "#0F4C81" : "#334155"}
          strokeWidth={isHovered ? 1.6 : 1.05}
        />
        <path
          d={qPath}
          fill="none"
          stroke={isHovered ? "#0F4C81" : "#334155"}
          strokeWidth={isHovered ? 1.6 : 1.05}
        />

        {/* Delicate glowing gene beacons */}
        {genes.map((g) => {
          const gy = ((g.start + g.end) / 2 / chr.length) * height;
          return (
            <circle
              key={g.symbol}
              cx={xOffset + width + 4.5}
              cy={gy}
              r={isHovered ? 2.6 : 1.9}
              fill={isHovered ? "#DC2626" : "#0F4C81"}
            />
          );
        })}
      </g>
    </svg>
  );
}

export function KaryotypeGrid({
  onSelectChromosome,
  onJumpToGene,
  onOpenAberrations,
  onOpenEvolutionLab,
}: KaryotypeGridProps) {
  const [activeChr, setActiveChr] = useState<ChromosomeMeta>(HUMAN_CHROMOSOMES[0]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [isFloating, setIsFloating] = useState(true);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [selectedFilterId, setSelectedFilterId] = useState<string>("all");
  const [selectedOrganId, setSelectedOrganId] = useState<string | null>(null);

  const activeFilter =
    DISEASE_FILTERS.find((f) => f.id === selectedFilterId) || DISEASE_FILTERS[0];
  const activeOrgan = ORGAN_NODES.find((o) => o.id === selectedOrganId) || null;

  const highlightedSet = useMemo(() => {
    if (activeOrgan) return new Set(activeOrgan.chromosomes);
    if (selectedFilterId !== "all") return new Set(activeFilter.chromosomes);
    return null;
  }, [activeOrgan, selectedFilterId, activeFilter]);

  const highlightColor = activeOrgan ? "#DC2626" : activeFilter.color;

  // Constellation edges connecting highlighted chromosomes in nuclear space
  const constellationLines = useMemo(() => {
    if (!highlightedSet) return [];
    const list = Array.from(highlightedSet).filter((id) => NUCLEAR_COORDS[id]);
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number; key: string }> = [];
    for (let i = 0; i < list.length - 1; i++) {
      const a = NUCLEAR_COORDS[list[i]];
      const b = NUCLEAR_COORDS[list[i + 1]];
      lines.push({
        x1: (a[0] / 100) * 900,
        y1: (a[1] / 100) * 620,
        x2: (b[0] / 100) * 900,
        y2: (b[1] / 100) * 620,
        key: `${list[i]}-${list[i + 1]}`,
      });
    }
    return lines;
  }, [highlightedSet]);

  const handleSelectOrgan = (organ: OrganNode | null) => {
    setSelectedOrganId(organ ? organ.id : null);
    if (organ) {
      setSelectedFilterId("all");
      const firstChr = HUMAN_CHROMOSOMES.find((c) => c.id === organ.chromosomes[0]);
      if (firstChr) setActiveChr(firstChr);
    }
  };

  const handleSelectDiseaseFilter = (filterId: string) => {
    setSelectedFilterId(filterId);
    setSelectedOrganId(null);
    const f = DISEASE_FILTERS.find((item) => item.id === filterId);
    if (f && f.chromosomes.length > 0) {
      const firstChr = HUMAN_CHROMOSOMES.find((c) => c.id === f.chromosomes[0]);
      if (firstChr) setActiveChr(firstChr);
    }
  };

  const activeGenes = useMemo(
    () => getCuratedGenesByChromosome(activeChr.id),
    [activeChr.id]
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 18, y: ny * 14 });
  };

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8"
    >
      {/* Compact Editorial Top Strip + Controls */}
      <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-white px-3 py-1 text-[11px] font-medium text-[#475569]">
            <Orbit className="h-3.5 w-3.5 text-[#0F4C81]" />
            Пространство клеточного ядра · Сборка GRCh38
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-[#111827] sm:text-[34px]">
            Живой атлас генома человека
          </h1>
        </div>

        {/* Spatial Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenAberrations}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C] shadow-2xs transition-colors hover:bg-[#FEE2E2]"
          >
            <Scissors className="h-3.5 w-3.5" />
            Макро-перестройки
          </button>

          <button
            onClick={onOpenEvolutionLab}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#0F4C81] shadow-2xs transition-colors hover:bg-[#DBEAFE]"
          >
            <GitMerge className="h-3.5 w-3.5" />
            Эволюция и Мейоз
          </button>

          <button
            onClick={() => setIsFloating((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#475569] shadow-2xs transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
            title={isFloating ? "Приостановить дрейф" : "Возобновить плавное движение"}
          >
            {isFloating ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Пауза
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Движение
              </>
            )}
          </button>
        </div>
      </div>

      {/* Disease & System Filter Ribbon */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {DISEASE_FILTERS.map((f) => {
          const isSelected = !selectedOrganId && selectedFilterId === f.id;
          return (
            <button
              key={f.id}
              onClick={() => handleSelectDiseaseFilter(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                isSelected
                  ? "border-[#111827] bg-[#111827] text-white shadow-2xs"
                  : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0F4C81]"
              }`}
            >
              {f.id !== "all" && (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: f.color }}
                />
              )}
              {f.label}
            </button>
          );
        })}
      </div>

      {/* MAIN VISUALIZATION STAGE + FLOATING SUMMARY HUD */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left/Center (8 cols): Interactive Floating Nuclear Space */}
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setParallax({ x: 0, y: 0 })}
          className="relative lg:col-span-8 min-h-[560px] sm:min-h-[620px] overflow-hidden rounded-3xl border border-[#CBD5E1] bg-gradient-to-br from-[#FFFFFF] via-[#FAF9F6] to-[#F1F5F9] shadow-sm"
        >
          {/* Subtle Nuclear Membrane & Concentric Territory Rings (Background Art) */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 900 620"
            preserveAspectRatio="xMidYMid slice"
          >
            <defs>
              <radialGradient id="nucleusGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0F4C81" stopOpacity="0.06" />
                <stop offset="55%" stopColor="#0F4C81" stopOpacity="0.025" />
                <stop offset="100%" stopColor="#FAF9F6" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="450" cy="310" r="300" fill="url(#nucleusGlow)" />
            <circle
              cx="450"
              cy="310"
              r="285"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="1"
              strokeDasharray="6 6"
              opacity="0.7"
            />
            <circle
              cx="450"
              cy="310"
              r="185"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="0.9"
              strokeDasharray="3 5"
              opacity="0.55"
            />
            <circle
              cx="450"
              cy="310"
              r="95"
              fill="none"
              stroke="#0F4C81"
              strokeWidth="0.8"
              opacity="0.18"
            />
            <text
              x="450"
              y="34"
              textAnchor="middle"
              className="font-mono text-[10px] uppercase tracking-[0.22em] fill-[#94A3B8]"
            >
              Ядерная оболочка · Хромосомные территории человека (24 + мтДНК)
            </text>

            {/* Constellation Network Lines between Filtered/Organ Chromosomes */}
            {constellationLines.map((line) => (
              <line
                key={line.key}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={highlightColor}
                strokeWidth="1.6"
                strokeDasharray="5 5"
                opacity="0.45"
              />
            ))}
          </svg>

          {/* Subtle Legend Corner */}
          <div className="pointer-events-none absolute bottom-3.5 left-4 z-10 flex flex-wrap items-center gap-3 rounded-full border border-[#E2E8F0] bg-white/85 px-3.5 py-1.5 text-[10px] text-[#64748B] backdrop-blur-sm">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#0F4C81]" />
              Ключевой ген
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-xs bg-[#C2410C]" />
              Центромера
            </span>
            <span>Нажмите на любую парящую хромосому →</span>
          </div>

          {/* Floating Chromosomes Layer */}
          <div
            className="relative h-full min-h-[560px] sm:min-h-[620px] w-full"
            style={{
              transform: `translate3d(${parallax.x * -0.45}px, ${parallax.y * -0.45}px, 0)`,
              transition: "transform 0.35s ease-out",
            }}
          >
            {HUMAN_CHROMOSOMES.map((chr, index) => {
              const spec = getFloatingSpec(chr.id, index);
              const isHovered = hoveredId === chr.id;
              const isActive = activeChr.id === chr.id;
              const isDimmedByFilter = highlightedSet !== null && !highlightedSet.has(chr.id);
              const isDimmedBySpotlight =
                highlightedSet === null && hoveredId !== null && hoveredId !== chr.id;
              const isHighlighted = highlightedSet !== null && highlightedSet.has(chr.id);

              return (
                <motion.button
                  key={chr.id}
                  type="button"
                  onMouseEnter={() => {
                    setHoveredId(chr.id);
                    setActiveChr(chr);
                  }}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setActiveChr(chr)}
                  onClick={() => onSelectChromosome(chr.id)}
                  animate={{
                    left: `${spec.xPct}%`,
                    top: `${spec.yPct}%`,
                    opacity: isDimmedByFilter ? 0.2 : isDimmedBySpotlight ? 0.46 : 1,
                    x:
                      isFloating && !isHovered
                        ? [0, spec.driftX, -spec.driftX * 0.65, 0]
                        : 0,
                    y:
                      isFloating && !isHovered
                        ? [0, spec.driftY, -spec.driftY * 0.7, 0]
                        : 0,
                    rotate:
                      isFloating && !isHovered
                        ? [
                            spec.baseRotate,
                            spec.baseRotate + spec.driftRot,
                            spec.baseRotate - spec.driftRot * 0.8,
                            spec.baseRotate,
                          ]
                        : 0,
                    scale: isHovered
                      ? 1.24
                      : isHighlighted
                      ? 1.14
                      : isActive
                      ? 1.08
                      : spec.depth,
                  }}
                  transition={{
                    left: { type: "spring", stiffness: 110, damping: 20 },
                    top: { type: "spring", stiffness: 110, damping: 20 },
                    scale: { type: "spring", stiffness: 320, damping: 22 },
                    x: {
                      duration: spec.duration,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: spec.delay,
                    },
                    y: {
                      duration: spec.duration * 1.15,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: spec.delay,
                    },
                    rotate: {
                      duration: spec.duration * 1.3,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: spec.delay,
                    },
                  }}
                  style={{
                    position: "absolute",
                    transformOrigin: "center center",
                    marginLeft: "-22px",
                    marginTop: "-48px",
                    zIndex: isHovered ? 30 : isActive ? 20 : 10,
                  }}
                  className="group flex flex-col items-center rounded-2xl p-1.5 focus:outline-none"
                >
                  <FloatingChromosomeSculpture chr={chr} isHovered={isHovered || isActive} />
                  <span
                    className={`mt-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold shadow-2xs transition-colors ${
                      isHovered || isActive
                        ? "bg-[#0F4C81] text-white"
                        : "bg-white/90 text-[#1E293B] border border-[#E2E8F0]"
                    }`}
                  >
                    {chr.shortLabel}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Right Column (4 cols): Live Information Summary Panel ("Сводка информации") */}
        <aside className="lg:col-span-4 flex flex-col gap-4">
          {/* Active Chromosome Summary Card */}
          <motion.div
            key={activeChr.id}
            initial={{ opacity: 0.6, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="flex-1 rounded-3xl border border-[#CBD5E1] bg-white p-5 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81]">
                  Сводка по хромосоме
                </span>
                <span className="rounded-md bg-[#FAF9F6] border border-[#E2E8F0] px-2 py-0.5 font-mono text-[11px] text-[#475569]">
                  GRCh38
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0F4C81] font-serif text-2xl font-semibold text-white shadow-xs">
                  {activeChr.shortLabel}
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[#111827] leading-tight">
                    {activeChr.label}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-[#64748B]">
                    {activeChr.isMitochondrial
                      ? "Кольцевая молекула · материнское наследование"
                      : activeChr.isSexChromosome
                      ? "Половая хромосома человека"
                      : `Аутосома · ${((activeChr.length / 3_088_286_401) * 100).toFixed(1)}% всего генома`}
                  </p>
                </div>
              </div>

              {/* Numeric Summary Tiles */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[#F4F3EF] p-3">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    Физическая длина
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-[#111827]">
                    {formatBp(activeChr.length)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#F4F3EF] p-3">
                  <div className="text-[11px] font-medium text-[#64748B]">
                    Белковых генов
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-[#111827]">
                    ~{activeChr.proteinCodingGenes.toLocaleString("ru-RU")}
                  </div>
                </div>
              </div>

              {/* Arm Proportion Bar */}
              {!activeChr.isMitochondrial && (
                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-[10px] font-mono text-[#64748B]">
                    <span>
                      Плечо p ({Math.round((activeChr.centromereStart / activeChr.length) * 100)}%)
                    </span>
                    <span>
                      Плечо q (
                      {Math.round(
                        ((activeChr.length - activeChr.centromereEnd) / activeChr.length) * 100
                      )}
                      %)
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                    <div
                      className="bg-[#0F4C81]"
                      style={{
                        width: `${(activeChr.centromereStart / activeChr.length) * 100}%`,
                      }}
                    />
                    <div className="w-1.5 bg-[#C2410C]" />
                    <div className="flex-1 bg-[#64748B]" />
                  </div>
                </div>
              )}

              <p className="mt-4 text-[13.5px] leading-relaxed text-[#1E293B]">
                {activeChr.summaryRu}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">
                {activeChr.notableFactsRu}
              </p>

              {/* Landmark Genes Preview */}
              {activeGenes.length > 0 && (
                <div className="mt-4 border-t border-[#E2E8F0] pt-3.5">
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#475569]">
                    <Sparkles className="h-3.5 w-3.5 text-[#0F4C81]" />
                    Знаковые гены и мутации:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeGenes.map((g) => (
                      <button
                        key={g.symbol}
                        onClick={() => onJumpToGene(activeChr.id, g.symbol)}
                        className="rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0F4C81] transition-colors hover:border-[#0F4C81] hover:bg-[#EFF6FF]"
                      >
                        {g.symbol}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => onSelectChromosome(activeChr.id)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0F4C81] px-4 py-3 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#0B3B66]"
            >
              Открыть радиальную карту ({activeChr.label})
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>

          {/* Interactive Anatomical Human Silhouette <-> Chromosomes */}
          <AnatomicalBodyMap
            selectedOrganId={selectedOrganId}
            onSelectOrgan={handleSelectOrgan}
          />
        </aside>
      </div>
    </motion.section>
  );
}
