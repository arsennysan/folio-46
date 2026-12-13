import fs from "node:fs";
import path from "node:path";

const VALID_CHROMS = new Set([
  "1","2","3","4","5","6","7","8","9","10","11","12",
  "13","14","15","16","17","18","19","20","21","22","X","Y"
]);

async function main() {
  const url = "https://rest.ensembl.org/info/assembly/homo_sapiens?bands=1&content-type=application/json";
  console.log("Fetching GRCh38 cytogenetic bands from Ensembl...");
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "HumanGenomeAtlas/1.0" },
  });
  if (!res.ok) {
    throw new Error(`Ensembl returned HTTP ${res.status}`);
  }
  const json = await res.json();
  const result = {};

  for (const region of json.top_level_region || []) {
    if (region.coord_system !== "chromosome" || !VALID_CHROMS.has(region.name)) continue;
    const bands = (region.bands || [])
      .map((b) => ({
        name: b.id,
        fullName: `${region.name}${b.id}`,
        start: b.start,
        end: b.end,
        stain: b.stain || "gneg",
        arm: b.id.startsWith("p") ? "p" : "q",
      }))
      .sort((a, b) => a.start - b.start);
    result[region.name] = bands;
  }

  // Add mitochondrial DNA functional segments as bands for circular viewer
  result["MT"] = [
    { name: "D-loop", fullName: "MT:D-loop", start: 1, end: 576, stain: "acen", arm: "mt" },
    { name: "rRNA", fullName: "MT:rRNA", start: 648, end: 3229, stain: "gpos50", arm: "mt" },
    { name: "tRNA-Leu", fullName: "MT:TL1", start: 3230, end: 3304, stain: "gpos100", arm: "mt" },
    { name: "ND1-ND2", fullName: "MT:ND1-ND2", start: 3307, end: 5511, stain: "gpos25", arm: "mt" },
    { name: "CO1-CO3", fullName: "MT:CO1-CO3", start: 5904, end: 9990, stain: "gpos75", arm: "mt" },
    { name: "ND3-ND5", fullName: "MT:ND3-ND5", start: 10059, end: 14148, stain: "gpos50", arm: "mt" },
    { name: "CYB", fullName: "MT:CYB", start: 14747, end: 15887, stain: "gpos100", arm: "mt" },
    { name: "Control", fullName: "MT:Control", start: 16024, end: 16569, stain: "acen", arm: "mt" },
  ];

  const outPath = path.resolve("src/data/cytobands-grch38.json");
  fs.writeFileSync(outPath, JSON.stringify(result), "utf-8");
  const totalBands = Object.values(result).reduce((sum, arr) => sum + arr.length, 0);
  console.log(`Saved ${totalBands} bands across ${Object.keys(result).length} chromosomes to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
