import { TestRunner, vi } from "vitest";

type Worker = {
  env: NodeJS.ProcessEnv;
  globals: PropertyDescriptorMap;
  /** Removes each window listener the running file added. */
  listeners: Set<() => void>;
};

let worker: Worker | undefined;

/**
 * Runs many test files in one process without one file reaching the next.
 *
 * A process per file costs far more than the tests in it: each one loads
 * Drizzle, libSQL, Better Auth, jsdom and React again. With `isolate: false` the
 * process stays, and this runner puts back what a new one would have: modules,
 * mocks, timers, environment variables, globals and the page. Only
 * `node_modules` stays loaded.
 */
export default class SharedWorkerRunner extends TestRunner {
  importFile(...[filepath, source]: Parameters<TestRunner["importFile"]>) {
    // Before the worker's first test file, right after setup: what every file starts from.
    if (source === "collect") worker ??= trackWorker();
    return super.importFile(filepath, source);
  }

  onAfterRunFiles(files: Parameters<TestRunner["onAfterRunFiles"]>[0]) {
    super.onAfterRunFiles(files);
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
    if (worker) restore(worker);
    if (typeof document !== "undefined") resetPage();
  }
}

function trackWorker(): Worker {
  const listeners: Worker["listeners"] = new Set();
  if (typeof window !== "undefined") {
    const add = window.addEventListener.bind(window);
    window.addEventListener = (...args: Parameters<typeof add>) => {
      listeners.add(() => window.removeEventListener(...args));
      add(...args);
    };
  }
  return { env: { ...process.env }, globals: Object.getOwnPropertyDescriptors(globalThis), listeners };
}

function restore({ env, globals, listeners }: Worker) {
  for (const remove of listeners) remove();
  listeners.clear();

  for (const name of Object.keys(process.env)) {
    if (!(name in env)) delete process.env[name];
  }
  Object.assign(process.env, env);

  for (const name of Object.keys(globalThis)) {
    // Libraries that stay loaded keep their own state under `__names`.
    if (!(name in globals) && !name.startsWith("__")) Reflect.deleteProperty(globalThis, name);
  }
  for (const [name, before] of Object.entries(globals)) {
    const now = Object.getOwnPropertyDescriptor(globalThis, name);
    if (now?.value === before.value && now?.get === before.get) continue;
    Reflect.defineProperty(globalThis, name, before);
  }
}

function resetPage() {
  document.head.replaceChildren();
  document.body.replaceChildren();
  for (const element of [document.documentElement, document.body]) {
    for (const name of element.getAttributeNames()) element.removeAttribute(name);
  }
  localStorage.clear();
  sessionStorage.clear();
  for (const cookie of document.cookie.split(";")) {
    document.cookie = `${cookie.split("=")[0].trim()}=; max-age=0; path=/`;
  }
  history.replaceState(null, "", "/");
}
