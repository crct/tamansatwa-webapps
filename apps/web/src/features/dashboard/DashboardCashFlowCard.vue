<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { DashboardDailyPoint } from '@tamansatwa/shared';
import AppSelect from '@/shared/components/AppSelect.vue';
import { formatRupiah } from '@/shared/lib/format';

const props = defineProps<{
  month?: string;
  totalRevenue: number;
  totalOrders: number;
  activeListings: number;
  dailySeries?: DashboardDailyPoint[];
}>();

const emit = defineEmits<{
  (e: 'update:month', value: string): void;
}>();

type FlowTab = 'income' | 'orders' | 'listings';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
];

function getDefaultMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const activeTab = ref<FlowTab>('income');
const selectedBarIndex = ref(0);

const selectedMonth = computed({
  get: () => props.month || getDefaultMonth(),
  set: (val: string) => emit('update:month', val)
});

const monthOptions = computed(() => {
  const now = new Date();
  const options: Array<{ value: string; label: string }> = [];
  for (let i = 0; i < 12; i += 1) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const val = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = `${MONTH_NAMES[dt.getMonth()] ?? ''} ${dt.getFullYear()}`;
    options.push({ value: val, label });
  }
  return options;
});

const points = computed<DashboardDailyPoint[]>(() => props.dailySeries ?? []);

function dayNumberOf(pt: DashboardDailyPoint, idx: number): string {
  const parsed = Number(pt.date.slice(8, 10));
  return Number.isFinite(parsed) && parsed > 0 ? String(parsed) : String(idx + 1);
}

const rawValues = computed<number[]>(() =>
  points.value.map((pt) => {
    if (activeTab.value === 'orders') return pt.orders;
    if (activeTab.value === 'listings') return pt.listings;
    return pt.income;
  })
);

const maxVal = computed(() => Math.max(1, ...rawValues.value));

const peakIndex = computed(() => {
  const vals = rawValues.value;
  let bestIdx = -1;
  let bestVal = 0;
  vals.forEach((v, idx) => {
    if (v > bestVal) {
      bestVal = v;
      bestIdx = idx;
    }
  });
  return bestIdx;
});

const bars = computed<number[]>(() =>
  rawValues.value.map((val) => {
    if (val <= 0) return 8;
    return Math.max(14, Math.round((val / maxVal.value) * 100));
  })
);

watch(
  [rawValues, activeTab, selectedMonth],
  () => {
    if (peakIndex.value >= 0) {
      selectedBarIndex.value = peakIndex.value;
      return;
    }
    const tIdx = points.value.findIndex((pt) => pt.date === todayIso.value);
    selectedBarIndex.value = tIdx >= 0 ? tIdx : 0;
  },
  { immediate: true }
);

function formatAxisTick(val: number): string {
  if (val <= 0) return '0';
  if (activeTab.value === 'income') {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
    if (val >= 1_000) return `${Math.round(val / 1_000)}rb`;
  }
  return String(Math.round(val));
}

const yTicks = computed(() => {
  const m = maxVal.value;
  return [formatAxisTick(m), formatAxisTick((m * 2) / 3), formatAxisTick(m / 3), '0'];
});

const todayIso = computed(() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
});

const todayPoint = computed(() => points.value.find((pt) => pt.date === todayIso.value));

const monthCaption = computed(() => {
  if (activeTab.value === 'orders') return 'Total Pesanan Bulan Ini';
  if (activeTab.value === 'listings') return 'Iklan Baru Bulan Ini';
  return 'Pendapatan Bulan Ini';
});

const todayCaption = computed(() => {
  if (activeTab.value === 'orders') return 'Pesanan Hari Ini';
  if (activeTab.value === 'listings') return 'Iklan Hari Ini';
  return 'Pendapatan Hari Ini';
});

const headlineValue = computed(() => {
  const sum = rawValues.value.reduce((acc, v) => acc + v, 0);
  if (activeTab.value === 'orders') {
    return `${sum} Transaksi`;
  }
  if (activeTab.value === 'listings') {
    return `${sum} Iklan`;
  }
  return formatRupiah(sum);
});

const todayHeadlineValue = computed(() => {
  const pt = todayPoint.value;
  if (activeTab.value === 'orders') {
    return `${pt?.orders ?? 0} Order`;
  }
  if (activeTab.value === 'listings') {
    return `${pt?.listings ?? 0} Iklan`;
  }
  return formatRupiah(pt?.income ?? 0);
});

function calloutLabel(idx: number): string {
  const pt = points.value[idx];
  const val = rawValues.value[idx] ?? 0;
  const prefix = pt?.label ? `${pt.label} · ` : '';
  if (activeTab.value === 'orders') {
    return `${prefix}${val} Order`;
  }
  if (activeTab.value === 'listings') {
    return `${prefix}${val} Iklan`;
  }
  return `${prefix}${formatRupiah(val)}`;
}
</script>

<template>
  <section class="cms-card cf-card">
    <div class="cf-top">
      <div class="cf-summary-pair">
        <div class="cf-summary-item">
          <span class="cf-caption">{{ monthCaption }}</span>
          <strong class="cf-amount">{{ headlineValue }}</strong>
        </div>
        <div class="cf-summary-divider" aria-hidden="true"></div>
        <div class="cf-summary-item">
          <span class="cf-caption">{{ todayCaption }}</span>
          <strong class="cf-amount cf-amount--today">{{ todayHeadlineValue }}</strong>
        </div>
      </div>
      <div class="cf-right-controls">
        <div class="cf-controls">
          <div class="cf-tabs" role="tablist">
            <button
              type="button"
              class="cf-tab"
              :class="{ 'is-active': activeTab === 'income' }"
              @click="activeTab = 'income'"
            >
              Income
            </button>
            <button
              type="button"
              class="cf-tab"
              :class="{ 'is-active': activeTab === 'orders' }"
              @click="activeTab = 'orders'"
            >
              Pesanan
            </button>
            <button
              type="button"
              class="cf-tab"
              :class="{ 'is-active': activeTab === 'listings' }"
              @click="activeTab = 'listings'"
            >
              Marketplace
            </button>
          </div>

          <div class="cf-tools">
            <span class="cf-tool-icon" aria-hidden="true"><i class="ri-bar-chart-2-fill"></i></span>
            <span class="cf-tool-icon" aria-hidden="true"><i class="ri-indeterminate-circle-line"></i></span>
          </div>
        </div>

        <div class="cf-period">
          <AppSelect
            v-model="selectedMonth"
            size="sm"
            aria-label="Pilih bulan grafik"
            :options="monthOptions"
          />
        </div>
      </div>
    </div>

    <div class="cf-chart">
      <div class="cf-grid-lines" aria-hidden="true">
        <div v-for="(tick, tIdx) in yTicks" :key="tIdx" class="cf-grid-row">
          <span>{{ tick }}</span>
        </div>
      </div>

      <div
        class="cf-bars"
        :class="{ 'cf-bars--dense': bars.length > 14 }"
        :style="{ gridTemplateColumns: `repeat(${Math.max(1, bars.length)}, minmax(0, 1fr))` }"
      >
        <button
          v-for="(pct, idx) in bars"
          :key="idx"
          type="button"
          class="cf-bar-slot"
          :aria-label="`Data batang ${points[idx]?.label || idx + 1}`"
          @click="selectedBarIndex = idx"
        >
          <span
            class="cf-bar"
            :class="{
              'is-peak': idx === peakIndex && points[idx]?.date !== todayIso,
              'is-today': points[idx]?.date === todayIso,
              'is-has-data': (rawValues[idx] ?? 0) > 0 && idx !== peakIndex && points[idx]?.date !== todayIso,
              'is-selected': idx === selectedBarIndex
            }"
            :style="{ height: `${pct}%` }"
          >
            <span v-if="idx === selectedBarIndex && (rawValues[idx] ?? 0) > 0" class="cf-callout">
              {{ calloutLabel(idx) }}
            </span>
          </span>
        </button>
      </div>
    </div>

    <div
      class="cf-x-axis"
      :class="{ 'cf-bars--dense': bars.length > 14 }"
      :style="{ gridTemplateColumns: `repeat(${Math.max(1, bars.length)}, minmax(0, 1fr))` }"
    >
      <button
        v-for="(pt, idx) in points"
        :key="pt.date || idx"
        type="button"
        class="cf-x-tick"
        :class="{
          'is-peak': idx === peakIndex && pt.date !== todayIso,
          'is-today': pt.date === todayIso,
          'is-has-data': (rawValues[idx] ?? 0) > 0 && idx !== peakIndex && pt.date !== todayIso,
          'is-active': idx === selectedBarIndex && (rawValues[idx] ?? 0) > 0
        }"
        @click="selectedBarIndex = idx"
      >
        {{ dayNumberOf(pt, idx) }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.cf-card {
  padding: 18px 20px;
}

.cf-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-bottom: 18px;
}

.cf-right-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.cf-summary-pair {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}

.cf-summary-item {
  display: flex;
  flex-direction: column;
}

.cf-summary-divider {
  width: 1px;
  height: 34px;
  background: var(--border-subtle);
}

.cf-caption {
  display: block;
  font-size: 11.5px;
  color: var(--text-secondary);
  margin-bottom: 2px;
}

.cf-amount {
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.cf-amount--today {
  color: var(--warning, #eab308);
}

.cf-period {
  width: 150px;
}

.cf-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cf-tabs {
  display: inline-flex;
  background: var(--surface-sidebar);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 3px;
  gap: 2px;
}

.cf-tab {
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: 11.5px;
  font-weight: 500;
  padding: 5px 12px;
  border-radius: var(--radius-xs);
  cursor: pointer;
}

.cf-tab.is-active {
  background: var(--surface-muted);
  color: var(--text-primary);
}

.cf-tools {
  display: flex;
  gap: 6px;
}

.cf-tool-icon {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--border-subtle);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}

.cf-chart {
  position: relative;
  height: 186px;
  padding-left: 34px;
}

.cf-grid-lines {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none;
}

.cf-grid-row {
  position: relative;
  border-bottom: 1px dashed var(--border-subtle);
  height: 0;
}

.cf-grid-row span {
  position: absolute;
  left: 0;
  top: -8px;
  font-size: 10px;
  color: var(--text-tertiary);
}

.cf-bars {
  position: relative;
  z-index: 1;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(30, minmax(0, 1fr));
  align-items: end;
  gap: 9px;
  padding-top: 22px;
}

.cf-bars--dense {
  gap: 5px;
}

.cf-bars--dense .cf-bar {
  border-radius: 5px 5px 2px 2px;
}

.cf-x-axis {
  display: grid;
  gap: 9px;
  padding-left: 34px;
  margin-top: 8px;
}

.cf-x-axis.cf-bars--dense {
  gap: 5px;
}

.cf-x-tick {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 10px;
  line-height: 1.2;
  color: var(--text-tertiary);
  text-align: center;
  cursor: pointer;
}

.cf-x-tick.is-active,
.cf-x-tick.is-peak {
  color: var(--accent);
  font-weight: 700;
}

.cf-x-tick.is-today {
  color: var(--warning, #eab308);
  font-weight: 700;
}

.cf-x-tick.is-has-data {
  color: var(--text-secondary);
  font-weight: 600;
}

.cf-bar-slot {
  height: 100%;
  border: 0;
  background: transparent;
  padding: 0;
  display: flex;
  align-items: flex-end;
  cursor: pointer;
}

.cf-bar {
  position: relative;
  width: 100%;
  border-radius: 8px 8px 3px 3px;
  background: var(--grad-bar-idle);
  transition: height 220ms ease, transform var(--transition-fast);
}

.cf-bar:hover {
  border-color: var(--border-strong);
}

.cf-bar.is-peak {
  background: var(--grad-bar-active);
  border-color: var(--accent-bright);
  box-shadow: var(--glow-bar-column);
}

.cf-bar.is-today {
  background: linear-gradient(180deg, #fde047 0%, #eab308 58%, rgba(234, 179, 8, 0.28) 100%);
  box-shadow: 0 0 14px rgba(234, 179, 8, 0.35);
}

.cf-bar.is-has-data {
  background: linear-gradient(180deg, #cbd5e1 0%, #94a3b8 58%, rgba(148, 163, 184, 0.26) 100%);
}

.cf-callout {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%);
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
}
</style>
