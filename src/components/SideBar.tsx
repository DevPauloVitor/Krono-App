import { createSignal, createEffect, createResource } from "solid-js";
import Button from "@/components/Button";
import { page, setPage, type Page } from "@/stores/router";
import { getWeeklyStats } from "@/services/Time";
import { formatSeconds } from "@/lib/utils";
import { taskVersion } from "@/stores/notifications";

const textTransition = "transition-opacity duration-150 delay-100";

export default function SideBar() {
    const [isOpen, setIsOpen] = createSignal(window.localStorage.getItem('isOpen') === 'true' ? true : false);
    const [contentVisible, setContentVisible] = createSignal(false);

    // Estatísticas da semana
    const [weeklyStats, { refetch: refetchStats }] = createResource(getWeeklyStats);
    createEffect(() => { taskVersion(); refetchStats(); });

    createEffect(() => {
        if (isOpen()) {
            const t = setTimeout(() => setContentVisible(true), 80);
            return () => clearTimeout(t);
        } else {
            setContentVisible(false);
        }
    });

    const toggleSideBar = () => {
        window.localStorage.setItem('isOpen', !isOpen() ? 'true' : 'false');
        setIsOpen(!isOpen());
    }

    const navBtn = (target: Page) =>
        `${isOpen() ? 'px-4 justify-start' : 'px-0! justify-center!'} ${page() === target ? 'bg-slate-700!' : ''}`;

    return (
        <div class={`h-screen bg-slate-800 flex flex-col overflow-hidden transition-[width] duration-350 ease-out ${isOpen() ? 'w-56' : 'w-16'}`}>
            <div data-tauri-drag-region class={`flex items-center w-full h-12 relative border-b border-slate-700 shrink-0 ${isOpen() ? 'justify-between' : 'justify-center'}`}>
                {isOpen() && <span class={`ms-4 text-2xl font-bold select-none ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0'}`}>Krono</span>}

                <button class="hover:bg-slate-700 rounded-md p-2" onClick={toggleSideBar}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
                    </svg>
                </button>
            </div>
            <div class="flex flex-col w-full flex-1 overflow-auto items-center gap-2 mt-2 px-2">
                <Button className={navBtn("tasks")} onClick={() => setPage("tasks")}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 36 36">
                        <path fill="currentColor" d="M29.29 34H6.71A1.7 1.7 0 0 1 5 32.31V6.69A1.75 1.75 0 0 1 7 5h2v2H7v25h22V7h-2V5h2.25A1.7 1.7 0 0 1 31 6.69v25.62A1.7 1.7 0 0 1 29.29 34" class="clr-i-outline clr-i-outline-path-1" /><path fill="currentColor" d="M16.66 25.76L11.3 20.4a1 1 0 0 1 1.42-1.4l3.94 3.94l8.64-8.64a1 1 0 0 1 1.41 1.41Z" class="clr-i-outline clr-i-outline-path-2" /><path fill="currentColor" d="M26 11H10V7.33A2.34 2.34 0 0 1 12.33 5h1.79a4 4 0 0 1 7.75 0h1.79A2.34 2.34 0 0 1 26 7.33ZM12 9h12V7.33a.33.33 0 0 0-.33-.33H20V6a2 2 0 0 0-4 0v1h-3.67a.33.33 0 0 0-.33.33Z" class="clr-i-outline clr-i-outline-path-3" />
                        <path fill="none" d="M0 0h36v36H0z" />
                    </svg>
                    {isOpen() && <span class={`inline-block ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0'}`}>Tarefas</span>}
                </Button>
                <Button className={navBtn("projects")} onClick={() => setPage("projects")}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M4 20q-.825 0-1.412-.587T2 18V6q0-.825.588-1.412T4 4h6l2 2h8q.825 0 1.413.588T22 8v10q0 .825-.587 1.413T20 20z" />
                    </svg>
                    {isOpen() && <span class={`inline-block ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0'}`}>Projetos</span>}
                </Button>
                <Button className={navBtn("clients")} onClick={() => setPage("clients")}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M12 4a4 4 0 0 1 4 4a4 4 0 0 1-4 4a4 4 0 0 1-4-4a4 4 0 0 1 4-4m0 10c4.42 0 8 1.79 8 4v2H4v-2c0-2.21 3.58-4 8-4" />
                    </svg>
                    {isOpen() && <span class={`inline-block ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0'}`}>Clientes</span>}
                </Button>
                <Button className={navBtn("reports")} onClick={() => setPage("reports")}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
                        <path fill="currentColor" d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8zm4 18H6V4h7v5h5zm-9-7v6H7v-6zm6 2v4h2v-4zm-4-4v8h2v-8z" />
                    </svg>
                    {isOpen() && <span class={`inline-block ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0'}`}>Relatórios</span>}
                </Button>

            </div>
            {isOpen() && (
                <div class={`w-full flex flex-col items-stretch border-t border-slate-700 py-3 px-2 shrink-0 mt-auto gap-2 ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0'}`}>
                    <span class={`text-xs font-bold text-white/80 select-none ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0 delay-150'}`}>Estatísticas rápidas</span>
                    <div class="rounded-lg bg-slate-700/80 flex items-center gap-3 p-3">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 256 256">
                            <g fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="16">
                                <path d="M 80.039519,211.06969 64.056987,239.90745" />
                                <path d="m 175.96058,211.06969 15.98254,28.83776" />
                                <circle cx="128" cy="128.007" r="95.915" />
                                <path d="M 35.294352,102.43866 A 47.957299,47.957299 0 0 1 17.212686,53.792007 47.957299,47.957299 0 0 1 53.990946,17.175027 47.957299,47.957299 0 0 1 102.55767,35.470309" />
                                <path d="m 127.99967,32.092482 3.8e-4,-15.985761" />
                                <path d="M 128.00005,80.049788 V 128.00708" />
                                <path d="m 128.00005,128.00708 33.91093,33.91093" />
                                <path d="M 220.70575,102.43866 A 47.957299,47.957299 0 0 0 238.78742,53.792007 47.957299,47.957299 0 0 0 202.00916,17.175027 47.957299,47.957299 0 0 0 153.44244,35.470309" />
                            </g>
                        </svg>
                        <div class="flex flex-col min-w-0">
                            <span class={`text-sm font-medium text-white select-none ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0 delay-200'}`}>Esta semana</span>
                            <span class={`text-xs text-slate-400 select-none ${textTransition} ${contentVisible() ? 'opacity-100' : 'opacity-0 delay-200'}`}>{formatSeconds(weeklyStats()?.totalSeconds ?? 0)} • {weeklyStats()?.taskCount ?? 0} tarefas</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
