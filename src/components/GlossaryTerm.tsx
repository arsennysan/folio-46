"use client";

import React, { useState } from "react";

export const GLOSSARY_DEFINITIONS: Record<string, { title: string; desc: string }> = {
  "хаускипинг-гены": {
    title: "Хаускипинг-гены (гены «домашнего хозяйства»)",
    desc: "Гены, которые постоянно и активно работают почти во всех клетках тела (например, GAPDH, ACTB, рибосомные белки), обеспечивая базовый обмен веществ и выживание клетки.",
  },
  эухроматин: {
    title: "Эухроматин (светлые G-бэнды)",
    desc: "Рыхло упакованная ДНК, богатая активными генами — ферменты транскрипции легко считывают с неё информацию.",
  },
  гетерохроматин: {
    title: "Гетерохроматин (плотные бэнды)",
    desc: "Плотно скрученные участки хромосомы с малым количеством активных генов, выполняющие структурную и защитную роль.",
  },
  центромера: {
    title: "Центромера",
    desc: "Перетяжка хромосомы, за которую цепляются нити веретена деления, чтобы точно разделить хромосомы между дочерними клетками.",
  },
  сплайсинг: {
    title: "Сплайсинг мРНК",
    desc: "Процесс «монтажа» РНК, при котором клетка вырезает некодирующие интроны и склеивает кодирующие экзоны в готовую инструкцию для белка.",
  },
  hgvs: {
    title: "Нотация HGVS (c. и p.)",
    desc: "Международный стандарт записи мутаций: c. показывает точную замену в кодирующей ДНК (например, c.665C>T), а p. — изменение аминокислоты в белке (p.Ala222Val).",
  },
  "gnomad maf": {
    title: "gnomAD MAF (частота аллеля)",
    desc: "Насколько часто данная мутация встречается среди сотен тысяч здоровых людей в мире. Патогенные варианты обычно ультраредкие (< 0.01%).",
  },
  clinvar: {
    title: "NCBI ClinVar (звёзды ★)",
    desc: "Крупнейшая международная база клинической значимости вариантов ДНК. Чем больше звёзд (1–4), тем выше консенсус независимых лабораторий и экспертов.",
  },
  экзоны: {
    title: "Экзоны и интроны",
    desc: "Экзоны — смысловые «кирпичики» гена, из которых собирается белок; интроны — промежуточные вставки между ними, вырезаемые при созревании мРНК.",
  },
  импринтинг: {
    title: "Геномный импринтинг",
    desc: "Эпигенетический механизм, при котором ген работает только на отцовской либо только на материнской хромосоме, а вторая копия «выключена» метилированием.",
  },
  теломеры: {
    title: "Теломеры (повторы TTAGGG)",
    desc: "Защитные «колпачки» на самых концах хромосом, предохраняющие ДНК от разрушения и слипания друг с другом.",
  },
};

interface GlossaryTermProps {
  term: keyof typeof GLOSSARY_DEFINITIONS;
  children?: React.ReactNode;
}

export function GlossaryTerm({ term, children }: GlossaryTermProps) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY_DEFINITIONS[term];
  if (!entry) return <>{children || term}</>;

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      tabIndex={0}
    >
      <span className="cursor-help border-b border-dotted border-[#0F4C81]/70 text-[#0F4C81] font-medium">
        {children || term}
      </span>
      {open && (
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-64 -translate-x-1/2 rounded-xl border border-[#CBD5E1] bg-white p-3 text-left shadow-lg"
        >
          <span className="block text-[11px] font-bold text-[#111827]">{entry.title}</span>
          <span className="mt-1 block text-[11px] font-normal leading-relaxed text-[#475569]">
            {entry.desc}
          </span>
        </span>
      )}
    </span>
  );
}
