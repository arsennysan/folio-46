"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Dna,
  ExternalLink,
  FlaskConical,
  HeartPulse,
  Microscope,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { GeneRecord, MutationRecord } from "@/types/genome";
import { BIOTYPE_RU, SIGNIFICANCE_STYLES } from "@/data/genomic-glossary-ru";
import { formatCoord } from "@/data/chromosomes";
import { MutationSimulator } from "@/components/MutationSimulator";
import { InheritancePedigreeSimulator } from "@/components/InheritancePedigreeSimulator";
import { GlossaryTerm } from "@/components/GlossaryTerm";

interface MutationDossierPanelProps {
  gene: GeneRecord;
  mutation: MutationRecord | null;
}

export function MutationDossierPanel({ gene, mutation }: MutationDossierPanelProps) {
  const [tab, setTab] = useState<"plain" | "simulator" | "pedigree" | "pro">("plain");
  const sigStyle = mutation ? SIGNIFICANCE_STYLES[mutation.significance] : null;

  return (
    <motion.div
      key={`${gene.symbol}-${mutation?.id || "none"}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="rounded-2xl border border-[#CBD5E1] bg-white shadow-xs overflow-hidden"
    >
      {/* Top Bar with Dual-Level Mode Switcher */}
      <div className="flex flex-col justify-between gap-3 border-b border-[#E2E8F0] bg-[#FAF9F6] px-5 py-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-[#CBD5E1]">
            {tab === "plain" ? (
              <BookOpen className="h-4 w-4 text-[#0F4C81]" />
            ) : (
              <Microscope className="h-4 w-4 text-[#0F4C81]" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#111827]">
              Клиническое досье: <span className="font-mono text-[#0F4C81]">{gene.symbol}</span>
            </h3>
            <div className="text-[11px] text-[#64748B]">
              Источник:{" "}
              {mutation?.source === "live" || gene.source === "live"
                ? "Живые базы Ensembl + ClinVar (перевод RU)"
                : "Курируемый медицинский атлас (RU)"}
            </div>
          </div>
        </div>

        {/* 4-Tab Editorial Switcher (Zero Long Scrolling) */}
        <div className="inline-flex flex-wrap rounded-xl bg-[#EEEDE8] p-1 gap-0.5">
          <button
            onClick={() => setTab("plain")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              tab === "plain"
                ? "bg-white text-[#0F4C81] shadow-2xs"
                : "text-[#475569] hover:text-[#111827]"
            }`}
          >
            <HeartPulse className="h-3.5 w-3.5" />
            О болезни
          </button>
          <button
            onClick={() => setTab("simulator")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              tab === "simulator"
                ? "bg-white text-[#0F4C81] shadow-2xs"
                : "text-[#475569] hover:text-[#111827]"
            }`}
          >
            <Dna className="h-3.5 w-3.5" />
            Симулятор ДНК
          </button>
          <button
            onClick={() => setTab("pedigree")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              tab === "pedigree"
                ? "bg-white text-[#0F4C81] shadow-2xs"
                : "text-[#475569] hover:text-[#111827]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Родословная
          </button>
          <button
            onClick={() => setTab("pro")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
              tab === "pro"
                ? "bg-[#111827] text-white shadow-2xs"
                : "text-[#475569] hover:text-[#111827]"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Профи
          </button>
        </div>
      </div>

      {/* TAB 1: PLAIN LANGUAGE ("Понятно о главном") */}
      {tab === "plain" && (
        <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
          {/* Left Column: Healthy Gene Function */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-[#F4F3EF] p-4 sm:p-5">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0F4C81]">
                <ShieldCheck className="h-4 w-4" />
                За что отвечает ген в норме
              </div>
              <div className="text-[15px] font-semibold text-[#111827]">{gene.nameRu}</div>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#334155]">
                {gene.functionSummaryRu}
              </p>
              <div className="mt-3 border-t border-[#E2E8F0] pt-2.5 text-xs leading-relaxed text-[#64748B]">
                <strong className="text-[#475569]">Роль белка:</strong> {gene.proteinRoleRu}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-lg bg-[#F4F3EF] px-2.5 py-1 text-[#475569]">
                Локус: <strong className="font-mono text-[#111827]">{gene.band}</strong>
              </span>
              <span className="rounded-lg bg-[#F4F3EF] px-2.5 py-1 text-[#475569]">
                Категория: <strong className="text-[#111827]">{gene.categoryRu}</strong>
              </span>
            </div>
          </div>

          {/* Right Column: What the Selected Mutation Leads To */}
          <div className="lg:col-span-7">
            {mutation && sigStyle ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#FAF9F6] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sigStyle.badgeBg} ${sigStyle.badgeText} ${sigStyle.badgeBorder}`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {mutation.significanceRu}
                    </span>
                    <span className="font-mono text-xs text-[#64748B]">
                      {mutation.hgvsP || mutation.hgvsC || mutation.rsId}
                    </span>
                  </div>

                  <h4 className="mt-3 font-serif text-xl font-medium text-[#111827]">
                    К чему приводит: {mutation.conditionRu}
                  </h4>
                  {mutation.conditionEn && mutation.conditionEn !== mutation.conditionRu && (
                    <div className="mt-0.5 text-xs italic text-[#64748B]">
                      {mutation.conditionEn}
                    </div>
                  )}

                  <p className="mt-3 text-[14px] leading-relaxed text-[#1E293B]">
                    {mutation.outcomeSummaryRu}
                  </p>

                  {/* Mechanism */}
                  <div className="mt-4 rounded-xl bg-white p-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569]">
                      Молекулярный механизм поломки
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-[#334155]">
                      {mutation.mechanismRu}
                    </p>
                  </div>

                  {/* Symptoms & Inheritance */}
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                        <Activity className="h-3.5 w-3.5 text-[#DC2626]" />
                        Основные проявления
                      </div>
                      <ul className="space-y-1.5 text-[13px] text-[#475569]">
                        {mutation.symptomsRu.map((s, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#94A3B8]" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="text-xs font-semibold text-[#111827]">
                          Затрагиваемые системы
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {mutation.affectedSystemsRu.map((sys) => (
                            <span
                              key={sys}
                              className="rounded-md bg-white px-2.5 py-0.5 text-xs text-[#334155]"
                            >
                              {sys}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-[#111827]">
                          Тип наследования
                        </div>
                        <div className="mt-1 text-[13px] text-[#475569]">
                          {mutation.inheritanceRu}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAF9F6] p-6 text-center text-xs text-[#64748B]">
                Выберите точку мутации на диаграмме выше, чтобы увидеть её подробное клиническое
                значение.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: DNA -> CODON -> PROTEIN SIMULATOR */}
      {tab === "simulator" && (
        <div className="p-5 sm:p-6">
          {mutation ? (
            <MutationSimulator mutation={mutation} />
          ) : (
            <div className="rounded-xl bg-[#FAF9F6] p-6 text-center text-xs text-[#64748B]">
              Выберите точку мутации на диаграмме выше, чтобы запустить молекулярный симулятор.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: FAMILY PEDIGREE CALCULATOR */}
      {tab === "pedigree" && (
        <div className="p-5 sm:p-6">
          {mutation ? (
            <InheritancePedigreeSimulator mutation={mutation} />
          ) : (
            <div className="rounded-xl bg-[#FAF9F6] p-6 text-center text-xs text-[#64748B]">
              Выберите точку мутации выше, чтобы рассчитать вероятности наследования в семье.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BIOINFORMATICS / PRO ("Профи") */}
      {tab === "pro" && (
        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#FAF9F6] p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Координата GRCh38
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-[#111827]">
                {mutation
                  ? `chr${mutation.chromosome}:${formatCoord(mutation.position)}`
                  : `chr${gene.chromosome}:${formatCoord(gene.start)}`}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                Локус {gene.band} · Цепь {gene.strand === 1 ? "(+)" : "(−)"}
              </div>
            </div>

            <div className="rounded-xl bg-[#F4F3EF] p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Замена / <GlossaryTerm term="hgvs">HGVS</GlossaryTerm>
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-[#111827]">
                {mutation ? `${mutation.ref} → ${mutation.alt}` : "—"}
              </div>
              <div className="mt-0.5 truncate font-mono text-[11px] text-[#475569]">
                {mutation?.hgvsC || "—"} {mutation?.hgvsP ? `(${mutation.hgvsP})` : ""}
              </div>
            </div>

            <div className="rounded-xl bg-[#F4F3EF] p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                dbSNP rsID / <GlossaryTerm term="gnomad maf">gnomAD MAF</GlossaryTerm>
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-[#0F4C81]">
                {mutation?.rsId || "Не присвоен"}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[#475569]">
                Частота: {mutation?.gnomadMaf || "Нет данных gnomAD"}
              </div>
            </div>

            <div className="rounded-xl bg-[#F4F3EF] p-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                <GlossaryTerm term="clinvar">ClinVar</GlossaryTerm> Статус и Ревью
              </div>
              <div className="mt-1 text-sm font-semibold text-[#111827]">
                {mutation?.significanceRu || "—"}
              </div>
              <div className="mt-1 flex items-center gap-0.5">
                {[1, 2, 3, 4].map((star) => (
                  <Star
                    key={star}
                    className={`h-3.5 w-3.5 ${
                      (mutation?.clinvarStars || 0) >= star
                        ? "fill-[#D97706] text-[#D97706]"
                        : "text-[#CBD5E1]"
                    }`}
                  />
                ))}
                {mutation?.clinvarId && (
                  <span className="ml-1.5 font-mono text-[10px] text-[#64748B]">
                    VCV/ID: {mutation.clinvarId}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Detailed Technical Metadata Table */}
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-[#E2E8F0]">
                <tr className="bg-white">
                  <td className="w-48 bg-[#FAF9F6] px-4 py-2.5 font-medium text-[#475569]">
                    Ensembl Gene ID
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#111827]">
                    {gene.ensemblId || "—"} ({BIOTYPE_RU[gene.biotype] || gene.biotype})
                  </td>
                </tr>
                <tr className="bg-white">
                  <td className="bg-[#FAF9F6] px-4 py-2.5 font-medium text-[#475569]">
                    Границы гена (GRCh38)
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[#111827]">
                    chr{gene.chromosome}:{formatCoord(gene.start)}–{formatCoord(gene.end)}
                  </td>
                </tr>
                {mutation && (
                  <>
                    <tr className="bg-white">
                      <td className="bg-[#FAF9F6] px-4 py-2.5 font-medium text-[#475569]">
                        Молекулярное последствие
                      </td>
                      <td className="px-4 py-2.5 text-[#111827]">
                        <span className="font-mono text-[#0F4C81]">{mutation.consequence}</span> —{" "}
                        {mutation.consequenceRu}
                      </td>
                    </tr>
                    <tr className="bg-white">
                      <td className="bg-[#FAF9F6] px-4 py-2.5 font-medium text-[#475569]">
                        OMIM / Международное название
                      </td>
                      <td className="px-4 py-2.5 text-[#111827]">
                        {gene.omimId ? `OMIM:${gene.omimId} · ` : ""}
                        {mutation.conditionEn || mutation.conditionRu}
                      </td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>

          {/* External Primary Scientific Database Links */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {gene.ensemblId && (
              <a
                href={`https://www.ensembl.org/Homo_sapiens/Gene/Summary?g=${gene.ensemblId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
              >
                Ensembl ({gene.ensemblId})
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {mutation?.clinvarId && (
              <a
                href={`https://www.ncbi.nlm.nih.gov/clinvar/variation/${mutation.clinvarId}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
              >
                NCBI ClinVar
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {mutation?.rsId && (
              <a
                href={`https://gnomad.broadinstitute.org/variant/${mutation.chromosome}-${mutation.position}-${mutation.ref}-${mutation.alt}?dataset=gnomad_r4`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
              >
                gnomAD v4
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {gene.omimId && (
              <a
                href={`https://omim.org/entry/${gene.omimId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:border-[#0F4C81] hover:text-[#0F4C81]"
              >
                OMIM #{gene.omimId}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
