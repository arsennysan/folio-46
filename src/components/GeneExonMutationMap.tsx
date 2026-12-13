"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { Loader2, MapPin } from "lucide-react";
import { GeneRecord, MutationRecord } from "@/types/genome";
import { formatBp, formatCoord } from "@/data/chromosomes";
import { SIGNIFICANCE_STYLES } from "@/data/genomic-glossary-ru";

interface GeneExonMutationMapProps {
  gene: GeneRecord;
  loading: boolean;
  selectedMutationId: string | null;
  onSelectMutation: (mutation: MutationRecord) => void;
}

export function GeneExonMutationMap({
  gene,
  loading,
  selectedMutationId,
  onSelectMutation,
}: GeneExonMutationMapProps) {
  const geneLength = Math.max(1, gene.end - gene.start);
  const svgW = 1040;
  const padX = 32;
  const trackW = svgW - padX * 2;
  const backboneY = 112;

  const toX = (pos: number) => {
    const clamped = Math.max(gene.start, Math.min(gene.end, pos));
    return padX + ((clamped - gene.start) / geneLength) * trackW;
  };

  // Spread overlapping lollipop stems slightly so every pin is clickable
  const lollipopLayout = useMemo(() => {
    const sorted = [...gene.mutations].sort((a, b) => a.position - b.position);
    return sorted.map((m, idx) => {
      const rawX = toX(m.position);
      const tier = idx % 3;
      const stemHeight = 36 + tier * 20;
      return {
        mutation: m,
        x: rawX,
        yTop: backboneY - stemHeight,
      };
    });
  }, [gene.mutations, gene.start, gene.end]);

  const exons = gene.exons || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs sm:p-6"
    >
      <div className="mb-4 flex flex-col justify-between gap-2 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-medium text-[#B91C1C]">
              Уровень 4 · Структура гена и точки мутаций
            </span>
            <span className="font-mono text-xs font-semibold text-[#0F4C81]">
              {gene.symbol} ({gene.band})
            </span>
            <span className="font-mono text-[11px] text-[#64748B]">
              {formatCoord(gene.start)}–{formatCoord(gene.end)} ({formatBp(geneLength)})
            </span>
          </div>
          <h3 className="mt-1 font-serif text-xl font-medium text-[#111827]">
            {gene.nameRu}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#64748B]">
          {loading && (
            <span className="inline-flex items-center gap-1.5 text-[#0F4C81]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Загружаем экзоны и ClinVar...
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            Патогенная
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
            Риск
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
            Лекарства
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            Доброкачеств.
          </span>
        </div>
      </div>

      {/* Exon-Intron + Mutation Lollipop SVG */}
      <div className="scientific-grid overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#FAF9F6]/70 p-3">
        <div className="min-w-[700px]">
          <svg viewBox={`0 0 ${svgW} 156`} className="h-auto w-full select-none">
            {/* Intron backbone line */}
            <line
              x1={padX}
              y1={backboneY}
              x2={padX + trackW}
              y2={backboneY}
              stroke="#94A3B8"
              strokeWidth={2.5}
            />

            {/* Transcription direction label */}
            <text x={padX} y={142} className="font-mono text-[10px] fill-[#64748B]">
              {gene.strand === 1 ? "5′ → 3′ (прямая цепь)" : "3′ ← 5′ (обратная цепь)"}
            </text>
            <text
              x={padX + trackW}
              y={142}
              textAnchor="end"
              className="font-mono text-[10px] fill-[#64748B]"
            >
              Экзонов: {exons.length > 0 ? exons.length : "схема гена"} · Вариантов:{" "}
              {gene.mutations.length}
            </text>

            {/* Exon blocks */}
            {exons.length > 0 ? (
              exons.map((ex) => {
                const ex1 = toX(ex.start);
                const ew = Math.max(5, toX(ex.end) - ex1);
                return (
                  <rect
                    key={`${ex.rank}-${ex.start}`}
                    x={ex1}
                    y={backboneY - 9}
                    width={ew}
                    height={18}
                    rx={3}
                    fill="#1E3A5F"
                    stroke="#FFFFFF"
                    strokeWidth={0.8}
                  />
                );
              })
            ) : (
              <rect
                x={padX}
                y={backboneY - 7}
                width={trackW}
                height={14}
                rx={4}
                fill="#CBD5E1"
              />
            )}

            {/* Lollipop Mutation Pins */}
            {lollipopLayout.map(({ mutation, x, yTop }) => {
              const isSelected = selectedMutationId === mutation.id;
              const style = SIGNIFICANCE_STYLES[mutation.significance];
              return (
                <g
                  key={mutation.id}
                  onClick={() => onSelectMutation(mutation)}
                  className="cursor-pointer"
                >
                  <line
                    x1={x}
                    y1={backboneY - 9}
                    x2={x}
                    y2={yTop}
                    stroke={isSelected ? "#111827" : style.dotColor}
                    strokeWidth={isSelected ? 2.2 : 1.4}
                  />
                  {isSelected && (
                    <circle
                      cx={x}
                      cy={yTop}
                      r={10.5}
                      fill={style.dotColor}
                      fillOpacity={0.18}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={yTop}
                    r={isSelected ? 6.5 : 5}
                    fill={style.dotColor}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  {(isSelected || mutation.source === "curated") && (
                    <text
                      x={x}
                      y={yTop - 10}
                      textAnchor="middle"
                      className="font-mono text-[9.5px] font-semibold"
                      fill={isSelected ? "#111827" : "#475569"}
                    >
                      {mutation.hgvsP?.split(" ")[0] || mutation.rsId || `pos ${mutation.position}`}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Mutation Picker Pills */}
      {gene.mutations.length > 0 ? (
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#475569]">
            <MapPin className="h-3.5 w-3.5 text-[#DC2626]" />
            Выберите точку мутации для изучения последствий ({gene.mutations.length}):
          </div>
          <div className="flex flex-wrap gap-2">
            {gene.mutations.map((m) => {
              const isSelected = selectedMutationId === m.id;
              const style = SIGNIFICANCE_STYLES[m.significance];
              return (
                <button
                  key={m.id}
                  onClick={() => onSelectMutation(m)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-all ${
                    isSelected
                      ? "border-[#111827] bg-[#111827] text-white shadow-xs"
                      : "border-[#E2E8F0] bg-[#FAF9F6] text-[#111827] hover:border-[#94A3B8] hover:bg-white"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: style.dotColor }}
                  />
                  <span className="font-mono font-semibold">
                    {m.hgvsP?.split(" ")[0] || m.hgvsC || m.rsId || `chr${m.chromosome}:${m.position}`}
                  </span>
                  <span
                    className={`max-w-[190px] truncate text-[11px] ${
                      isSelected ? "text-[#CBD5E1]" : "text-[#64748B]"
                    }`}
                  >
                    {m.conditionRu}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : !loading ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF9F6] p-4 text-xs text-[#64748B]">
          В базе ClinVar пока не найдено аннотированных патогенных вариантов для гена{" "}
          <span className="font-mono font-semibold text-[#111827]">{gene.symbol}</span>, либо API
          временно недоступен. Информация о функции гена доступна в досье ниже.
        </div>
      ) : null}
    </motion.div>
  );
}
