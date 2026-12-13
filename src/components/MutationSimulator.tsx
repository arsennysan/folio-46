"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Dna, RotateCcw, Zap } from "lucide-react";
import { MutationRecord } from "@/types/genome";
import { getCodonSimulation } from "@/data/visual-atlas-data";

interface MutationSimulatorProps {
  mutation: MutationRecord;
}

function complementBase(ch: string): string {
  switch (ch.toUpperCase()) {
    case "A":
      return "T";
    case "T":
      return "A";
    case "C":
      return "G";
    case "G":
      return "C";
    default:
      return "·";
  }
}

export function MutationSimulator({ mutation }: MutationSimulatorProps) {
  const [mutated, setMutated] = useState(true);
  const sim = getCodonSimulation(mutation);

  const activeDna = mutated ? sim.dnaAltTriplet : sim.dnaRefTriplet;
  const refChars = sim.dnaRefTriplet.replace(/\s/g, "").slice(0, 6).split("");
  const altChars = sim.dnaAltTriplet.replace(/\s/g, "").slice(0, 6).split("");
  const displayChars = mutated ? altChars : refChars;

  return (
    <div className="rounded-2xl border border-[#CBD5E1] bg-gradient-to-br from-[#FAF9F6] to-[#FFFFFF] p-4 sm:p-5">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0F4C81]">
            <Dna className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#111827]">
              Симулятор: «Норма → Мутация» (ДНК → Кодон → Белок)
            </div>
            <div className="text-[11px] text-[#64748B]">
              Переключайте состояние, чтобы увидеть молекулярный эффект замены
            </div>
          </div>
        </div>

        <button
          onClick={() => setMutated((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all shadow-2xs ${
            mutated
              ? "border border-[#CBD5E1] bg-white text-[#111827] hover:border-[#0F4C81]"
              : "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
          }`}
        >
          {mutated ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" />
              Вернуть норму
            </>
          ) : (
            <>
              <Zap className="h-3.5 w-3.5" />
              Внести мутацию
            </>
          )}
        </button>
      </div>

      {/* 3-Step Visual Chain */}
      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-11">
        {/* Step 1: DNA Double Strand Triplet */}
        <div className="md:col-span-4 rounded-xl border border-[#E2E8F0] bg-white p-3.5 flex flex-col justify-between">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            1. Участок ДНК (5′ → 3′)
          </div>
          <div className="my-2.5 flex items-center justify-center gap-1.5">
            {displayChars.map((ch, idx) => {
              const changed = mutated && refChars[idx] !== altChars[idx];
              return (
                <motion.div
                  key={`${idx}-${ch}-${mutated}`}
                  initial={{ scale: 0.85, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center gap-1"
                >
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-sm font-bold border ${
                      changed
                        ? "border-[#DC2626] bg-[#FEF2F2] text-[#DC2626] shadow-2xs"
                        : "border-[#CBD5E1] bg-[#FAF9F6] text-[#111827]"
                    }`}
                  >
                    {ch}
                  </span>
                  <span className="h-2 w-0.5 bg-[#CBD5E1]" />
                  <span className="flex h-6 w-8 items-center justify-center rounded-md bg-[#F8FAFC] font-mono text-[11px] text-[#64748B] border border-[#E2E8F0]">
                    {complementBase(ch)}
                  </span>
                </motion.div>
              );
            })}
          </div>
          <div className="text-center font-mono text-[11px] text-[#475569]">
            {activeDna}
          </div>
        </div>

        <div className="hidden md:flex md:col-span-1 items-center justify-center text-[#94A3B8]">
          <ArrowRight className="h-4 w-4" />
        </div>

        {/* Step 2: mRNA Codon -> Amino Acid */}
        <div className="md:col-span-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 flex flex-col justify-between">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            2. Кодон мРНК → Аминокислота
          </div>
          <div className="my-2 text-center">
            <motion.div
              key={`mrna-${mutated}`}
              initial={{ opacity: 0.4, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              className={`inline-block rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                mutated
                  ? "bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]"
                  : "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
              }`}
            >
              {mutated ? sim.mrnaAlt : sim.mrnaRef}
            </motion.div>
            <div className="mt-2 text-xs font-semibold text-[#111827]">
              {mutated ? sim.aaAlt : sim.aaRef}
            </div>
          </div>
          <div className="text-center text-[10px] text-[#64748B]">
            {mutated ? "Изменённая сборка" : "Штатный синтез"}
          </div>
        </div>

        <div className="hidden md:flex md:col-span-1 items-center justify-center text-[#94A3B8]">
          <ArrowRight className="h-4 w-4" />
        </div>

        {/* Step 3: Protein Conformation Visual */}
        <div
          className={`md:col-span-2 rounded-xl border p-3.5 flex flex-col items-center justify-between text-center transition-colors ${
            mutated
              ? "border-[#FECACA] bg-[#FEF2F2]/60"
              : "border-[#A7F3D0] bg-[#ECFDF5]/60"
          }`}
        >
          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            3. Белок
          </div>
          <svg viewBox="0 0 80 46" className="my-1.5 h-11 w-20">
            {mutated ? (
              sim.isStopOrFrameshift ? (
                <g>
                  <motion.path
                    d="M 8 24 Q 20 8 32 24 T 46 24"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="4"
                    strokeLinecap="round"
                    initial={{ pathLength: 0.2 }}
                    animate={{ pathLength: 1 }}
                  />
                  <line x1="54" y1="14" x2="68" y2="34" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
                  <line x1="68" y1="14" x2="54" y2="34" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
                </g>
              ) : (
                <motion.path
                  d="M 8 24 C 18 4, 28 42, 42 18 C 52 6, 62 40, 72 22"
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="4"
                  strokeLinecap="round"
                  initial={{ pathLength: 0.3 }}
                  animate={{ pathLength: 1 }}
                />
              )
            ) : (
              <motion.path
                d="M 8 24 C 18 8, 28 8, 38 24 C 48 40, 58 40, 72 24"
                fill="none"
                stroke="#059669"
                strokeWidth="4.2"
                strokeLinecap="round"
                initial={{ pathLength: 0.3 }}
                animate={{ pathLength: 1 }}
              />
            )}
          </svg>
          <div
            className={`text-[10px] font-semibold leading-tight ${
              mutated ? "text-[#B91C1C]" : "text-[#047857]"
            }`}
          >
            {mutated ? "Нарушение формы" : "Нормальная форма"}
          </div>
        </div>
      </div>

      {/* Caption explaining exact folding/functional result */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5 text-xs">
        <span className="font-semibold text-[#111827]">
          {mutated ? sim.effectBadgeRu : "Здоровая последовательность (дикий тип)"}
        </span>
        <span className="text-[#475569]">
          {mutated
            ? sim.proteinImpactRu
            : "Белок сворачивается в правильную пространственную структуру и полностью выполняет свою функцию в клетке."}
        </span>
      </div>
    </div>
  );
}
