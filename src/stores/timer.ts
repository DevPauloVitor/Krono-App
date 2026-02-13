import { createSignal } from "solid-js";
import { createTime } from "@/services/Time";

const [activeTaskId, setActiveTaskId] = createSignal<number | null>(null);
const [startTime, setStartTime] = createSignal<string | null>(null);
const [elapsed, setElapsed] = createSignal(0);
const [previousSeconds, setPreviousSeconds] = createSignal(0);

let intervalId: ReturnType<typeof setInterval> | null = null;

function clearTimer() {
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

/**
 * Inicia o timer para uma task.
 * @param taskId - ID da task
 * @param accumulatedSeconds - Tempo total já acumulado da task (de sessões anteriores)
 */
export async function startTimer(taskId: number, accumulatedSeconds: number = 0) {
  if (activeTaskId() !== null) {
    await stopTimer();
  }

  const now = new Date();
  setActiveTaskId(taskId);
  setStartTime(now.toISOString());
  setPreviousSeconds(accumulatedSeconds);
  setElapsed(0);

  clearTimer();
  const start = now.getTime();
  intervalId = setInterval(() => {
    setElapsed(Math.floor((Date.now() - start) / 1000));
  }, 1000);
}

export async function stopTimer(): Promise<void> {
  const taskId = activeTaskId();
  const start = startTime();

  if (taskId === null || start === null) return;

  clearTimer();

  const end = new Date().toISOString();
  await createTime(start, end, taskId);

  setActiveTaskId(null);
  setStartTime(null);
  setElapsed(0);
  setPreviousSeconds(0);
}

/** Tempo total = acumulado anterior + sessão atual */
export function totalElapsed() {
  return previousSeconds() + elapsed();
}

export function isRunning() {
  return activeTaskId() !== null;
}

export { activeTaskId, elapsed, previousSeconds };
