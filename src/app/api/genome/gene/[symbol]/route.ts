import { NextRequest, NextResponse } from "next/server";
import { getCuratedGeneBySymbol } from "@/data/curated-genes-ru";
import { findBandAtPosition } from "@/data/cytobands";
import { normalizeSignificance, translateConsequence } from "@/data/genomic-glossary-ru";
import { ExonBlock, GeneRecord, MutationRecord } from "@/types/genome";

interface EnsemblTranscript {
  is_canonical?: number;
  Exon?: Array<{ id: string; start: number; end: number }>;
}

interface EnsemblLookupGene {
  id: string;
  display_name?: string;
  description?: string;
  seq_region_name: string;
  start: number;
  end: number;
  strand: 1 | -1;
  biotype: string;
  Transcript?: EnsemblTranscript[];
}

function parseReviewStars(reviewStatus?: string): number {
  const s = (reviewStatus || "").toLowerCase();
  if (s.includes("practice guideline")) return 4;
  if (s.includes("expert panel")) return 3;
  if (s.includes("multiple submitters") && s.includes("no conflicts")) return 2;
  if (s.includes("single submitter") || s.includes("conflicting")) return 1;
  return 0;
}

function formatGnomadMaf(af?: number): string | undefined {
  if (typeof af !== "number" || Number.isNaN(af)) return undefined;
  if (af === 0) return "< 0.0001% (ультраредкая)";
  if (af >= 0.01) return `${(af * 100).toFixed(2)}%`;
  const oneIn = Math.round(1 / af);
  return `${(af * 100).toFixed(4)}% (~1 из ${oneIn.toLocaleString("ru-RU")})`;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await context.params;
  const cleanSymbol = decodeURIComponent(symbol).trim();
  const curated = getCuratedGeneBySymbol(cleanSymbol);

  let exons: ExonBlock[] = curated?.exons || [];
  let ensemblMeta: EnsemblLookupGene | null = null;
  let myGeneSummary = "";
  let myGeneOmim = curated?.omimId;
  let myGeneName = "";
  let liveMutations: MutationRecord[] = [];
  let liveStatus: "ok" | "partial" | "fallback" = "ok";

  // 1. Fetch Ensembl canonical exons + MyGene summary + MyVariant ClinVar in parallel
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8500);

  const [ensemblRes, myGeneRes, myVariantRes] = await Promise.allSettled([
    fetch(
      `https://rest.ensembl.org/lookup/symbol/homo_sapiens/${encodeURIComponent(
        cleanSymbol
      )}?expand=1;content-type=application/json`,
      {
        headers: { Accept: "application/json", "User-Agent": "HumanGenomeAtlas/1.0" },
        next: { revalidate: 86400 },
        signal: controller.signal,
      }
    ),
    fetch(
      `https://mygene.info/v3/query?q=symbol:${encodeURIComponent(
        cleanSymbol
      )}&species=human&fields=name,summary,MIM,map_location&size=1`,
      { next: { revalidate: 86400 }, signal: controller.signal }
    ),
    fetch(
      `https://myvariant.info/v1/query?q=clinvar.gene.symbol:${encodeURIComponent(
        cleanSymbol
      )}%20AND%20_exists_:clinvar.rcv&size=35&assembly=hg38&fields=clinvar,dbsnp,gnomad_exome.af.af,gnomad_genome.af.af,snpeff`,
      { next: { revalidate: 86400 }, signal: controller.signal }
    ),
  ]);
  clearTimeout(timeout);

  // Parse Ensembl lookup
  if (ensemblRes.status === "fulfilled" && ensemblRes.value.ok) {
    try {
      const data = (await ensemblRes.value.json()) as EnsemblLookupGene;
      ensemblMeta = data;
      const transcripts = data.Transcript || [];
      const canonical =
        transcripts.find((t) => t.is_canonical === 1) || transcripts[0];
      if (canonical?.Exon && canonical.Exon.length > 0) {
        exons = canonical.Exon.map((ex, idx) => ({
          rank: idx + 1,
          start: ex.start,
          end: ex.end,
          id: ex.id,
        })).sort((a, b) => a.start - b.start);
      }
    } catch {
      liveStatus = "partial";
    }
  } else {
    liveStatus = "partial";
  }

  // Parse MyGene info
  if (myGeneRes.status === "fulfilled" && myGeneRes.value.ok) {
    try {
      const mg = await myGeneRes.value.json();
      const hit = mg.hits?.[0];
      if (hit) {
        myGeneSummary = hit.summary || "";
        myGeneName = hit.name || "";
        if (!myGeneOmim && hit.MIM) {
          myGeneOmim = Array.isArray(hit.MIM) ? hit.MIM[0] : String(hit.MIM);
        }
      }
    } catch {
      // ignore
    }
  }

  // Parse MyVariant (ClinVar + dbSNP + gnomAD)
  if (myVariantRes.status === "fulfilled" && myVariantRes.value.ok) {
    try {
      const mv = await myVariantRes.value.json();
      const hits = Array.isArray(mv.hits) ? mv.hits : [];
      const seenPositions = new Set<string>(
        (curated?.mutations || []).map((m) => `${m.position}:${m.alt}`)
      );

      for (const hit of hits) {
        const cv = hit.clinvar;
        if (!cv) continue;
        const pos = Number(cv.hg38?.start || hit.dbsnp?.hg38?.start);
        if (!pos || Number.isNaN(pos)) continue;

        const ref = cv.ref || hit.dbsnp?.ref || "?";
        const alt = cv.alt || hit.dbsnp?.alt || "?";
        const dedupeKey = `${pos}:${alt}`;
        if (seenPositions.has(dedupeKey)) continue;
        seenPositions.add(dedupeKey);

        const rcvList = Array.isArray(cv.rcv) ? cv.rcv : cv.rcv ? [cv.rcv] : [];
        const primaryRcv =
          rcvList.find((r: { clinical_significance?: string }) =>
            (r.clinical_significance || "").toLowerCase().includes("pathogenic")
          ) || rcvList[0];

        const rawSig = primaryRcv?.clinical_significance || "Uncertain significance";
        const normSig = normalizeSignificance(rawSig);

        const condRaw = primaryRcv?.conditions;
        let condName = "Клинически значимый вариант (ClinVar)";
        if (Array.isArray(condRaw)) {
          condName = condRaw[0]?.name || condName;
        } else if (condRaw?.name) {
          condName = condRaw.name;
        }
        if (condName.toLowerCase() === "not provided" || condName.toLowerCase() === "not specified") {
          condName = `Наследственное состояние, связанное с геном ${cleanSymbol}`;
        }

        const snpAnn = Array.isArray(hit.snpeff?.ann)
          ? hit.snpeff.ann[0]
          : hit.snpeff?.ann;
        const rawConseq =
          snpAnn?.effect ||
          cv.type ||
          "sequence_variant";
        const translatedConseq = translateConsequence(rawConseq);

        const hgvsC =
          (Array.isArray(cv.hgvs?.coding) ? cv.hgvs.coding[0] : cv.hgvs?.coding) ||
          snpAnn?.hgvs_c ||
          undefined;
        const hgvsP =
          (Array.isArray(cv.hgvs?.protein) ? cv.hgvs.protein[0] : cv.hgvs?.protein) ||
          snpAnn?.hgvs_p ||
          undefined;

        const af =
          hit.gnomad_exome?.af?.af ??
          hit.gnomad_genome?.af?.af;

        const rsId = cv.rsid || hit.dbsnp?.rsid;
        const stars = parseReviewStars(primaryRcv?.review_status);

        const outcomeSummaryRu =
          normSig.code === "pathogenic" || normSig.code === "likely_pathogenic"
            ? `Клинически значимый вариант (${normSig.labelRu.toLowerCase()}), ассоциированный с состоянием «${condName}». ${translatedConseq.explanation}`
            : normSig.code === "risk_factor"
            ? `Вариант ассоциирован с повышенной предрасположенностью («${condName}»). ${translatedConseq.explanation}`
            : normSig.code === "drug_response"
            ? `Фармакогенетический вариант, влияющий на ответ организма на препараты («${condName}»).`
            : `Зарегистрированный в ClinVar вариант в гене ${cleanSymbol} (${normSig.labelRu.toLowerCase()}). ${translatedConseq.explanation}`;

        liveMutations.push({
          id: `live-${cv.variant_id || pos}-${alt}`,
          geneSymbol: cleanSymbol.toUpperCase(),
          chromosome: String(cv.chrom || curated?.chromosome || ensemblMeta?.seq_region_name || ""),
          position: pos,
          ref,
          alt,
          rsId: rsId ? (String(rsId).startsWith("rs") ? String(rsId) : `rs${rsId}`) : undefined,
          hgvsC: hgvsC ? String(hgvsC).split(":").pop() : undefined,
          hgvsP: hgvsP ? String(hgvsP).split(":").pop() : undefined,
          consequence: rawConseq,
          consequenceRu: translatedConseq.label,
          significance: normSig.code,
          significanceRu: normSig.labelRu,
          clinvarId: cv.variant_id ? String(cv.variant_id) : undefined,
          clinvarStars: stars,
          gnomadMaf: formatGnomadMaf(af),
          conditionRu: condName,
          conditionEn: condName,
          outcomeSummaryRu,
          mechanismRu: translatedConseq.explanation,
          symptomsRu: [
            `Зарегистрированная ассоциация ClinVar: ${condName}`,
            `Тип изменения ДНК: ${translatedConseq.label}`,
          ],
          affectedSystemsRu: [curated?.categoryRu || "Клиническая генетика (ClinVar)"],
          inheritanceRu: "Зависит от варианта",
          source: "live",
        });
      }

      // Sort live mutations: pathogenic first, then likely_pathogenic, risk_factor, etc.
      const order: Record<string, number> = {
        pathogenic: 0,
        likely_pathogenic: 1,
        risk_factor: 2,
        drug_response: 3,
        uncertain: 4,
        benign: 5,
      };
      liveMutations.sort(
        (a, b) => (order[a.significance] ?? 9) - (order[b.significance] ?? 9)
      );
      liveMutations = liveMutations.slice(0, 24);
    } catch {
      liveStatus = curated ? "partial" : "fallback";
    }
  } else {
    liveStatus = curated ? "partial" : "fallback";
  }

  if (!curated && !ensemblMeta) {
    return NextResponse.json(
      { error: `Ген ${cleanSymbol} не найден в локальной базе и Ensembl.` },
      { status: 404 }
    );
  }

  const chr = curated?.chromosome || ensemblMeta?.seq_region_name || "1";
  const start = curated?.start || ensemblMeta?.start || 1;
  const end = curated?.end || ensemblMeta?.end || 1000;
  const band =
    curated?.band ||
    findBandAtPosition(chr, Math.floor((start + end) / 2))?.fullName ||
    chr;

  const mergedGene: GeneRecord = curated
    ? {
        ...curated,
        ensemblId: curated.ensemblId || ensemblMeta?.id,
        exons: exons.length > 0 ? exons : curated.exons,
        mutations: [...curated.mutations, ...liveMutations],
      }
    : {
        symbol: ensemblMeta?.display_name || cleanSymbol.toUpperCase(),
        nameRu: myGeneName || ensemblMeta?.description?.replace(/\s*\[Source:.*?\]/g, "") || cleanSymbol,
        nameEn: myGeneName || ensemblMeta?.description?.replace(/\s*\[Source:.*?\]/g, "") || cleanSymbol,
        ensemblId: ensemblMeta?.id,
        chromosome: chr,
        band,
        start,
        end,
        strand: ensemblMeta?.strand === -1 ? -1 : 1,
        biotype: ensemblMeta?.biotype || "protein_coding",
        categoryRu: "Данные Ensembl + ClinVar",
        functionSummaryRu:
          myGeneSummary ||
          `${myGeneName || cleanSymbol} — белок-кодирующий ген человека на хромосоме ${chr} (локус ${band}, сборка GRCh38).`,
        proteinRoleRu:
          myGeneSummary ||
          "Подробная биологическая аннотация доступна в карточках Ensembl и OMIM.",
        exons,
        mutations: liveMutations,
        source: "live",
        omimId: myGeneOmim,
      };

  return NextResponse.json({
    liveStatus,
    gene: mergedGene,
  });
}
