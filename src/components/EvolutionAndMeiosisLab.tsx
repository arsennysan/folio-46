"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  GitMerge,
  Play,
  RotateCcw,
  Sparkles,
  Split,
} from "lucide-react";
import { getChromosomeMeta } from "@/data/chromosomes";
import { getBandColor, getCytoBands } from "@/data/cytobands";
import { exportSvgPoster } from "@/lib/export-poster";

interface EvolutionAndMeiosisLabProps {
  onBack: () => void;
  onSelectChromosome: (chrId: string) => void;
}

type LabTab = "evolution" | "meiosis";
type MeiosisScenario = "normal" | "nondisjunction" | "micronucleus";

function Chr2RealSegment({
  x,
  y,
  width,
  totalHeight,
  startFrac,
  endFrac,
  uid,
  stroke = "#334155",
}: {
  x: number;
  y: number;
  width: number;
  totalHeight: number;
  startFrac: number;
  endFrac: number;
  uid: string;
  stroke?: string;
}) {
  const meta = getChromosomeMeta("2")!;
  const bands = getCytoBands("2");
  const r = width / 2;
  const segY = y + startFrac * totalHeight;
  const segH = (endFrac - startFrac) * totalHeight;

  return (
    <g>
      <defs>
        <clipPath id={`ev-clip-${uid}`}>
          <rect x={x} y={segY} width={width} height={segH} rx={r} />
        </clipPath>
        <linearGradient id={`ev-sheen-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0F172A" stopOpacity="0.14" />
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#ev-clip-${uid})`}>
        <rect x={x} y={segY} width={width} height={segH} fill="#FFFFFF" />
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
        <rect x={x} y={segY} width={width} height={segH} fill={`url(#ev-sheen-${uid})`} />
      </g>
      <rect
        x={x}
        y={segY}
        width={width}
        height={segH}
        rx={r}
        fill="none"
        stroke={stroke}
        strokeWidth={1.5}
      />
    </g>
  );
}

export function EvolutionAndMeiosisLab({
  onBack,
  onSelectChromosome,
}: EvolutionAndMeiosisLabProps) {
  const [tab, setTab] = useState<LabTab>("evolution");
  const [evStage, setEvStage] = useState<0 | 1 | 2>(2);
  const [meiosisScenario, setMeiosisScenario] = useState<MeiosisScenario>("nondisjunction");
  const [meiosisPhase, setMeiosisPhase] = useState<0 | 1 | 2>(2); // 0=Метафаза, 1=Анафаза, 2=Дочерние клетки
  const svgRef = useRef<SVGSVGElement>(null);

  const playEvolution = () => {
    setEvStage(0);
    const t1 = setTimeout(() => setEvStage(1), 650);
    const t2 = setTimeout(() => setEvStage(2), 1600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  };

  const playMeiosis = () => {
    setMeiosisPhase(0);
    const t1 = setTimeout(() => setMeiosisPhase(1), 650);
    const t2 = setTimeout(() => setMeiosisPhase(2), 1600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  };

  useEffect(() => {
    if (tab === "evolution") return playEvolution();
    return playMeiosis();
  }, [tab, meiosisScenario]);

  const handleExport = (format: "svg" | "png") => {
    const title =
      tab === "evolution"
        ? "Эволюция Хромосомы 2: слияние 2A + 2B (48 → 46)"
        : `Мейоз: ${
            meiosisScenario === "normal"
              ? "Нормальное расхождение хромосом"
              : meiosisScenario === "nondisjunction"
              ? "Нерасхождение (Трисомия / Моносомия)"
              : "Отставание в анафазе → Микроядро"
          }`;
    exportSvgPoster(
      svgRef.current,
      title,
      "Атлас генома человека · Интерактивная цитогенетика GRCh38",
      tab === "evolution" ? "chr2_evolution_fusion" : `meiosis_${meiosisScenario}`,
      format
    );
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* Top Bar */}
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
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F4C81]">
              <Sparkles className="h-3 w-3" />
              Цитогенетические экспонаты
            </div>
            <h1 className="mt-1 font-serif text-2xl font-medium text-[#111827] sm:text-3xl">
              Эволюция кариотипа и деление клетки
            </h1>
          </div>
        </div>

        {/* Main 2-Exhibit Switcher */}
        <div className="inline-flex rounded-xl border border-[#CBD5E1] bg-white p-1 shadow-2xs self-start md:self-center">
          <button
            onClick={() => setTab("evolution")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              tab === "evolution"
                ? "bg-[#0F4C81] text-white"
                : "text-[#475569] hover:text-[#111827]"
            }`}
          >
            <GitMerge className="h-3.5 w-3.5" />
            Слияние Хромосомы 2 (48 → 46)
          </button>
          <button
            onClick={() => setTab("meiosis")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              tab === "meiosis"
                ? "bg-[#0F4C81] text-white"
                : "text-[#475569] hover:text-[#111827]"
            }`}
          >
            <Split className="h-3.5 w-3.5" />
            Мейоз: откуда берутся аберрации
          </button>
        </div>
      </div>

      {/* EXHIBIT 1: CHROMOSOME 2 EVOLUTIONARY FUSION */}
      {tab === "evolution" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-3xl border border-[#CBD5E1] bg-gradient-to-b from-[#FFFFFF] via-[#FAF9F6] to-[#F3F2EE] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-[#CBD5E1] bg-white p-1">
                {(
                  [
                    [0, "1. Предки (48 хр.)"],
                    [1, "2. Сближение теломер"],
                    [2, "3. Человек (46 хр.)"],
                  ] as const
                ).map(([s, lbl]) => (
                  <button
                    key={s}
                    onClick={() => setEvStage(s)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all ${
                      evStage === s
                        ? "bg-[#0F4C81] text-white"
                        : "text-[#475569] hover:text-[#111827]"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={playEvolution}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#334155] hover:border-[#0F4C81]"
                >
                  <Play className="h-3 w-3" />
                  Повтор
                </button>
                <button
                  onClick={() => handleExport("png")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F4C81] hover:border-[#0F4C81] hover:bg-[#EFF6FF]"
                >
                  <Download className="h-3 w-3" />
                  PNG
                </button>
              </div>
            </div>

            <div className="scientific-grid flex flex-1 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white/85 p-4 min-h-[380px]">
              <svg
                ref={svgRef}
                viewBox="0 0 580 340"
                className="h-auto w-full max-w-[560px] overflow-visible"
              >
                <text
                  x="290"
                  y="24"
                  textAnchor="middle"
                  className="font-serif text-base font-semibold fill-[#111827]"
                >
                  {evStage === 0
                    ? "Предковые хромосомы 2A и 2B (48 хромосом у шимпанзе и горилл)"
                    : evStage === 1
                    ? "Слияние теломера-к-теломере (~1–6 млн лет назад)"
                    : "Хромосома 2 человека (46 хромосом) с эволюционными «шрамами»"}
                </text>

                {/* Ancestral 2A (Upper half of Human Chr 2: 0..0.47) */}
                <motion.g
                  animate={{
                    y: evStage === 0 ? -24 : evStage === 1 ? -7 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                >
                  <Chr2RealSegment
                    x={270}
                    y={64}
                    width={40}
                    totalHeight={240}
                    startFrac={0}
                    endFrac={0.47}
                    uid="chr2a"
                    stroke="#0F4C81"
                  />
                  {/* Active centromere on 2A */}
                  <circle cx="290" cy={64 + 240 * 0.38} r="5.5" fill="#C2410C" />
                  {/* Bottom telomere cap of 2A */}
                  <rect x="276" y={64 + 240 * 0.46} width="28" height="4" rx="2" fill="#059669" />
                  <text x="236" y="120" textAnchor="end" className="font-mono text-xs font-bold fill-[#0F4C81]">
                    Предковая 2A
                  </text>
                  <text x="236" y="135" textAnchor="end" className="font-mono text-[10px] fill-[#64748B]">
                    Активная центромера
                  </text>
                </motion.g>

                {/* Ancestral 2B (Lower half of Human Chr 2: 0.47..1) */}
                <motion.g
                  animate={{
                    y: evStage === 0 ? 24 : evStage === 1 ? 7 : 0,
                  }}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                >
                  <Chr2RealSegment
                    x={270}
                    y={64}
                    width={40}
                    totalHeight={240}
                    startFrac={0.47}
                    endFrac={1}
                    uid="chr2b"
                    stroke="#475569"
                  />
                  {/* Top telomere cap of 2B */}
                  <rect x="276" y={64 + 240 * 0.472} width="28" height="4" rx="2" fill="#059669" />
                  {/* Ancestral 2nd centromere -> becomes dormant at 2q21! */}
                  <circle
                    cx="290"
                    cy={64 + 240 * 0.56}
                    r="5.5"
                    fill={evStage === 2 ? "#94A3B8" : "#C2410C"}
                    stroke={evStage === 2 ? "#475569" : "none"}
                    strokeDasharray="2 2"
                  />
                  <text x="236" y="246" textAnchor="end" className="font-mono text-xs font-bold fill-[#334155]">
                    Предковая 2B
                  </text>
                </motion.g>

                {/* Evolutionary Proof Callouts on Stage 2 */}
                {evStage === 2 && (
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
                    {/* Fusion scar 2q13 */}
                    <line x1="312" y1={64 + 240 * 0.47} x2="365" y2={64 + 240 * 0.47} stroke="#059669" strokeWidth="1.5" />
                    <circle cx="312" cy={64 + 240 * 0.47} r="4" fill="#059669" />
                    <text x="372" y={64 + 240 * 0.47 - 2} className="font-mono text-[11px] font-bold fill-[#047857]">
                      2q13 · Внутренние теломеры
                    </text>
                    <text x="372" y={64 + 240 * 0.47 + 12} className="text-[10px] fill-[#475569]">
                      Повторы TTAGGG встретились в центре!
                    </text>

                    {/* Dormant centromere 2q21 */}
                    <line x1="312" y1={64 + 240 * 0.56} x2="365" y2={64 + 240 * 0.64} stroke="#64748B" strokeWidth="1.4" strokeDasharray="3 2" />
                    <text x="372" y={64 + 240 * 0.64} className="font-mono text-[11px] font-bold fill-[#334155]">
                      2q21 · «Спящая» центромера
                    </text>
                    <text x="372" y={64 + 240 * 0.64 + 14} className="text-[10px] fill-[#64748B]">
                      Выключена, чтобы хромосому не порвало
                    </text>
                  </motion.g>
                )}
              </svg>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-[#CBD5E1] bg-white p-6 shadow-2xs flex flex-col gap-5 self-start">
            <div className="space-y-4">
              <div>
                <span className="rounded-md bg-[#ECFDF5] px-2.5 py-1 font-mono text-xs font-semibold text-[#047857]">
                  48 хромосом → 46 хромосом
                </span>
                <h2 className="mt-2.5 font-serif text-2xl font-medium text-[#111827]">
                  Почему у человека на 2 хромосомы меньше, чем у шимпанзе?
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-[#334155]">
                У всех человекообразных обезьян (шимпанзе, бонобо, горилл, орангутанов) 48 хромосом,
                а у человека — 46. Долгое время было загадкой, куда исчезла пара хромосом, пока
                секвенирование генома не нашло точный «шов» внутри нашей гигантской 2-й хромосомы.
              </p>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FAF9F6] p-4 space-y-2 text-xs text-[#334155]">
                <div>
                  <strong className="text-[#047857]">1. Локус 2q13:</strong> в норме теломеры
                  (`TTAGGG`) бывают только на самых кончиках хромосом. Но в середине 2-й хромосомы
                  обнаружены два встречных блока теломер «голова к голове».
                </div>
                <div>
                  <strong className="text-[#0F4C81]">2. Локус 2q21:</strong> там сохранились
                  альфа-сателлитные повторы второй предковой центромеры, которая эпигенетически
                  «уснула», чтобы хромосома стабильно делилась.
                </div>
              </div>
            </div>

            <button
              onClick={() => onSelectChromosome("2")}
              className="w-full rounded-2xl bg-[#0F4C81] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#0B3B66]"
            >
              Открыть радиальную карту Хромосомы 2 →
            </button>
          </div>
        </div>
      )}

      {/* EXHIBIT 2: ANIMATED MEIOSIS CELL DIVISION */}
      {tab === "meiosis" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-3xl border border-[#CBD5E1] bg-gradient-to-b from-[#FFFFFF] via-[#FAF9F6] to-[#F3F2EE] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
            {/* Scenario Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["normal", "Нормальное расхождение"],
                    ["nondisjunction", "Нерасхождение (Трисомия)"],
                    ["micronucleus", "Отставание → Микроядро"],
                  ] as Array<[MeiosisScenario, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    onClick={() => setMeiosisScenario(id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                      meiosisScenario === id
                        ? id === "normal"
                          ? "border-[#059669] bg-[#059669] text-white"
                          : "border-[#DC2626] bg-[#DC2626] text-white"
                        : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#0F4C81]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={playMeiosis}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#334155] hover:border-[#0F4C81]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Повтор
                </button>
                <button
                  onClick={() => handleExport("png")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F4C81] hover:border-[#0F4C81] hover:bg-[#EFF6FF]"
                >
                  <Download className="h-3 w-3" />
                  PNG
                </button>
              </div>
            </div>

            {/* Phase Scrubber */}
            <div className="inline-flex self-start rounded-xl border border-[#CBD5E1] bg-white p-1">
              {(
                [
                  [0, "1. Метафаза (выстраивание)"],
                  [1, "2. Анафаза (растягивание)"],
                  [2, "3. Дочерние клетки"],
                ] as const
              ).map(([p, lbl]) => (
                <button
                  key={p}
                  onClick={() => setMeiosisPhase(p)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all ${
                    meiosisPhase === p ? "bg-[#111827] text-white" : "text-[#64748B]"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {/* Dividing Cell SVG Theater */}
            <div className="scientific-grid flex flex-1 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white/85 p-4 min-h-[360px]">
              <svg
                ref={svgRef}
                viewBox="0 0 580 346"
                className="h-auto w-full max-w-[560px] overflow-visible"
              >
                {/* Dividing Cell Membrane (morphs from oval to pinched twin cells) */}
                {meiosisPhase < 2 ? (
                  <ellipse
                    cx="290"
                    cy="160"
                    rx="235"
                    ry="120"
                    fill="#FAF9F6"
                    stroke="#94A3B8"
                    strokeWidth="2"
                  />
                ) : (
                  <g>
                    <circle cx="165" cy="160" r="108" fill="#FAF9F6" stroke="#94A3B8" strokeWidth="2" />
                    <circle cx="415" cy="160" r="108" fill="#FAF9F6" stroke="#94A3B8" strokeWidth="2" />
                  </g>
                )}

                {/* Metaphase Equator Guide */}
                {meiosisPhase === 0 && (
                  <line
                    x1="290"
                    y1="44"
                    x2="290"
                    y2="276"
                    stroke="#CBD5E1"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                )}

                {/* Centrosome Poles */}
                <circle cx="82" cy="160" r="7" fill="#0F4C81" />
                <circle cx="498" cy="160" r="7" fill="#0F4C81" />

                {/* Spindle Fibers */}
                {meiosisPhase < 2 && (
                  <g stroke="#CBD5E1" strokeWidth="1.2">
                    <line x1="82" y1="160" x2={meiosisPhase === 1 ? 175 : 272} y2="112" />
                    <line x1="82" y1="160" x2={meiosisPhase === 1 ? 175 : 272} y2="208" />
                    <line x1="498" y1="160" x2={meiosisPhase === 1 ? 405 : 308} y2="112" />
                    {meiosisScenario === "normal" && (
                      <line x1="498" y1="160" x2={meiosisPhase === 1 ? 405 : 308} y2="208" />
                    )}
                    {meiosisScenario === "nondisjunction" && (
                      <line
                        x1="498"
                        y1="160"
                        x2="375"
                        y2="208"
                        stroke="#DC2626"
                        strokeDasharray="4 4"
                      />
                    )}
                  </g>
                )}

                {/* Pair 1 (Top — always separates normally) */}
                <motion.rect
                  animate={{ x: meiosisPhase === 0 ? 264 : meiosisPhase === 1 ? 168 : 138 }}
                  y="92"
                  width="18"
                  height="42"
                  rx="8"
                  fill="#0F4C81"
                  transition={{ type: "spring", stiffness: 60, damping: 15 }}
                />
                <motion.rect
                  animate={{ x: meiosisPhase === 0 ? 298 : meiosisPhase === 1 ? 394 : 424 }}
                  y="92"
                  width="18"
                  height="42"
                  rx="8"
                  fill="#475569"
                  transition={{ type: "spring", stiffness: 60, damping: 15 }}
                />

                {/* Pair 2 (Bottom — subject to scenario!) */}
                <motion.rect
                  animate={{ x: meiosisPhase === 0 ? 264 : meiosisPhase === 1 ? 168 : 138 }}
                  y="186"
                  width="18"
                  height="42"
                  rx="8"
                  fill="#0F4C81"
                  transition={{ type: "spring", stiffness: 60, damping: 15 }}
                />
                <motion.rect
                  animate={{
                    x:
                      meiosisPhase === 0
                        ? 298
                        : meiosisScenario === "normal"
                        ? meiosisPhase === 1
                          ? 394
                          : 424
                        : meiosisScenario === "nondisjunction"
                        ? meiosisPhase === 1
                          ? 198
                          : 168
                        : 282, // lagging at equator!
                    y: meiosisScenario === "micronucleus" && meiosisPhase === 2 ? 228 : 186,
                    rotate: meiosisScenario === "micronucleus" && meiosisPhase >= 1 ? 35 : 0,
                  }}
                  width="18"
                  height="42"
                  rx="8"
                  fill={meiosisScenario === "normal" ? "#475569" : "#DC2626"}
                  transition={{ type: "spring", stiffness: 55, damping: 14 }}
                />

                {/* Fragile Micronucleus Bubble when lagging chromosome is trapped */}
                {meiosisScenario === "micronucleus" && meiosisPhase === 2 && (
                  <motion.g initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}>
                    <circle
                      cx="291"
                      cy="249"
                      r="32"
                      fill="#FEF2F2"
                      fillOpacity="0.82"
                      stroke="#DC2626"
                      strokeWidth="1.8"
                      strokeDasharray="4 3"
                    />
                    <rect
                      x="170"
                      y="310"
                      width="242"
                      height="24"
                      rx="8"
                      fill="#FEF2F2"
                      stroke="#FECACA"
                      strokeWidth="1"
                    />
                    <text x="291" y="326" textAnchor="middle" className="font-mono text-[10.5px] font-bold fill-[#B91C1C]">
                      Микроядро → риск хромотрипсиса!
                    </text>
                  </motion.g>
                )}

                {/* Daughter Cell Counts on Stage 2 */}
                {meiosisPhase === 2 && (
                  <g className="font-mono text-xs font-bold">
                    <text
                      x="158"
                      y="292"
                      textAnchor="middle"
                      fill={meiosisScenario === "nondisjunction" ? "#DC2626" : "#047857"}
                    >
                      {meiosisScenario === "nondisjunction" ? "n + 1 (Трисомия)" : "n = 23 (Норма)"}
                    </text>
                    <text
                      x="422"
                      y="292"
                      textAnchor="middle"
                      fill={meiosisScenario === "normal" ? "#047857" : "#DC2626"}
                    >
                      {meiosisScenario === "normal" ? "n = 23 (Норма)" : "n − 1 (Моносомия)"}
                    </text>
                  </g>
                )}
              </svg>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-[#CBD5E1] bg-white p-6 shadow-2xs flex flex-col gap-4 self-start">
            <div className="space-y-3">
              <span className="inline-block rounded-md bg-[#FEF2F2] px-2.5 py-1 font-mono text-xs font-semibold text-[#B91C1C]">
                Механика клеточного деления
              </span>
              <h2 className="font-serif text-2xl font-medium text-[#111827]">
                {meiosisScenario === "normal"
                  ? "Идеальная симметрия расхождения"
                  : meiosisScenario === "nondisjunction"
                  ? "Нерасхождение хромосом (Nondisjunction)"
                  : "Отставание в анафазе и рождение микроядра"}
              </h2>
              <p className="text-xs leading-relaxed text-[#334155]">
                {meiosisScenario === "normal"
                  ? "Нити веретена деления цепляются за кинетохор в центромере каждой хромосомы и синхронно растаскивают парные копии к разным полюсам. Обе дочерние клетки получают ровно по 23 хромосомы."
                  : meiosisScenario === "nondisjunction"
                  ? "Если нить веретена не прикрепилась или белок когезин не расщепился вовремя, обе копии одной пары уходят в одну клетку (n + 1 → причина трисомий 21, 18, 13, XXY), а вторая клетка остаётся с нехваткой (n − 1 → моносомия 45,X)."
                  : "Если одиночная хромосома теряет связь с веретеном, она «застревает» в центре клетки. Вокруг неё формируется отдельная хрупкая оболочка — микроядро. Из-за сбоя репликации ДНК внутри микроядра хромосома может разорваться на десятки кусков (хромотрипсис)."}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FAF9F6] p-4 space-y-2 text-xs text-[#334155]">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0F4C81]">
                Клинические примеры этого механизма
              </div>
              {meiosisScenario === "normal" ? (
                <p>
                  Каждая половая клетка несёт ровно 1 копию каждой из 22 аутосом и 1 половую
                  хромосому (X или Y) — при оплодотворении восстанавливается диплоидный набор 46.
                </p>
              ) : meiosisScenario === "nondisjunction" ? (
                <ul className="space-y-1 text-[#475569]">
                  <li>• <strong>Трисомия 21 (+21)</strong> — синдром Дауна (~95% случаев)</li>
                  <li>• <strong>47,XXY</strong> — синдром Клайнфельтера</li>
                  <li>• <strong>45,X</strong> — синдром Шерешевского–Тёрнера</li>
                </ul>
              ) : (
                <ul className="space-y-1 text-[#475569]">
                  <li>• <strong>Хромотрипсис</strong> — взрывная фрагментация ДНК в микроядре</li>
                  <li>• <strong>Мозаичная моносомия</strong> — потеря хромосомы в части клеток</li>
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF]/60 p-4 text-xs text-[#1E3A5F]">
              <strong>Факт:</strong> большинство хромосомных аберраций возникают случайно (
              <em>de novo</em>) именно в этот короткий момент расхождения нитей веретена, а не
              наследуются от родителей.
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
}
