/**
 * Formata segundos no formato HH:MM:SS
 */
export function formatSeconds(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Formata segundos em horas legíveis (ex: "45m", "2.5h")
 */
export function formatHours(seconds: number): string {
  const h = seconds / 3600;
  if (h < 1) return `${Math.round(h * 60)}m`;
  return `${h.toFixed(1)}h`;
}

/**
 * Formata uma data ISO (YYYY-MM-DD) no formato DD.MM.YYYY
 */
export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
}

/**
 * Formata um datetime ISO no formato DD.MM.YYYY • HH:MM AM/PM
 */
export function formatDateTime(isoStr: string): string {
  const d = new Date(isoStr);
  const date = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
  const hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 || 12;
  return `${date} \u2022 ${String(h12).padStart(2, "0")}:${mins} ${ampm}`;
}

/**
 * Calcula o ganho (R$) baseado em segundos e preço/hora
 */
export function calcEarnings(seconds: number, pricePerHour: string): string {
  const hours = seconds / 3600;
  const price = parseFloat(pricePerHour || "0");
  return (hours * price).toFixed(2);
}

/**
 * Calcula a duração em segundos entre dois datetimes ISO
 */
export function timeDuration(start: string, end: string): number {
  return Math.max(0, Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000));
}

/**
 * Converte uma Date para string YYYY-MM-DD (local)
 */
export function toLocalDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Retorna o número da semana no ano
 */
export function getWeekNumber(d: Date): number {
  const oneJan = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - oneJan.getTime()) / 86400000);
  return Math.ceil((days + oneJan.getDay() + 1) / 7);
}
