import { createSignal, createResource, For, Show } from "solid-js";
import { getProjectsWithTotalTime, createProject, updateProject, deleteProject, type ProjectWithTotalTime } from "@/services/Project";
import { formatSeconds } from "@/lib/utils";
import { notifyProjectChange } from "@/stores/notifications";

export default function Projects() {
  const [projects, { refetch }] = createResource(getProjectsWithTotalTime);
  const [search, setSearch] = createSignal("");
  const [showAdd, setShowAdd] = createSignal(false);
  const [newName, setNewName] = createSignal("");

  // Estado para edição inline
  const [editingId, setEditingId] = createSignal<number | null>(null);
  const [editName, setEditName] = createSignal("");

  const handleAdd = async () => {
    const name = newName().trim();
    if (!name) return;
    await createProject(name);
    setNewName("");
    setShowAdd(false);
    refetch();
    notifyProjectChange();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") handleAdd();
    if (e.key === "Escape") { setShowAdd(false); setNewName(""); }
  };

  const handleDelete = async (id: number) => {
    await deleteProject(id);
    refetch();
    notifyProjectChange();
  };

  const startEdit = (project: ProjectWithTotalTime) => {
    setEditingId(project.id);
    setEditName(project.name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const saveEdit = async () => {
    const id = editingId();
    const name = editName().trim();
    if (!id || !name) return;
    await updateProject(id, name);
    cancelEdit();
    refetch();
    notifyProjectChange();
  };

  const handleEditKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") saveEdit();
    if (e.key === "Escape") cancelEdit();
  };

  const filteredProjects = () => {
    const s = search().toLowerCase();
    const list = projects() ?? [];
    if (!s) return list;
    return list.filter((p) => p.name.toLowerCase().includes(s));
  };

  return (
    <div class="flex-1 flex flex-col overflow-hidden">
      {/* Search bar + Add button */}
      <div class="flex items-center gap-2 px-4 py-3 shrink-0">
        <div class="flex-1 flex items-center gap-2 bg-slate-800 rounded-lg px-3 py-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" class="text-slate-400 shrink-0">
            <path fill="currentColor" d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5A6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5S14 7.01 14 9.5S11.99 14 9.5 14" />
          </svg>
          <input
            type="text"
            placeholder="Pesquisar projetos..."
            class="bg-transparent flex-1 text-sm text-white placeholder-slate-400 outline-none"
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
          />
        </div>
        <button
          class="bg-slate-800 text-sm text-white px-3 py-2 rounded-lg flex items-center gap-1 hover:bg-slate-700 transition-colors whitespace-nowrap"
          onClick={() => setShowAdd(true)}
        >
          Adicionar projeto
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
            <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z" />
          </svg>
        </button>
      </div>

      {/* Inline add form */}
      <Show when={showAdd()}>
        <div class="px-4 pb-3">
          <div class="flex items-center gap-2 bg-slate-800 rounded-lg px-4 py-3">
            <input
              type="text"
              placeholder="Nome do projeto"
              class="bg-transparent flex-1 text-sm text-white placeholder-slate-400 outline-none"
              value={newName()}
              onInput={(e) => setNewName(e.currentTarget.value)}
              onKeyDown={handleKeyDown}
              autofocus
            />
            <button
              class="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md transition-colors"
              onClick={handleAdd}
            >
              Salvar
            </button>
            <button
              class="text-xs text-slate-400 hover:text-white px-2 py-1.5 transition-colors"
              onClick={() => { setShowAdd(false); setNewName(""); }}
            >
              Cancelar
            </button>
          </div>
        </div>
      </Show>

      {/* Project list */}
      <div class="flex-1 overflow-auto px-4 pb-4">
        <Show when={!projects.loading} fallback={<p class="text-slate-400 text-sm py-4">Carregando...</p>}>
          <Show when={filteredProjects().length} fallback={<p class="text-slate-400 text-sm py-4">Nenhum projeto encontrado.</p>}>
            <div class="flex flex-col gap-1">
              <For each={filteredProjects()}>
                {(project) => (
                  <div class="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800/60 transition-colors group">
                    {/* Folder icon */}
                    <div class="w-10 h-10 rounded-lg bg-blue-600/20 flex items-center justify-center shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24">
                        <path fill="#3b82f6" d="M4 20q-.825 0-1.412-.587T2 18V6q0-.825.588-1.412T4 4h6l2 2h8q.825 0 1.413.588T22 8v10q0 .825-.587 1.413T20 20z" />
                      </svg>
                    </div>

                    {/* Name or edit input */}
                    <Show
                      when={editingId() === project.id}
                      fallback={
                        <span class="flex-1 text-sm font-medium truncate">{project.name}</span>
                      }
                    >
                      <input
                        type="text"
                        class="flex-1 bg-slate-700 rounded-md px-2 py-1 text-sm text-white outline-none focus:ring-1 focus:ring-blue-500"
                        value={editName()}
                        onInput={(e) => setEditName(e.currentTarget.value)}
                        onKeyDown={handleEditKeyDown}
                        autofocus
                      />
                    </Show>

                    {/* Total time */}
                    <span class="text-sm tabular-nums text-slate-300 shrink-0">
                      {formatSeconds(project.total_seconds)}
                    </span>

                    {/* Actions */}
                    <Show
                      when={editingId() === project.id}
                      fallback={
                        <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {/* Edit button */}
                          <button
                            class="text-slate-400 hover:text-blue-400 transition-colors p-1 rounded hover:bg-slate-700"
                            title="Editar"
                            onClick={() => startEdit(project)}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24">
                              <path fill="currentColor" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83l3.75 3.75z" />
                            </svg>
                          </button>
                          {/* Delete button */}
                          <button
                            class="text-slate-400 hover:text-red-400 transition-colors p-1 rounded hover:bg-slate-700"
                            title="Excluir"
                            onClick={() => handleDelete(project.id)}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24">
                              <path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z" />
                            </svg>
                          </button>
                        </div>
                      }
                    >
                      <div class="flex items-center gap-1">
                        <button
                          class="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded-md transition-colors"
                          onClick={saveEdit}
                        >
                          Salvar
                        </button>
                        <button
                          class="text-xs text-slate-400 hover:text-white px-2 py-1 transition-colors"
                          onClick={cancelEdit}
                        >
                          Cancelar
                        </button>
                      </div>
                    </Show>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </div>
    </div>
  );
}
