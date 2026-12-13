import { NextRequest, NextResponse } from "next/server";
import { getCuratedGenesByChromosome } from "@/data/curated-genes-ru";
import { findBandAtPosition } from "@/data/cytobands";
import { GeneRecord } from "@/types/genome";

interface EnsemblOverlapGene {
  id: string;
  external_name?: string;
  description?: string;
  start: number;
  end: number;
  strand: 1 | -1;
  biotype: string;
  seq_region_name: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const chr = searchParams.get("chr") || "1";
  const rawStart = Number(searchParams.get("start") || 1);
  const rawEnd = Number(searchParams.get("end") || 5000000);

  if (Number.isNaN(rawStart) || Number.isNaN(rawEnd) || rawEnd <= rawStart) {
    return NextResponse.json({ error: "Invalid genomic interval" }, { status: 400 });
  }

  // Ensembl overlap endpoint allows max 5 Mb per request
  const maxSpan = 4_900_000;
  let start = Math.max(1, Math.floor(rawStart));
  let end = Math.floor(rawEnd);
  if (end - start > maxSpan) {
    const mid = Math.floor((start + end) / 2);
    start = Math.max(1, mid - Math.floor(maxSpan / 2));
    end = start + maxSpan;
  }

  const curatedInRegion = getCuratedGenesByChromosome(chr).filter(
    (g) => g.end >= start && g.start <= end
  );

  const curatedBySymbol = new Map(
    curatedInRegion.map((g) => [g.symbol.toUpperCase(), g])
  );

  // Mitochondrial DNA is small & handled directly by curated + Ensembl MT
  const ensemblChr = chr === "MT" ? "MT" : chr;
  let liveGenes: GeneRecord[] = [];
  let liveStatus: "ok" | "fallback" = "ok";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const url = `https://rest.ensembl.org/overlap/region/human/${encodeURIComponent(
      ensemblChr
    )}:${start}-${end}?feature=gene;content-type=application/json`;

    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "HumanGenomeAtlas/1.0",
      },
      next: { revalidate: 86400 },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = (await res.json()) as EnsemblOverlapGene[];
      // Prioritize named protein_coding and RNA genes
      const filtered = data
        .filter((g) => g.external_name && (g.biotype === "protein_coding" || chr === "MT"))
        .slice(0, 120);

      liveGenes = filtered
        .filter((g) => !curatedBySymbol.has((g.external_name || "").toUpperCase()))
        .map((g) => {
          const cleanDesc = (g.description || "")
            .replace(/\s*\[Source:.*?\]/g, "")
            .trim();
          const mid = Math.floor((g.start + g.end) / 2);
          const band = findBandAtPosition(chr, mid)?.fullName || `${chr}`;

          return {
            symbol: g.external_name || g.id,
            nameRu: cleanDesc || g.external_name || g.id,
            nameEn: cleanDesc || g.external_name || g.id,
            ensemblId: g.id,
            chromosome: chr,
            band,
            start: g.start,
            end: g.end,
            strand: g.strand === -1 ? -1 : 1,
            biotype: g.biotype,
            categoryRu: g.biotype === "protein_coding" ? "Белок-кодирующий ген (Ensembl)" : g.biotype,
            functionSummaryRu: cleanDesc
              ? `${cleanDesc}. Нажмите на ген, чтобы загрузить структуру экзонов и реальные клинические мутации из ClinVar.`
              : "Ген из базы Ensembl GRCh38. Нажмите для загрузки экзонов и вариантов ClinVar.",
            proteinRoleRu: cleanDesc || "Подробная молекулярная роль загружается при открытии карточки гена.",
            mutations: [],
            source: "live" as const,
          };
        });
    } else {
      liveStatus = "fallback";
    }
  } catch {
    liveStatus = "fallback";
  }

  const combined = [...curatedInRegion, ...liveGenes].sort((a, b) => a.start - b.start);

  return NextResponse.json({
    chromosome: chr,
    start,
    end,
    liveStatus,
    totalCount: combined.length,
    genes: combined,
  });
}
