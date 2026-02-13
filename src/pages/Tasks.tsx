import { createSignal, createEffect, createResource, For, Show } from "solid-js";
import { getTasksWithTimeSummary, deleteTask, type TaskWithTimeSummary } from "@/services/Task";
import { getTimesByTask, deleteTime, type Time } from "@/services/Time";
import { startTimer, stopTimer, activeTaskId, totalElapsed } from "@/stores/timer";
import { taskVersion, notifyTaskChange } from "@/stores/notifications";
import { formatSeconds, formatDate, formatDateTime, calcEarnings, timeDuration } from "@/lib/utils";

export default function Tasks() {
  const [tasks, { refetch }] = createResource(getTasksWithTimeSummary);
  const [search, setSearch] = createSignal("");
  const [expandedTaskId, setExpandedTaskId] = createSignal<number | null>(null);
  const [taskTimes, setTaskTimes] = createSignal<Time[]>([]);

  // Reagir a mudanças (nova task/time criado)
  createEffect(() => { taskVersion(); refetch(); });

  const toggleExpand = async (taskId: number) => {
    if (expandedTaskId() === taskId) {
      setExpandedTaskId(null);
      setTaskTimes([]);
    } else {
      setExpandedTaskId(taskId);
      const times = await getTimesByTask(taskId);
      setTaskTimes(times);
    }
  };

  const handlePlay = async (task: TaskWithTimeSummary) => {
    await startTimer(task.id, task.total_seconds);
    notifyTaskChange();
  };

  const handleStop = async () => {
    await stopTimer();
    notifyTaskChange();
  };

  const handleDeleteTask = async (taskId: number) => {
    if (activeTaskId() === taskId) {
      await stopTimer();
    }
    await deleteTask(taskId);
    if (expandedTaskId() === taskId) {
      setExpandedTaskId(null);
      setTaskTimes([]);
    }
    notifyTaskChange();
  };

  const handleDeleteTime = async (timeId: number, taskId: number) => {
    await deleteTime(timeId);
    const times = await getTimesByTask(taskId);
    setTaskTimes(times);
    notifyTaskChange();
  };

  const filteredTasks = () => {
    const s = search().toLowerCase();
    const list = tasks() ?? [];
    if (!s) return list;
    return list.filter(
      (t) =>
        t.name.toLowerCase().includes(s) ||
        t.client_name?.toLowerCase().includes(s) ||
        t.project_name?.toLowerCase().includes(s)
    );
  };

  return (
    <div class="flex-1 flex flex-col overflow-hidden">
      {/* Search bar */}
      <div class="flex items-center gap-2 px-4 py-3 shrink-0">
        <div class="flex-1 flex items-center gap-2 bg-slate-800 rounded-lg px-3 py-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" class="text-slate-400 shrink-0">
            <path fill="currentColor" d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5A6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5S14 7.01 14 9.5S11.99 14 9.5 14" />
          </svg>
          <input
            type="text"
            placeholder="Pesquisar tarefas..."
            class="bg-transparent flex-1 text-sm text-white placeholder-slate-400 outline-none"
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
          />
        </div>
        <button class="bg-slate-800 text-sm text-white px-3 py-2 rounded-lg flex items-center gap-1 hover:bg-slate-700 transition-colors">
          Todas
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24">
            <path fill="currentColor" d="m7 10l5 5l5-5z" />
          </svg>
        </button>
      </div>

      {/* Task list */}
      <div class="flex-1 overflow-auto px-4 pb-4">
        <Show when={!tasks.loading} fallback={<p class="text-slate-400 text-sm py-4">Carregando...</p>}>
          <Show when={filteredTasks().length} fallback={<p class="text-slate-400 text-sm py-4">Nenhuma tarefa encontrada.</p>}>
            <div class="flex flex-col gap-1">
              <For each={filteredTasks()}>
                {(task) => {
                  const isActive = () => activeTaskId() === task.id;
                  const displaySeconds = () => isActive() ? totalElapsed() : task.total_seconds;

                  return (
                    <div>
                      {/* Task row */}
                      <div class={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive() ? "bg-slate-700/60" : "hover:bg-slate-800/60"}`}>
                        {/* Info */}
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

                        {/* Price */}
                        <span class="text-sm text-slate-300 tabular-nums shrink-0">
                          R$ {calcEarnings(displaySeconds(), task.client_price)}
                        </span>

                        {/* Separator */}
                        <span class="text-slate-600 select-none">{"\u2022"}</span>

                        {/* Duration */}
                        <span class={`text-sm tabular-nums shrink-0 ${isActive() ? "text-green-400" : "text-white"}`}>
                          {formatSeconds(displaySeconds())}
                        </span>

                        {/* Play/Stop button */}
                        <Show
                          when={isActive()}
                          fallback={
                            <button
                              class="w-7 h-7 rounded-full flex items-center justify-center hover:bg-slate-600 transition-colors shrink-0"
                              title="Iniciar timer"
                              onClick={() => handlePlay(task)}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24">
                                <path fill="currentColor" d="M19.105 11.446a2.34 2.34 0 0 1-.21 1c-.15.332-.38.62-.67.84l-9.65 7.51a2.3 2.3 0 0 1-1.17.46h-.23a2.2 2.2 0 0 1-1-.24a2.29 2.29 0 0 1-1.28-2v-14a2.2 2.2 0 0 1 .33-1.17a2.27 2.27 0 0 1 2.05-1.1c.412.02.812.148 1.16.37l9.66 6.44c.294.204.54.47.72.78c.19.34.29.721.29 1.11" />
                              </svg>
                            </button>
                          }
                        >
                          <button
                            class="w-7 h-7 rounded-full flex items-center justify-center bg-red-600 hover:bg-red-700 transition-colors shrink-0"
                            title="Parar timer"
                            onClick={handleStop}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24">
                              <path fill="currentColor" d="M6 19h4V5H6zm8-14v14h4V5z" />
                            </svg>
                          </button>
                        </Show>

                        {/* Delete task button */}
                        <button
                          class="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-600/40 text-slate-400 hover:text-red-400 transition-colors shrink-0"
                          title="Excluir tarefa"
                          onClick={() => handleDeleteTask(task.id)}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M7 21q-.825 0-1.412-.587T5 19V6H4V4h5V3h6v1h5v2h-1v13q0 .825-.587 1.413T17 21zM17 6H7v13h10zM9 17h2V8H9zm4 0h2V8h-2zM7 6v13z" />
                          </svg>
                        </button>

                        {/* Expand toggle */}
                        <button
                          class="w-7 h-7 rounded-full flex items-center justify-center hover:bg-slate-600 transition-colors shrink-0"
                          title="Expandir"
                          onClick={() => toggleExpand(task.id)}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            class={`transition-transform duration-200 ${expandedTaskId() === task.id ? "rotate-180" : ""}`}
                          >
                            <path fill="currentColor" d="m7 10l5 5l5-5z" />
                          </svg>
                        </button>
                      </div>

                      {/* Times dropdown */}
                      <Show when={expandedTaskId() === task.id}>
                        <div class="ml-6 border-l border-slate-700 pl-4 pb-2">
                          <Show when={taskTimes().length} fallback={<p class="text-xs text-slate-500 py-2">Nenhum registro de tempo.</p>}>
                            <For each={taskTimes()}>
                              {(time) => (
                                <div class="flex items-center justify-between py-2 px-2 hover:bg-slate-800/40 rounded transition-colors">
                                  <div class="flex flex-col">
                                    <span class="text-sm text-white">{task.name}</span>
                                    <span class="text-xs text-slate-400">{formatDateTime(time.datetime_start)}</span>
                                  </div>
                                  <div class="flex items-center gap-2">
                                    <span class="text-sm tabular-nums text-white">{formatSeconds(timeDuration(time.datetime_start, time.datetime_end))}</span>
                                    <button
                                      class="w-6 h-6 rounded-full flex items-center justify-center hover:bg-red-600/40 text-slate-400 hover:text-red-400 transition-colors shrink-0"
                                      title="Excluir registro"
                                      onClick={() => handleDeleteTime(time.id, task.id)}
                                    >
                                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24">
                                        <path fill="currentColor" d="M7 21q-.825 0-1.412-.587T5 19V6H4V4h5V3h6v1h5v2h-1v13q0 .825-.587 1.413T17 21zM17 6H7v13h10zM9 17h2V8H9zm4 0h2V8h-2zM7 6v13z" />
                                      </svg>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </For>
                          </Show>
                        </div>
                      </Show>
                    </div>
                  );
                }}
              </For>
            </div>
          </Show>
        </Show>
      </div>
    </div>
  );
}
