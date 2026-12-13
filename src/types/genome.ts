export type CytoStain =
  | "gneg"
  | "gpos25"
  | "gpos50"
  | "gpos75"
  | "gpos100"
  | "acen"
  | "gvar"
  | "stalk";

export interface CytoBand {
  name: string; // e.g. "p36.33"
  fullName: string; // e.g. "1p36.33"
  start: number; // 0-based or 1-based bp in GRCh38
  end: number;
  stain: CytoStain;
  arm: "p" | "q" | "mt";
}

export interface ChromosomeMeta {
  id: string; // "1".."22", "X", "Y", "MT"
  label: string; // "Хромосома 1", "Хромосома X", "мтДНК"
  shortLabel: string; // "1", "X", "MT"
  length: number; // bp in GRCh38
  centromereStart: number; // bp (0 for MT)
  centromereEnd: number; // bp (0 for MT)
  proteinCodingGenes: number;
  isSexChromosome?: boolean;
  isMitochondrial?: boolean;
  summaryRu: string;
  notableFactsRu: string;
}

export type ClinicalSignificance =
  | "pathogenic"
  | "likely_pathogenic"
  | "risk_factor"
  | "drug_response"
  | "uncertain"
  | "benign";

export type InheritanceMode =
  | "Аутосомно-доминантное"
  | "Аутосомно-рецессивное"
  | "X-сцепленное рецессивное"
  | "X-сцепленное доминантное"
  | "Y-сцепленное"
  | "Митохондриальное (по материнской линии)"
  | "Соматическое (приобретённое)"
  | "Многофакторное / предрасположенность"
  | "Зависит от варианта";

export interface ExonBlock {
  rank: number;
  start: number;
  end: number;
  id?: string;
}

export interface MutationRecord {
  id: string;
  geneSymbol: string;
  chromosome: string;
  position: number; // GRCh38 genomic coordinate
  ref: string;
  alt: string;
  rsId?: string;
  hgvsC?: string; // e.g. c.665C>T
  hgvsP?: string; // e.g. p.Ala222Val
  consequence: string; // e.g. "missense_variant"
  consequenceRu: string;
  significance: ClinicalSignificance;
  significanceRu: string;
  clinvarId?: string;
  clinvarStars?: number; // 0..4
  gnomadMaf?: string; // e.g. "0.00012 (1 из 8 300)" or "31.2%"
  // Plain-language Russian explanation ("Понятно о главном")
  conditionRu: string;
  conditionEn?: string;
  outcomeSummaryRu: string;
  mechanismRu: string;
  symptomsRu: string[];
  affectedSystemsRu: string[];
  inheritanceRu: InheritanceMode | string;
  source: "curated" | "live";
  omimId?: string;
}

export interface GeneRecord {
  symbol: string;
  nameRu: string;
  nameEn: string;
  ensemblId?: string;
  chromosome: string;
  band: string; // e.g. "1p36.22"
  start: number;
  end: number;
  strand: 1 | -1;
  biotype: string; // "protein_coding", "tRNA", etc.
  categoryRu: string; // e.g. "Онкология", "Кардиология", "Неврология", "Обмен веществ"
  functionSummaryRu: string;
  proteinRoleRu: string;
  exons?: ExonBlock[];
  mutations: MutationRecord[];
  source: "curated" | "live";
  omimId?: string;
}

export type ZoomLevel = "karyotype" | "chromosome" | "locus" | "gene";
