import { Match, Switch } from "solid-js";
import SideBar from "@/components/SideBar";
import Header from "@/components/Header";
import Tasks from "@/pages/Tasks";
import Projects from "@/pages/Projects";
import Clients from "@/pages/Clients";
import Reports from "@/pages/Reports";
import { page } from "@/stores/router";

function App() {
  return (
    <main class="w-screen h-screen bg-slate-900 text-white flex">
      <SideBar />
      <div class="flex-1 min-w-0 flex flex-col overflow-hidden">
        <Header />
        <Switch fallback={<Tasks />}>
          <Match when={page() === "tasks"}><Tasks /></Match>
          <Match when={page() === "projects"}><Projects /></Match>
          <Match when={page() === "clients"}><Clients /></Match>
          <Match when={page() === "reports"}><Reports /></Match>
        </Switch>
      </div>
    </main>
  );
}

export default App;
