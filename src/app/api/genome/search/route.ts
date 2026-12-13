import { NextRequest, NextResponse } from "next/server";
import { CURATED_GENES } from "@/data/curated-genes-ru";
import { HUMAN_CHROMOSOMES } from "@/data/chromosomes";

export interface SearchHit {
  type: "chromosome" | "gene";
  id: string;
  title: string;
  subtitle: string;
  chromosome: string;
  band?: string;
  source: "curated" | "live";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  if (!q) {
    return NextResponse.json({ hits: [] });
  }

  const lower = q.toLowerCase();
  const hits: SearchHit[] = [];

  // 1. Match chromosomes
  for (const chr of HUMAN_CHROMOSOMES) {
    if (
      chr.id.toLowerCase() === lower ||
      chr.label.toLowerCase().includes(lower) ||
      chr.shortLabel.toLowerCase() === lower
    ) {
      hits.push({
        type: "chromosome",
        id: chr.id,
        title: chr.label,
        subtitle: chr.summaryRu,
        chromosome: chr.id,
        source: "curated",
      });
    }
  }

  // 2. Match curated genes & Russian conditions
  const seenSymbols = new Set<string>();
  for (const gene of CURATED_GENES) {
    const matchGene =
      gene.symbol.toLowerCase().includes(lower) ||
      gene.nameRu.toLowerCase().includes(lower) ||
      gene.nameEn.toLowerCase().includes(lower) ||
      gene.band.toLowerCase().includes(lower) ||
      gene.categoryRu.toLowerCase().includes(lower) ||
      gene.mutations.some(
        (m) =>
          m.conditionRu.toLowerCase().includes(lower) ||
          (m.rsId && m.rsId.toLowerCase().includes(lower)) ||
          (m.hgvsP && m.hgvsP.toLowerCase().includes(lower))
      );

    if (matchGene) {
      seenSymbols.add(gene.symbol.toUpperCase());
      const firstCond = gene.mutations[0]?.conditionRu;
      hits.push({
        type: "gene",
        id: gene.symbol,
        title: `${gene.symbol} — ${gene.nameRu}`,
        subtitle: firstCond
          ? `Хр. ${gene.chromosome} (${gene.band}) · ${firstCond}`
          : `Хр. ${gene.chromosome} (${gene.band})`,
        chromosome: gene.chromosome,
        band: gene.band,
        source: "curated",
      });
    }
  }

  // 3. Live MyGene.info search for any other human gene symbol/name
  if (q.length >= 2 && hits.length < 8) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://mygene.info/v3/query?q=${encodeURIComponent(
          q
        )}&species=human&fields=symbol,name,genomic_pos.chr,map_location&size=6`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        for (const item of data.hits || []) {
          if (!item.symbol || seenSymbols.has(String(item.symbol).toUpperCase())) continue;
          const gpos = Array.isArray(item.genomic_pos)
            ? item.genomic_pos[0]
            : item.genomic_pos;
          const chr = gpos?.chr ? String(gpos.chr) : "";
          if (!chr || chr.length > 2) continue;
          seenSymbols.add(String(item.symbol).toUpperCase());
          hits.push({
            type: "gene",
            id: item.symbol,
            title: `${item.symbol} — ${item.name || "Ген человека"}`,
            subtitle: `Хр. ${chr}${item.map_location ? ` (${item.map_location})` : ""} · Ensembl / ClinVar`,
            chromosome: chr,
            band: item.map_location,
            source: "live",
          });
        }
      }
    } catch {
      // silent fallback
    }
  }

  return NextResponse.json({ hits: hits.slice(0, 10) });
}
