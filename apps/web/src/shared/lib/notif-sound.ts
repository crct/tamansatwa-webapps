import { ref } from 'vue';

const STORAGE_KEY = 'tamansatwa:cmsNotifSoundEnabled';
const AUDIO_SRC = '/sound-notif.wav';

function readInitialEnabled(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export const cmsSoundEnabled = ref<boolean>(readInitialEnabled());

let audioCtx: AudioContext | null = null;
let decodedBuffer: AudioBuffer | null = null;
let loadPromise: Promise<AudioBuffer | null> | null = null;
let unlocked = false;
let unlockInFlight = false;
let pendingOnGesture = false;
let lastPlayedAt = 0;

function getAudioContext(): AudioContext | null {
  if (audioCtx) return audioCtx;
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    audioCtx = new Ctx();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

function loadBuffer(): Promise<AudioBuffer | null> {
  if (decodedBuffer) return Promise.resolve(decodedBuffer);
  if (loadPromise) return loadPromise;
  const ctx = getAudioContext();
  if (!ctx || typeof fetch !== 'function') return Promise.resolve(null);

  loadPromise = fetch(AUDIO_SRC)
    .then((res) => {
      if (!res.ok) throw new Error('Failed to load CMS notification sound');
      return res.arrayBuffer();
    })
    .then((arr) => ctx.decodeAudioData(arr.slice(0)))
    .then((buf) => {
      decodedBuffer = buf;
      return buf;
    })
    .catch(() => {
      loadPromise = null;
      return null;
    });
  return loadPromise;
}

function removeUnlockListeners(): void {
  if (typeof document === 'undefined') return;
  (['click', 'keydown', 'mousedown', 'touchend'] as const).forEach((evt) => {
    document.removeEventListener(evt, unlockCmsAudio, true);
  });
}

function unlockCmsAudio(): void {
  if (unlocked || unlockInFlight) return;
  unlockInFlight = true;
  const ctx = getAudioContext();
  if (!ctx) {
    unlockInFlight = false;
    return;
  }
  void loadBuffer();
  const resumeP = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
  resumeP
    .then(() => {
      if (ctx.state === 'running') {
        unlocked = true;
        unlockInFlight = false;
        removeUnlockListeners();
        if (pendingOnGesture) {
          pendingOnGesture = false;
          playCmsNotifSound();
        }
      } else {
        unlockInFlight = false;
      }
    })
    .catch(() => {
      unlockInFlight = false;
    });
}

if (typeof document !== 'undefined') {
  (['click', 'keydown', 'mousedown', 'touchend'] as const).forEach((evt) => {
    document.addEventListener(evt, unlockCmsAudio, { passive: true, capture: true });
  });
}

export function toggleCmsNotifSound(): boolean {
  const next = !cmsSoundEnabled.value;
  cmsSoundEnabled.value = next;
  try {
    localStorage.setItem(STORAGE_KEY, String(next));
  } catch {
    // ignore storage errors
  }
  if (next) {
    playCmsNotifSound(true);
  }
  return next;
}

export function playCmsNotifSound(forcePreview = false): void {
  if (!forcePreview && !cmsSoundEnabled.value) return;
  const now = Date.now();
  if (now - lastPlayedAt < 350) return;
  lastPlayedAt = now;

  const ctx = getAudioContext();
  if (ctx) {
    const resumeP = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    void Promise.all([resumeP, loadBuffer()])
      .then(([, buf]) => {
        if (buf && ctx.state === 'running') {
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.start(0);
          unlocked = true;
          pendingOnGesture = false;
          removeUnlockListeners();
          return;
        }
        playHtmlFallback();
      })
      .catch(() => {
        playHtmlFallback();
      });
    return;
  }
  playHtmlFallback();
}

function playHtmlFallback(): void {
  if (typeof Audio !== 'function') return;
  try {
    const player = new Audio(AUDIO_SRC);
    player.volume = 1;
    void player.play().catch(() => {
      pendingOnGesture = true;
    });
  } catch {
    pendingOnGesture = true;
  }
}

interface SummaryCountsSnapshot {
  unread_chats: number;
  pending_orders: number;
  pending_escrows: number;
  pending_listings: number;
  pending_petspots: number;
  new_users: number;
  open_reports: number;
}

let lastSummarySnapshot: SummaryCountsSnapshot | null = null;

export function checkCmsSummarySound(summary: Partial<SummaryCountsSnapshot> | null | undefined): void {
  if (!summary) return;
  const next: SummaryCountsSnapshot = {
    unread_chats: Number(summary.unread_chats ?? 0),
    pending_orders: Number(summary.pending_orders ?? 0),
    pending_escrows: Number(summary.pending_escrows ?? 0),
    pending_listings: Number(summary.pending_listings ?? 0),
    pending_petspots: Number(summary.pending_petspots ?? 0),
    new_users: Number(summary.new_users ?? 0),
    open_reports: Number(summary.open_reports ?? 0)
  };

  if (!lastSummarySnapshot) {
    lastSummarySnapshot = next;
    return;
  }

  const hasIncrease =
    next.unread_chats > lastSummarySnapshot.unread_chats ||
    next.pending_orders > lastSummarySnapshot.pending_orders ||
    next.pending_escrows > lastSummarySnapshot.pending_escrows ||
    next.pending_listings > lastSummarySnapshot.pending_listings ||
    next.pending_petspots > lastSummarySnapshot.pending_petspots ||
    next.new_users > lastSummarySnapshot.new_users ||
    next.open_reports > lastSummarySnapshot.open_reports;

  lastSummarySnapshot = next;
  if (hasIncrease) {
    playCmsNotifSound();
  }
}
