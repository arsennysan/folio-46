import { ClinicalSignificance } from "@/types/genome";

export const CONSEQUENCE_RU_MAP: Record<string, { label: string; explanation: string }> = {
  missense_variant: {
    label: "Миссенс-мутация (замена аминокислоты)",
    explanation: "Замена одной буквы ДНК меняет кодон, из-за чего в белок встраивается другая аминокислота. Белок может потерять стабильность или активность.",
  },
  stop_gained: {
    label: "Нонсенс-мутация (преждевременный стоп-кодон)",
    explanation: "Появляется ложный сигнал «стоп» — синтез белка обрывается раньше времени, и клетка получает укороченный нерабочий белок (или разрушает мРНК).",
  },
  frameshift_variant: {
    label: "Сдвиг рамки считывания (Frameshift)",
    explanation: "Выпадение или вставка числа букв, не кратного 3, сбивает чтение всех последующих кодонов и полностью искажает структуру белка.",
  },
  splice_donor_variant: {
    label: "Нарушение сайта сплайсинга (донор)",
    explanation: "Поломка на границе экзона и интрона мешает правильно «сшить» мРНК, приводя к пропуску целого фрагмента белка.",
  },
  splice_acceptor_variant: {
    label: "Нарушение сайта сплайсинга (акцептор)",
    explanation: "Клетка не распознаёт начало экзона при созревании мРНК, что нарушает сборку функционального белка.",
  },
  inframe_deletion: {
    label: "Делеция без сдвига рамки",
    explanation: "Выпадает одна или несколько аминокислот целиком, остальная часть белка считывается правильно, но его пространственная форма нарушается.",
  },
  inframe_insertion: {
    label: "Вставка без сдвига рамки",
    explanation: "В белок добавляются лишние аминокислоты, что может мешать его сворачиванию или связыванию с партнёрами.",
  },
  start_lost: {
    label: "Потеря старт-кодона",
    explanation: "Повреждён сигнал начала синтеза белка, из-за чего белок не синтезируется или начинается с ошибочного места.",
  },
  synonymous_variant: {
    label: "Синонимичная замена",
    explanation: "Буква ДНК изменилась, но аминокислота осталась прежней; обычно безвредна, но иногда влияет на сплайсинг.",
  },
  repeat_expansion: {
    label: "Экспансия повторов",
    explanation: "Многократное аномальное увеличение числа коротких повторов ДНК (например, CAG или CGG), вызывающее токсичность белка или выключение гена.",
  },
  regulatory_region_variant: {
    label: "Регуляторный вариант",
    explanation: "Меняет активность «выключателя» гена (промотора или энхансера), влияя на количество производимого белка.",
  },
  intron_variant: {
    label: "Интронный вариант",
    explanation: "Находится в некодирующей области между экзонами; может быть нейтральным или нарушать скрытые сайты сплайсинга.",
  },
  "3_prime_UTR_variant": {
    label: "Вариант 3'-UTR области",
    explanation: "Затрагивает регуляторный хвост мРНК, влияющий на её стабильность и время жизни в клетке.",
  },
  "5_prime_UTR_variant": {
    label: "Вариант 5'-UTR области",
    explanation: "Затрагивает начальный регуляторный участок мРНК перед старт-кодоном.",
  },
};

export function translateConsequence(raw: string): { label: string; explanation: string } {
  const key = raw.toLowerCase().replace(/\s+/g, "_");
  if (CONSEQUENCE_RU_MAP[key]) return CONSEQUENCE_RU_MAP[key];
  if (key.includes("missense")) return CONSEQUENCE_RU_MAP.missense_variant;
  if (key.includes("nonsense") || key.includes("stop_gained")) return CONSEQUENCE_RU_MAP.stop_gained;
  if (key.includes("frameshift")) return CONSEQUENCE_RU_MAP.frameshift_variant;
  if (key.includes("splice")) return CONSEQUENCE_RU_MAP.splice_donor_variant;
  if (key.includes("deletion")) return CONSEQUENCE_RU_MAP.inframe_deletion;
  if (key.includes("insertion")) return CONSEQUENCE_RU_MAP.inframe_insertion;
  if (key.includes("repeat")) return CONSEQUENCE_RU_MAP.repeat_expansion;
  return {
    label: raw.replace(/_/g, " "),
    explanation: "Изменение последовательности ДНК в данном локусе, зарегистрированное в базе клинической генетики ClinVar.",
  };
}

export function normalizeSignificance(raw?: string): {
  code: ClinicalSignificance;
  labelRu: string;
} {
  const s = (raw || "").toLowerCase();
  if (s.includes("likely pathogenic") || s.includes("likely_pathogenic")) {
    return { code: "likely_pathogenic", labelRu: "Вероятно патогенная" };
  }
  if (s.includes("pathogenic") && !s.includes("conflicting") && !s.includes("benign")) {
    return { code: "pathogenic", labelRu: "Патогенная" };
  }
  if (s.includes("drug response") || s.includes("drug_response")) {
    return { code: "drug_response", labelRu: "Ответ на лекарства" };
  }
  if (s.includes("risk factor") || s.includes("risk_factor") || s.includes("association")) {
    return { code: "risk_factor", labelRu: "Фактор риска" };
  }
  if (s.includes("benign")) {
    return { code: "benign", labelRu: "Доброкачественная" };
  }
  return { code: "uncertain", labelRu: "Неопределённое значение (VUS)" };
}

export const SIGNIFICANCE_STYLES: Record<
  ClinicalSignificance,
  { badgeBg: string; badgeText: string; badgeBorder: string; dotColor: string; labelRu: string }
> = {
  pathogenic: {
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#B91C1C]",
    badgeBorder: "border-[#FECACA]",
    dotColor: "#DC2626",
    labelRu: "Патогенная",
  },
  likely_pathogenic: {
    badgeBg: "bg-[#FEF2F2]",
    badgeText: "text-[#C2410C]",
    badgeBorder: "border-[#FED7AA]",
    dotColor: "#EA580C",
    labelRu: "Вероятно патогенная",
  },
  risk_factor: {
    badgeBg: "bg-[#FFFBEB]",
    badgeText: "text-[#B45309]",
    badgeBorder: "border-[#FDE68A]",
    dotColor: "#D97706",
    labelRu: "Фактор риска",
  },
  drug_response: {
    badgeBg: "bg-[#EFF6FF]",
    badgeText: "text-[#1D4ED8]",
    badgeBorder: "border-[#BFDBFE]",
    dotColor: "#2563EB",
    labelRu: "Фармакогенетика",
  },
  uncertain: {
    badgeBg: "bg-[#F1F5F9]",
    badgeText: "text-[#475569]",
    badgeBorder: "border-[#CBD5E1]",
    dotColor: "#64748B",
    labelRu: "Неясное значение (VUS)",
  },
  benign: {
    badgeBg: "bg-[#ECFDF5]",
    badgeText: "text-[#047857]",
    badgeBorder: "border-[#A7F3D0]",
    dotColor: "#059669",
    labelRu: "Доброкачественная",
  },
};

export const BIOTYPE_RU: Record<string, string> = {
  protein_coding: "Белок-кодирующий ген",
  lncRNA: "Длинная некодирующая РНК",
  miRNA: "МикроРНК",
  tRNA: "Транспортная РНК (тРНК)",
  rRNA: "Рибосомная РНК (рРНК)",
  pseudogene: "Псевдоген",
};
