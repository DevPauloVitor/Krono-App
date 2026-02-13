import { getCurrentWindow } from "@tauri-apps/api/window";
import { createSignal, createEffect, createResource, For, Show, onCleanup } from "solid-js";
import { getProjects, type Project } from "@/services/Project";
import { getClients, type Client } from "@/services/Client";
import { createTask, getNextTaskName } from "@/services/Task";
import { startTimer, stopTimer, isRunning, totalElapsed } from "@/stores/timer";
import { formatSeconds } from "@/lib/utils";
import {
  notifyTaskChange,
  notifyClientChange,
  notifyProjectChange,
  projectVersion,
  clientVersion,
} from "@/stores/notifications";

// Re-exportar para compatibilidade (outros componentes podem importar daqui)
export { notifyTaskChange, notifyClientChange, notifyProjectChange };
export { taskVersion, clientVersion, projectVersion } from "@/stores/notifications";

export default function Header() {
    const appWindow = getCurrentWindow();

    const toogleMaximize = () => appWindow.toggleMaximize();
    const toogleMinimize = () => appWindow.minimize();
    const toogleClose = () => appWindow.close();

    // Estado do formulario
    const [taskName, setTaskName] = createSignal("");
    const [selectedProject, setSelectedProject] = createSignal<Project | null>(null);
    const [selectedClient, setSelectedClient] = createSignal<Client | null>(null);
    const [showProjectDropdown, setShowProjectDropdown] = createSignal(false);
    const [showClientDropdown, setShowClientDropdown] = createSignal(false);

    // Dados do DB - reage automaticamente a mudanças de versão
    const [projects] = createResource(() => projectVersion(), getProjects);
    const [clients] = createResource(() => clientVersion(), getClients);

    // Selecionar o primeiro projeto/cliente como padrão ao carregar
    createEffect(() => {
        const list = projects();
        if (list?.length && !selectedProject()) setSelectedProject(list[0]);
    });
    createEffect(() => {
        const list = clients();
        if (list?.length && !selectedClient()) setSelectedClient(list[0]);
    });

    // Fechar dropdowns ao clicar fora
    const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        if (!target.closest("[data-dropdown-project]")) setShowProjectDropdown(false);
        if (!target.closest("[data-dropdown-client]")) setShowClientDropdown(false);
    };
    document.addEventListener("click", handleClickOutside);
    onCleanup(() => document.removeEventListener("click", handleClickOutside));

    // Play/Stop
    const handlePlayStop = async () => {
        if (isRunning()) {
            await stopTimer();
            notifyTaskChange();
            return;
        }

        const project = selectedProject();
        const client = selectedClient();
        if (!project || !client) return;

        let name = taskName().trim();
        if (!name) {
            name = await getNextTaskName();
            setTaskName(name);
        }

        const today = new Date().toISOString().split("T")[0];
        const taskId = await createTask(name, today, client.id, project.id);
        await startTimer(taskId);
        setTaskName("");
        notifyTaskChange();
    };

    const iconBtn = "w-8 h-8 shrink-0 bg-slate-800 rounded-full flex justify-center items-center hover:bg-slate-700 transition-colors duration-300";

    return (
        <div data-tauri-drag-region class="w-full h-12 flex items-center justify-end gap-2 px-2 shrink-0">
            {/* Input + controles */}
            <div data-tauri-drag-region class="w-full flex justify-center gap-2">
                <input
                    type="text"
                    placeholder="Nome da tarefa"
                    class="bg-slate-800 rounded-md px-3 py-2 w-3/5 text-sm"
                    value={taskName()}
                    onInput={(e) => setTaskName(e.currentTarget.value)}
                    disabled={isRunning()}
                />

                {/* Projetos dropdown */}
                <div class="relative" data-dropdown-project>
                    <button
                        class={`${iconBtn} ${selectedProject() ? "ring-1 ring-blue-500" : ""}`}
                        type="button"
                        title={selectedProject()?.name ?? "Projetos"}
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowProjectDropdown(!showProjectDropdown());
                            setShowClientDropdown(false);
                        }}
                        disabled={isRunning()}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M4 20q-.825 0-1.412-.587T2 18V6q0-.825.588-1.412T4 4h6l2 2h8q.825 0 1.413.588T22 8v10q0 .825-.587 1.413T20 20z" />
                        </svg>
                    </button>
                    <Show when={showProjectDropdown()}>
                        <div class="absolute top-10 left-0 z-50 bg-slate-800 border border-slate-600 rounded-lg shadow-xl min-w-48 max-h-60 overflow-auto py-1">
                            <Show when={projects()?.length} fallback={<div class="px-3 py-2 text-xs text-slate-400">Nenhum projeto</div>}>
                                <For each={projects()}>
                                    {(p) => (
                                        <button
                                            class={`w-full text-left px-3 py-2 text-sm hover:bg-slate-700 transition-colors ${selectedProject()?.id === p.id ? "bg-slate-700 text-blue-400" : ""}`}
                                            onClick={() => { setSelectedProject(p); setShowProjectDropdown(false); }}
                                        >
                                            {p.name}
                                        </button>
                                    )}
                                </For>
                            </Show>
                        </div>
                    </Show>
                </div>

                {/* Clientes dropdown */}
                <div class="relative" data-dropdown-client>
                    <button
                        class={`${iconBtn} ${selectedClient() ? "ring-1 ring-blue-500" : ""}`}
                        type="button"
                        title={selectedClient()?.name ?? "Clientes"}
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowClientDropdown(!showClientDropdown());
                            setShowProjectDropdown(false);
                        }}
                        disabled={isRunning()}
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                            <path fill="currentColor" d="M12 4a4 4 0 0 1 4 4a4 4 0 0 1-4 4a4 4 0 0 1-4-4a4 4 0 0 1 4-4m0 10c4.42 0 8 1.79 8 4v2H4v-2c0-2.21 3.58-4 8-4" />
                        </svg>
                    </button>
                    <Show when={showClientDropdown()}>
                        <div class="absolute top-10 left-0 z-50 bg-slate-800 border border-slate-600 rounded-lg shadow-xl min-w-48 max-h-60 overflow-auto py-1">
                            <Show when={clients()?.length} fallback={<div class="px-3 py-2 text-xs text-slate-400">Nenhum cliente</div>}>
                                <For each={clients()}>
                                    {(c) => (
                                        <button
                                            class={`w-full text-left px-3 py-2 text-sm hover:bg-slate-700 transition-colors ${selectedClient()?.id === c.id ? "bg-slate-700 text-blue-400" : ""}`}
                                            onClick={() => { setSelectedClient(c); setShowClientDropdown(false); }}
                                        >
                                            {c.name} <span class="text-slate-400 text-xs">${c.price}/h</span>
                                        </button>
                                    )}
                                </For>
                            </Show>
                        </div>
                    </Show>
                </div>

                {/* Timer + Play/Stop */}
                <div data-tauri-drag-region class="flex items-center gap-2 shrink-0">
                    <span class={`text-sm tabular-nums select-none ${isRunning() ? "text-green-400" : "text-white/80"}`}>
                        {formatSeconds(totalElapsed())}
                    </span>
                    <button
                        class={`${iconBtn} ${isRunning() ? "bg-red-600! hover:bg-red-700!" : ""}`}
                        type="button"
                        title={isRunning() ? "Stop" : "Play"}
                        onClick={handlePlayStop}
                    >
                        <Show
                            when={isRunning()}
                            fallback={
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                                    <path fill="currentColor" d="M19.105 11.446a2.34 2.34 0 0 1-.21 1c-.15.332-.38.62-.67.84l-9.65 7.51a2.3 2.3 0 0 1-1.17.46h-.23a2.2 2.2 0 0 1-1-.24a2.29 2.29 0 0 1-1.28-2v-14a2.2 2.2 0 0 1 .33-1.17a2.27 2.27 0 0 1 2.05-1.1c.412.02.812.148 1.16.37l9.66 6.44c.294.204.54.47.72.78c.19.34.29.721.29 1.11" />
                                </svg>
                            }
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                                <path fill="currentColor" d="M6 19h4V5H6zm8-14v14h4V5z" />
                            </svg>
                        </Show>
                    </button>
                </div>
            </div>

            {/* Controles de janela */}
            <div data-tauri-drag-region class="flex items-center gap-1 shrink-0">
                <button class={iconBtn} onClick={toogleMinimize} type="button" title="Minimizar">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M6 21v-2h12v2z" />
                    </svg>
                </button>
                <button class={iconBtn} onClick={toogleMaximize} type="button" title="Maximizar">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
                        <path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m14 10l7-7m-1 7h-6V4M3 21l7-7m-6 0h6v6" />
                    </svg>
                </button>
                <button class={iconBtn} onClick={toogleClose} type="button" title="Fechar">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
                        <path fill="currentColor" d="m12 13.4l-4.9 4.9q-.275.275-.7.275t-.7-.275t-.275-.7t.275-.7l4.9-4.9l-4.9-4.9q-.275-.275-.275-.7t.275-.7t.7-.275t.7.275l4.9 4.9l4.9-4.9q.275-.275.7-.275t.7.275t.275.7t-.275.7L13.4 12l4.9 4.9q.275.275.275.7t-.275.7t-.7.275t-.7-.275z" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
