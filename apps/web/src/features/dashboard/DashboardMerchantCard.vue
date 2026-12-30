<script setup lang="ts">
import { computed, ref } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import { fetchStoreSettingsApi } from '@/shared/api/cms.api';

type ChannelId = 'qris' | 'bca' | 'gopay' | 'shopeepay';

interface PaymentChannelCard {
  id: ChannelId;
  tabLabel: string;
  brandName: string;
  caption: string;
  maskedNumber: string;
  subMeta: string;
  topIcon: string;
  chipIcon: string;
  logo: string;
  holder: string;
}

function maskAccountNumber(raw: string): string {
  const clean = String(raw || '').trim();
  if (clean.length <= 8) return clean || '-';
  return `${clean.slice(0, 4)} **** ${clean.slice(-4)}`;
}

const selectedId = ref<ChannelId>('qris');

const settingsQuery = useQuery({
  queryKey: ['settings'],
  queryFn: fetchStoreSettingsApi
});

const channels = computed<PaymentChannelCard[]>(() => {
  const cfg = settingsQuery.data.value;
  const list: PaymentChannelCard[] = [];

  if (!cfg || cfg.payment_qris_enabled !== false) {
    list.push({
      id: 'qris',
      tabLabel: 'QRIS',
      brandName: 'QRIS',
      caption: 'QRIS National Merchant',
      maskedNumber: cfg ? maskAccountNumber(cfg.qris_nmid) : 'NMID **** 0891',
      subMeta: 'Active 24/7',
      topIcon: 'ri-qr-code-line',
      chipIcon: 'ri-qr-scan-2-line',
      logo: '/payments/logo-qris.svg',
      holder: cfg?.qris_merchant_name || 'TAMANSATWA OFC'
    });
  }

  if (!cfg || cfg.payment_bca_enabled !== false) {
    list.push({
      id: 'bca',
      tabLabel: 'BCA',
      brandName: 'Bank Central Asia',
      caption: 'Rekening Transfer Bank',
      maskedNumber: cfg ? maskAccountNumber(cfg.bca_account_no) : '7140 **** 1290',
      subMeta: 'Cab. Depok',
      topIcon: 'ri-government-line',
      chipIcon: 'ri-cpu-line',
      logo: '/payments/logo-bca.svg',
      holder: cfg?.bca_account_name || 'TAMANSATWA OFC'
    });
  }

  if (!cfg || cfg.payment_gopay_enabled !== false) {
    list.push({
      id: 'gopay',
      tabLabel: 'GoPay',
      brandName: 'GoPay',
      caption: 'E-Wallet GoPay Official',
      maskedNumber: cfg ? maskAccountNumber(cfg.ewallet_gopay_no) : '0812 **** 1111',
      subMeta: 'Auto-Verify',
      topIcon: 'ri-wallet-3-line',
      chipIcon: 'ri-smartphone-line',
      logo: '/payments/logo-gopay.svg',
      holder: cfg?.ewallet_gopay_name || 'TAMANSATWA OFC'
    });
  }

  if (!cfg || cfg.payment_shopeepay_enabled !== false) {
    list.push({
      id: 'shopeepay',
      tabLabel: 'ShopeePay',
      brandName: 'ShopeePay',
      caption: 'E-Wallet ShopeePay',
      maskedNumber: cfg ? maskAccountNumber(cfg.ewallet_shopeepay_no) : '0812 **** 1111',
      subMeta: 'Auto-Verify',
      topIcon: 'ri-wallet-3-line',
      chipIcon: 'ri-smartphone-line',
      logo: '/payments/logo-shopeepay.svg',
      holder: cfg?.ewallet_shopeepay_name || 'TAMANSATWA OFC'
    });
  }

  return list;
});

const activeChannel = computed<PaymentChannelCard>(
  () => channels.value.find((c) => c.id === selectedId.value) ?? channels.value[0]!
);
</script>

<template>
  <div>
    <div class="rail-mode-row">
      <div class="rail-mode-tabs" role="tablist" aria-label="Channel Pembayaran Toko">
        <button
          v-for="ch in channels"
          :key="ch.id"
          type="button"
          role="tab"
          class="rail-mode-tab"
          :class="{ 'is-active': selectedId === ch.id }"
          :aria-selected="selectedId === ch.id"
          :title="ch.brandName"
          @click="selectedId = ch.id"
        >
          <span v-if="selectedId === ch.id" class="rail-dot" aria-hidden="true"></span>
          <span>{{ ch.tabLabel }}</span>
        </button>
      </div>
    </div>

    <div class="metal-card">
      <div class="metal-card__top">
        <i
          :class="[activeChannel.topIcon, 'metal-top-icon']"
          aria-hidden="true"
        ></i>
        <div class="metal-num">
          <strong>{{ activeChannel.maskedNumber }}</strong>
          <span>{{ activeChannel.subMeta }}</span>
        </div>
      </div>

      <div class="metal-chip" aria-hidden="true">
        <i :class="activeChannel.chipIcon"></i>
      </div>

      <div class="metal-card__bottom">
        <div>
          <span class="metal-caption">{{ activeChannel.caption }}</span>
          <strong class="metal-holder">{{ activeChannel.holder }}</strong>
        </div>
        <img
          :src="activeChannel.logo"
          :alt="activeChannel.brandName"
          class="metal-brand-logo"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.rail-mode-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 14px;
}

.rail-mode-tabs {
  flex: 1;
  min-width: 0;
  height: 33px;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  background: var(--surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 3px;
  gap: 2px;
  overflow-x: auto;
  scrollbar-width: none;
}

.rail-mode-tabs::-webkit-scrollbar {
  display: none;
}

.rail-mode-tab {
  height: 100%;
  border: 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: 10.5px;
  font-weight: 500;
  padding: 0 7px;
  border-radius: var(--radius-xs);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  cursor: pointer;
}

.rail-mode-tab:hover {
  color: var(--text-primary);
}

.rail-mode-tab.is-active {
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-weight: 600;
}

.rail-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.metal-card {
  background: var(--grad-metallic-card);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 166px;
  box-shadow: var(--shadow-card);
}

.metal-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.metal-top-icon {
  font-size: 18px;
  color: var(--palette-text-muted);
}

.metal-num {
  text-align: right;
}

.metal-num strong {
  display: block;
  font-size: 12.5px;
  letter-spacing: 0.05em;
  color: var(--palette-text-white);
}

.metal-num span {
  font-size: 10.5px;
  color: var(--palette-text-muted);
}

.metal-chip {
  width: 32px;
  height: 24px;
  border-radius: 5px;
  border: 1px solid var(--border-strong);
  background: var(--surface-elevated);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--palette-text-white);
  font-size: 15px;
}

.metal-card__bottom {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.metal-caption {
  display: block;
  font-size: 10.5px;
  color: var(--palette-text-muted);
}

.metal-holder {
  font-size: 12px;
  font-weight: 600;
  color: var(--palette-text-white);
}

.metal-brand-logo {
  display: block;
  height: 20px;
  width: auto;
  max-width: 86px;
  object-fit: contain;
  flex-shrink: 0;
}
</style>
