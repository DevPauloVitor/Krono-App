export const DAY_NAMES_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;

export const MONTH_NAMES_SHORT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"] as const;

export type Period = "week" | "month" | "year" | "custom";

export const PERIOD_LABELS: Record<Period, string> = {
  week: "Semana",
  month: "Mês",
  year: "Ano",
  custom: "Personalizado",
};
