<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, ref } from "vue";
import { locale, t } from "../i18n";
import { systemInfoKey } from "../system";
import {
  businessSeries,
  createSimulation,
  type Category,
  type Event as SimulationEvent,
} from "../simulation";

const system = inject(systemInfoKey);
if (!system) throw new Error("System info provider is missing");
const sim = createSimulation();
const selected = ref<number | null>(null);
const controls = ref(false);
const journal = ref(true);
const journalPaused = ref(false);
const frozenEvents = ref<SimulationEvent[]>([]);
const pulse = ref(false);
const filter = ref<Category | "all">("all");
const marker = ref<HTMLElement | SVGElement | null>(null);
const tr = (ru: string, en: string) => (locale.value === "ru" ? ru : en);
const clock = (n: number) => new Date(n).toISOString().slice(11, 16);
const entries = computed(() =>
  (journalPaused.value ? frozenEvents.value : sim.state.events)
    .filter(
      (e) =>
        (filter.value === "all" || e.category === filter.value) &&
        e.kind !== "Heartbeat" &&
        e.kind !== "Dispense",
    )
    .slice(0, 40),
);
const bars = computed(() => businessSeries(sim.state.events, sim.state.now));
const chartMax = computed(() =>
  Math.max(1, ...bars.value.filter((v): v is number => v !== null)),
);
const flash = computed(() =>
  sim.state.events.find((e) => e.kind === "Sale" && e.time === sim.state.now),
);
const shop = computed(() =>
  selected.value === null ? null : sim.state.shops[selected.value],
);
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  timer = setInterval(sim.tick, 2000);
});
onUnmounted(() => {
  if (timer) clearInterval(timer);
});
function toggleJournalPause() {
  if (!journalPaused.value) frozenEvents.value = [...sim.state.events];
  journalPaused.value = !journalPaused.value;
}
function close() {
  selected.value = null;
  marker.value?.focus();
}
function select(i: number, event?: Event) {
  if (
    event?.currentTarget instanceof HTMLElement ||
    event?.currentTarget instanceof SVGElement
  )
    marker.value = event.currentTarget;
  selected.value = i;
}
</script>

<template>
  <div class="tower">
    <div class="tower-top">
      <div>
        <span class="demo">SIMULATION / DEMO</span> <strong>CT COFFEE</strong>
        <span class="muted"> / GHANA</span>
      </div>
      <button
        class="global"
        :class="sim.incidents.value ? 'alert' : 'good'"
        @click="
          sim.incidents.value &&
          select(sim.state.shops.findIndex((s) => sim.status(s) !== 'NORMAL'))
        "
      >
        ●
        {{
          sim.incidents.value
            ? `${sim.incidents.value} ${tr("отклонения", "exceptions")}`
            : "NORMAL"
        }}
      </button>
      <button class="quiet" @click="pulse = !pulse" :aria-expanded="pulse">
        IoT PULSE
        <b>{{
          sim.windowReady.value ? (sim.observations.value / 15).toFixed(1) : "—"
        }}</b>
        / min ⌄
      </button>
      <span class="muted time">{{ clock(sim.state.now) }} UTC</span>
      <button
        class="quiet"
        @click="controls = !controls"
        :aria-expanded="controls"
      >
        {{ tr("Сценарии", "Scenarios") }} ⚙
      </button>
    </div>
    <div v-if="pulse" class="floating pulse-panel">
      <b>IoT Pulse</b>
      {{
        sim.windowReady.value
          ? (sim.observations.value / 15).toFixed(1)
          : "UNKNOWN"
      }}
      / min · 15 min<br />
      <b>Business Pulse</b>
      {{ sim.salesKnown.value ? (sim.sales.value / 15).toFixed(1) : "UNKNOWN" }}
      cups / min<br />
      <small>{{
        tr(
          "Условный baseline 0.1–0.4 чашки/мин; окно 15 мин",
          "Illustrative baseline 0.1–0.4 cups/min; 15 min window",
        )
      }}</small><br />
      <svg
        class="pulse-chart"
        viewBox="0 0 150 45"
        role="img"
        :aria-label="
          tr(
            'Продажи по минутам за 15 минут; пунктир — условный baseline',
            'Sales per minute over 15 minutes; dashed line is illustrative baseline',
          )
        "
      >
        <defs>
          <pattern
            id="missing"
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="4" height="4" fill="#27363c" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="4"
              stroke="#a0afb4"
              stroke-width="2"
            />
          </pattern>
        </defs>
        <line
          x1="0"
          :y1="40 - (0.4 / chartMax) * 36"
          x2="150"
          :y2="40 - (0.4 / chartMax) * 36"
          stroke="#b69b63"
          stroke-dasharray="3 3"
        />
        <rect
          v-for="(bar, i) in bars"
          :key="i"
          :x="i * 10"
          :y="40 - (bar === null ? 36 : (bar / chartMax) * 36)"
          width="6"
          :height="bar === null ? 36 : (bar / chartMax) * 36"
          :fill="bar === null ? 'url(#missing)' : '#69c8a0'"
        /></svg
      ><small>{{
        tr(
          "Зелёный — продажи; серый штриховой — нет данных, высота условная",
          "Green — sales; grey hatched — no data, height illustrative",
        )
      }}</small>
      <b>Control Pulse</b> {{ sim.state.checks.pass }} / 6 PASS ·
      {{ sim.state.checks.fail }} FAIL · {{ sim.state.checks.unknown }} UNKNOWN
      · {{ clock(sim.state.lastCheck) }} ·
      {{ (sim.state.now - sim.state.lastCheck) / 60000 }} min ago
    </div>
    <div v-if="controls" class="floating controls">
      <b>SIMULATION CONTROL</b
      ><small
        >{{
          tr("1 тик = 1 минута / 2 секунды", "1 tick = 1 minute / 2 seconds")
        }}
        · seed {{ sim.state.seed }}</small
      >
      <div class="control-buttons">
        <button @click="sim.reset()">Reset / Normal</button
        ><button @click="sim.state.paused = !sim.state.paused">
          {{ sim.state.paused ? "Resume" : "Pause" }}</button
        ><button @click="sim.fault()">Machine fault</button
        ><button @click="sim.losePos()">POS loss</button
        ><button @click="sim.recover()">Recovery observation</button>
      </div>
      <small v-if="sim.state.paused">{{
        tr("Симуляция приостановлена", "Simulation paused")
      }}</small>
    </div>
    <div class="map-area" :class="{ 'has-selection': shop }">
      <svg
        viewBox="0 0 1000 700"
        role="img"
        :aria-label="
          tr(
            'Схематическая карта Ганы, условные местоположения',
            'Schematic Ghana map, approximate locations',
          )
        "
      >
        <defs>
          <pattern
            id="grid"
            width="42"
            height="42"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 42 0 L 0 0 0 42"
              fill="none"
              stroke="#1c2933"
              stroke-width=".6"
            />
          </pattern>
        </defs>
        <rect width="1000" height="700" fill="url(#grid)" />
        <path
          class="country"
          d="M342 72 L466 48 518 80 546 73 573 120 607 153 590 213 620 248 611 315 648 356 627 406 651 460 631 520 653 579 601 601 537 614 474 606 410 619 353 588 323 540 338 488 310 443 325 398 299 357 321 312 305 260 327 216 315 169 339 132 Z"
        />
        <path
          class="road"
          d="M378 120 Q430 245 435 385 T510 545 M435 385 Q525 425 590 565 M353 588 Q470 565 653 579"
        />
        <text x="411" y="260" class="map-label">GHANA</text>
        <text x="660" y="622" class="map-water">GULF OF GUINEA</text>
        <g
          v-for="(s, i) in sim.state.shops"
          :key="s.id"
          class="map-marker"
          :class="[
            sim.status(s).toLowerCase(),
            { dim: sim.incidents.value && sim.status(s) === 'NORMAL' },
          ]"
          role="button"
          tabindex="0"
          :aria-label="`${s.id} ${sim.status(s)}`"
          @click="select(i, $event)"
          @keydown.enter="select(i, $event)"
          @keydown.space.prevent="select(i, $event)"
        >
          <title>{{ s.id }} · {{ sim.status(s) }}</title>
          <circle
            v-if="sim.status(s) !== 'NORMAL'"
            :cx="s.x"
            :cy="s.y"
            r="17"
            class="ring"
          />
          <circle
            v-if="flash && flash.shop === i"
            :key="flash.id"
            :cx="s.x"
            :cy="s.y"
            r="10"
            class="flash"
          />
          <circle :cx="s.x" :cy="s.y" r="7" class="point" />
          <text
            v-if="sim.status(s) !== 'NORMAL' || selected === i"
            :x="s.x + 20"
            :y="s.y - 12"
            class="marker-label"
          >
            {{ s.id }} · {{ sim.status(s) }}
          </text>
        </g>
      </svg>
      <span class="map-note">{{
        tr(
          "СХЕМА · УСЛОВНЫЕ МЕСТОПОЛОЖЕНИЯ",
          "SCHEMATIC · APPROXIMATE LOCATIONS",
        )
      }}</span>
    </div>
    <section class="floating summary" :aria-label="tr('Сводка', 'Summary')">
      <div class="eyebrow">{{ tr("СЕТЬ / 15 МИН", "NETWORK / 15 MIN") }}</div>
      <div class="summary-grid">
        <span><b>3</b>{{ tr("точки", "locations") }}</span
        ><span><b>3</b>POS</span
        ><span><b>3</b>{{ tr("машины", "machines") }}</span
        ><span
          ><b>{{ sim.salesKnown.value ? sim.sales.value : "—" }}</b
          >{{ tr("чашки", "cups") }}</span
        >
      </div>
      <small
        >{{ tr("Источники актуальны", "Fresh sources") }}:
        {{ sim.freshSources.value }} / 6 · {{ tr("Инциденты", "Incidents") }}:
        {{ sim.incidents.value }}</small
      >
    </section>
    <section class="floating journal">
      <div class="panel-line">
        <button
          class="quiet"
          @click="journal = !journal"
          :aria-expanded="journal"
        >
          OPERATIONS JOURNAL {{ journal ? "⌄" : "›" }}</button
        ><button class="quiet" @click="toggleJournalPause">
          {{
            journalPaused
              ? tr("Продолжить ленту", "Resume feed")
              : tr("Пауза ленты", "Pause feed")
          }}</button
        ><span>{{ entries.length }}</span>
      </div>
      <template v-if="journal"
        ><label
          ><span class="sr-only">Filter</span
          ><select v-model="filter">
            <option value="all">All categories</option>
            <option
              v-for="c in [
                'business',
                'telemetry',
                'control',
                'incident',
                'action',
              ]"
              :key="c"
              :value="c"
            >
              {{ c }}
            </option>
          </select></label
        >
        <div class="journal-list">
          <button
            v-for="e in entries"
            :key="e.id"
            @click="select(e.shop, $event)"
          >
            <time>{{ clock(e.time) }}</time><span>{{
              e.kind === "ControlCheck"
                ? "NETWORK"
                : sim.state.shops[e.shop]?.id
            }}</span
            ><span class="category">{{ e.category }}</span
            ><span>{{ e.text }}</span>
          </button>
        </div>
      </template>
    </section>
    <aside
      v-if="shop && selected !== null"
      class="floating detail"
      :aria-label="shop.id"
    >
      <div class="panel-line">
        <div>
          <small>LOCATION / SIMULATED</small>
          <h2>{{ shop.id }}</h2>
        </div>
        <button
          class="quiet"
          :aria-label="tr('Закрыть', 'Close')"
          @click="close"
        >
          ✕
        </button>
      </div>
      <p :class="sim.status(shop).toLowerCase()">● {{ sim.status(shop) }}</p>
      <div class="detail-row">
        <span>POS · {{ shop.id }}-POS</span
        ><b>{{ sim.fresh(shop.posLast) ? "NORMAL" : "UNKNOWN" }}</b
        ><small>Heartbeat {{ clock(shop.posLast) }} UTC · synthetic</small>
      </div>
      <div class="detail-row">
        <span>Machine · {{ shop.id }}-MACHINE</span
        ><b>{{ shop.machine === "fault" ? "CRITICAL" : "NORMAL" }}</b
        ><small
          >Observation {{ clock(shop.machineLast) }} UTC · synthetic</small
        >
      </div>
      <div
        v-if="shop.machine === 'fault' || shop.task || shop.verified"
        class="detail-row"
      >
        <b>{{
          shop.verified ? "VERIFIED" : "INCIDENT · MACHINE FAULT"
        }}</b><small>{{
          shop.verified
            ? "Synthetic recovery observation"
            : "Awaiting independent recovery observation"
        }}</small
        ><small v-if="shop.task">Inspection assigned</small
        ><small v-if="shop.message"
          >Employee message: inspection reported (unverified)</small
        ><button
          v-if="shop.machine === 'fault'"
          @click="sim.action(selected, 'task')"
        >
          {{ tr("Назначить проверку", "Assign inspection") }}</button
        ><button
          v-if="shop.machine === 'fault'"
          @click="sim.action(selected, 'message')"
        >
          {{ tr("Сообщение сотрудника", "Employee message") }}
        </button>
      </div>
    </aside>
    <div class="backend">
      <span
        >BACKEND / REAL · {{ t(`overview.${system.status.value}`) }} ·
        {{ system.info.value?.version || "—" }}</span
      ><button
        class="quiet"
        :disabled="system.checking.value"
        @click="system.refresh"
      >
        ↻
      </button>
    </div>
  </div>
</template>
