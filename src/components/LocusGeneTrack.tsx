"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Database, Filter, Loader2, Sparkles } from "lucide-react";
import { CytoBand, GeneRecord } from "@/types/genome";
import { formatBp, formatCoord } from "@/data/chromosomes";

interface LocusGeneTrackProps {
  chromosomeId: string;
  band: CytoBand;
  regionStart: number;
  regionEnd: number;
  genes: GeneRecord[];
  loading: boolean;
  liveStatus: "ok" | "fallback";
  selectedGeneSymbol: string | null;
  onSelectGene: (gene: GeneRecord) => void;
}

export function LocusGeneTrack({
  chromosomeId,
  band,
  regionStart,
  regionEnd,
  genes,
  loading,
  liveStatus,
  selectedGeneSymbol,
  onSelectGene,
}: LocusGeneTrackProps) {
  const [onlyCurated, setOnlyCurated] = useState(false);

  const visibleGenes = useMemo(() => {
    if (!onlyCurated) return genes;
    return genes.filter((g) => g.source === "curated");
  }, [genes, onlyCurated]);

  const curatedCount = useMemo(
    () => genes.filter((g) => g.source === "curated").length,
    [genes]
  );

  const span = Math.max(1, regionEnd - regionStart);
  const svgW = 1080;
  const padX = 24;
  const trackW = svgW - padX * 2;

  const toX = (pos: number) => {
    const clamped = Math.max(regionStart, Math.min(regionEnd, pos));
    return padX + ((clamped - regionStart) / span) * trackW;
  };

  // Pack genes into visual sub-rows on + and - strands to prevent label overlap
  const packedGenes = useMemo(() => {
    const sample = visibleGenes.slice(0, 60);
    const plusRows: number[] = [];
    const minusRows: number[] = [];

    return sample.map((g) => {
      const x1 = toX(g.start);
      const x2 = Math.max(x1 + 8, toX(g.end));
      const labelEnd = Math.max(x2, x1 + g.symbol.length * 6.5 + 14);
      const rows = g.strand === 1 ? plusRows : minusRows;

      let rowIdx = rows.findIndex((endX) => x1 > endX + 8);
      if (rowIdx === -1) {
        rowIdx = rows.length;
        rows.push(labelEnd);
      } else {
        rows[rowIdx] = labelEnd;
      }

      return { gene: g, x1, x2, rowIdx: Math.min(rowIdx, 3) };
    });
  }, [visibleGenes, regionStart, regionEnd]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-2xs sm:p-6"
    >
      {/* Header */}
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-medium text-[#0F4C81]">
              Уровень 3 · Карта генов участка
            </span>
            <span className="font-mono text-xs font-semibold text-[#111827]">
              {band.fullName}
            </span>
            <span className="font-mono text-[11px] text-[#64748B]">
              chr{chromosomeId}:{formatCoord(regionStart)}–{formatCoord(regionEnd)} (
              {formatBp(span)})
            </span>
          </div>
          <p className="mt-1 text-xs text-[#475569]">
            Нажмите на любой ген на прямой (+) или обратной (−) цепи ДНК, чтобы увидеть его экзоны
            и клинические мутации.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#FAF9F6] px-2.5 py-1 text-[11px] text-[#475569]">
            <Database className="h-3.5 w-3.5 text-[#0F4C81]" />
            {loading
              ? "Загрузка из Ensembl..."
              : liveStatus === "ok"
              ? `Ensembl Live + Атлас RU (${genes.length})`
              : `Локальный атлас RU (${genes.length})`}
          </span>

          {curatedCount > 0 && genes.length > curatedCount && (
            <button
              onClick={() => setOnlyCurated((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                onlyCurated
                  ? "border-[#0F4C81] bg-[#0F4C81] text-white"
                  : "border-[#CBD5E1] bg-white text-[#475569] hover:border-[#0F4C81]"
              }`}
            >
              <Filter className="h-3 w-3" />
              Только с подробным разбором ({curatedCount})
            </button>
          )}
        </div>
      </div>

      {/* SVG Genomic Track */}
      {loading ? (
        <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF9F6] text-xs text-[#64748B]">
          <Loader2 className="h-5 w-5 animate-spin text-[#0F4C81]" />
          <span>Загружаем реальные гены участка {band.fullName} из Ensembl GRCh38...</span>
        </div>
      ) : visibleGenes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF9F6] p-6 text-center text-xs text-[#64748B]">
          В этом цитогенетическом сегменте ({band.fullName}) нет белок-кодирующих генов (часто это
          центромерный или гетерохроматиновый участок). Выберите соседний светлый бэнд на идеограмме
          выше.
        </div>
      ) : (
        <>
          <div className="scientific-grid overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#FAF9F6]/60 p-3">
            <div className="min-w-[740px]">
              <svg viewBox={`0 0 ${svgW} 196`} className="h-auto w-full select-none">
                {/* Strand Divider */}
                <line
                  x1={padX}
                  y1={98}
                  x2={padX + trackW}
                  y2={98}
                  stroke="#CBD5E1"
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                />
                <text x={padX} y={14} className="font-mono text-[10px] fill-[#64748B]">
                  Прямая цепь (+) →
                </text>
                <text x={padX} y={190} className="font-mono text-[10px] fill-[#64748B]">
                  ← Обратная цепь (−)
                </text>

                {packedGenes.map(({ gene, x1, x2, rowIdx }) => {
                  const isSelected = selectedGeneSymbol === gene.symbol;
                  const isCurated = gene.source === "curated";
                  const y =
                    gene.strand === 1
                      ? 24 + rowIdx * 18
                      : 108 + rowIdx * 18;
                  const fill = isSelected
                    ? "#DC2626"
                    : isCurated
                    ? "#0F4C81"
                    : "#64748B";

                  return (
                    <g
                      key={`${gene.symbol}-${gene.start}`}
                      onClick={() => onSelectGene(gene)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={x1}
                        y={y}
                        width={Math.max(8, x2 - x1)}
                        height={8}
                        rx={3}
                        fill={fill}
                        opacity={isSelected || isCurated ? 1 : 0.72}
                      />
                      <text
                        x={Math.min(x1, svgW - 72)}
                        y={y - 2}
                        className="font-mono text-[9.5px] font-semibold"
                        fill={isSelected ? "#DC2626" : isCurated ? "#0F4C81" : "#334155"}
                      >
                        {gene.symbol}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Interactive Gene List Cards */}
          <div className="mt-4 grid max-h-64 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {visibleGenes.map((gene) => {
              const isSelected = selectedGeneSymbol === gene.symbol;
              return (
                <button
                  key={`${gene.symbol}-${gene.start}`}
                  onClick={() => onSelectGene(gene)}
                  className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    isSelected
                      ? "border-[#0F4C81] bg-[#EFF6FF] ring-1 ring-[#0F4C81]"
                      : "border-[#E2E8F0] bg-white hover:border-[#94A3B8] hover:bg-[#FAF9F6]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-[#111827]">
                        {gene.symbol}
                      </span>
                      {gene.source === "curated" && (
                        <Sparkles className="h-3 w-3 shrink-0 text-[#0F4C81]" />
                      )}
                      <span className="font-mono text-[10px] text-[#64748B]">
                        ({gene.strand === 1 ? "+" : "−"})
                      </span>
                    </div>
                    <div className="truncate text-[11px] text-[#475569]">{gene.nameRu}</div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F4C81]" />
                </button>
              );
            })}
          </div>
        </>
      )}
    </motion.div>
  );
}
