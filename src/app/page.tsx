"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { HeaderNav } from "@/components/HeaderNav";
import { KaryotypeGrid } from "@/components/KaryotypeGrid";
import { ChromosomeExplorer } from "@/components/ChromosomeExplorer";
import { LocusGeneTrack } from "@/components/LocusGeneTrack";
import { GeneExonMutationMap } from "@/components/GeneExonMutationMap";
import { MutationDossierPanel } from "@/components/MutationDossierPanel";
import { StructuralAberrationsLab } from "@/components/StructuralAberrationsLab";
import { EvolutionAndMeiosisLab } from "@/components/EvolutionAndMeiosisLab";
import { getChromosomeMeta, HUMAN_CHROMOSOMES } from "@/data/chromosomes";
import { findBandAtPosition, getCytoBands } from "@/data/cytobands";
import { getCuratedGeneBySymbol, getCuratedGenesByChromosome } from "@/data/curated-genes-ru";
import { CytoBand, GeneRecord, MutationRecord, ZoomLevel } from "@/types/genome";

export default function HomePage() {
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>("karyotype");
  const [showAberrations, setShowAberrations] = useState(false);
  const [showEvolutionLab, setShowEvolutionLab] = useState(false);
  const [selectedChrId, setSelectedChrId] = useState<string | null>(null);
  const [selectedBand, setSelectedBand] = useState<CytoBand | null>(null);
  const [regionBounds, setRegionBounds] = useState<{ start: number; end: number }>({
    start: 1,
    end: 5000000,
  });
  const [regionGenes, setRegionGenes] = useState<GeneRecord[]>([]);
  const [regionLoading, setRegionLoading] = useState(false);
  const [regionLiveStatus, setRegionLiveStatus] = useState<"ok" | "fallback">("ok");

  const [selectedGene, setSelectedGene] = useState<GeneRecord | null>(null);
  const [geneLoading, setGeneLoading] = useState(false);
  const [selectedMutation, setSelectedMutation] = useState<MutationRecord | null>(null);
  const [archExpandedInGene, setArchExpandedInGene] = useState(false);
  const [locusExpandedInGene, setLocusExpandedInGene] = useState(false);
  const geneSectionRef = useRef<HTMLDivElement>(null);
  const locusSectionRef = useRef<HTMLDivElement>(null);

  const fetchRegion = useCallback(async (chrId: string, band: CytoBand) => {
    setSelectedBand(band);
    setRegionBounds({ start: band.start, end: band.end });
    setRegionLoading(true);
    try {
      const res = await fetch(
        `/api/genome/region?chr=${encodeURIComponent(chrId)}&start=${band.start}&end=${band.end}`
      );
      if (res.ok) {
        const data = await res.json();
        setRegionGenes(data.genes || []);
        setRegionBounds({ start: data.start || band.start, end: data.end || band.end });
        setRegionLiveStatus(data.liveStatus || "ok");
      } else {
        setRegionGenes(
          getCuratedGenesByChromosome(chrId).filter(
            (g) => g.end >= band.start && g.start <= band.end
          )
        );
        setRegionLiveStatus("fallback");
      }
    } catch {
      setRegionGenes(
        getCuratedGenesByChromosome(chrId).filter(
          (g) => g.end >= band.start && g.start <= band.end
        )
      );
      setRegionLiveStatus("fallback");
    } finally {
      setRegionLoading(false);
    }
  }, []);

  const openGeneDossier = useCallback(
    async (gene: GeneRecord, alsoLoadBand = false) => {
      setSelectedChrId(gene.chromosome);
      setSelectedGene(gene);
      setSelectedMutation(gene.mutations[0] || null);
      setArchExpandedInGene(false);
      setLocusExpandedInGene(false);
      setZoomLevel("gene");
      window.scrollTo({ top: 0, behavior: "smooth" });

      const band =
        findBandAtPosition(gene.chromosome, Math.floor((gene.start + gene.end) / 2)) ||
        getCytoBands(gene.chromosome)[0];
      if (band) {
        setSelectedBand(band);
        if (alsoLoadBand) {
          fetchRegion(gene.chromosome, band);
        }
      }

      setGeneLoading(true);
      try {
        const res = await fetch(`/api/genome/gene/${encodeURIComponent(gene.symbol)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.gene) {
            const enriched: GeneRecord = data.gene;
            setSelectedGene(enriched);
            setSelectedMutation((prev) => {
              if (prev && enriched.mutations.some((m) => m.id === prev.id)) return prev;
              return enriched.mutations[0] || null;
            });
          }
        }
      } catch {
        // Keep curated gene data gracefully
      } finally {
        setGeneLoading(false);
      }
    },
    [fetchRegion]
  );

  const handleResetKaryotype = () => {
    setShowAberrations(false);
    setShowEvolutionLab(false);
    setZoomLevel("karyotype");
    setSelectedChrId(null);
    setSelectedBand(null);
    setSelectedGene(null);
    setSelectedMutation(null);
  };

  const handleSelectChromosome = (chrId: string) => {
    setShowAberrations(false);
    setShowEvolutionLab(false);
    setSelectedChrId(chrId);
    setSelectedGene(null);
    setSelectedMutation(null);
    setZoomLevel("chromosome");

    // Pre-highlight the band of the first curated gene on this chromosome for instant exploration
    const curated = getCuratedGenesByChromosome(chrId);
    const bands = getCytoBands(chrId);
    const initialBand =
      (curated[0] &&
        findBandAtPosition(chrId, Math.floor((curated[0].start + curated[0].end) / 2))) ||
      bands[0] ||
      null;
    if (initialBand) {
      fetchRegion(chrId, initialBand);
    }
  };

  const handleSelectBand = (band: CytoBand) => {
    if (!selectedChrId) return;
    setSelectedGene(null);
    setSelectedMutation(null);
    setZoomLevel("locus");
    fetchRegion(selectedChrId, band);
    setTimeout(() => {
      locusSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleJumpToGene = async (chrId: string, symbol: string) => {
    const curated = getCuratedGeneBySymbol(symbol);
    if (curated) {
      openGeneDossier(curated, true);
      return;
    }

    // Live gene jump (not in curated atlas)
    setSelectedChrId(chrId);
    setZoomLevel("gene");
    setGeneLoading(true);
    try {
      const res = await fetch(`/api/genome/gene/${encodeURIComponent(symbol)}`);
      if (res.ok) {
        const data = await res.json();
        if (data.gene) {
          const g: GeneRecord = data.gene;
          setSelectedGene(g);
          setSelectedMutation(g.mutations[0] || null);
          const band = findBandAtPosition(g.chromosome, Math.floor((g.start + g.end) / 2));
          if (band) {
            fetchRegion(g.chromosome, band);
          }
        }
      }
    } finally {
      setGeneLoading(false);
    }
  };

  const activeChr = selectedChrId ? getChromosomeMeta(selectedChrId) : null;

  // Global keyboard shortcuts: ArrowLeft / ArrowRight to flip chromosomes, Escape to step back
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") {
        if (showAberrations) {
          setShowAberrations(false);
        } else if (showEvolutionLab) {
          setShowEvolutionLab(false);
        } else if (zoomLevel === "gene") {
          setSelectedGene(null);
          setSelectedMutation(null);
          setZoomLevel("locus");
        } else if (zoomLevel === "locus" || zoomLevel === "chromosome") {
          handleResetKaryotype();
        }
        return;
      }

      if (
        !showAberrations &&
        !showEvolutionLab &&
        selectedChrId &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight")
      ) {
        e.preventDefault();
        const idx = HUMAN_CHROMOSOMES.findIndex((c) => c.id === selectedChrId);
        if (idx === -1) return;
        const nextIdx =
          e.key === "ArrowRight"
            ? (idx + 1) % HUMAN_CHROMOSOMES.length
            : (idx - 1 + HUMAN_CHROMOSOMES.length) % HUMAN_CHROMOSOMES.length;
        handleSelectChromosome(HUMAN_CHROMOSOMES[nextIdx].id);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAberrations, showEvolutionLab, zoomLevel, selectedChrId]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#111827]">
      <HeaderNav
        zoomLevel={zoomLevel}
        selectedChromosomeId={selectedChrId}
        selectedBandName={selectedBand?.fullName || null}
        selectedGeneSymbol={selectedGene?.symbol || null}
        onResetKaryotype={handleResetKaryotype}
        onSelectChromosome={handleSelectChromosome}
        onBackToLocus={() => {
          setSelectedGene(null);
          setSelectedMutation(null);
          setZoomLevel("locus");
        }}
        onJumpToGene={handleJumpToGene}
      />

      <main className="flex-1">
        {showAberrations ? (
          <StructuralAberrationsLab
            onBack={() => setShowAberrations(false)}
            onSelectChromosome={handleSelectChromosome}
          />
        ) : showEvolutionLab ? (
          <EvolutionAndMeiosisLab
            onBack={() => setShowEvolutionLab(false)}
            onSelectChromosome={handleSelectChromosome}
          />
        ) : zoomLevel === "karyotype" || !activeChr ? (
          <KaryotypeGrid
            onSelectChromosome={handleSelectChromosome}
            onJumpToGene={(chrId, sym) => {
              setShowAberrations(false);
              setShowEvolutionLab(false);
              handleJumpToGene(chrId, sym);
            }}
            onOpenAberrations={() => {
              setShowEvolutionLab(false);
              setShowAberrations(true);
            }}
            onOpenEvolutionLab={() => {
              setShowAberrations(false);
              setShowEvolutionLab(true);
            }}
          />
        ) : (
          <div className="mx-auto max-w-[1440px] space-y-5 px-4 py-6 sm:px-6 lg:px-8">
            {/* Level 2: Chromosome Observatory (collapses neatly into compact bar on Level 4) */}
            <ChromosomeExplorer
              chromosome={activeChr}
              selectedBand={selectedBand}
              selectedGeneSymbol={selectedGene?.symbol || null}
              compact={zoomLevel === "gene" && !archExpandedInGene}
              onExpand={() => setArchExpandedInGene(true)}
              onBackToKaryotype={handleResetKaryotype}
              onSelectChromosome={handleSelectChromosome}
              onSelectBand={(band) => {
                setArchExpandedInGene(false);
                handleSelectBand(band);
              }}
              onSelectGene={(gene) => openGeneDossier(gene, true)}
            />

            {/* Level 3: Locus Gene Track (collapsible pill on Level 4 so Exon Map + Dossier fit on 1 screen) */}
            {selectedBand &&
              (zoomLevel === "gene" && !locusExpandedInGene ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#F4F3EF] px-4 py-2.5 text-xs">
                  <span className="text-[#475569]">
                    Участок <strong className="font-mono text-[#111827]">{selectedBand.fullName}</strong>{" "}
                    · найдено генов: <strong className="font-mono text-[#111827]">{regionGenes.length}</strong>
                  </span>
                  <button
                    onClick={() => setLocusExpandedInGene(true)}
                    className="font-medium text-[#0F4C81] hover:underline"
                  >
                    Показать дорожку соседних генов →
                  </button>
                </div>
              ) : (
                <div ref={locusSectionRef} className="scroll-mt-20">
                  <LocusGeneTrack
                    chromosomeId={activeChr.id}
                    band={selectedBand}
                    regionStart={regionBounds.start}
                    regionEnd={regionBounds.end}
                    genes={regionGenes}
                    loading={regionLoading}
                    liveStatus={regionLiveStatus}
                    selectedGeneSymbol={selectedGene?.symbol || null}
                    onSelectGene={(gene) => openGeneDossier(gene, false)}
                  />
                </div>
              ))}

            {/* Level 4: Gene Exon Map + Dual-Level Clinical Dossier */}
            {selectedGene && (
              <div ref={geneSectionRef} className="scroll-mt-20 space-y-5">
                <GeneExonMutationMap
                  gene={selectedGene}
                  loading={geneLoading}
                  selectedMutationId={selectedMutation?.id || null}
                  onSelectMutation={(m) => setSelectedMutation(m)}
                />

                <MutationDossierPanel
                  gene={selectedGene}
                  mutation={selectedMutation}
                />
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mt-10 border-t border-[#E2E8F0] bg-white py-5 text-center text-[11px] text-[#64748B]">
        <div className="mx-auto max-w-[1440px] px-4">
          <strong>Folio 46</strong> · Цитогенетический атлас человека · Сборка{" "}
          <strong>GRCh38 / hg38</strong> · Ensembl, NCBI ClinVar, MyVariant &amp; gnomAD. Материалы
          носят образовательно-справочный характер и не заменяют консультацию врача-генетика.
        </div>
      </footer>
    </div>
  );
}
