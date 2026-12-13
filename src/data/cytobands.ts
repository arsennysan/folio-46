import rawBands from "./cytobands-grch38.json";
import { CytoBand, CytoStain } from "@/types/genome";

const BANDS_MAP = rawBands as Record<string, CytoBand[]>;

export function getCytoBands(chromosome: string): CytoBand[] {
  return BANDS_MAP[chromosome] || [];
}

export function getBandColor(stain: CytoStain): string {
  switch (stain) {
    case "gneg":
      return "#FFFFFF";
    case "gpos25":
      return "#CBD5E1";
    case "gpos50":
      return "#94A3B8";
    case "gpos75":
      return "#475569";
    case "gpos100":
      return "#1E293B";
    case "acen":
      return "#C2410C";
    case "gvar":
      return "#E2E8F0";
    case "stalk":
      return "#F1F5F9";
    default:
      return "#FFFFFF";
  }
}

export function findBandAtPosition(chromosome: string, position: number): CytoBand | undefined {
  const bands = getCytoBands(chromosome);
  return bands.find((b) => position >= b.start && position <= b.end);
}
