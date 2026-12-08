import { computed, reactive } from "vue";

export type Category =
  "business" | "telemetry" | "control" | "incident" | "action";
export type Kind =
  | "Sale"
  | "Dispense"
  | "Heartbeat"
  | "MachineFault"
  | "ControlCheck"
  | "Action"
  | "RecoveryObservation"
  | "POSLost";
export interface Event {
  id: number;
  time: number;
  shop: number;
  kind: Kind;
  category: Category;
  text: string;
}
export interface Shop {
  id: string;
  x: number;
  y: number;
  machine: "normal" | "fault";
  posLast: number;
  machineLast: number;
  task: boolean;
  message: boolean;
  verified: boolean;
}
const START = Date.UTC(2026, 0, 1, 9, 0);
const MINUTE = 60_000;

// Each minute is known only when all three POS sources reported in that minute.
export function businessSeries(
  events: Event[],
  now: number,
): Array<number | null> {
  return Array.from({ length: 15 }, (_, i) => {
    const end = now - (14 - i) * MINUTE;
    if (end <= START) return null;
    const inMinute = events.filter(
      (e) => e.time > end - MINUTE && e.time <= end,
    );
    const sources = new Set(
      inMinute
        .filter((e) => e.kind === "Heartbeat" && e.text === "POS heartbeat")
        .map((e) => e.shop),
    );
    if (sources.size !== 3 || inMinute.some((e) => e.kind === "POSLost"))
      return null;
    return inMinute.filter((e) => e.kind === "Sale").length;
  });
}

export function createSimulation(seed = 24) {
  const state = reactive({
    now: START,
    seed,
    random: seed,
    paused: false,
    events: [] as Event[],
    shops: [] as Shop[],
    lastCheck: START,
    checks: { pass: 6, fail: 0, unknown: 0 },
    nextId: 1,
  });
  function add(shop: number, kind: Kind, category: Category, text: string) {
    state.events.unshift({
      id: state.nextId++,
      time: state.now,
      shop,
      kind,
      category,
      text,
    });
    state.events.splice(300);
  }
  function reset() {
    state.now = START;
    state.random = state.seed;
    state.paused = false;
    state.events = [];
    state.nextId = 1;
    state.lastCheck = START;
    state.checks = { pass: 6, fail: 0, unknown: 0 };
    state.shops = [
      {
        id: "Accra 01",
        x: 510,
        y: 545,
        machine: "normal",
        posLast: START,
        machineLast: START,
        task: false,
        message: false,
        verified: false,
      },
      {
        id: "Accra 02",
        x: 590,
        y: 565,
        machine: "normal",
        posLast: START,
        machineLast: START,
        task: false,
        message: false,
        verified: false,
      },
      {
        id: "Kumasi 01",
        x: 435,
        y: 385,
        machine: "normal",
        posLast: START,
        machineLast: START,
        task: false,
        message: false,
        verified: false,
      },
    ];
    state.shops.forEach((_, i) => {
      add(i, "Heartbeat", "telemetry", "POS heartbeat");
      add(i, "Heartbeat", "telemetry", "Machine heartbeat");
    });
    add(0, "ControlCheck", "control", "6 / 6 · PASS");
  }
  function random() {
    state.random = (state.random * 1664525 + 1013904223) >>> 0;
    return state.random / 4294967296;
  }
  function fresh(time: number) {
    return state.now - time <= 3 * MINUTE;
  }
  function tick() {
    if (state.paused) return;
    state.now += MINUTE;
    state.shops.forEach((s, i) => {
      if (fresh(s.posLast)) {
        s.posLast = state.now;
        add(i, "Heartbeat", "telemetry", "POS heartbeat");
        if (random() > 0.35) add(i, "Sale", "business", "Sale · 1 cup");
      }
      if (s.machine === "normal") {
        s.machineLast = state.now;
        add(i, "Heartbeat", "telemetry", "Machine heartbeat");
        if (random() > 0.35)
          add(i, "Dispense", "telemetry", "Dispense · 1 cup");
      }
    });
    state.lastCheck = state.now;
    const fail = state.shops.filter((s) => s.machine === "fault").length;
    const unknown = state.shops.reduce(
      (n, s) =>
        n +
        Number(!fresh(s.posLast)) +
        Number(s.machine !== "fault" && !fresh(s.machineLast)),
      0,
    );
    const pass = 6 - fail - unknown;
    state.checks = { pass, fail, unknown };
    add(
      0,
      "ControlCheck",
      "control",
      `${pass} / 6 PASS · ${fail} FAIL · ${unknown} UNKNOWN`,
    );
  }
  function fault() {
    const s = state.shops[1]!;
    s.machine = "fault";
    s.task = false;
    s.message = false;
    s.verified = false;
    add(1, "MachineFault", "incident", "Machine fault · CRITICAL");
  }
  function losePos() {
    const s = state.shops[0]!;
    s.posLast = state.now - 4 * MINUTE;
    add(0, "POSLost", "incident", "POS signal lost · UNKNOWN");
  }
  function action(i: number, kind: "task" | "message") {
    const s = state.shops[i]!;
    if (kind === "task") s.task = true;
    else s.message = true;
    add(
      i,
      "Action",
      "action",
      kind === "task"
        ? "Inspection assigned · simulated"
        : "Employee message · simulated claim",
    );
  }
  function recover() {
    const s = state.shops[1]!;
    if (s.machine === "fault") {
      s.machine = "normal";
      s.machineLast = state.now;
      s.verified = s.task && s.message;
      add(
        1,
        "RecoveryObservation",
        "telemetry",
        s.verified
          ? "Machine healthy · synthetic observation · VERIFIED"
          : "Machine healthy · synthetic observation",
      );
    }
    const p = state.shops[0]!;
    if (!fresh(p.posLast)) {
      p.posLast = state.now;
      add(
        0,
        "RecoveryObservation",
        "telemetry",
        "POS heartbeat restored · synthetic observation",
      );
    }
  }
  function status(s: Shop) {
    return s.machine === "fault"
      ? "CRITICAL"
      : !fresh(s.posLast) || !fresh(s.machineLast)
        ? "UNKNOWN"
        : "NORMAL";
  }
  const incidents = computed(
    () => state.shops.filter((s) => status(s) !== "NORMAL").length,
  );
  const recent = computed(() =>
    state.events.filter((e) => e.time > state.now - 15 * MINUTE),
  );
  const windowReady = computed(() => state.now - START >= 15 * MINUTE);
  const salesKnown = computed(
    () =>
      windowReady.value &&
      state.shops.every((s) => fresh(s.posLast)) &&
      !recent.value.some((e) => e.kind === "POSLost"),
  );
  const sales = computed(
    () => recent.value.filter((e) => e.kind === "Sale").length,
  );
  const observations = computed(
    () =>
      recent.value.filter((e) =>
        ["Sale", "Dispense", "Heartbeat", "RecoveryObservation"].includes(
          e.kind,
        ),
      ).length,
  );
  const freshSources = computed(() =>
    state.shops.reduce(
      (n, s) => n + Number(fresh(s.posLast)) + Number(fresh(s.machineLast)),
      0,
    ),
  );
  const passed = computed(() =>
    state.shops.reduce(
      (n, s) =>
        n +
        Number(fresh(s.posLast)) +
        Number(s.machine === "normal" && fresh(s.machineLast)),
      0,
    ),
  );
  reset();
  return {
    state,
    reset,
    tick,
    fault,
    losePos,
    action,
    recover,
    status,
    incidents,
    sales,
    observations,
    passed,
    freshSources,
    fresh,
    windowReady,
    salesKnown,
  };
}
