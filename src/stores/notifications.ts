import { createSignal } from "solid-js";

/**
 * Signals reativos para notificar mudanças entre componentes.
 * Incrementar a versão causa refetch automático nos createResource que dependem deles.
 */

const [taskVersion, setTaskVersion] = createSignal(0);
const [clientVersion, setClientVersion] = createSignal(0);
const [projectVersion, setProjectVersion] = createSignal(0);

export const notifyTaskChange = () => setTaskVersion((v) => v + 1);
export const notifyClientChange = () => setClientVersion((v) => v + 1);
export const notifyProjectChange = () => setProjectVersion((v) => v + 1);

export { taskVersion, clientVersion, projectVersion };
