import { createSignal, createResource, For, Show } from "solid-js";
import { getClients, createClient, deleteClient, updateClient, type Client } from "@/services/Client";
import { notifyClientChange } from "@/stores/notifications";

export default function Clients() {
  const [clients, { refetch }] = createResource(getClients);
  const [search, setSearch] = createSignal("");
  const [showAdd, setShowAdd] = createSignal(false);
  const [newName, setNewName] = createSignal("");
  const [newPrice, setNewPrice] = createSignal("");

  // Estado para edição inline de preço
  const [editingPriceId, setEditingPriceId] = createSignal<number | null>(null);
  const [editPrice, setEditPrice] = createSignal("");

  const handleAdd = async () => {
    const name = newName().trim();
    const price = newPrice().trim();
    if (!name || !price) return;
    await createClient(name, price);
    setNewName("");
    setNewPrice("");
    setShowAdd(false);
    refetch();
    notifyClientChange();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") handleAdd();
    if (e.key === "Escape") { setShowAdd(false); setNewName(""); setNewPrice(""); }
  };

  const handleDelete = async (id: number) => {
    await deleteClient(id);
    refetch();
    notifyClientChange();
  };

  // Edição inline do preço
  const startEditPrice = (client: Client) => {
    setEditingPriceId(client.id);
    setEditPrice(client.price);
  };

  const cancelEditPrice = () => {
    setEditingPriceId(null);
    setEditPrice("");
  };

  const saveEditPrice = async (client: Client) => {
    const price = editPrice().trim();
    if (!price) return;
    await updateClient(client.id, client.name, price);
    cancelEditPrice();
    refetch();
    notifyClientChange();
  };

  const handleEditPriceKeyDown = (e: KeyboardEvent, client: Client) => {
    if (e.key === "Enter") saveEditPrice(client);
    if (e.key === "Escape") cancelEditPrice();
  };

  const filteredClients = () => {
    const s = search().toLowerCase();
    const list = clients() ?? [];
    if (!s) return list;
    return list.filter((c) => c.name.toLowerCase().includes(s));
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
            placeholder="Procurar cliente..."
            class="bg-transparent flex-1 text-sm text-white placeholder-slate-400 outline-none"
            value={search()}
            onInput={(e) => setSearch(e.currentTarget.value)}
          />
        </div>
        <button
          class="bg-slate-800 text-sm text-white px-3 py-2 rounded-lg flex items-center gap-1 hover:bg-slate-700 transition-colors whitespace-nowrap"
          onClick={() => setShowAdd(true)}
        >
          Adicionar cliente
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
              placeholder="Nome do cliente"
              class="bg-transparent flex-1 text-sm text-white placeholder-slate-400 outline-none"
              value={newName()}
              onInput={(e) => setNewName(e.currentTarget.value)}
              onKeyDown={handleKeyDown}
              autofocus
            />
            <input
              type="text"
              placeholder="Preço/h (ex: 1.00)"
              class="bg-transparent w-32 text-sm text-white placeholder-slate-400 outline-none border-l border-slate-600 pl-2"
              value={newPrice()}
              onInput={(e) => setNewPrice(e.currentTarget.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              class="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md transition-colors"
              onClick={handleAdd}
            >
              Salvar
            </button>
            <button
              class="text-xs text-slate-400 hover:text-white px-2 py-1.5 transition-colors"
              onClick={() => { setShowAdd(false); setNewName(""); setNewPrice(""); }}
            >
              Cancelar
            </button>
          </div>
        </div>
      </Show>

      {/* Client list */}
      <div class="flex-1 overflow-auto px-4 pb-4">
        <Show when={!clients.loading} fallback={<p class="text-slate-400 text-sm py-4">Carregando...</p>}>
          <Show when={filteredClients().length} fallback={<p class="text-slate-400 text-sm py-4">Nenhum cliente encontrado.</p>}>
            <div class="flex flex-col gap-1">
              <For each={filteredClients()}>
                {(client: Client) => (
                  <div class="flex items-center justify-between px-4 py-3 rounded-lg hover:bg-slate-800/60 transition-colors group">
                    <span class="text-sm font-medium truncate">{client.name}</span>
                    <div class="flex items-center gap-3">
                      {/* Preço: clicável para editar */}
                      <Show
                        when={editingPriceId() === client.id}
                        fallback={
                          <button
                            class="text-sm tabular-nums text-slate-300 px-2 py-0.5 rounded-md hover:bg-slate-600/60 hover:text-white transition-all cursor-pointer select-none"
                            title="Clique para editar o preço"
                            onClick={() => startEditPrice(client)}
                          >
                            R$ {client.price}/h
                          </button>
                        }
                      >
                        <div class="flex items-center gap-1.5">
                          <span class="text-sm text-slate-400">R$</span>
                          <input
                            type="text"
                            class="bg-slate-700 rounded-md px-2 py-0.5 w-20 text-sm text-white outline-none focus:ring-1 focus:ring-blue-500 tabular-nums"
                            value={editPrice()}
                            onInput={(e) => setEditPrice(e.currentTarget.value)}
                            onKeyDown={(e) => handleEditPriceKeyDown(e, client)}
                            onFocusOut={() => cancelEditPrice()}
                            autofocus
                          />
                          <button
                            class="text-blue-400 hover:text-blue-300 transition-colors p-0.5"
                            title="Salvar"
                            onMouseDown={(e) => { e.preventDefault(); saveEditPrice(client); }}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24">
                              <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19L21 7l-1.41-1.41z" />
                            </svg>
                          </button>
                        </div>
                      </Show>
                      <button
                        class="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all"
                        title="Remover"
                        onClick={() => handleDelete(client.id)}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24">
                          <path fill="currentColor" d="m12 13.4l-4.9 4.9q-.275.275-.7.275t-.7-.275t-.275-.7t.275-.7l4.9-4.9l-4.9-4.9q-.275-.275-.275-.7t.275-.7t.7-.275t.7.275l4.9 4.9l4.9-4.9q.275-.275.7-.275t.7.275t.275.7t-.275.7L13.4 12l4.9 4.9q.275.275.275.7t-.275.7t-.7.275t-.7-.275z" />
                        </svg>
                      </button>
                    </div>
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
