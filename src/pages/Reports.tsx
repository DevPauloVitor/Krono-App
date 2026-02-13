import { createSignal, createResource, createMemo, For, Show, onCleanup } from "solid-js";
import { getProjects } from "@/services/Project";
import { getClients } from "@/services/Client";
import { getReportData, getDailySeconds } from "@/services/Time";
import { taskVersion } from "@/stores/notifications";
import { formatSeconds, formatHours, formatDate, calcEarnings, toLocalDateStr, getWeekNumber } from "@/lib/utils";
import { DAY_NAMES_SHORT, MONTH_NAMES_SHORT, PERIOD_LABELS, type Period } from "@/lib/constants";

export default function Reports() {
  const [period, setPeriod] = createSignal<Period>("week");
  const [selectedProject, setSelectedProject] = createSignal<number | null>(null);
  const [selectedClient, setSelectedClient] = createSignal<number | null>(null);
  const [customStart, setCustomStart] = createSignal("");
  const [customEnd, setCustomEnd] = createSignal("");

  const [showPeriodDropdown, setShowPeriodDropdown] = createSignal(false);
  const [showProjectDropdown, setShowProjectDropdown] = createSignal(false);
  const [showClientDropdown, setShowClientDropdown] = createSignal(false);

  const [projects] = createResource(getProjects);
  const [clients] = createResource(getClients);

  // Fechar dropdowns ao clicar fora
  const handleClickOutside = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (!target.closest("[data-dd-period]")) setShowPeriodDropdown(false);
    if (!target.closest("[data-dd-rproject]")) setShowProjectDropdown(false);
    if (!target.closest("[data-dd-rclient]")) setShowClientDropdown(false);
  };
  document.addEventListener("click", handleClickOutside);
  onCleanup(() => document.removeEventListener("click", handleClickOutside));

  // Calcular range de datas
  const dateRange = createMemo(() => {
    const now = new Date();
    const p = period();

    if (p === "week") {
      const day = now.getDay();
      const sunday = new Date(now);
      sunday.setDate(now.getDate() - day);
      sunday.setHours(0, 0, 0, 0);
      const saturday = new Date(sunday);
      saturday.setDate(sunday.getDate() + 7);
      return {
        start: sunday.toISOString(),
        end: saturday.toISOString(),
        label: `Atividade Semanal (KW ${getWeekNumber(now)})`,
      };
    }

    if (p === "month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 1);
      const monthName = MONTH_NAMES_SHORT[now.getMonth()];
      return {
        start: firstDay.toISOString(),
        end: lastDay.toISOString(),
        label: `Atividade Mensal (${monthName} ${now.getFullYear()})`,
      };
    }

    if (p === "year") {
      const firstDay = new Date(now.getFullYear(), 0, 1);
      const lastDay = new Date(now.getFullYear() + 1, 0, 1);
      return {
        start: firstDay.toISOString(),
        end: lastDay.toISOString(),
        label: `Atividade Anual (${now.getFullYear()})`,
      };
    }

    // custom
    const s = customStart() || toLocalDateStr(now);
    const e = customEnd() || toLocalDateStr(now);
    const startD = new Date(s + "T00:00:00");
    const endD = new Date(e + "T23:59:59");
    const endNext = new Date(endD);
    endNext.setDate(endNext.getDate() + 1);
    endNext.setHours(0, 0, 0, 0);
    return {
      start: startD.toISOString(),
      end: endNext.toISOString(),
      label: `Personalizado (${s} a ${e})`,
    };
  });

  // Source signal que agrega todos os filtros para invalidar o resource
  const reportSource = () => {
    const range = dateRange();
    return { start: range.start, end: range.end, project: selectedProject(), client: selectedClient(), ver: taskVersion() };
  };

  // Fetch dados do relatório
  const [reportData] = createResource(reportSource, async (src) => {
    return getReportData(src.start, src.end, src.project ?? undefined, src.client ?? undefined);
  });

  const [dailyData] = createResource(reportSource, async (src) => {
    return getDailySeconds(src.start, src.end, src.project ?? undefined, src.client ?? undefined);
  });

  // Gerar dados do gráfico
  const chartData = createMemo(() => {
    const daily = dailyData() ?? [];
    const dailyMap = new Map<string, number>();
    for (const d of daily) dailyMap.set(d.date, d.seconds);

    const p = period();
    const range = dateRange();
    const startD = new Date(range.start);

    if (p === "week") {
      const bars: { label: string; seconds: number; percent: number }[] = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(startD);
        d.setDate(startD.getDate() + i);
        const key = toLocalDateStr(d);
        const secs = dailyMap.get(key) ?? 0;
        bars.push({ label: DAY_NAMES_SHORT[d.getDay()], seconds: secs, percent: 0 });
      }
      const max = Math.max(...bars.map(b => b.seconds), 1);
      for (const b of bars) b.percent = (b.seconds / max) * 100;
      return bars;
    }

    if (p === "month") {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const weeks: { label: string; seconds: number; percent: number }[] = [];
      for (let w = 0; w < 4; w++) {
        const wStart = new Date(year, month, 1 + w * 7);
        const wEnd = w === 3 ? new Date(year, month + 1, 1) : new Date(year, month, 1 + (w + 1) * 7);
        let total = 0;
        const cur = new Date(wStart);
        while (cur < wEnd) {
          const key = toLocalDateStr(cur);
          total += dailyMap.get(key) ?? 0;
          cur.setDate(cur.getDate() + 1);
        }
        weeks.push({ label: `Sem ${w + 1}`, seconds: total, percent: 0 });
      }
      const max = Math.max(...weeks.map(b => b.seconds), 1);
      for (const b of weeks) b.percent = (b.seconds / max) * 100;
      return weeks;
    }

    if (p === "year") {
      const now = new Date();
      const year = now.getFullYear();
      const months: { label: string; seconds: number; percent: number }[] = [];
      for (let m = 0; m < 12; m++) {
        const mStart = new Date(year, m, 1);
        const mEnd = new Date(year, m + 1, 1);
        let total = 0;
        const cur = new Date(mStart);
        while (cur < mEnd) {
          const key = toLocalDateStr(cur);
          total += dailyMap.get(key) ?? 0;
          cur.setDate(cur.getDate() + 1);
        }
        months.push({ label: MONTH_NAMES_SHORT[m], seconds: total, percent: 0 });
      }
      const max = Math.max(...months.map(b => b.seconds), 1);
      for (const b of months) b.percent = (b.seconds / max) * 100;
      return months;
    }

    // custom - agrupar por dia
    const endD = new Date(range.end);
    const bars: { label: string; seconds: number; percent: number }[] = [];
    const cur = new Date(startD);
    while (cur < endD) {
      const key = toLocalDateStr(cur);
      const secs = dailyMap.get(key) ?? 0;
      bars.push({ label: `${String(cur.getDate()).padStart(2, "0")}/${String(cur.getMonth() + 1).padStart(2, "0")}`, seconds: secs, percent: 0 });
      cur.setDate(cur.getDate() + 1);
    }
    const max = Math.max(...bars.map(b => b.seconds), 1);
    for (const b of bars) b.percent = (b.seconds / max) * 100;
    return bars;
  });

  const totalChartSeconds = createMemo(() => {
    return chartData().reduce((acc, b) => acc + b.seconds, 0);
  });

  const data = () => reportData() ?? { totalSeconds: 0, totalEarnings: 0, activeProjects: 0, trackedTasks: 0, tasks: [] };

  const selectedProjectName = () => {
    const id = selectedProject();
    if (id == null) return "Todos Projetos";
    return projects()?.find(p => p.id === id)?.name ?? "Projeto";
  };

  const selectedClientName = () => {
    const id = selectedClient();
    if (id == null) return "Todos Clientes";
    return clients()?.find(c => c.id === id)?.name ?? "Cliente";
  };

  const dropdownBtn = "bg-slate-800 text-sm text-white px-3 py-2 rounded-lg flex items-center gap-1.5 hover:bg-slate-700 transition-colors";
  const dropdownMenu = "absolute top-10 left-0 z-50 bg-slate-800 border border-slate-600 rounded-lg shadow-xl min-w-44 max-h-60 overflow-auto py-1";
  const dropdownItem = "w-full text-left px-3 py-2 text-sm hover:bg-slate-700 transition-colors";

  return (
    <div class="flex-1 flex flex-col overflow-auto">
      <div class="max-w-4xl w-full mx-auto px-6 py-6 flex flex-col gap-6">

        {/* Título */}
        <h1 class="text-2xl font-bold text-center">Relatórios</h1>

        {/* Filtros */}
        <div class="flex items-center justify-center gap-2 flex-wrap">
          {/* Período */}
          <div class="relative" data-dd-period>
            <button
              class={dropdownBtn}
              onClick={(e) => { e.stopPropagation(); setShowPeriodDropdown(!showPeriodDropdown()); setShowProjectDropdown(false); setShowClientDropdown(false); }}
            >
              {PERIOD_LABELS[period()]}
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="m7 10l5 5l5-5z" /></svg>
            </button>
            <Show when={showPeriodDropdown()}>
              <div class={dropdownMenu}>
                <For each={(["week", "month", "year", "custom"] as Period[])}>
                  {(p) => (
                    <button
                      class={`${dropdownItem} ${period() === p ? "bg-slate-700 text-blue-400" : ""}`}
                      onClick={() => { setPeriod(p); setShowPeriodDropdown(false); }}
                    >
                      {PERIOD_LABELS[p]}
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>

          {/* Projetos */}
          <div class="relative" data-dd-rproject>
            <button
              class={dropdownBtn}
              onClick={(e) => { e.stopPropagation(); setShowProjectDropdown(!showProjectDropdown()); setShowPeriodDropdown(false); setShowClientDropdown(false); }}
            >
              {selectedProjectName()}
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="m7 10l5 5l5-5z" /></svg>
            </button>
            <Show when={showProjectDropdown()}>
              <div class={dropdownMenu}>
                <button
                  class={`${dropdownItem} ${selectedProject() == null ? "bg-slate-700 text-blue-400" : ""}`}
                  onClick={() => { setSelectedProject(null); setShowProjectDropdown(false); }}
                >
                  Todos Projetos
                </button>
                <For each={projects() ?? []}>
                  {(p) => (
                    <button
                      class={`${dropdownItem} ${selectedProject() === p.id ? "bg-slate-700 text-blue-400" : ""}`}
                      onClick={() => { setSelectedProject(p.id); setShowProjectDropdown(false); }}
                    >
                      {p.name}
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>

          {/* Clientes */}
          <div class="relative" data-dd-rclient>
            <button
              class={dropdownBtn}
              onClick={(e) => { e.stopPropagation(); setShowClientDropdown(!showClientDropdown()); setShowPeriodDropdown(false); setShowProjectDropdown(false); }}
            >
              {selectedClientName()}
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24"><path fill="currentColor" d="m7 10l5 5l5-5z" /></svg>
            </button>
            <Show when={showClientDropdown()}>
              <div class={dropdownMenu}>
                <button
                  class={`${dropdownItem} ${selectedClient() == null ? "bg-slate-700 text-blue-400" : ""}`}
                  onClick={() => { setSelectedClient(null); setShowClientDropdown(false); }}
                >
                  Todos Clientes
                </button>
                <For each={clients() ?? []}>
                  {(c) => (
                    <button
                      class={`${dropdownItem} ${selectedClient() === c.id ? "bg-slate-700 text-blue-400" : ""}`}
                      onClick={() => { setSelectedClient(c.id); setShowClientDropdown(false); }}
                    >
                      {c.name}
                    </button>
                  )}
                </For>
              </div>
            </Show>
          </div>
        </div>

        {/* Date pickers para modo personalizado */}
        <Show when={period() === "custom"}>
          <div class="flex items-center justify-center gap-3">
            <label class="flex items-center gap-2 text-sm text-slate-300">
              De:
              <input
                type="date"
                class="bg-slate-800 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-blue-500"
                value={customStart()}
                onInput={(e) => setCustomStart(e.currentTarget.value)}
              />
            </label>
            <label class="flex items-center gap-2 text-sm text-slate-300">
              Até:
              <input
                type="date"
                class="bg-slate-800 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-1 focus:ring-blue-500"
                value={customEnd()}
                onInput={(e) => setCustomEnd(e.currentTarget.value)}
              />
            </label>
          </div>
        </Show>

        {/* Gráfico de barras */}
        <div class="bg-slate-800/50 rounded-xl p-5">
          <h2 class="text-sm font-medium text-center mb-4">{dateRange().label}</h2>
          <div class="flex items-end justify-around gap-1 h-36">
            <For each={chartData()}>
              {(bar) => (
                <div class="flex flex-col items-center gap-1 flex-1 min-w-0">
                  <div
                    class="w-full max-w-10 mx-auto bg-blue-500 rounded-t-sm transition-all duration-300"
                    style={{ height: `${bar.percent}%`, "min-height": bar.seconds > 0 ? "4px" : "2px" }}
                  />
                  <span class="text-xs text-slate-400">{bar.label}</span>
                  <span class="text-xs text-slate-500">{formatHours(bar.seconds)}</span>
                </div>
              )}
            </For>
          </div>
          <p class="text-center text-sm text-blue-400 mt-3">
            Total: {formatHours(totalChartSeconds())} no período
          </p>
        </div>

        {/* Cards de estatísticas */}
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Total Time */}
          <div class="bg-slate-800 rounded-xl p-4 flex flex-col items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" class="text-blue-400">
              <path fill="currentColor" d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10s10-4.5 10-10S17.5 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8s8 3.59 8 8s-3.59 8-8 8m.5-13H11v6l5.2 3.2l.8-1.3l-4.5-2.7z" />
            </svg>
            <span class="text-xl font-bold">{formatSeconds(data().totalSeconds)}</span>
            <span class="text-xs text-blue-400">Tempo Total</span>
          </div>

          {/* Active Projects */}
          <div class="bg-slate-800 rounded-xl p-4 flex flex-col items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" class="text-blue-400">
              <path fill="currentColor" d="M4 20q-.825 0-1.412-.587T2 18V6q0-.825.588-1.412T4 4h6l2 2h8q.825 0 1.413.588T22 8v10q0 .825-.587 1.413T20 20z" />
            </svg>
            <span class="text-xl font-bold">{data().activeProjects}</span>
            <span class="text-xs text-blue-400">Projetos Ativos</span>
          </div>

          {/* Total Earnings */}
          <div class="bg-slate-800 rounded-xl p-4 flex flex-col items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" class="text-blue-400">
              <path fill="currentColor" d="M11.8 10.9c-2.27-.59-3-1.2-3-2.15c0-1.09 1.01-1.85 2.7-1.85c1.78 0 2.44.85 2.5 2.1h2.21c-.07-1.72-1.12-3.3-3.21-3.81V3h-3v2.16c-1.94.42-3.5 1.68-3.5 3.61c0 2.31 1.91 3.46 4.7 4.13c2.5.6 3 1.48 3 2.41c0 .69-.49 1.79-2.7 1.79c-2.06 0-2.87-.92-2.98-2.1h-2.2c.12 2.19 1.76 3.42 3.68 3.83V21h3v-2.15c1.95-.37 3.5-1.5 3.5-3.55c0-2.84-2.43-3.81-4.7-4.4" />
            </svg>
            <span class="text-xl font-bold">R$ {data().totalEarnings.toFixed(2)}</span>
            <span class="text-xs text-blue-400">Ganhos Totais</span>
          </div>

          {/* Tracked Tasks */}
          <div class="bg-slate-800 rounded-xl p-4 flex flex-col items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" class="text-blue-400">
              <path fill="currentColor" d="M3 13h2v-2H3zm0 4h2v-2H3zm0-8h2V7H3zm4 4h14v-2H7zm0 4h14v-2H7zM7 7v2h14V7zm-4 6h2v-2H3zm0 4h2v-2H3zm0-8h2V7H3zm4 4h14v-2H7zm0 4h14v-2H7zM7 7v2h14V7z" />
            </svg>
            <span class="text-xl font-bold">{data().trackedTasks}</span>
            <span class="text-xs text-blue-400">Tarefas Rastreadas</span>
          </div>
        </div>

        {/* Tasks recentes */}
        <div>
          <h2 class="text-base font-bold mb-1">Tarefas Recentes</h2>
          <p class="text-xs text-slate-400 mb-3">Suas tarefas mais recentes no período</p>

          <Show when={!reportData.loading} fallback={<p class="text-slate-400 text-sm py-4">Carregando...</p>}>
            <Show when={data().tasks.length} fallback={<p class="text-slate-400 text-sm py-4">Nenhuma tarefa encontrada no período.</p>}>
              <div class="flex flex-col gap-1">
                <For each={data().tasks}>
                  {(task) => (
                    <div class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800/60 transition-colors">
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-2">
                          <span class="text-sm font-medium truncate">{task.name}</span>
                          <Show when={task.time_count > 0}>
                            <span class="text-xs text-slate-400">({task.time_count} registros)</span>
                          </Show>
                        </div>
                        <div class="flex items-center gap-1.5 mt-0.5">
                          <span class="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                          <span class="text-xs text-slate-400 truncate">
                            {task.project_name || "Sem projeto"} {"\u2022"} {task.client_name || "Sem cliente"} {"\u2022"} {formatDate(task.date)}
                          </span>
                        </div>
                      </div>
                      <span class="text-sm text-slate-300 tabular-nums shrink-0">
                        R$ {calcEarnings(task.total_seconds, task.client_price)}
                      </span>
                      <span class="text-slate-600 select-none">{"\u2022"}</span>
                      <span class="text-sm tabular-nums text-white shrink-0">
                        {formatSeconds(task.total_seconds)}
                      </span>
                    </div>
                  )}
                </For>
              </div>
            </Show>
          </Show>
        </div>

      </div>
    </div>
  );
}
