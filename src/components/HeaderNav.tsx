"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronRight, Loader2, Search, X } from "lucide-react";
import { Folio46Mark } from "@/components/Folio46Logo";
import { ZoomLevel } from "@/types/genome";
import type { SearchHit } from "@/app/api/genome/search/route";

interface HeaderNavProps {
  zoomLevel: ZoomLevel;
  selectedChromosomeId: string | null;
  selectedBandName: string | null;
  selectedGeneSymbol: string | null;
  onResetKaryotype: () => void;
  onSelectChromosome: (chrId: string) => void;
  onBackToLocus: () => void;
  onJumpToGene: (chrId: string, symbol: string) => void;
}

export function HeaderNav({
  zoomLevel,
  selectedChromosomeId,
  selectedBandName,
  selectedGeneSymbol,
  onResetKaryotype,
  onSelectChromosome,
  onBackToLocus,
  onJumpToGene,
}: HeaderNavProps) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Press "/" anywhere outside inputs to focus search
  useEffect(() => {
    const onSlash = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        e.key === "/" &&
        target &&
        target.tagName !== "INPUT" &&
        target.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onSlash);
    return () => window.removeEventListener("keydown", onSlash);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setHits([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/genome/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setHits(data.hits || []);
        }
      } catch {
        setHits([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-[#FAF9F6]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand + Assembly badge */}
        <div className="flex items-center gap-3">
          <button
            onClick={onResetKaryotype}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
            title="Вернуться к полному кариотипу"
          >
            <div className="transition-transform group-hover:scale-[1.03]">
              <Folio46Mark size={38} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl font-semibold tracking-tight text-[#111827]">
                  Folio <span className="italic text-[#0F4C81]">46</span>
                </span>
                <span className="rounded-md border border-[#CBD5E1] bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#475569]">
                  GRCh38
                </span>
              </div>
              <p className="hidden text-[11px] text-[#64748B] sm:block">
                Цитогенетический атлас хромосом, генов и мутаций человека
              </p>
            </div>
          </button>
        </div>

        {/* Multi-level Zoom Breadcrumbs */}
        <nav
          aria-label="Уровни масштабирования генома"
          className="order-3 flex w-full items-center gap-1 overflow-x-auto pt-1 text-xs sm:order-2 sm:w-auto sm:pt-0"
        >
          <button
            onClick={onResetKaryotype}
            className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
              zoomLevel === "karyotype"
                ? "bg-[#0F4C81] text-white"
                : "text-[#475569] hover:bg-white hover:text-[#111827]"
            }`}
          >
            1. Кариотип
          </button>

          {selectedChromosomeId && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <button
                onClick={() => onSelectChromosome(selectedChromosomeId)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
                  zoomLevel === "chromosome"
                    ? "bg-[#0F4C81] text-white"
                    : "text-[#475569] hover:bg-white hover:text-[#111827]"
                }`}
              >
                2. {selectedChromosomeId === "MT" ? "мтДНК" : `Хромосома ${selectedChromosomeId}`}
              </button>
            </>
          )}

          {selectedBandName && (zoomLevel === "locus" || zoomLevel === "gene") && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <button
                onClick={onBackToLocus}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-mono font-medium transition-colors ${
                  zoomLevel === "locus"
                    ? "bg-[#0F4C81] text-white"
                    : "text-[#475569] hover:bg-white hover:text-[#111827]"
                }`}
              >
                3. {selectedBandName}
              </button>
            </>
          )}

          {selectedGeneSymbol && zoomLevel === "gene" && (
            <>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <span className="whitespace-nowrap rounded-lg bg-[#0F4C81] px-2.5 py-1.5 font-mono font-semibold text-white">
                4. {selectedGeneSymbol}
              </span>
            </>
          )}
        </nav>

        {/* Quick Search */}
        <div ref={containerRef} className="relative order-2 w-full sm:order-3 sm:w-72 lg:w-80">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#94A3B8]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              placeholder="Ген, болезнь или rsID (нажмите /)"
              className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2 pl-9 pr-8 text-xs text-[#111827] placeholder-[#94A3B8] shadow-2xs transition-all focus:border-[#0F4C81] focus:outline-none focus:ring-2 focus:ring-[#0F4C81]/15"
            />
            {loading ? (
              <Loader2 className="absolute right-2.5 h-3.5 w-3.5 animate-spin text-[#0F4C81]" />
            ) : query ? (
              <button
                onClick={() => {
                  setQuery("");
                  setHits([]);
                }}
                className="absolute right-2.5 text-[#94A3B8] hover:text-[#475569]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {open && query.trim().length > 0 && (
            <div className="absolute right-0 mt-1.5 max-h-80 w-full overflow-y-auto rounded-xl border border-[#CBD5E1] bg-white p-1.5 shadow-lg">
              {hits.length === 0 && !loading ? (
                <div className="px-3 py-4 text-center text-xs text-[#64748B]">
                  Ничего не найдено по запросу «{query}»
                </div>
              ) : (
                hits.map((hit) => (
                  <button
                    key={`${hit.type}-${hit.id}`}
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      if (hit.type === "chromosome") {
                        onSelectChromosome(hit.chromosome);
                      } else {
                        onJumpToGene(hit.chromosome, hit.id);
                      }
                    }}
                    className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F3F2EE]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#111827]">
                        {hit.title}
                      </div>
                      <div className="truncate text-[11px] text-[#64748B]">{hit.subtitle}</div>
                    </div>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        hit.source === "curated"
                          ? "bg-[#EFF6FF] text-[#0F4C81]"
                          : "bg-[#F1F5F9] text-[#475569]"
                      }`}
                    >
                      {hit.source === "curated" ? "Атлас RU" : "Live"}
                    </span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
