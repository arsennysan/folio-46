"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Download, Microscope, Play, RotateCcw, Scissors, Sparkles } from "lucide-react";
import {
  ABERRATION_GROUPS,
  AberrationGroup,
  MACRO_REARRANGEMENTS,
  MacroRearrangement,
} from "@/data/visual-atlas-data";
import { getChromosomeMeta } from "@/data/chromosomes";
import { getBandColor, getCytoBands } from "@/data/cytobands";
import { exportSvgPoster } from "@/lib/export-poster";

interface StructuralAberrationsLabProps {
  onBack: () => void;
  onSelectChromosome: (chrId: string) => void;
}

type Stage = 0 | 1 | 2; // 0 = Норма, 1 = Разрыв / Механизм, 2 = Результат перестройки

/**
 * Anatomically realistic G-banded chromosome segment renderer using real GRCh38 cytobands,
 * cylindrical chromatin specular shading, and hourglass centromere pinch.
 */
function RealisticChromosomeSegment({
  chrId,
  x,
  y,
  width = 34,
  totalHeight = 200,
  startFrac = 0,
  endFrac = 1,
  uid,
  accentStroke,
  tintColor,
}: {
  chrId: string;
  x: number;
  y: number;
  width?: number;
  totalHeight?: number;
  startFrac?: number;
  endFrac?: number;
  uid: string;
  accentStroke?: string;
  tintColor?: string;
}) {
  const meta = getChromosomeMeta(chrId);
  const bands = getCytoBands(chrId);
  if (!meta) return null;

  const r = width / 2;
  const cenStartY = (meta.centromereStart / meta.length) * totalHeight;
  const cenEndY = (meta.centromereEnd / meta.length) * totalHeight;
  const cenMidY = (cenStartY + cenEndY) / 2;
  const pinch = 5.5;

  const pPath = `
    M ${x},${y + r}
    A ${r},${r} 0 0,1 ${x + width},${y + r}
    L ${x + width},${y + Math.max(r, cenStartY)}
    Q ${x + width - pinch},${y + cenMidY} ${x + width - pinch * 1.4},${y + cenMidY}
    L ${x + pinch * 1.4},${y + cenMidY}
    Q ${x + pinch},${y + cenMidY} ${x},${y + Math.max(r, cenStartY)}
    Z
  `;

  const qPath = `
    M ${x + pinch * 1.4},${y + cenMidY}
    L ${x + width - pinch * 1.4},${y + cenMidY}
    Q ${x + width - pinch},${y + cenMidY} ${x + width},${y + Math.min(totalHeight - r, cenEndY)}
    L ${x + width},${y + totalHeight - r}
    A ${r},${r} 0 0,1 ${x},${y + totalHeight - r}
    L ${x},${y + Math.min(totalHeight - r, cenEndY)}
    Q ${x + pinch},${y + cenMidY} ${x + pinch * 1.4},${y + cenMidY}
    Z
  `;

  const segY = y + startFrac * totalHeight;
  const segH = Math.max(2, (endFrac - startFrac) * totalHeight);
  const fullClipId = `rc-full-${uid}`;
  const sliceClipId = `rc-slice-${uid}`;
  const sheenId = `rc-sheen-${uid}`;

  return (
    <g>
      <defs>
        <clipPath id={fullClipId}>
          <path d={pPath} />
          <path d={qPath} />
        </clipPath>
        <clipPath id={sliceClipId}>
          <rect x={x - 4} y={segY} width={width + 8} height={segH} />
        </clipPath>
        <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0F172A" stopOpacity="0.14" />
          <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${sliceClipId})`}>
        <g clipPath={`url(#${fullClipId})`}>
          <rect x={x} y={y} width={width} height={totalHeight} fill="#FFFFFF" />
          {bands.map((b) => {
            const by = y + (b.start / meta.length) * totalHeight;
            const bh = Math.max(0.8, ((b.end - b.start) / meta.length) * totalHeight);
            return (
              <rect
                key={b.fullName}
                x={x}
                y={by}
                width={width}
                height={bh}
                fill={getBandColor(b.stain)}
              />
            );
          })}
          {tintColor && (
            <rect
              x={x}
              y={y}
              width={width}
              height={totalHeight}
              fill={tintColor}
              fillOpacity={0.18}
            />
          )}
          {/* Cylindrical 3D chromatin highlight */}
          <rect x={x} y={y} width={width} height={totalHeight} fill={`url(#${sheenId})`} />
        </g>

        <path
          d={pPath}
          fill="none"
          stroke={accentStroke || "#334155"}
          strokeWidth={accentStroke ? 1.8 : 1.2}
        />
        <path
          d={qPath}
          fill="none"
          stroke={accentStroke || "#334155"}
          strokeWidth={accentStroke ? 1.8 : 1.2}
        />
      </g>
    </g>
  );
}

/** Pulsing DNA double-strand break flash indicator */
function BreakPointFlash({ x, y, width = 44 }: { x: number; y: number; width?: number }) {
  return (
    <motion.g
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: [0.35, 1, 0.45], scale: [0.95, 1.06, 0.95] }}
      transition={{ duration: 1.1, repeat: Infinity }}
    >
      <line
        x1={x - width / 2}
        y1={y}
        x2={x + width / 2}
        y2={y}
        stroke="#DC2626"
        strokeWidth={2.2}
        strokeDasharray="4 3"
      />
      <circle cx={x} cy={y} r={5} fill="#DC2626" fillOpacity={0.28} />
      <circle cx={x} cy={y} r={2.4} fill="#DC2626" />
    </motion.g>
  );
}

export function StructuralAberrationsLab({
  onBack,
  onSelectChromosome,
}: StructuralAberrationsLabProps) {
  const [group, setGroup] = useState<AberrationGroup>("all");
  const [selected, setSelected] = useState<MacroRearrangement>(MACRO_REARRANGEMENTS[0]);
  const [stage, setStage] = useState<Stage>(2);
  const [imprintParent, setImprintParent] = useState<"paternal" | "maternal">("paternal");
  const stageBoxRef = useRef<HTMLDivElement>(null);

  const handleExportCurrentSvg = (format: "svg" | "png") => {
    const svgEl = stageBoxRef.current?.querySelector("svg") || null;
    exportSvgPoster(
      svgEl,
      `${selected.title} (${selected.notation})`,
      `${selected.conditionRu} · ${selected.typeRu}`,
      `aberration_${selected.id}`,
      format
    );
  };

  const filteredItems = useMemo(() => {
    if (group === "all") return MACRO_REARRANGEMENTS;
    return MACRO_REARRANGEMENTS.filter((item) => item.group === group);
  }, [group]);

  // Auto-play cinematic 3-step sequence (0 -> 1 -> 2) when switching rearrangement
  const playSequence = () => {
    setStage(0);
    const t1 = setTimeout(() => setStage(1), 550);
    const t2 = setTimeout(() => setStage(2), 1450);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  };

  useEffect(() => {
    const cleanup = playSequence();
    return cleanup;
  }, [selected.id]);

  const stageLabels: Record<Stage, string> = {
    0: "1. Нормальный кариотип",
    1: "2. Точка разрыва / механизм",
    2: "3. Итог перестройки",
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* Top Header */}
      <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#E2E8F0] pb-4 md:flex-row md:items-center">
        <div className="flex items-start gap-3">
          <button
            onClick={onBack}
            className="mt-0.5 inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#475569] shadow-2xs transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            В пространство ядра
          </button>
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
              <Scissors className="h-3 w-3" />
              21 хромосомная аберрация (полная классификация ISCN) · GRCh38
            </div>
            <h1 className="mt-1 font-serif text-2xl font-medium text-[#111827] sm:text-3xl">
              Лаборатория хромосомных перестроек
            </h1>
          </div>
        </div>

        <button
          onClick={playSequence}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#0F4C81] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0B3B66] md:self-center"
        >
          <Play className="h-3.5 w-3.5" />
          Повторить анимацию (3 шага)
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {ABERRATION_GROUPS.map((g) => {
          const isAct = group === g.id;
          return (
            <button
              key={g.id}
              onClick={() => {
                setGroup(g.id);
                const nextList =
                  g.id === "all"
                    ? MACRO_REARRANGEMENTS
                    : MACRO_REARRANGEMENTS.filter((item) => item.group === g.id);
                if (nextList.length > 0 && !nextList.some((x) => x.id === selected.id)) {
                  setSelected(nextList[0]);
                }
              }}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                isAct
                  ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                  : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#0F4C81] hover:text-[#0F4C81]"
              }`}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      {/* Clean 3-Pane Layout: Catalog (3 cols) + Animation Stage (5 cols) + Dossier (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Pane 1 (3 cols): Compact Scrollable Catalog (replaces 3-row wall of 21 buttons) */}
        <aside className="lg:col-span-3 rounded-3xl border border-[#E2E8F0] bg-white p-3 shadow-2xs">
          <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
            Каталог ({filteredItems.length})
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 lg:max-h-[540px] lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:pr-1">
            {filteredItems.map((item) => {
              const active = item.id === selected.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className={`shrink-0 lg:w-full rounded-xl px-3 py-2.5 text-left transition-all ${
                    active
                      ? "bg-[#111827] text-white shadow-xs"
                      : "bg-[#FAF9F6] text-[#1E293B] hover:bg-[#EFF6FF]"
                  }`}
                >
                  <div className="font-mono text-[11px] font-bold opacity-80">
                    {item.notation.split(" ")[0]}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold leading-snug">
                    {item.shortTitle}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Pane 2 (5 cols): Realistic Animated SVG Stage */}
        <div className="lg:col-span-5 rounded-3xl border border-[#CBD5E1] bg-gradient-to-b from-[#FFFFFF] via-[#FAF9F6] to-[#F3F2EE] p-4 sm:p-5 shadow-sm flex flex-col gap-3">
          {/* 3-Step Interactive Timeline Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-[#CBD5E1] bg-white p-1">
              {([0, 1, 2] as Stage[]).map((s) => (
                <button
                  key={s}
                  onClick={() => setStage(s)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                    stage === s
                      ? s === 2
                        ? "bg-[#DC2626] text-white"
                        : s === 1
                        ? "bg-[#D97706] text-white"
                        : "bg-[#0F4C81] text-white"
                      : "text-[#475569] hover:text-[#111827]"
                  }`}
                >
                  {stageLabels[s]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExportCurrentSvg("png")}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F4C81] hover:border-[#0F4C81] hover:bg-[#EFF6FF]"
                title="Скачать постер PNG"
              >
                <Download className="h-3 w-3" />
                PNG
              </button>
              <button
                onClick={() => handleExportCurrentSvg("svg")}
                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2 py-1.5 text-[11px] font-medium text-[#475569] hover:border-[#0F4C81]"
                title="Скачать вектор SVG"
              >
                SVG
              </button>
              <button
                onClick={() => setStage(0)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#111827]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Сброс
              </button>
            </div>
          </div>

          {/* SVG Stage */}
          <div
            ref={stageBoxRef}
            className="scientific-grid relative flex flex-1 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white/85 p-4 min-h-[380px] overflow-hidden"
          >
            {/* 1. PHILADELPHIA CHROMOSOME t(9;22) */}
            {selected.id === "philadelphia" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="152" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  Хромосома 9 {stage === 2 ? "→ der(9)" : ""}
                </text>
                <text x="408" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  Хромосома 22 {stage === 2 ? "→ Ph (BCR-ABL1)" : ""}
                </text>

                {/* Chr 9 Upper Fixed (0..0.76) */}
                <RealisticChromosomeSegment
                  chrId="9"
                  x={134}
                  y={44}
                  width={36}
                  totalHeight={226}
                  startFrac={0}
                  endFrac={0.76}
                  uid="ph9-top"
                />

                {/* Chr 22 Upper Fixed (0..0.52) */}
                <RealisticChromosomeSegment
                  chrId="22"
                  x={390}
                  y={114}
                  width={36}
                  totalHeight={156}
                  startFrac={0}
                  endFrac={0.52}
                  uid="ph22-top"
                />
                <text x="438" y="190" className="font-mono text-[10px] font-bold fill-[#0F4C81]">
                  BCR (22q11)
                </text>

                {/* Breakpoint flashes on Stage 1 */}
                {stage === 1 && (
                  <>
                    <BreakPointFlash x={152} y={44 + 226 * 0.76} />
                    <BreakPointFlash x={408} y={114 + 156 * 0.52} />
                  </>
                )}

                {/* Detaching Chr 9q34 (ABL1) -> smoothly arcs over to Chr 22! */}
                <motion.g
                  animate={{
                    x: stage === 2 ? 256 : stage === 1 ? 14 : 0,
                    y: stage === 2 ? -20 : stage === 1 ? 10 : 0,
                    rotate: stage === 1 ? -7 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 58, damping: 14 }}
                  style={{ transformOrigin: "152px 235px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="9"
                    x={134}
                    y={44}
                    width={36}
                    totalHeight={226}
                    startFrac={0.76}
                    endFrac={1}
                    uid="ph9-tip"
                    accentStroke="#DC2626"
                    tintColor="#DC2626"
                  />
                  <text x="152" y="286" textAnchor="middle" className="font-mono text-[10px] font-bold fill-[#B91C1C]">
                    ABL1 (9q34)
                  </text>
                </motion.g>

                {/* Detaching Chr 22q11-qter -> smoothly arcs over to Chr 9! */}
                <motion.g
                  animate={{
                    x: stage === 2 ? -256 : stage === 1 ? -14 : 0,
                    y: stage === 2 ? 21 : stage === 1 ? 10 : 0,
                    rotate: stage === 1 ? 7 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 58, damping: 14 }}
                  style={{ transformOrigin: "408px 230px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="22"
                    x={390}
                    y={114}
                    width={36}
                    totalHeight={156}
                    startFrac={0.52}
                    endFrac={1}
                    uid="ph22-tip"
                    accentStroke="#0F4C81"
                    tintColor="#0F4C81"
                  />
                </motion.g>

                {/* Curved exchange trajectory */}
                <path
                  d="M 178 238 Q 280 302 384 226"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                  opacity={stage >= 1 ? 0.6 : 0.15}
                />
                <path
                  d="M 384 205 Q 280 142 178 220"
                  fill="none"
                  stroke="#0F4C81"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                  opacity={stage >= 1 ? 0.6 : 0.15}
                />

                {stage === 2 && (
                  <motion.g initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                    <rect x="318" y="290" width="180" height="28" rx="9" fill="#DC2626" />
                    <text x="408" y="308" textAnchor="middle" className="font-mono text-[11px] font-bold fill-white">
                      Онкоген слияния BCR-ABL1
                    </text>
                  </motion.g>
                )}
              </svg>
            )}

            {/* 2. TRISOMY 21 WITH MEIOTIC SPINDLE NONDISJUNCTION */}
            {selected.id === "trisomy21" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальная диплоидная пара (2 копии Хр. 21)"
                    : stage === 1
                    ? "Нерасхождение хромосом на нитях веретена деления"
                    : "Трисомия 21 (47,XX,+21) — три полные копии"}
                </text>

                {/* Subtle Meiotic Spindle Fibers */}
                <g opacity={stage === 1 ? 0.65 : 0.18}>
                  <circle cx="280" cy="48" r="4" fill="#0F4C81" />
                  <line x1="280" y1="48" x2="210" y2="112" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1="280" y1="48" x2="280" y2="112" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" />
                  <line x1="280" y1="48" x2="350" y2="112" stroke="#DC2626" strokeWidth="1.2" strokeDasharray="3 3" />
                </g>

                {[0, 1].map((idx) => (
                  <motion.g
                    key={idx}
                    animate={{
                      x: stage === 2 ? (idx === 0 ? -74 : 0) : idx === 0 ? -42 : 42,
                      y: stage === 1 ? -8 : 0,
                    }}
                    transition={{ type: "spring", stiffness: 65, damping: 15 }}
                  >
                    <RealisticChromosomeSegment
                      chrId="21"
                      x={262}
                      y={84}
                      width={36}
                      totalHeight={184}
                      uid={`t21-${idx}`}
                    />
                    <text x="280" y="288" textAnchor="middle" className="font-mono text-[11px] fill-[#475569]">
                      Копия {idx + 1}
                    </text>
                  </motion.g>
                ))}

                {/* 3rd Extra Copy */}
                <motion.g
                  animate={{
                    opacity: stage === 0 ? 0 : stage === 1 ? 0.65 : 1,
                    x: stage === 2 ? 74 : stage === 1 ? 115 : 170,
                    y: stage === 1 ? -16 : 0,
                    scale: stage === 2 ? 1 : 0.9,
                  }}
                  transition={{ type: "spring", stiffness: 60, damping: 14 }}
                >
                  <RealisticChromosomeSegment
                    chrId="21"
                    x={262}
                    y={84}
                    width={36}
                    totalHeight={184}
                    uid="t21-extra"
                    accentStroke="#DC2626"
                    tintColor="#DC2626"
                  />
                  <text x="280" y="288" textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#DC2626]">
                    + Лишняя 21
                  </text>
                </motion.g>
              </svg>
            )}

            {/* 3. ROBERTSONIAN TRANSLOCATION rob(14;21) */}
            {selected.id === "robertsonian" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="26" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 2
                    ? "Слияние длинных плеч в одну хромосому der(14;21)"
                    : "Акроцентрические хромосомы 14 и 21"}
                </text>

                {/* Tiny p-arm satellites breaking off & fading away */}
                <motion.g
                  animate={{
                    x: stage === 2 ? -65 : stage === 1 ? -20 : 0,
                    y: stage === 2 ? -35 : stage === 1 ? -14 : 0,
                    opacity: stage === 2 ? 0.25 : 1,
                    rotate: stage >= 1 ? -22 : 0,
                  }}
                  transition={{ duration: 0.7 }}
                >
                  <RealisticChromosomeSegment
                    chrId="14"
                    x={168}
                    y={58}
                    width={34}
                    totalHeight={190}
                    startFrac={0}
                    endFrac={0.17}
                    uid="rob14-p"
                    accentStroke={stage >= 1 ? "#94A3B8" : undefined}
                  />
                </motion.g>
                <motion.g
                  animate={{
                    x: stage === 2 ? 65 : stage === 1 ? 20 : 0,
                    y: stage === 2 ? -35 : stage === 1 ? -14 : 0,
                    opacity: stage === 2 ? 0.25 : 1,
                    rotate: stage >= 1 ? 22 : 0,
                  }}
                  transition={{ duration: 0.7 }}
                >
                  <RealisticChromosomeSegment
                    chrId="21"
                    x={358}
                    y={110}
                    width={34}
                    totalHeight={138}
                    startFrac={0}
                    endFrac={0.25}
                    uid="rob21-p"
                    accentStroke={stage >= 1 ? "#94A3B8" : undefined}
                  />
                </motion.g>

                {stage === 1 && (
                  <>
                    <BreakPointFlash x={185} y={92} />
                    <BreakPointFlash x={375} y={144} />
                  </>
                )}

                {/* Long q-arm of Chr 14 rotates smoothly to become lower arm of der(14;21) */}
                <motion.g
                  animate={{
                    x: stage === 2 ? 95 : 0,
                    y: stage === 2 ? 62 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                >
                  <RealisticChromosomeSegment
                    chrId="14"
                    x={168}
                    y={58}
                    width={34}
                    totalHeight={190}
                    startFrac={0.17}
                    endFrac={1}
                    uid="rob14-q"
                    accentStroke={stage === 2 ? "#0F4C81" : undefined}
                  />
                  <text x="185" y="264" textAnchor="middle" className="font-mono text-[10px] font-bold fill-[#0F4C81]">
                    14q
                  </text>
                </motion.g>

                {/* Long q-arm of Chr 21 flips upward and fuses at the centromere! */}
                <motion.g
                  animate={{
                    x: stage === 2 ? -95 : 0,
                    y: stage === 2 ? -92 : 0,
                    rotate: stage === 2 ? 180 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                  style={{ transformOrigin: "375px 196px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="21"
                    x={358}
                    y={110}
                    width={34}
                    totalHeight={138}
                    startFrac={0.25}
                    endFrac={1}
                    uid="rob21-q"
                    accentStroke={stage === 2 ? "#DC2626" : undefined}
                    tintColor={stage === 2 ? "#DC2626" : undefined}
                  />
                </motion.g>

                {stage === 2 && (
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <circle cx="280" cy="152" r="9" fill="#C2410C" fillOpacity="0.25" />
                    <circle cx="280" cy="152" r="4.5" fill="#C2410C" />
                    <text x="342" y="156" className="font-mono text-[10px] font-bold fill-[#C2410C]">
                      ← Точка слияния
                    </text>
                    <text x="280" y="54" textAnchor="middle" className="font-mono text-[10px] font-bold fill-[#DC2626]">
                      21q (присоединён)
                    </text>
                  </motion.g>
                )}
              </svg>
            )}

            {/* 4. PERICENTRIC INVERSION inv(9) WITH 180° PHYSICAL ROTATION */}
            {selected.id === "inv9" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальная Хромосома 9"
                    : stage === 1
                    ? "Двойной разрыв вокруг центромеры (9p12 и 9q13)"
                    : "Инверсия inv(9): центральный блок развёрнут на 180°"}
                </text>

                {/* Reference Normal Chr 9 on Left */}
                <g opacity="0.55">
                  <RealisticChromosomeSegment chrId="9" x={140} y={56} width={34} totalHeight={224} uid="inv9-ref" />
                  <text x="157" y="300" textAnchor="middle" className="font-mono text-[11px] fill-[#64748B]">
                    Норма
                  </text>
                </g>

                {/* Active Inverted Chr 9 on Right */}
                <RealisticChromosomeSegment
                  chrId="9"
                  x={350}
                  y={56}
                  width={36}
                  totalHeight={224}
                  startFrac={0}
                  endFrac={0.25}
                  uid="inv9-top"
                />
                <RealisticChromosomeSegment
                  chrId="9"
                  x={350}
                  y={56}
                  width={36}
                  totalHeight={224}
                  startFrac={0.62}
                  endFrac={1}
                  uid="inv9-bot"
                />

                {/* Middle Pericentric Block that lifts & rotates 180°! */}
                <motion.g
                  animate={{
                    x: stage === 1 ? 26 : 0,
                    rotate: stage === 2 ? 180 : stage === 1 ? 90 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 52, damping: 14 }}
                  style={{ transformOrigin: "368px 153px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="9"
                    x={350}
                    y={56}
                    width={36}
                    totalHeight={224}
                    startFrac={0.25}
                    endFrac={0.62}
                    uid="inv9-mid"
                    accentStroke="#D97706"
                    tintColor="#D97706"
                  />
                </motion.g>

                {stage === 1 && (
                  <>
                    <BreakPointFlash x={368} y={56 + 224 * 0.25} />
                    <BreakPointFlash x={368} y={56 + 224 * 0.62} />
                  </>
                )}

                <text x="368" y="300" textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#B45309]">
                  {stage === 2 ? "inv(9) · 180°" : "Активная Хр. 9"}
                </text>
              </svg>
            )}

            {/* 5 & 6. REALISTIC G-BANDED DELETIONS (22q11.2 & del5p) */}
            {(selected.id === "del22q11" || selected.id === "del5p") && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {selected.id === "del22q11"
                    ? "Хромосома 22 · Вырезание внутреннего сегмента 22q11.2"
                    : "Хромосома 5 · Отрыв концевого участка плеча 5p15"}
                </text>

                {/* Reference Normal Copy */}
                <g opacity="0.6">
                  <RealisticChromosomeSegment
                    chrId={selected.id === "del22q11" ? "22" : "5"}
                    x={148}
                    y={56}
                    width={36}
                    totalHeight={224}
                    uid={`del-ref-${selected.id}`}
                  />
                  <text x="166" y="300" textAnchor="middle" className="font-mono text-[11px] fill-[#64748B]">
                    Норма
                  </text>
                </g>

                {selected.id === "del22q11" ? (
                  <>
                    <RealisticChromosomeSegment
                      chrId="22"
                      x={344}
                      y={56}
                      width={36}
                      totalHeight={224}
                      startFrac={0}
                      endFrac={0.34}
                      uid="d22-top"
                    />
                    {/* Distal q-arm slides upward to close the deletion gap */}
                    <motion.g
                      animate={{ y: stage === 2 ? -36 : 0 }}
                      transition={{ type: "spring", stiffness: 65, damping: 16 }}
                    >
                      <RealisticChromosomeSegment
                        chrId="22"
                        x={344}
                        y={56}
                        width={36}
                        totalHeight={224}
                        startFrac={0.5}
                        endFrac={1}
                        uid="d22-bot"
                      />
                    </motion.g>
                    {/* Excised 22q11.2 fragment */}
                    <motion.g
                      animate={{
                        x: stage === 2 ? 96 : stage === 1 ? 18 : 0,
                        y: stage === 2 ? 12 : 0,
                        rotate: stage === 2 ? 22 : stage === 1 ? 6 : 0,
                        opacity: stage === 2 ? 0.85 : 1,
                      }}
                      transition={{ type: "spring", stiffness: 55, damping: 14 }}
                      style={{ transformOrigin: "362px 150px" }}
                    >
                      <RealisticChromosomeSegment
                        chrId="22"
                        x={344}
                        y={56}
                        width={36}
                        totalHeight={224}
                        startFrac={0.34}
                        endFrac={0.5}
                        uid="d22-mid"
                        accentStroke="#DC2626"
                        tintColor="#DC2626"
                      />
                    </motion.g>
                    {stage === 1 && (
                      <>
                        <BreakPointFlash x={362} y={56 + 224 * 0.34} />
                        <BreakPointFlash x={362} y={56 + 224 * 0.5} />
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <RealisticChromosomeSegment
                      chrId="5"
                      x={344}
                      y={56}
                      width={36}
                      totalHeight={224}
                      startFrac={0.18}
                      endFrac={1}
                      uid="d5-body"
                    />
                    <motion.g
                      animate={{
                        x: stage === 2 ? 95 : stage === 1 ? 16 : 0,
                        y: stage === 2 ? -32 : stage === 1 ? -10 : 0,
                        rotate: stage === 2 ? -28 : stage === 1 ? -8 : 0,
                        opacity: stage === 2 ? 0.85 : 1,
                      }}
                      transition={{ type: "spring", stiffness: 55, damping: 14 }}
                      style={{ transformOrigin: "362px 76px" }}
                    >
                      <RealisticChromosomeSegment
                        chrId="5"
                        x={344}
                        y={56}
                        width={36}
                        totalHeight={224}
                        startFrac={0}
                        endFrac={0.18}
                        uid="d5-tip"
                        accentStroke="#DC2626"
                        tintColor="#DC2626"
                      />
                    </motion.g>
                    {stage === 1 && <BreakPointFlash x={362} y={56 + 224 * 0.18} />}
                  </>
                )}

                <text x="362" y="300" textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#DC2626]">
                  {stage === 2 ? "Укороченная хромосома" : "Делеция участка"}
                </text>
              </svg>
            )}

            {/* 7. RING CHROMOSOME r(20) */}
            {selected.id === "ring20" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Линейная Хромосома 20 (с защитными теломерами)"
                    : stage === 1
                    ? "Потеря обеих теломер (20p13 и 20q13) → липкие концы"
                    : "Замыкание в кольцевую хромосому r(20)"}
                </text>

                {/* Linear Chr 20 fading out as ring forms */}
                <motion.g
                  animate={{ opacity: stage === 2 ? 0 : 1, scale: stage === 2 ? 0.7 : 1 }}
                  transition={{ duration: 0.45 }}
                  style={{ transformOrigin: "280px 170px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="20"
                    x={262}
                    y={60}
                    width={36}
                    totalHeight={216}
                    startFrac={0.12}
                    endFrac={0.88}
                    uid="r20-body"
                  />
                  {/* Top Telomere Detaching */}
                  <motion.g
                    animate={{
                      y: stage === 1 ? -26 : 0,
                      x: stage === 1 ? -24 : 0,
                      rotate: stage === 1 ? -18 : 0,
                    }}
                  >
                    <RealisticChromosomeSegment
                      chrId="20"
                      x={262}
                      y={60}
                      width={36}
                      totalHeight={216}
                      startFrac={0}
                      endFrac={0.12}
                      uid="r20-t1"
                      accentStroke={stage === 1 ? "#DC2626" : undefined}
                      tintColor={stage === 1 ? "#DC2626" : undefined}
                    />
                  </motion.g>
                  {/* Bottom Telomere Detaching */}
                  <motion.g
                    animate={{
                      y: stage === 1 ? 26 : 0,
                      x: stage === 1 ? 24 : 0,
                      rotate: stage === 1 ? 18 : 0,
                    }}
                  >
                    <RealisticChromosomeSegment
                      chrId="20"
                      x={262}
                      y={60}
                      width={36}
                      totalHeight={216}
                      startFrac={0.88}
                      endFrac={1}
                      uid="r20-t2"
                      accentStroke={stage === 1 ? "#DC2626" : undefined}
                      tintColor={stage === 1 ? "#DC2626" : undefined}
                    />
                  </motion.g>
                  {stage === 1 && (
                    <>
                      <BreakPointFlash x={280} y={60 + 216 * 0.12} />
                      <BreakPointFlash x={280} y={60 + 216 * 0.88} />
                    </>
                  )}
                </motion.g>

                {/* Formed Circular Ring Chromosome r(20) on Stage 2 */}
                <motion.g
                  animate={{
                    opacity: stage === 2 ? 1 : 0,
                    scale: stage === 2 ? 1 : 0.65,
                    rotate: stage === 2 ? 0 : -45,
                  }}
                  transition={{ type: "spring", stiffness: 60, damping: 14 }}
                  style={{ transformOrigin: "280px 174px" }}
                >
                  <circle cx="280" cy="174" r="78" fill="none" stroke="#CBD5E1" strokeWidth="26" />
                  <circle
                    cx="280"
                    cy="174"
                    r="78"
                    fill="none"
                    stroke="#334155"
                    strokeWidth="26"
                    strokeDasharray="24 18 14 26 32 20"
                  />
                  <circle
                    cx="280"
                    cy="174"
                    r="78"
                    fill="none"
                    stroke="#C2410C"
                    strokeWidth="20"
                    strokeDasharray="16 480"
                    strokeDashoffset="-110"
                  />
                  <circle cx="280" cy="174" r="91" fill="none" stroke="#334155" strokeWidth="1.5" />
                  <circle cx="280" cy="174" r="65" fill="none" stroke="#334155" strokeWidth="1.5" />
                  {/* Fusion seam glow at top */}
                  <circle cx="280" cy="96" r="7" fill="#DC2626" />
                  <text x="280" y="170" textAnchor="middle" className="font-serif text-xl font-semibold fill-[#111827]">
                    r(20)
                  </text>
                  <text x="280" y="188" textAnchor="middle" className="font-mono text-[10px] fill-[#DC2626]">
                    Замкнутое кольцо
                  </text>
                </motion.g>
              </svg>
            )}

            {/* 8. KLINEFELTER SYNDROME 47,XXY */}
            {selected.id === "klinefelter" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальный мужской набор половых хромосом (46,XY)"
                    : stage === 1
                    ? "Добавление дополнительной X-хромосомы"
                    : "Синдром Клайнфельтера (47,XXY) · Тельце Барра"}
                </text>

                {/* Primary X */}
                <motion.g
                  animate={{ x: stage === 2 ? -88 : -44 }}
                  transition={{ type: "spring", stiffness: 65, damping: 15 }}
                >
                  <RealisticChromosomeSegment chrId="X" x={262} y={56} width={36} totalHeight={220} uid="kl-x1" />
                  <text x="280" y="296" textAnchor="middle" className="font-mono text-xs font-bold fill-[#0F4C81]">
                    X (активная)
                  </text>
                </motion.g>

                {/* Extra X with Barr-body golden inactivation halo */}
                <motion.g
                  animate={{
                    opacity: stage === 0 ? 0 : stage === 1 ? 0.7 : 1,
                    x: stage === 2 ? 0 : stage === 1 ? 10 : -150,
                  }}
                  transition={{ type: "spring", stiffness: 60, damping: 14 }}
                >
                  {stage === 2 && (
                    <rect
                      x={252}
                      y={48}
                      width={56}
                      height={236}
                      rx={26}
                      fill="#FEF3C7"
                      fillOpacity={0.55}
                      stroke="#D97706"
                      strokeDasharray="4 4"
                    />
                  )}
                  <RealisticChromosomeSegment
                    chrId="X"
                    x={262}
                    y={56}
                    width={36}
                    totalHeight={220}
                    uid="kl-x2"
                    accentStroke="#D97706"
                  />
                  <text x="280" y="296" textAnchor="middle" className="font-mono text-xs font-bold fill-[#B45309]">
                    +X (Тельце Барра)
                  </text>
                </motion.g>

                {/* Y chromosome */}
                <motion.g
                  animate={{ x: stage === 2 ? 96 : 52 }}
                  transition={{ type: "spring", stiffness: 65, damping: 15 }}
                >
                  <RealisticChromosomeSegment chrId="Y" x={264} y={156} width={32} totalHeight={120} uid="kl-y" />
                  <text x="280" y="296" textAnchor="middle" className="font-mono text-xs font-bold fill-[#334155]">
                    Y
                  </text>
                </motion.g>
              </svg>
            )}

            {/* 9. CHROMOTHRIPSIS (CATASTROPHIC SHATTERING & CHAOTIC NHEJ REASSEMBLY) */}
            {selected.id === "chromothripsis" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="26" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Интактная Хромосома 12 (до попадания в микроядро)"
                    : stage === 1
                    ? "Катастрофический взрыв в микроядре (7 осколков за 1 цикл)"
                    : "Хаотическая сшивка NHEJ (перепутанный порядок + потеря фрагментов)"}
                </text>

                {/* Micronucleus Shockwave Ring on Stage 1 */}
                <motion.circle
                  cx="280"
                  cy="170"
                  r="116"
                  fill="#FEF2F2"
                  fillOpacity={stage === 1 ? 0.55 : 0}
                  stroke="#DC2626"
                  strokeWidth={1.5}
                  strokeDasharray="6 5"
                  animate={{ opacity: stage === 1 ? 0.85 : 0, scale: stage === 1 ? 1.04 : 0.7 }}
                  style={{ transformOrigin: "280px 170px" }}
                />

                {/* 7 Real G-banded Shards of Chr 12 */}
                {[
                  { id: 0, s: 0, e: 0.15, x1: -92, y1: -10, r1: -34, x2: 0, y2: 118, r2: 180, lost: false },
                  { id: 1, s: 0.15, e: 0.3, x1: 88, y1: -18, r1: 42, x2: 0, y2: -10, r2: 0, lost: false },
                  { id: 2, s: 0.3, e: 0.44, x1: -118, y1: 16, r1: -55, x2: -145, y2: 18, r2: -45, lost: true },
                  { id: 3, s: 0.44, e: 0.58, x1: 114, y1: 10, r1: 28, x2: 0, y2: -8, r2: 180, lost: false },
                  { id: 4, s: 0.58, e: 0.72, x1: -76, y1: 42, r1: -24, x2: 0, y2: -6, r2: 0, lost: false },
                  { id: 5, s: 0.72, e: 0.86, x1: 96, y1: 38, r1: 52, x2: 150, y2: 34, r2: 65, lost: true },
                  { id: 6, s: 0.86, e: 1.0, x1: 10, y1: 44, r1: -18, x2: 0, y2: -34, r2: 180, lost: false },
                ].map((sh) => {
                  const midY = 66 + ((sh.s + sh.e) / 2) * 204;
                  return (
                    <motion.g
                      key={sh.id}
                      animate={{
                        x: stage === 0 ? 0 : stage === 1 ? sh.x1 : sh.x2,
                        y: stage === 0 ? 0 : stage === 1 ? sh.y1 : sh.y2,
                        rotate: stage === 0 ? 0 : stage === 1 ? sh.r1 : sh.r2,
                        opacity: stage === 2 && sh.lost ? 0.32 : 1,
                      }}
                      transition={{ type: "spring", stiffness: 52, damping: 13 }}
                      style={{ transformOrigin: `280px ${midY}px` }}
                    >
                      <RealisticChromosomeSegment
                        chrId="12"
                        x={262}
                        y={66}
                        width={36}
                        totalHeight={204}
                        startFrac={sh.s}
                        endFrac={sh.e}
                        uid={`cth-${sh.id}`}
                        accentStroke={stage >= 1 ? (sh.lost ? "#94A3B8" : "#DC2626") : undefined}
                        tintColor={stage >= 1 && !sh.lost ? "#DC2626" : undefined}
                      />
                    </motion.g>
                  );
                })}

                {stage === 2 && (
                  <text x="280" y="305" textAnchor="middle" className="font-mono text-[10.5px] font-bold fill-[#B91C1C]">
                    Мозаика из 5 перемешанных фрагментов · 2 осколка утрачены
                  </text>
                )}
              </svg>
            )}

            {/* 10. ISOCHROMOSOME i(12p) — PALLISTER-KILLIAN SYNDROME */}
            {selected.id === "iso12p" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="26" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальная Хромосома 12 (короткое плечо p и длинное q)"
                    : stage === 1
                    ? "Поперечный разрыв прямо через центромеру"
                    : "Изохромосома i(12p): зеркальное удвоение плеча 12p"}
                </text>

                {/* Long q-arm detaching & drifting away */}
                <motion.g
                  animate={{
                    x: stage === 2 ? 128 : stage === 1 ? 24 : 0,
                    y: stage === 2 ? 22 : stage === 1 ? 10 : 0,
                    rotate: stage === 2 ? 24 : stage === 1 ? 6 : 0,
                    opacity: stage === 2 ? 0.25 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                  style={{ transformOrigin: "280px 180px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="12"
                    x={262}
                    y={56}
                    width={36}
                    totalHeight={220}
                    startFrac={0.28}
                    endFrac={1}
                    uid="iso12-q"
                  />
                  <text x="280" y="294" textAnchor="middle" className="font-mono text-[10px] fill-[#64748B]">
                    {stage === 2 ? "12q утрачено" : "Длинное плечо 12q"}
                  </text>
                </motion.g>

                {/* Top 12p arm (stays) */}
                <motion.g
                  animate={{ y: stage === 2 ? 48 : 0 }}
                  transition={{ type: "spring", stiffness: 60, damping: 15 }}
                >
                  <RealisticChromosomeSegment
                    chrId="12"
                    x={262}
                    y={56}
                    width={36}
                    totalHeight={220}
                    startFrac={0}
                    endFrac={0.28}
                    uid="iso12-p1"
                    accentStroke={stage >= 1 ? "#0F4C81" : undefined}
                    tintColor={stage === 2 ? "#0F4C81" : undefined}
                  />
                </motion.g>

                {/* Mirrored Duplicate 12p arm emerging underneath centromere! */}
                <motion.g
                  animate={{
                    opacity: stage === 2 ? 1 : 0,
                    y: stage === 2 ? 110 : 48,
                    rotate: 180,
                  }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                  style={{ transformOrigin: "280px 87px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="12"
                    x={262}
                    y={56}
                    width={36}
                    totalHeight={220}
                    startFrac={0}
                    endFrac={0.28}
                    uid="iso12-p2"
                    accentStroke="#DC2626"
                    tintColor="#DC2626"
                  />
                </motion.g>

                {stage === 1 && <BreakPointFlash x={280} y={56 + 220 * 0.28} width={58} />}

                {stage === 2 && (
                  <g>
                    <circle cx="280" cy="166" r="5" fill="#C2410C" />
                    <text x="210" y="136" textAnchor="end" className="font-mono text-[10px] font-bold fill-[#0F4C81]">
                      12p →
                    </text>
                    <text x="210" y="200" textAnchor="end" className="font-mono text-[10px] font-bold fill-[#DC2626]">
                      Зеркальное 12p →
                    </text>
                  </g>
                )}
              </svg>
            )}

            {/* 11. CAT EYE SYNDROME inv dup(22) — SUPERNUMERARY MARKER CHROMOSOME */}
            {selected.id === "cateye" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальная пара хромосом 22"
                    : stage === 1
                    ? "Формирование инвертированной дупликации 22pter→q11.2"
                    : "Синдром «кошачьего глаза»: 2 норм. Хр. 22 + маркер inv dup(22)"}
                </text>

                {[0, 1].map((idx) => (
                  <motion.g
                    key={idx}
                    animate={{ x: stage === 2 ? (idx === 0 ? -90 : -18) : idx === 0 ? -42 : 42 }}
                    transition={{ type: "spring", stiffness: 65, damping: 15 }}
                  >
                    <RealisticChromosomeSegment chrId="22" x={262} y={76} width={36} totalHeight={184} uid={`ce-${idx}`} />
                    <text x="280" y="282" textAnchor="middle" className="font-mono text-[11px] fill-[#475569]">
                      Хр. 22 #{idx + 1}
                    </text>
                  </motion.g>
                ))}

                {/* Small Dicentric Bisatellited Supernumerary Marker Chromosome (sSMC) */}
                <motion.g
                  animate={{
                    opacity: stage === 0 ? 0 : stage === 1 ? 0.7 : 1,
                    x: stage === 2 ? 96 : 155,
                    scale: stage === 2 ? 1 : 0.75,
                  }}
                  transition={{ type: "spring", stiffness: 60, damping: 14 }}
                  style={{ transformOrigin: "280px 168px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="22"
                    x={262}
                    y={104}
                    width={36}
                    totalHeight={160}
                    startFrac={0}
                    endFrac={0.42}
                    uid="ce-m1"
                    accentStroke="#7C3AED"
                    tintColor="#7C3AED"
                  />
                  <g transform="translate(0, 68) rotate(180 280 137)">
                    <RealisticChromosomeSegment
                      chrId="22"
                      x={262}
                      y={104}
                      width={36}
                      totalHeight={160}
                      startFrac={0}
                      endFrac={0.42}
                      uid="ce-m2"
                      accentStroke="#DC2626"
                      tintColor="#DC2626"
                    />
                  </g>
                  <text x="280" y="264" textAnchor="middle" className="font-mono text-[10px] font-bold fill-[#7C3AED]">
                    + Маркер inv dup(22)
                  </text>
                  <text x="280" y="280" textAnchor="middle" className="font-mono text-[9.5px] fill-[#DC2626]">
                    (4 копии зоны CECR)
                  </text>
                </motion.g>
              </svg>
            )}

            {/* 12. GENOMIC IMPRINTING 15q11-q13 (PRADER-WILLI vs ANGELMAN) */}
            {selected.id === "imprinting15" && (
              <div className="w-full flex flex-col items-center">
                <div className="mb-3 inline-flex rounded-xl border border-[#CBD5E1] bg-white p-1 shadow-2xs">
                  <button
                    onClick={() => setImprintParent("paternal")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                      imprintParent === "paternal"
                        ? "bg-[#0F4C81] text-white"
                        : "text-[#475569] hover:text-[#111827]"
                    }`}
                  >
                    Делеция на отцовской 15 → Прадер–Вилли
                  </button>
                  <button
                    onClick={() => setImprintParent("maternal")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                      imprintParent === "maternal"
                        ? "bg-[#BE123C] text-white"
                        : "text-[#475569] hover:text-[#111827]"
                    }`}
                  >
                    Делеция на материнской 15 → Ангельман
                  </button>
                </div>

                <svg viewBox="0 0 560 318" className="h-auto w-full max-w-[540px] overflow-visible">
                  {/* Paternal Chr 15 */}
                  <text x="166" y="18" textAnchor="middle" className="font-mono text-xs font-bold fill-[#0F4C81]">
                    Отцовская Хр. 15
                  </text>
                  <text x="166" y="33" textAnchor="middle" className="font-mono text-[10px] fill-[#475569]">
                    (активны гены PWS)
                  </text>
                  <RealisticChromosomeSegment
                    chrId="15"
                    x={148}
                    y={48}
                    width={36}
                    totalHeight={220}
                    startFrac={0}
                    endFrac={imprintParent === "paternal" && stage >= 1 ? 0.24 : 1}
                    uid="imp-pat-top"
                    accentStroke="#0F4C81"
                  />
                  {imprintParent === "paternal" && stage >= 1 && (
                    <>
                      <motion.g animate={{ y: stage === 2 ? -24 : 0 }}>
                        <RealisticChromosomeSegment
                          chrId="15"
                          x={148}
                          y={48}
                          width={36}
                          totalHeight={220}
                          startFrac={0.35}
                          endFrac={1}
                          uid="imp-pat-bot"
                          accentStroke="#0F4C81"
                        />
                      </motion.g>
                      <motion.g
                        animate={{
                          x: stage === 2 ? -76 : -14,
                          rotate: stage === 2 ? -18 : 0,
                          opacity: stage === 2 ? 0.75 : 1,
                        }}
                        style={{ transformOrigin: "166px 112px" }}
                      >
                        <RealisticChromosomeSegment
                          chrId="15"
                          x={148}
                          y={48}
                          width={36}
                          totalHeight={220}
                          startFrac={0.24}
                          endFrac={0.35}
                          uid="imp-pat-del"
                          accentStroke="#DC2626"
                          tintColor="#DC2626"
                        />
                      </motion.g>
                    </>
                  )}

                  {/* Maternal Chr 15 */}
                  <text x="394" y="18" textAnchor="middle" className="font-mono text-xs font-bold fill-[#BE123C]">
                    Материнская Хр. 15
                  </text>
                  <text x="394" y="33" textAnchor="middle" className="font-mono text-[10px] fill-[#475569]">
                    (активен ген UBE3A)
                  </text>
                  <RealisticChromosomeSegment
                    chrId="15"
                    x={376}
                    y={48}
                    width={36}
                    totalHeight={220}
                    startFrac={0}
                    endFrac={imprintParent === "maternal" && stage >= 1 ? 0.24 : 1}
                    uid="imp-mat-top"
                    accentStroke="#BE123C"
                  />
                  {imprintParent === "maternal" && stage >= 1 && (
                    <>
                      <motion.g animate={{ y: stage === 2 ? -24 : 0 }}>
                        <RealisticChromosomeSegment
                          chrId="15"
                          x={376}
                          y={48}
                          width={36}
                          totalHeight={220}
                          startFrac={0.35}
                          endFrac={1}
                          uid="imp-mat-bot"
                          accentStroke="#BE123C"
                        />
                      </motion.g>
                      <motion.g
                        animate={{
                          x: stage === 2 ? 76 : 14,
                          rotate: stage === 2 ? 18 : 0,
                          opacity: stage === 2 ? 0.75 : 1,
                        }}
                        style={{ transformOrigin: "394px 112px" }}
                      >
                        <RealisticChromosomeSegment
                          chrId="15"
                          x={376}
                          y={48}
                          width={36}
                          totalHeight={220}
                          startFrac={0.24}
                          endFrac={0.35}
                          uid="imp-mat-del"
                          accentStroke="#DC2626"
                          tintColor="#DC2626"
                        />
                      </motion.g>
                    </>
                  )}

                  {/* Outcome Banner */}
                  <rect
                    x="130"
                    y="280"
                    width="300"
                    height="26"
                    rx="8"
                    fill={imprintParent === "paternal" ? "#0F4C81" : "#BE123C"}
                  />
                  <text x="280" y="297" textAnchor="middle" className="font-mono text-[11px] font-bold fill-white">
                    {imprintParent === "paternal"
                      ? "Результат: Синдром Прадера–Вилли"
                      : "Результат: Синдром Ангельмана"}
                  </text>
                </svg>
              </div>
            )}

            {/* 13. WILLIAMS-BEUREN SYNDROME del(7q11.23) WITH FISH ELN PROBE */}
            {selected.id === "williams" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  Хромосома 7 · Субмикроскопическая делеция 7q11.23 (FISH-зонд ELN)
                </text>

                {/* Normal Chr 7 with glowing emerald ELN FISH signal */}
                <RealisticChromosomeSegment chrId="7" x={148} y={56} width={36} totalHeight={222} uid="wil-ref" />
                <circle cx="166" cy={56 + 222 * 0.46} r="7" fill="#10B981" fillOpacity="0.3" />
                <circle cx="166" cy={56 + 222 * 0.46} r="3.5" fill="#059669" />
                <text x="166" y="298" textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#047857]">
                  Норма (ELN сигнал +)
                </text>

                {/* Affected Chr 7 losing tiny 1.6 Mb ELN probe */}
                <RealisticChromosomeSegment
                  chrId="7"
                  x={344}
                  y={56}
                  width={36}
                  totalHeight={222}
                  startFrac={0}
                  endFrac={0.44}
                  uid="wil-top"
                />
                <motion.g animate={{ y: stage === 2 ? -14 : 0 }}>
                  <RealisticChromosomeSegment
                    chrId="7"
                    x={344}
                    y={56}
                    width={36}
                    totalHeight={222}
                    startFrac={0.5}
                    endFrac={1}
                    uid="wil-bot"
                  />
                </motion.g>
                <motion.g
                  animate={{
                    x: stage === 2 ? 84 : stage === 1 ? 16 : 0,
                    opacity: stage === 2 ? 0.65 : 1,
                    rotate: stage === 2 ? 15 : 0,
                  }}
                  style={{ transformOrigin: "362px 160px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="7"
                    x={344}
                    y={56}
                    width={36}
                    totalHeight={222}
                    startFrac={0.44}
                    endFrac={0.5}
                    uid="wil-del"
                    accentStroke="#DC2626"
                    tintColor="#DC2626"
                  />
                  <circle cx="362" cy={56 + 222 * 0.47} r="3.5" fill="#10B981" />
                </motion.g>
                {stage === 1 && <BreakPointFlash x={362} y={56 + 222 * 0.47} />}
                <text x="362" y="298" textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#DC2626]">
                  {stage === 2 ? "FISH ELN сигнал утрачен (−)" : "Локус эластина ELN"}
                </text>
              </svg>
            )}

            {/* 14. SRY TRANSLOCATION t(X;Y) — 46,XX MALE */}
            {selected.id === "sry_translocation" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Отцовский мейоз: сближение половых хромосом X и Y"
                    : stage === 1
                    ? "Ошибочный кроссинговер захватывает ген SRY (Yp11.3)"
                    : "Ген SRY перенесён на X-хромосому → кариотип 46,XX (мужской)"}
                </text>

                {/* X Chromosome */}
                <RealisticChromosomeSegment
                  chrId="X"
                  x={152}
                  y={56}
                  width={36}
                  totalHeight={222}
                  startFrac={stage === 2 ? 0.08 : 0}
                  endFrac={1}
                  uid="sry-x"
                />
                <text x="170" y="298" textAnchor="middle" className="font-mono text-xs font-bold fill-[#0F4C81]">
                  {stage === 2 ? "X (SRY+)" : "Хромосома X"}
                </text>

                {/* Y Chromosome (aligned at top telomere for PAR1 pairing!) */}
                <RealisticChromosomeSegment
                  chrId="Y"
                  x={372}
                  y={56}
                  width={34}
                  totalHeight={124}
                  startFrac={0.18}
                  endFrac={1}
                  uid="sry-y"
                />
                <text x="389" y="200" textAnchor="middle" className="font-mono text-xs font-bold fill-[#334155]">
                  {stage === 2 ? "Y (без SRY)" : "Хромосома Y"}
                </text>

                {/* SRY Tip jumping from Yp11.3 onto Xp22.3! */}
                <motion.g
                  animate={{
                    x: stage === 2 ? -219 : stage === 1 ? -96 : 0,
                    y: stage === 1 ? -14 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 58, damping: 14 }}
                >
                  <RealisticChromosomeSegment
                    chrId="Y"
                    x={372}
                    y={56}
                    width={34}
                    totalHeight={124}
                    startFrac={0}
                    endFrac={0.18}
                    uid="sry-tip"
                    accentStroke="#DC2626"
                    tintColor="#DC2626"
                  />
                  <rect x="412" y="54" width="46" height="18" rx="6" fill="#DC2626" />
                  <text x="435" y="66" textAnchor="middle" className="font-mono text-[10px] font-bold fill-white">
                    SRY
                  </text>
                </motion.g>

                {stage === 1 && <BreakPointFlash x={389} y={78} />}
                <path
                  d="M 366 68 Q 280 28 194 68"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="1.3"
                  strokeDasharray="4 4"
                  opacity={stage >= 1 ? 0.7 : 0.2}
                />
              </svg>
            )}

            {/* 15. TURNER SYNDROME 45,X (MONOSOMY X) */}
            {selected.id === "turner" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальная пара половых хромосом (46,XX)"
                    : stage === 1
                    ? "Отставание второй X-хромосомы в анафазе деления"
                    : "Моносомия 45,X — единственная жизнеспособная полная моносомия"}
                </text>

                {/* Retained X */}
                <motion.g
                  animate={{ x: stage === 2 ? 0 : -52 }}
                  transition={{ type: "spring", stiffness: 65, damping: 15 }}
                >
                  <RealisticChromosomeSegment chrId="X" x={262} y={56} width={36} totalHeight={220} uid="tur-x1" />
                  <text x="280" y="296" textAnchor="middle" className="font-mono text-xs font-bold fill-[#0F4C81]">
                    Единственная X
                  </text>
                </motion.g>

                {/* Lost 2nd X drifting away & fading */}
                <motion.g
                  animate={{
                    x: stage === 2 ? 150 : stage === 1 ? 82 : 52,
                    y: stage === 2 ? 30 : 0,
                    rotate: stage === 2 ? 22 : stage === 1 ? 8 : 0,
                    opacity: stage === 2 ? 0.16 : stage === 1 ? 0.65 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 52, damping: 14 }}
                  style={{ transformOrigin: "280px 166px" }}
                >
                  <RealisticChromosomeSegment
                    chrId="X"
                    x={262}
                    y={56}
                    width={36}
                    totalHeight={220}
                    uid="tur-x2"
                    accentStroke={stage >= 1 ? "#DC2626" : undefined}
                  />
                  <text x="280" y="296" textAnchor="middle" className="font-mono text-[11px] fill-[#DC2626]">
                    {stage >= 1 ? "Утрачена" : "Вторая X"}
                  </text>
                </motion.g>
              </svg>
            )}

            {/* 16. TANDEM DUPLICATION dup(17p12) — CHARCOT-MARIE-TOOTH 1A */}
            {selected.id === "dup17p" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="26" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальная Хромосома 17 (1 копия гена PMP22 на 17p12)"
                    : stage === 1
                    ? "Неравный кроссинговер → копирование блока 17p12 (~1.4 Мб)"
                    : "Тандемная дупликация dup(17)(p12): 2 копии PMP22 подряд"}
                </text>

                <g opacity="0.6">
                  <RealisticChromosomeSegment chrId="17" x={148} y={64} width={36} totalHeight={208} uid="d17-ref" />
                  <text x="166" y="296" textAnchor="middle" className="font-mono text-[11px] fill-[#64748B]">
                    Норма
                  </text>
                </g>

                {/* Upper p-tip shifts up as duplicate inserts in tandem */}
                <motion.g animate={{ y: stage === 2 ? -24 : 0 }} transition={{ type: "spring", stiffness: 60, damping: 15 }}>
                  <RealisticChromosomeSegment
                    chrId="17"
                    x={344}
                    y={64}
                    width={36}
                    totalHeight={208}
                    startFrac={0}
                    endFrac={0.14}
                    uid="d17-top"
                  />
                </motion.g>
                {/* Original PMP22 block */}
                <RealisticChromosomeSegment
                  chrId="17"
                  x={344}
                  y={64}
                  width={36}
                  totalHeight={208}
                  startFrac={0.14}
                  endFrac={0.26}
                  uid="d17-orig"
                  accentStroke="#0F4C81"
                  tintColor="#0F4C81"
                />
                {/* Duplicated Tandem PMP22 block sliding right above original! */}
                <motion.g
                  animate={{
                    opacity: stage === 0 ? 0 : 1,
                    x: stage === 2 ? 0 : 56,
                    y: stage === 2 ? -24 : -10,
                  }}
                  transition={{ type: "spring", stiffness: 58, damping: 14 }}
                >
                  <RealisticChromosomeSegment
                    chrId="17"
                    x={344}
                    y={64}
                    width={36}
                    totalHeight={208}
                    startFrac={0.14}
                    endFrac={0.26}
                    uid="d17-dup"
                    accentStroke="#DC2626"
                    tintColor="#DC2626"
                  />
                </motion.g>
                {/* Remaining body of Chr 17 */}
                <RealisticChromosomeSegment
                  chrId="17"
                  x={344}
                  y={64}
                  width={36}
                  totalHeight={208}
                  startFrac={0.26}
                  endFrac={1}
                  uid="d17-bot"
                />
                {stage === 2 && (
                  <g className="font-mono text-[10px] font-bold">
                    <text x="392" y="84" fill="#DC2626">← Дубликат PMP22</text>
                    <text x="392" y="108" fill="#0F4C81">← Исходный PMP22</text>
                  </g>
                )}
                <text x="362" y="296" textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#DC2626]">
                  {stage === 2 ? "Удлинённое плечо 17p (150%)" : "Хромосома 17"}
                </text>
              </svg>
            )}

            {/* 17. UNIPARENTAL DISOMY upd(15)mat — TRISOMIC RESCUE */}
            {selected.id === "upd15" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="26" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Трисомия 15 в зиготе (2 материнские + 1 отцовская)"
                    : stage === 1
                    ? "«Спасение трисомии»: клетка выбрасывает отцовскую Хр. 15"
                    : "upd(15)mat: ровно 46 целых хромосом, но обе 15-е — от матери"}
                </text>

                {/* Maternal Copy 1 */}
                <motion.g animate={{ x: stage === 2 ? -48 : -84 }}>
                  <RealisticChromosomeSegment chrId="15" x={262} y={64} width={36} totalHeight={204} uid="upd-m1" accentStroke="#BE123C" />
                  <text x="280" y="288" textAnchor="middle" className="font-mono text-[10.5px] font-bold fill-[#BE123C]">
                    Мама #1
                  </text>
                </motion.g>

                {/* Maternal Copy 2 */}
                <motion.g animate={{ x: stage === 2 ? 48 : 0 }}>
                  <RealisticChromosomeSegment chrId="15" x={262} y={64} width={36} totalHeight={204} uid="upd-m2" accentStroke="#BE123C" />
                  <text x="280" y="288" textAnchor="middle" className="font-mono text-[10.5px] font-bold fill-[#BE123C]">
                    Мама #2
                  </text>
                </motion.g>

                {/* Paternal Copy ejected during trisomic rescue! */}
                <motion.g
                  animate={{
                    x: stage === 2 ? 175 : stage === 1 ? 120 : 84,
                    y: stage === 2 ? -24 : 0,
                    rotate: stage >= 1 ? 22 : 0,
                    opacity: stage === 2 ? 0.16 : stage === 1 ? 0.65 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 52, damping: 14 }}
                  style={{ transformOrigin: "280px 166px" }}
                >
                  <RealisticChromosomeSegment chrId="15" x={262} y={64} width={36} totalHeight={204} uid="upd-pat" accentStroke="#0F4C81" />
                  <text x="280" y="288" textAnchor="middle" className="font-mono text-[10.5px] font-bold fill-[#0F4C81]">
                    {stage >= 1 ? "Папа (выброшена)" : "Папа"}
                  </text>
                </motion.g>
              </svg>
            )}

            {/* 18. CHROMOPLEXY — 3-WAY CLOSED CYCLIC CHAIN (Chr 1, 7, 21) */}
            {selected.id === "chromoplexy" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="24" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Три интактные хромосомы (1, 7 и 21) в ядре"
                    : stage === 1
                    ? "Одновременный разрыв 3 хромосом в транскрипционной фабрике"
                    : "Хромоплексия: замкнутый цикл обмена 1 → 7 → 21 → 1"}
                </text>

                {/* Fixed Upper Bodies */}
                <RealisticChromosomeSegment chrId="1" x={92} y={56} width={34} totalHeight={210} startFrac={0} endFrac={0.72} uid="cpx1-t" />
                <RealisticChromosomeSegment chrId="7" x={263} y={68} width={34} totalHeight={198} startFrac={0} endFrac={0.7} uid="cpx7-t" />
                <RealisticChromosomeSegment chrId="21" x={434} y={98} width={34} totalHeight={168} startFrac={0} endFrac={0.64} uid="cpx21-t" />

                <text x="109" y="48" textAnchor="middle" className="font-mono text-xs font-bold fill-[#0F4C81]">Хр. 1</text>
                <text x="280" y="60" textAnchor="middle" className="font-mono text-xs font-bold fill-[#D97706]">Хр. 7</text>
                <text x="451" y="90" textAnchor="middle" className="font-mono text-xs font-bold fill-[#DC2626]">Хр. 21</text>

                {/* Tip 1 -> moves to Chr 7 */}
                <motion.g
                  animate={{ x: stage === 2 ? 171 : stage === 1 ? 12 : 0, y: stage === 2 ? -2 : stage === 1 ? 10 : 0 }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                >
                  <RealisticChromosomeSegment chrId="1" x={92} y={56} width={34} totalHeight={210} startFrac={0.72} endFrac={1} uid="cpx1-b" accentStroke="#0F4C81" tintColor="#0F4C81" />
                </motion.g>

                {/* Tip 7 -> moves to Chr 21 */}
                <motion.g
                  animate={{ x: stage === 2 ? 171 : stage === 1 ? 12 : 0, y: stage === 2 ? -2 : stage === 1 ? 10 : 0 }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                >
                  <RealisticChromosomeSegment chrId="7" x={263} y={68} width={34} totalHeight={198} startFrac={0.7} endFrac={1} uid="cpx7-b" accentStroke="#D97706" tintColor="#D97706" />
                </motion.g>

                {/* Tip 21 -> wraps all the way back to Chr 1! */}
                <motion.g
                  animate={{ x: stage === 2 ? -342 : stage === 1 ? -14 : 0, y: stage === 2 ? 2 : stage === 1 ? 12 : 0 }}
                  transition={{ type: "spring", stiffness: 52, damping: 14 }}
                >
                  <RealisticChromosomeSegment chrId="21" x={434} y={98} width={34} totalHeight={168} startFrac={0.64} endFrac={1} uid="cpx21-b" accentStroke="#DC2626" tintColor="#DC2626" />
                </motion.g>

                {stage === 1 && (
                  <>
                    <BreakPointFlash x={109} y={56 + 210 * 0.72} />
                    <BreakPointFlash x={280} y={68 + 198 * 0.7} />
                    <BreakPointFlash x={451} y={98 + 168 * 0.64} />
                  </>
                )}

                <path d="M 134 240 Q 195 290 256 240" fill="none" stroke="#0F4C81" strokeWidth="1.2" strokeDasharray="4 3" opacity={stage >= 1 ? 0.7 : 0.2} />
                <path d="M 305 240 Q 366 290 426 240" fill="none" stroke="#D97706" strokeWidth="1.2" strokeDasharray="4 3" opacity={stage >= 1 ? 0.7 : 0.2} />
                <path d="M 434 260 Q 280 326 126 260" fill="none" stroke="#DC2626" strokeWidth="1.2" strokeDasharray="4 3" opacity={stage >= 1 ? 0.7 : 0.2} />
              </svg>
            )}

            {/* 19. INTERCHROMOSOMAL INSERTION ins(5;2) */}
            {selected.id === "ins5_2" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="26" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Хромосомы 2 и 5 (до односторонней вставки)"
                    : stage === 1
                    ? "3 точки разрыва: вырезание блока из Хр. 2 и раскрытие Хр. 5"
                    : "Инсерция ins(5;2): фрагмент встроен внутрь Хромосомы 5"}
                </text>

                <text x="158" y="48" textAnchor="middle" className="font-mono text-xs font-bold fill-[#334155]">Хромосома 2</text>
                <text x="402" y="48" textAnchor="middle" className="font-mono text-xs font-bold fill-[#0F4C81]">Хромосома 5</text>

                {/* Chr 2 top & bottom (gap closes when segment leaves) */}
                <RealisticChromosomeSegment chrId="2" x={140} y={60} width={36} totalHeight={220} startFrac={0} endFrac={0.44} uid="ins2-t" />
                <motion.g animate={{ y: stage === 2 ? -35 : 0 }} transition={{ type: "spring", stiffness: 60, damping: 15 }}>
                  <RealisticChromosomeSegment chrId="2" x={140} y={60} width={36} totalHeight={220} startFrac={0.6} endFrac={1} uid="ins2-b" />
                </motion.g>

                {/* Chr 5 top & bottom (opens gap to receive inserted fragment!) */}
                <RealisticChromosomeSegment chrId="5" x={384} y={60} width={36} totalHeight={196} startFrac={0} endFrac={0.5} uid="ins5-t" />
                <motion.g animate={{ y: stage === 2 ? 35 : stage === 1 ? 14 : 0 }} transition={{ type: "spring", stiffness: 60, damping: 15 }}>
                  <RealisticChromosomeSegment chrId="5" x={384} y={60} width={36} totalHeight={196} startFrac={0.5} endFrac={1} uid="ins5-b" />
                </motion.g>

                {/* Inserted Segment jumping from Chr 2 interior into Chr 5 interior */}
                <motion.g
                  animate={{
                    x: stage === 2 ? 244 : stage === 1 ? 110 : 0,
                    y: stage === 2 ? 1 : stage === 1 ? -14 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                >
                  <RealisticChromosomeSegment chrId="2" x={140} y={60} width={36} totalHeight={220} startFrac={0.44} endFrac={0.6} uid="ins-seg" accentStroke="#DC2626" tintColor="#DC2626" />
                </motion.g>

                {stage === 1 && (
                  <>
                    <BreakPointFlash x={158} y={60 + 220 * 0.44} />
                    <BreakPointFlash x={158} y={60 + 220 * 0.6} />
                    <BreakPointFlash x={402} y={60 + 196 * 0.5} />
                  </>
                )}
              </svg>
            )}

            {/* 20. ACUTE PROMYELOCYTIC LEUKEMIA t(15;17) PML-RARA */}
            {selected.id === "pml_rara" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="152" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  Хромосома 15 {stage === 2 ? "(PML-RARA)" : ""}
                </text>
                <text x="408" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  Хромосома 17 {stage === 2 ? "→ der(17)" : ""}
                </text>

                <RealisticChromosomeSegment chrId="15" x={134} y={48} width={36} totalHeight={216} startFrac={0} endFrac={0.72} uid="apl15-t" />
                <RealisticChromosomeSegment chrId="17" x={390} y={76} width={36} totalHeight={188} startFrac={0} endFrac={0.66} uid="apl17-t" />

                {stage === 1 && (
                  <>
                    <BreakPointFlash x={152} y={48 + 216 * 0.72} />
                    <BreakPointFlash x={408} y={76 + 188 * 0.66} />
                  </>
                )}

                {/* 15q24-qter -> jumps to Chr 17 */}
                <motion.g
                  animate={{ x: stage === 2 ? 256 : stage === 1 ? 14 : 0, y: stage === 2 ? -3 : stage === 1 ? 10 : 0 }}
                  transition={{ type: "spring", stiffness: 58, damping: 14 }}
                >
                  <RealisticChromosomeSegment chrId="15" x={134} y={48} width={36} totalHeight={216} startFrac={0.72} endFrac={1} uid="apl15-b" accentStroke="#0F4C81" tintColor="#0F4C81" />
                </motion.g>

                {/* 17q21-qter (RARA) -> jumps to Chr 15 to form PML-RARA! */}
                <motion.g
                  animate={{ x: stage === 2 ? -256 : stage === 1 ? -14 : 0, y: stage === 2 ? 3 : stage === 1 ? 10 : 0 }}
                  transition={{ type: "spring", stiffness: 58, damping: 14 }}
                >
                  <RealisticChromosomeSegment chrId="17" x={390} y={76} width={36} totalHeight={188} startFrac={0.66} endFrac={1} uid="apl17-b" accentStroke="#DC2626" tintColor="#DC2626" />
                  <text x="408" y="282" textAnchor="middle" className="font-mono text-[10px] font-bold fill-[#B91C1C]">
                    RARA (17q21)
                  </text>
                </motion.g>

                {stage === 2 && (
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <rect x="64" y="290" width="176" height="28" rx="9" fill="#059669" />
                    <text x="152" y="308" textAnchor="middle" className="font-mono text-[10.5px] font-bold fill-white">
                      PML-RARA (мишень ATRA)
                    </text>
                  </motion.g>
                )}
              </svg>
            )}

            {/* 21. TRISOMY 18 — EDWARDS SYNDROME */}
            {selected.id === "trisomy18" && (
              <svg viewBox="0 0 560 330" className="h-auto w-full max-w-[540px] overflow-visible">
                <text x="280" y="28" textAnchor="middle" className="font-serif text-base font-semibold fill-[#111827]">
                  {stage === 0
                    ? "Нормальная диплоидная пара Хромосомы 18"
                    : stage === 1
                    ? "Нерасхождение 18-й хромосомы в мейозе"
                    : "Трисомия 18 (47,XX,+18) — синдром Эдвардса"}
                </text>

                {[0, 1].map((idx) => (
                  <motion.g
                    key={idx}
                    animate={{ x: stage === 2 ? (idx === 0 ? -74 : 0) : idx === 0 ? -42 : 42 }}
                    transition={{ type: "spring", stiffness: 65, damping: 15 }}
                  >
                    <RealisticChromosomeSegment chrId="18" x={262} y={74} width={36} totalHeight={196} uid={`t18-${idx}`} />
                    <text x="280" y="290" textAnchor="middle" className="font-mono text-[11px] fill-[#475569]">
                      Хр. 18 #{idx + 1}
                    </text>
                  </motion.g>
                ))}

                <motion.g
                  animate={{
                    opacity: stage === 0 ? 0 : stage === 1 ? 0.65 : 1,
                    x: stage === 2 ? 74 : stage === 1 ? 115 : 170,
                  }}
                  transition={{ type: "spring", stiffness: 60, damping: 14 }}
                >
                  <RealisticChromosomeSegment chrId="18" x={262} y={74} width={36} totalHeight={196} uid="t18-extra" accentStroke="#DC2626" tintColor="#DC2626" />
                  <text x="280" y="290" textAnchor="middle" className="font-mono text-[11px] font-bold fill-[#DC2626]">
                    + Лишняя 18
                  </text>
                </motion.g>
              </svg>
            )}
          </div>
        </div>

        {/* Pane 3 (4 cols): Editorial Clinical Dossier */}
        <div className="lg:col-span-4 rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-2xs flex flex-col gap-4">
          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#FEF2F2] px-2.5 py-1 font-mono text-xs font-semibold text-[#B91C1C]">
                  {selected.notation}
                </span>
                <span className="rounded-md bg-[#FAF9F6] border border-[#E2E8F0] px-2.5 py-1 text-[11px] text-[#475569]">
                  {selected.frequencyRu}
                </span>
              </div>
              <h2 className="mt-2.5 font-serif text-2xl font-medium text-[#111827]">
                {selected.title}
              </h2>
              <div className="mt-1 text-sm font-semibold text-[#0F4C81]">
                {selected.conditionRu}
              </div>
              <div className="mt-0.5 text-xs text-[#64748B]">{selected.typeRu}</div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FAF9F6] p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                Молекулярный механизм перестройки
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#334155]">
                {selected.mechanismRu}
              </p>
            </div>

            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                К чему приводит в организме
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#334155]">
                {selected.clinicalImpactRu}
              </p>
            </div>

            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81]">
                <Microscope className="h-3.5 w-3.5" />
                Как выявляют в лаборатории
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#1E3A5F]">
                {selected.diagnosticMethodRu}
              </p>
            </div>

            <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5]/60 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#047857]">
                <Sparkles className="h-3.5 w-3.5" />
                Диагностика и современная медицина
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#065F46]">
                {selected.modernTherapyRu}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-4">
            <span className="text-xs text-[#64748B]">Открыть на карте:</span>
            {selected.chromosomes.map((chrId) => (
              <button
                key={chrId}
                onClick={() => onSelectChromosome(chrId)}
                className="rounded-xl border border-[#CBD5E1] bg-[#FAF9F6] px-3 py-1.5 font-mono text-xs font-semibold text-[#0F4C81] transition-colors hover:border-[#0F4C81] hover:bg-[#EFF6FF]"
              >
                Хромосома {chrId} →
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
