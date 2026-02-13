import { createSignal } from "solid-js";

export type Page = "tasks" | "projects" | "clients" | "reports";

const [page, setPage] = createSignal<Page>("tasks");

export { page, setPage };
