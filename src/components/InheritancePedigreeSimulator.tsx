"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import { MutationRecord } from "@/types/genome";

interface InheritancePedigreeSimulatorProps {
  mutation: MutationRecord;
}

type ParentGenotype = "normal" | "carrier" | "affected";

interface ChildOutcome {
  label: string;
  genotype: string;
  status: "healthy" | "carrier" | "affected";
  sex?: "F" | "M";
}

function detectInheritanceType(
  raw: string
): "AD" | "AR" | "XR" | "Y" | "MT" | "SOMATIC" | "MULTI" {
  const s = raw.toLowerCase();
  if (s.includes("соматич")) return "SOMATIC";
  if (s.includes("митохондр")) return "MT";
  if (s.includes("y-сцеп")) return "Y";
  if (s.includes("x-сцеп")) return "XR";
  if (s.includes("доминант")) return "AD";
  if (s.includes("рецессив")) return "AR";
  return "MULTI";
}

function PedigreeSymbol({
  sex,
  status,
  size = 28,
}: {
  sex: "F" | "M" | "any";
  status: "healthy" | "carrier" | "affected";
  size?: number;
}) {
  const fill = status === "affected" ? "#DC2626" : "#FFFFFF";
  const stroke = status === "affected" ? "#B91C1C" : status === "carrier" ? "#0F4C81" : "#64748B";

  if (sex === "M") {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28">
        <rect x="3" y="3" width="22" height="22" rx="4" fill={fill} stroke={stroke} strokeWidth="2" />
        {status === "carrier" && <rect x="3" y="3" width="11" height="22" rx="2" fill="#0F4C81" />}
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28">
      <circle cx="14" cy="14" r="11" fill={fill} stroke={stroke} strokeWidth="2" />
      {status === "carrier" && <path d="M 14 3 A 11 11 0 0 0 14 25 Z" fill="#0F4C81" />}
    </svg>
  );
}

export function InheritancePedigreeSimulator({
  mutation,
}: InheritancePedigreeSimulatorProps) {
  const mode = detectInheritanceType(mutation.inheritanceRu);
  const [mother, setMother] = useState<ParentGenotype>(
    mode === "AD" ? "affected" : mode === "MT" ? "affected" : "carrier"
  );
  const [father, setFather] = useState<ParentGenotype>(
    mode === "AR" ? "carrier" : mode === "Y" ? "affected" : "normal"
  );

  const result = useMemo(() => {
    if (mode === "SOMATIC") {
      return {
        note: "Эта мутация возникает соматически (приобретается в течение жизни в клетках опухоли) и не передаётся по наследству детям (риск передачи 0%).",
        children: [] as ChildOutcome[],
        affectedPct: 0,
        carrierPct: 0,
      };
    }

    if (mode === "MT") {
      const matAffected = mother !== "normal";
      const children: ChildOutcome[] = [0, 1, 2, 3].map((i) => ({
        label: matAffected ? "Унаследует мтДНК" : "Здоров",
        genotype: matAffected ? "мтДНК+" : "Норма",
        status: matAffected ? "affected" : "healthy",
        sex: i % 2 === 0 ? "F" : "M",
      }));
      return {
        note: "Митохондриальная ДНК передаётся детям строго от матери (100% детей от матери-носительницы и 0% от отца).",
        children,
        affectedPct: matAffected ? 100 : 0,
        carrierPct: 0,
      };
    }

    if (mode === "Y") {
      const patAffected = father !== "normal";
      const children: ChildOutcome[] = [
        { label: "Дочь (XX)", genotype: "XX", status: "healthy", sex: "F" },
        { label: "Дочь (XX)", genotype: "XX", status: "healthy", sex: "F" },
        {
          label: patAffected ? "Сын (XY*)" : "Сын (XY)",
          genotype: patAffected ? "XY*" : "XY",
          status: patAffected ? "affected" : "healthy",
          sex: "M",
        },
        {
          label: patAffected ? "Сын (XY*)" : "Сын (XY)",
          genotype: patAffected ? "XY*" : "XY",
          status: patAffected ? "affected" : "healthy",
          sex: "M",
        },
      ];
      return {
        note: "Y-хромосома передаётся только от отца к сыновьям (дочери не наследуют Y-сцепленные варианты).",
        children,
        affectedPct: patAffected ? 50 : 0,
        carrierPct: 0,
      };
    }

    if (mode === "XR") {
      const mAlleles = mother === "affected" ? ["X*", "X*"] : mother === "carrier" ? ["X*", "X"] : ["X", "X"];
      const fAlleles = father === "normal" ? ["X", "Y"] : ["X*", "Y"];
      const children: ChildOutcome[] = [];
      for (const ma of mAlleles) {
        for (const fa of fAlleles) {
          if (fa === "Y") {
            const aff = ma === "X*";
            children.push({
              label: aff ? "Сын: проявление" : "Сын: здоров",
              genotype: `${ma}Y`,
              status: aff ? "affected" : "healthy",
              sex: "M",
            });
          } else {
            const stars = (ma === "X*" ? 1 : 0) + (fa === "X*" ? 1 : 0);
            children.push({
              label: stars === 2 ? "Дочь: проявление" : stars === 1 ? "Дочь: носитель" : "Дочь: здорова",
              genotype: `${ma}${fa}`,
              status: stars === 2 ? "affected" : stars === 1 ? "carrier" : "healthy",
              sex: "F",
            });
          }
        }
      }
      const affectedPct = Math.round((children.filter((c) => c.status === "affected").length / 4) * 100);
      const carrierPct = Math.round((children.filter((c) => c.status === "carrier").length / 4) * 100);
      return {
        note: "При X-сцепленном рецессивном наследовании сыновья матери-носительницы имеют 50% риск заболевания, а дочери — 50% шанс стать бессимптомными носительницами.",
        children,
        affectedPct,
        carrierPct,
      };
    }

    // Autosomal (AD, AR, or MULTI)
    const getAlleles = (g: ParentGenotype) =>
      g === "affected"
        ? mode === "AD"
          ? ["A*", "a"]
          : ["a*", "a*"]
        : g === "carrier"
        ? ["A", "a*"]
        : ["A", "A"];

    const mA = getAlleles(mother);
    const fA = getAlleles(father);
    const children: ChildOutcome[] = [];

    for (const a1 of mA) {
      for (const a2 of fA) {
        const mutCount = (a1.includes("*") ? 1 : 0) + (a2.includes("*") ? 1 : 0);
        let status: ChildOutcome["status"] = "healthy";
        let label = "Здоров";
        if (mode === "AD") {
          if (mutCount >= 1) {
            status = "affected";
            label = "Унаследует вариант";
          }
        } else {
          if (mutCount === 2) {
            status = "affected";
            label = "Проявление (2 копии)";
          } else if (mutCount === 1) {
            status = "carrier";
            label = "Носитель (1 копия)";
          }
        }
        children.push({
          label,
          genotype: `${a1}/${a2}`,
          status,
          sex: children.length % 2 === 0 ? "F" : "M",
        });
      }
    }

    const affectedPct = Math.round((children.filter((c) => c.status === "affected").length / 4) * 100);
    const carrierPct = Math.round((children.filter((c) => c.status === "carrier").length / 4) * 100);
    return {
      note:
        mode === "AD"
          ? "При аутосомно-доминантном типе достаточно одной копии мутантного гена от любого из родителей (обычно риск 50%)."
          : "При аутосомно-рецессивном типе заболевание проявляется, только если ребёнок получил мутантную копию от обоих родителей (25% у двух носителей).",
      children,
      affectedPct,
      carrierPct,
    };
  }, [mode, mother, father]);

  return (
    <div className="rounded-2xl border border-[#CBD5E1] bg-[#FAF9F6] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white border border-[#CBD5E1] text-[#0F4C81]">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#111827]">
              Калькулятор наследования в семье (родословная)
            </div>
            <div className="text-[11px] text-[#64748B]">
              Тип: <strong className="text-[#0F4C81]">{mutation.inheritanceRu}</strong>
            </div>
          </div>
        </div>

        {mode !== "SOMATIC" && (
          <div className="flex items-center gap-2 text-[11px] font-mono">
            <span className="rounded-md bg-[#FEF2F2] border border-[#FECACA] px-2 py-0.5 font-semibold text-[#B91C1C]">
              Проявление: {result.affectedPct}%
            </span>
            {result.carrierPct > 0 && (
              <span className="rounded-md bg-[#EFF6FF] border border-[#BFDBFE] px-2 py-0.5 font-semibold text-[#0F4C81]">
                Носительство: {result.carrierPct}%
              </span>
            )}
          </div>
        )}
      </div>

      {mode === "SOMATIC" ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-xs text-[#475569]">
          {result.note}
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Parents Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Mother */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111827]">Мама</span>
                <PedigreeSymbol
                  sex="F"
                  status={mother === "normal" ? "healthy" : mother}
                  size={22}
                />
              </div>
              <div className="flex gap-1">
                {(
                  [
                    { id: "normal", label: "Норма" },
                    ...(mode === "AR" || mode === "XR" || mode === "MULTI"
                      ? [{ id: "carrier", label: "Носитель" }]
                      : []),
                    { id: "affected", label: "Мутация" },
                  ] as Array<{ id: ParentGenotype; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setMother(opt.id)}
                    className={`flex-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                      mother === opt.id
                        ? "bg-[#0F4C81] text-white"
                        : "bg-[#FAF9F6] text-[#475569] hover:text-[#111827]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Father */}
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111827]">Папа</span>
                <PedigreeSymbol
                  sex="M"
                  status={father === "normal" ? "healthy" : father}
                  size={22}
                />
              </div>
              <div className="flex gap-1">
                {(
                  [
                    { id: "normal", label: "Норма" },
                    ...(mode === "AR" || mode === "MULTI"
                      ? [{ id: "carrier", label: "Носитель" }]
                      : []),
                    { id: "affected", label: "Мутация" },
                  ] as Array<{ id: ParentGenotype; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setFather(opt.id)}
                    className={`flex-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
                      father === opt.id
                        ? "bg-[#0F4C81] text-white"
                        : "bg-[#FAF9F6] text-[#475569] hover:text-[#111827]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4 Offspring Outcomes */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {result.children.map((child, idx) => (
              <motion.div
                key={`${idx}-${child.genotype}-${child.status}`}
                initial={{ opacity: 0.5, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex flex-col items-center rounded-xl border p-2.5 text-center ${
                  child.status === "affected"
                    ? "border-[#FECACA] bg-[#FEF2F2]/70"
                    : child.status === "carrier"
                    ? "border-[#BFDBFE] bg-[#EFF6FF]/70"
                    : "border-[#E2E8F0] bg-white"
                }`}
              >
                <PedigreeSymbol sex={child.sex || "any"} status={child.status} size={26} />
                <div className="mt-1.5 font-mono text-[11px] font-bold text-[#111827]">
                  {child.genotype}
                </div>
                <div className="text-[10px] leading-tight text-[#475569]">{child.label}</div>
              </motion.div>
            ))}
          </div>

          <p className="text-[11px] leading-relaxed text-[#64748B]">{result.note}</p>
        </div>
      )}
    </div>
  );
}
