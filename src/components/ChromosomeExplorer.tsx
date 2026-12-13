"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Download,
  Layers,
  MapPin,
  Sparkles,
} from "lucide-react";
import { ChromosomeMeta, CytoBand, GeneRecord } from "@/types/genome";
import { formatBp, formatCoord, HUMAN_CHROMOSOMES } from "@/data/chromosomes";
import { getBandColor, getCytoBands } from "@/data/cytobands";
import { getCuratedGenesByChromosome } from "@/data/curated-genes-ru";
import { exportSvgPoster } from "@/lib/export-poster";
import { GlossaryTerm } from "@/components/GlossaryTerm";

/**
 * Notable canonical human housekeeping gene clusters (constitutively high expression
 * across almost all tissues: GAPDH, ACTB, RPL13A, EEF1A1, B2M, UBC, PGK1, etc.).
 */
const HOUSEKEEPING_BAND_HINTS: Record<string, string[]> = {
  "1": ["1p36.33", "1p36.11", "1q21.3", "1q22"],
  "2": ["2p23.3", "2q35"],
  "3": ["3p21.31", "3q21.3"],
  "4": ["4p16.3"],
  "5": ["5q31.1", "5q35.3"],
  "6": ["6p21.33", "6p21.1", "6q13"],
  "7": ["7p22.1", "7q22.1"],
  "8": ["8q24.3"],
  "9": ["9q34.11", "9q34.3"],
  "10": ["10q22.1", "10q24.32"],
  "11": ["11p15.5", "11p15.1", "11q13.1"],
  "12": ["12p13.31", "12q13.12", "12q24.31"],
  "13": ["13q14.11"],
  "14": ["14q11.2", "14q32.33"],
  "15": ["15q21.1", "15q24.1"],
  "16": ["16p13.3", "16q22.1"],
  "17": ["17p13.1", "17q21.31", "17q25.3"],
  "18": ["18q21.1"],
  "19": ["19p13.3", "19p13.11", "19q13.2", "19q13.33"],
  "20": ["20q11.21", "20q13.33"],
  "21": ["21q22.3"],
  "22": ["22q11.21", "22q13.1"],
  X: ["Xp11.23", "Xq21.1", "Xq28"],
  Y: ["Yp11.31"],
  MT: ["MT:rRNA", "MT:CO1-CO3"],
};

function getBandGeneDensity(band: CytoBand): number {
  switch (band.stain) {
    case "gneg":
      return 0.92;
    case "gpos25":
      return 0.56;
    case "gpos50":
      return 0.34;
    case "gpos75":
      return 0.18;
    case "gpos100":
      return 0.1;
    case "acen":
    case "gvar":
    case "stalk":
      return 0.05;
    default:
      return 0.35;
  }
}

interface ChromosomeExplorerProps {
  chromosome: ChromosomeMeta;
  selectedBand: CytoBand | null;
  selectedGeneSymbol: string | null;
  compact?: boolean;
  onExpand?: () => void;
  onBackToKaryotype: () => void;
  onSelectChromosome: (chrId: string) => void;
  onSelectBand: (band: CytoBand) => void;
  onSelectGene: (gene: GeneRecord) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeAnnularSector(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const safeEnd = Math.max(startDeg + 0.35, endDeg);
  const largeArc = safeEnd - startDeg > 180 ? 1 : 0;

  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, safeEnd);
  const p3 = polarToCartesian(cx, cy, rInner, safeEnd);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function getStainDescriptionRu(stain: CytoBand["stain"]): string {
  switch (stain) {
    case "gneg":
      return "Светлый эухроматин · высокая плотность активных генов";
    case "gpos25":
      return "Умеренный G-бэнд · смешанная плотность генов";
    case "gpos50":
      return "Средне-плотный G-бэнд";
    case "gpos75":
    case "gpos100":
      return "Плотный тёмный G-бэнд (богат A-T парами)";
    case "acen":
      return "Центромерная перетяжка (структурный узел деления)";
    case "gvar":
    case "stalk":
      return "Вариабельный гетерохроматин / спутниковая зона";
    default:
      return "Цитогенетический участок GRCh38";
  }
}

export function ChromosomeExplorer({
  chromosome,
  selectedBand,
  selectedGeneSymbol,
  compact = false,
  onExpand,
  onBackToKaryotype,
  onSelectChromosome,
  onSelectBand,
  onSelectGene,
}: ChromosomeExplorerProps) {
  const bands = useMemo(() => getCytoBands(chromosome.id), [chromosome.id]);
  const curatedGenes = useMemo(
    () => getCuratedGenesByChromosome(chromosome.id),
    [chromosome.id]
  );
  const [hoveredBand, setHoveredBand] = useState<CytoBand | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const chrIndex = HUMAN_CHROMOSOMES.findIndex((c) => c.id === chromosome.id);
  const prevChr =
    HUMAN_CHROMOSOMES[(chrIndex - 1 + HUMAN_CHROMOSOMES.length) % HUMAN_CHROMOSOMES.length];
  const nextChr = HUMAN_CHROMOSOMES[(chrIndex + 1) % HUMAN_CHROMOSOMES.length];
  const hkSet = useMemo(
    () => new Set(HOUSEKEEPING_BAND_HINTS[chromosome.id] || []),
    [chromosome.id]
  );

  // Sculptural 270° Astrolabe Arch (or 360° full ring for mitochondrial DNA)
  const cx = 360;
  const cy = 278;
  const rInner = 142;
  const rOuter = 176;
  const startAngle = chromosome.isMitochondrial ? -90 : -225;
  const totalSweep = chromosome.isMitochondrial ? 359.2 : 270;

  const posToAngle = (pos: number) =>
    startAngle + (pos / chromosome.length) * totalSweep;

  const cenAngle = chromosome.isMitochondrial
    ? -90
    : posToAngle((chromosome.centromereStart + chromosome.centromereEnd) / 2);

  // Megabase ruler ticks along inner concentric ring
  const rulerStep = chromosome.isMitochondrial
    ? 2000
    : chromosome.length > 180_000_000
    ? 25_000_000
    : chromosome.length > 90_000_000
    ? 15_000_000
    : 10_000_000;

  const ticks: number[] = [];
  for (let p = 0; p <= chromosome.length; p += rulerStep) {
    ticks.push(p);
  }

  const activeInfoBand = hoveredBand || selectedBand;

  // Anti-collision angular repulsion so nearby landmark genes (e.g. GBA1 & LMNA in 1q22) never overlap
  const geneCalloutAngles = useMemo(() => {
    const raw = curatedGenes.map((g) => ({
      gene: g,
      anchorAngle: posToAngle((g.start + g.end) / 2),
      labelAngle: posToAngle((g.start + g.end) / 2),
    }));
    const minSep = 17; // minimum degrees between neighboring callout labels
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 1; i < raw.length; i++) {
        const diff = raw[i].labelAngle - raw[i - 1].labelAngle;
        if (diff < minSep) {
          const push = (minSep - diff) / 2;
          raw[i - 1].labelAngle -= push;
          raw[i].labelAngle += push;
        }
      }
    }
    return raw;
  }, [curatedGenes, chromosome.id]);

  // Compact banner mode when zoomed deep into a specific gene (prevents long scrolling)
  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-2xs"
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onBackToKaryotype}
            className="inline-flex items-center gap-1 rounded-lg bg-[#F4F3EF] px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0F4C81]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            В ядро
          </button>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F4C81] font-serif text-sm font-semibold text-white">
              {chromosome.shortLabel}
            </span>
            <span className="font-serif text-base font-medium text-[#111827]">
              {chromosome.label}
            </span>
            {selectedBand && (
              <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 font-mono text-xs font-semibold text-[#0F4C81]">
                {selectedBand.fullName}
              </span>
            )}
            <span className="hidden font-mono text-xs text-[#64748B] sm:inline">
              {formatBp(chromosome.length)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-[#E2E8F0] bg-[#FAF9F6] p-0.5 text-xs">
            <button
              onClick={() => onSelectChromosome(prevChr.id)}
              className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 font-mono text-[11px] font-medium text-[#475569] hover:bg-white hover:text-[#0F4C81]"
              title={`Предыдущая: ${prevChr.label} (клавиша ←)`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              {prevChr.shortLabel}
            </button>
            <span className="h-3.5 w-px bg-[#CBD5E1]" />
            <button
              onClick={() => onSelectChromosome(nextChr.id)}
              className="inline-flex items-center gap-0.5 rounded-lg px-2 py-1 font-mono text-[11px] font-medium text-[#475569] hover:bg-white hover:text-[#0F4C81]"
              title={`Следующая: ${nextChr.label} (клавиша →)`}
            >
              {nextChr.shortLabel}
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            onClick={onExpand}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#0F4C81] transition-colors hover:border-[#0F4C81] hover:bg-[#EFF6FF]"
          >
            Развернуть 270° карту
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      {/* Left/Main (8 cols): Original 270° Radial Chromosome Observatory */}
      <div className="lg:col-span-8 relative overflow-hidden rounded-3xl border border-[#CBD5E1] bg-gradient-to-b from-[#FFFFFF] via-[#FAF9F6] to-[#F3F2EE] p-4 sm:p-6 shadow-sm">
        {/* Top Bar inside Observatory with Prev/Next Atlas Pager */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onBackToKaryotype}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#475569] shadow-2xs transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              В ядро
            </button>

            <div className="inline-flex items-center rounded-xl border border-[#CBD5E1] bg-white p-0.5 shadow-2xs">
              <button
                onClick={() => onSelectChromosome(prevChr.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold text-[#475569] transition-colors hover:bg-[#EFF6FF] hover:text-[#0F4C81]"
                title={`Предыдущая: ${prevChr.label} (←)`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Хр. {prevChr.shortLabel}
              </button>
              <span className="h-3.5 w-px bg-[#E2E8F0]" />
              <button
                onClick={() => onSelectChromosome(nextChr.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold text-[#475569] transition-colors hover:bg-[#EFF6FF] hover:text-[#0F4C81]"
                title={`Следующая: ${nextChr.label} (→)`}
              >
                Хр. {nextChr.shortLabel}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white/90 px-3 py-1 text-[11px] font-medium text-[#475569]">
              <Crosshair className="h-3.5 w-3.5 text-[#0F4C81]" />
              <span>Нажмите на бэнд или ген</span>
            </div>
            <button
              onClick={() =>
                exportSvgPoster(
                  svgRef.current,
                  `${chromosome.label} · Радиальная карта (GRCh38)`,
                  `Длина: ${formatBp(chromosome.length)} · ~${chromosome.proteinCodingGenes} генов · ${bands.length} цитобэндов`,
                  `chromosome_${chromosome.id}_atlas`,
                  "png"
                )
              }
              className="inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F4C81] shadow-2xs transition-colors hover:border-[#0F4C81] hover:bg-[#EFF6FF]"
              title="Скачать постер в PNG"
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </button>
            <button
              onClick={() =>
                exportSvgPoster(
                  svgRef.current,
                  `${chromosome.label} · Радиальная карта (GRCh38)`,
                  `Длина: ${formatBp(chromosome.length)} · ~${chromosome.proteinCodingGenes} генов · ${bands.length} цитобэндов`,
                  `chromosome_${chromosome.id}_atlas`,
                  "svg"
                )
              }
              className="inline-flex items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#475569] shadow-2xs transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
              title="Скачать векторный постер в SVG"
            >
              SVG
            </button>
          </div>
        </div>

        {/* Radial Observatory SVG */}
        <div className="mx-auto max-w-[740px]">
          <svg
            ref={svgRef}
            viewBox="0 0 720 520"
            className="h-auto w-full select-none overflow-visible"
          >
            <defs>
              <radialGradient id="archCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0F4C81" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#FAF9F6" stopOpacity="0" />
              </radialGradient>
              <pattern
                id={`radial-hatch-${chromosome.id}`}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <line x1="0" y1="0" x2="0" y2="6" stroke="#94A3B8" strokeWidth="1.5" />
              </pattern>
            </defs>

            {/* Real Radial Gene Density Corona + Housekeeping Gene Clusters */}
            <circle cx={cx} cy={cy} r={220} fill="url(#archCoreGlow)" />
            <g className="pointer-events-none">
              {bands.map((band) => {
                const a1 = posToAngle(band.start);
                const a2 = posToAngle(band.end);
                const isHk = hkSet.has(band.fullName);
                const density = getBandGeneDensity(band);
                const coronaBase = rOuter + 5;
                const coronaPeak = coronaBase + (isHk ? 22 : Math.round(density * 16));
                const d = describeAnnularSector(cx, cy, coronaBase, coronaPeak, a1, a2);
                return (
                  <path
                    key={`corona-${band.fullName}`}
                    d={d}
                    fill={isHk ? "#059669" : "#0F4C81"}
                    fillOpacity={isHk ? 0.42 : density > 0.5 ? 0.16 : 0.06}
                  />
                );
              })}
            </g>
            <circle
              cx={cx}
              cy={cy}
              r={126}
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="0.9"
              strokeDasharray="2 4"
            />

            {/* Megabase Inner Ruler Ticks */}
            {ticks.map((pos) => {
              const ang = posToAngle(pos);
              const pIn = polarToCartesian(cx, cy, rInner - 4, ang);
              const pOut = polarToCartesian(cx, cy, rInner - 11, ang);
              const pLbl = polarToCartesian(cx, cy, rInner - 22, ang);
              return (
                <g key={pos}>
                  <line
                    x1={pIn.x}
                    y1={pIn.y}
                    x2={pOut.x}
                    y2={pOut.y}
                    stroke="#94A3B8"
                    strokeWidth={1}
                  />
                  <text
                    x={pLbl.x}
                    y={pLbl.y + 3}
                    textAnchor="middle"
                    className="font-mono text-[8.5px] fill-[#64748B]"
                  >
                    {chromosome.isMitochondrial
                      ? `${(pos / 1000).toFixed(0)}к`
                      : `${Math.round(pos / 1_000_000)}`}
                  </text>
                </g>
              );
            })}

            {/* Curved Cytogenetic Bands (270° Arch or 360° Ring) */}
            {bands.map((band) => {
              const a1 = posToAngle(band.start);
              const a2 = posToAngle(band.end);
              const isSelected = selectedBand?.fullName === band.fullName;
              const isHover = hoveredBand?.fullName === band.fullName;
              const isCen = band.stain === "acen";

              // Centromere pinches inward; hovered/selected band lifts radially outward!
              const lift = isSelected ? 7 : isHover ? 5 : 0;
              const bandInner = (isCen ? rInner + 7 : rInner) + lift * 0.4;
              const bandOuter = (isCen ? rOuter - 7 : rOuter) + lift;

              const d = describeAnnularSector(cx, cy, bandInner, bandOuter, a1, a2);
              const fill =
                band.stain === "gvar" || band.stain === "stalk"
                  ? `url(#radial-hatch-${chromosome.id})`
                  : getBandColor(band.stain);

              return (
                <g
                  key={band.fullName}
                  onMouseEnter={() => setHoveredBand(band)}
                  onMouseLeave={() => setHoveredBand(null)}
                  onClick={() => onSelectBand(band)}
                  className="cursor-pointer"
                >
                  <path
                    d={d}
                    fill={fill}
                    stroke={isSelected ? "#0F4C81" : isHover ? "#0F4C81" : "#334155"}
                    strokeWidth={isSelected ? 2 : isHover ? 1.5 : 0.65}
                    className="transition-all duration-150"
                  />
                  {(isSelected || isHover) && (
                    <path
                      d={d}
                      fill="#0F4C81"
                      fillOpacity={isSelected ? 0.2 : 0.12}
                      className="pointer-events-none"
                    />
                  )}
                </g>
              );
            })}

            {/* Centromere Label Indicator */}
            {!chromosome.isMitochondrial && (() => {
              const cp = polarToCartesian(cx, cy, rOuter + 14, cenAngle);
              return (
                <g className="pointer-events-none">
                  <circle cx={cp.x} cy={cp.y} r={3.5} fill="#C2410C" />
                </g>
              );
            })()}

            {/* Radiating Landmark Gene Callouts on Outer Orbit (with Anti-Collision Repulsion) */}
            {geneCalloutAngles.map(({ gene, anchorAngle, labelAngle }) => {
              const isSelected = selectedGeneSymbol === gene.symbol;
              const pStart = polarToCartesian(cx, cy, rOuter + 3, anchorAngle);
              const pMid = polarToCartesian(cx, cy, rOuter + 18, anchorAngle);
              const labelR = rOuter + 44;
              const pEnd = polarToCartesian(cx, cy, labelR, labelAngle);
              const isRightSide = Math.cos((labelAngle * Math.PI) / 180) >= 0;

              return (
                <g
                  key={gene.symbol}
                  onClick={() => onSelectGene(gene)}
                  className="cursor-pointer group"
                >
                  <path
                    d={`M ${pStart.x.toFixed(1)} ${pStart.y.toFixed(1)} L ${pMid.x.toFixed(1)} ${pMid.y.toFixed(1)} L ${pEnd.x.toFixed(1)} ${pEnd.y.toFixed(1)}`}
                    fill="none"
                    stroke={isSelected ? "#DC2626" : "#0F4C81"}
                    strokeWidth={isSelected ? 2 : 1.15}
                    strokeDasharray={isSelected ? undefined : "2 2"}
                  />
                  <circle
                    cx={pStart.x}
                    cy={pStart.y}
                    r={isSelected ? 4.5 : 3.2}
                    fill={isSelected ? "#DC2626" : "#0F4C81"}
                    stroke="#FFFFFF"
                    strokeWidth={1.2}
                  />
                  <g transform={`translate(${pEnd.x + (isRightSide ? 4 : -68)}, ${pEnd.y - 11})`}>
                    <rect
                      x={0}
                      y={0}
                      width={64}
                      height={22}
                      rx={7}
                      fill={isSelected ? "#DC2626" : "#FFFFFF"}
                      stroke={isSelected ? "#DC2626" : "#0F4C81"}
                      strokeWidth={isSelected ? 1.5 : 1}
                    />
                    <text
                      x={32}
                      y={14.5}
                      textAnchor="middle"
                      className="font-mono text-[10px] font-bold"
                      fill={isSelected ? "#FFFFFF" : "#0F4C81"}
                    >
                      {gene.symbol}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Arm Telomere Labels at the Arch Opening */}
            {!chromosome.isMitochondrial && (
              <g className="font-mono text-[10px] fill-[#64748B]">
                <text x={cx - 122} y={cy + 148} textAnchor="middle">
                  0 Мб · Плечо p
                </text>
                <text x={cx + 122} y={cy + 148} textAnchor="middle">
                  {Math.round(chromosome.length / 1_000_000)} Мб · Плечо q
                </text>
              </g>
            )}

            {/* LIVE CENTRAL SUMMARY MEDALLION inside the Chromosome Arch */}
            <g>
              <circle
                cx={cx}
                cy={cy}
                r={102}
                fill="#FFFFFF"
                stroke="#CBD5E1"
                strokeWidth={1.2}
                className="drop-shadow-[0_6px_18px_rgba(15,23,42,0.06)]"
              />
              {activeInfoBand ? (
                <>
                  <text
                    x={cx}
                    y={cy - 44}
                    textAnchor="middle"
                    className="font-mono text-[9.5px] uppercase tracking-[0.16em] fill-[#0F4C81] font-semibold"
                  >
                    {hoveredBand ? "Участок под курсором" : "Выбранный бэнд"}
                  </text>
                  <text
                    x={cx}
                    y={cy - 10}
                    textAnchor="middle"
                    className="font-serif text-[30px] font-semibold fill-[#111827]"
                  >
                    {activeInfoBand.fullName}
                  </text>
                  <text
                    x={cx}
                    y={cy + 14}
                    textAnchor="middle"
                    className="font-mono text-[10px] fill-[#475569]"
                  >
                    {formatCoord(activeInfoBand.start)} – {formatCoord(activeInfoBand.end)}
                  </text>
                  <text
                    x={cx}
                    y={cy + 34}
                    textAnchor="middle"
                    className="text-[10px] fill-[#64748B]"
                  >
                    Длина: {formatBp(activeInfoBand.end - activeInfoBand.start)}
                  </text>
                  <text
                    x={cx}
                    y={cy + 56}
                    textAnchor="middle"
                    className="text-[9.5px] font-medium"
                    fill={hkSet.has(activeInfoBand.fullName) ? "#047857" : "#0F4C81"}
                  >
                    {hkSet.has(activeInfoBand.fullName)
                      ? "★ Кластер хаускипинг-генов"
                      : activeInfoBand.stain === "gneg"
                      ? "Эухроматин (богат генами)"
                      : activeInfoBand.stain === "acen"
                      ? "Центромера"
                      : "G-бэнд хроматина"}
                  </text>
                </>
              ) : (
                <>
                  <text
                    x={cx}
                    y={cy - 42}
                    textAnchor="middle"
                    className="font-mono text-[9.5px] uppercase tracking-[0.18em] fill-[#64748B]"
                  >
                    {chromosome.isMitochondrial ? "КОЛЬЦЕВАЯ ДНК" : "ХРОМОСОМА"}
                  </text>
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    className="font-serif text-[52px] font-semibold fill-[#0F4C81]"
                  >
                    {chromosome.shortLabel}
                  </text>
                  <text
                    x={cx}
                    y={cy + 28}
                    textAnchor="middle"
                    className="font-mono text-[11px] font-semibold fill-[#111827]"
                  >
                    {formatBp(chromosome.length)}
                  </text>
                  <text
                    x={cx}
                    y={cy + 48}
                    textAnchor="middle"
                    className="text-[10px] fill-[#64748B]"
                  >
                    ~{chromosome.proteinCodingGenes.toLocaleString("ru-RU")} генов · {bands.length}{" "}
                    бэндов
                  </text>
                </>
              )}
            </g>
          </svg>
        </div>

        {/* Bottom Corona Legend + Live Band Chromatin Caption with Glossary Tooltips */}
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#475569]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 shadow-2xs">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0F4C81]/25 border border-[#0F4C81]/40" />
            Корона плотности (<GlossaryTerm term="эухроматин" />)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 shadow-2xs">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#059669]/60 border border-[#059669]" />
            <GlossaryTerm term="хаускипинг-гены">Хаускипинг-кластеры</GlossaryTerm> (постоянная экспрессия)
          </span>
          {activeInfoBand && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 shadow-2xs">
              <span
                className="h-2.5 w-2.5 rounded-full border border-[#334155]"
                style={{ backgroundColor: getBandColor(activeInfoBand.stain) }}
              />
              <span className="font-mono font-semibold text-[#111827]">
                {activeInfoBand.fullName}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Right Column (4 cols): Chromosome Information Summary & Landmark Genes */}
      <aside className="lg:col-span-4 flex flex-col gap-4">
        <div className="rounded-3xl border border-[#CBD5E1] bg-white p-5 shadow-2xs flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81]">
                Сводка хромосомы
              </span>
              <span className="font-mono text-[11px] text-[#64748B]">
                {bands.length} цитобэндов
              </span>
            </div>

            <h2 className="mt-3 font-serif text-2xl font-medium text-[#111827]">
              {chromosome.label}
            </h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#1E293B]">
              {chromosome.summaryRu}
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B]">
              {chromosome.notableFactsRu}
            </p>

            {/* Quick Facts Grid */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[#F4F3EF] p-3">
                <div className="text-[11px] text-[#64748B]">Размер ДНК</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#111827]">
                  {formatBp(chromosome.length)}
                </div>
              </div>
              <div className="rounded-xl bg-[#F4F3EF] p-3">
                <div className="text-[11px] text-[#64748B]">Белковые гены</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#111827]">
                  ~{chromosome.proteinCodingGenes.toLocaleString("ru-RU")}
                </div>
              </div>
            </div>

            {/* Landmark Genes Interactive List */}
            {curatedGenes.length > 0 && (
              <div className="mt-4 border-t border-[#E2E8F0] pt-4">
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                  <MapPin className="h-3.5 w-3.5 text-[#0F4C81]" />
                  Ключевые гены и клинические мутации
                </div>
                <div className="space-y-2 max-h-[270px] overflow-y-auto pr-1">
                  {curatedGenes.map((gene) => {
                    const isSelected = selectedGeneSymbol === gene.symbol;
                    const firstMut = gene.mutations[0];
                    return (
                      <button
                        key={gene.symbol}
                        onClick={() => onSelectGene(gene)}
                        className={`w-full rounded-xl border p-3 text-left transition-all ${
                          isSelected
                            ? "border-[#DC2626] bg-[#FEF2F2]/60 ring-1 ring-[#DC2626]"
                            : "border-[#E2E8F0] bg-[#FAF9F6] hover:border-[#0F4C81] hover:bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0F4C81]">
                            <Sparkles className="h-3 w-3" />
                            {gene.symbol}
                          </span>
                          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#475569] border border-[#E2E8F0]">
                            {gene.band}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-[#111827]">
                          {gene.nameRu}
                        </div>
                        {firstMut && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#475569]">
                            <Layers className="h-3 w-3 shrink-0 text-[#DC2626]" />
                            <span className="truncate">{firstMut.conditionRu}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </motion.div>
  );
}
