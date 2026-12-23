import { DEFAULT_DECKS, DEFAULT_CARDS } from '../data/decks.js';

const STORAGE_KEY = 'parola_it_pwa_v1';
const DAY_MS = 24 * 60 * 60 * 1000;

export function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createInitialState() {
  return {
    version: 2,
    decks: structuredClone(DEFAULT_DECKS),
    cards: structuredClone(DEFAULT_CARDS),
    deletedBuiltInIds: [],
    sentenceDone: {}, // exerciseId -> true
    progress: {}, // cardId -> { repetitions, intervalDays, easeFactor, dueAt, lapses, lastReviewedAt }
    history: {},  // 'YYYY-MM-DD' -> { reviews: number, again: number, learned: number }
    settings: {
      dailyGoal: 20,
      direction: 'it-tr', // 'it-tr' | 'tr-it'
      autoSpeak: false,
      showPron: true,
      theme: 'system' // 'light' | 'dark' | 'system'
    }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    const state = {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      progress: parsed.progress || {},
      history: parsed.history || {},
      sentenceDone: parsed.sentenceDone || {},
      deletedBuiltInIds: Array.isArray(parsed.deletedBuiltInIds) ? parsed.deletedBuiltInIds : [],
      decks: Array.isArray(parsed.decks) && parsed.decks.length ? parsed.decks : base.decks,
      cards: Array.isArray(parsed.cards) ? parsed.cards : base.cards
    };

    // Yeni eklenen yerleşik desteleri ve kartları mevcut kullanıcı verisini bozmadan birleştir
    let mutated = false;
    const existingDeckIds = new Set(state.decks.map((d) => d.id));
    for (const d of DEFAULT_DECKS) {
      if (!existingDeckIds.has(d.id)) {
        state.decks.push(structuredClone(d));
        existingDeckIds.add(d.id);
        mutated = true;
      }
    }

    const existingCardIds = new Set(state.cards.map((c) => c.id));
    const deletedSet = new Set(state.deletedBuiltInIds);
    for (const c of DEFAULT_CARDS) {
      if (!existingCardIds.has(c.id) && !deletedSet.has(c.id)) {
        state.cards.push(structuredClone(c));
        existingCardIds.add(c.id);
        mutated = true;
      }
    }

    if (mutated || state.version !== base.version) {
      state.version = base.version;
      saveState(state);
    }

    return state;
  } catch (err) {
    console.warn('State yüklenemedi, varsayılan başlatılıyor:', err);
    return createInitialState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('State kaydedilemedi:', err);
  }
}

export function getCardProgress(state, cardId) {
  return (
    state.progress[cardId] || {
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      dueAt: 0,
      lapses: 0,
      lastReviewedAt: 0
    }
  );
}

/**
 * Kartın öğrenme aşaması: 'new' | 'learning' | 'mastered'
 */
export function getCardMastery(progress) {
  if (!progress || !progress.lastReviewedAt) return 'new';
  if (progress.repetitions >= 3 && progress.intervalDays >= 10) return 'mastered';
  return 'learning';
}

/**
 * SM-2 Aralıklı Tekrar Hesaplayıcısı
 * rating: 1 = Tekrar (Again), 2 = Zor (Hard), 3 = İyi (Good), 4 = Kolay (Easy)
 */
export function computeNextReview(prev, rating, now = Date.now()) {
  const p = {
    repetitions: prev?.repetitions || 0,
    intervalDays: prev?.intervalDays || 0,
    easeFactor: prev?.easeFactor || 2.5,
    lapses: prev?.lapses || 0
  };

  let nextReps = p.repetitions;
  let nextIntervalDays = p.intervalDays;
  let nextEase = p.easeFactor;
  let nextLapses = p.lapses;
  let nextDueAt = now;

  if (rating === 1) {
    // Tekrar — aynı oturumda ~2 dk sonra tekrar göster
    nextReps = 0;
    nextIntervalDays = 0;
    nextEase = Math.max(1.3, p.easeFactor - 0.2);
    nextLapses = p.lapses + 1;
    nextDueAt = now + 2 * 60 * 1000;
  } else if (rating === 2) {
    // Zor
    nextEase = Math.max(1.3, p.easeFactor - 0.15);
    if (p.repetitions === 0) {
      nextReps = 1;
      nextIntervalDays = 0.5; // 12 saat
      nextDueAt = now + 12 * 60 * 60 * 1000;
    } else {
      nextReps = p.repetitions + 1;
      nextIntervalDays = Math.max(1, Math.round(p.intervalDays * 1.2));
      nextDueAt = now + nextIntervalDays * DAY_MS;
    }
  } else if (rating === 3) {
    // İyi
    if (p.repetitions === 0) {
      nextIntervalDays = 1;
    } else if (p.repetitions === 1) {
      nextIntervalDays = 4;
    } else {
      nextIntervalDays = Math.max(1, Math.round(p.intervalDays * p.easeFactor));
    }
    nextReps = p.repetitions + 1;
    nextDueAt = now + nextIntervalDays * DAY_MS;
  } else if (rating === 4) {
    // Kolay
    nextEase = Math.min(3.0, p.easeFactor + 0.15);
    if (p.repetitions === 0) {
      nextIntervalDays = 4;
    } else if (p.repetitions === 1) {
      nextIntervalDays = 8;
    } else {
      nextIntervalDays = Math.max(2, Math.round(p.intervalDays * nextEase * 1.3));
    }
    nextReps = p.repetitions + 1;
    nextDueAt = now + nextIntervalDays * DAY_MS;
  }

  return {
    repetitions: nextReps,
    intervalDays: nextIntervalDays,
    easeFactor: Number(nextEase.toFixed(2)),
    dueAt: nextDueAt,
    lapses: nextLapses,
    lastReviewedAt: now
  };
}

export function formatIntervalLabel(prev, rating) {
  const now = Date.now();
  const next = computeNextReview(prev, rating, now);
  const diffMin = Math.round((next.dueAt - now) / (60 * 1000));
  if (diffMin < 60) return `${Math.max(1, diffMin)} dk`;
  const diffHours = Math.round(diffMin / 60);
  if (diffHours < 24) return `${diffHours} sa`;
  const days = Math.round(diffHours / 24);
  if (days < 30) return `${days} gün`;
  const months = Math.round(days / 30);
  return `${months} ay`;
}

export function recordReview(state, cardId, rating) {
  const now = Date.now();
  const prev = getCardProgress(state, cardId);
  const wasNew = !prev.lastReviewedAt;
  const next = computeNextReview(prev, rating, now);
  state.progress[cardId] = next;

  const today = getTodayKey(new Date(now));
  if (!state.history[today]) {
    state.history[today] = { reviews: 0, again: 0, learned: 0 };
  }
  state.history[today].reviews += 1;
  if (rating === 1) state.history[today].again += 1;
  if (wasNew && rating >= 2) state.history[today].learned += 1;

  saveState(state);
  return next;
}

/**
 * Çalışma kuyruğu oluşturur:
 * mode = 'due' -> önce günü gelen tekrarlar, ardından yeni kartlar (maks 10 yeni)
 * mode = 'cram' -> seçili destedeki tüm kartlar (karışık pratik)
 */
export function buildStudyQueue(state, deckId = 'all', mode = 'due') {
  const now = Date.now();
  const filtered = state.cards.filter((c) => deckId === 'all' || c.deckId === deckId);

  if (mode === 'cram') {
    return shuffleArray(filtered.map((c) => c.id));
  }

  const due = [];
  const fresh = [];

  for (const card of filtered) {
    const prog = state.progress[card.id];
    if (!prog || !prog.lastReviewedAt) {
      fresh.push(card.id);
    } else if (prog.dueAt <= now) {
      due.push({ id: card.id, dueAt: prog.dueAt });
    }
  }

  due.sort((a, b) => a.dueAt - b.dueAt);
  const dueIds = due.map((d) => d.id);
  const newSlice = fresh.slice(0, 12);

  return [...dueIds, ...newSlice];
}

export function getDeckStats(state, deckId = 'all') {
  const now = Date.now();
  const cards = state.cards.filter((c) => deckId === 'all' || c.deckId === deckId);
  let dueCount = 0;
  let newCount = 0;
  let learningCount = 0;
  let masteredCount = 0;

  for (const c of cards) {
    const p = state.progress[c.id];
    const mastery = getCardMastery(p);
    if (mastery === 'new') {
      newCount += 1;
    } else if (mastery === 'mastered') {
      masteredCount += 1;
      if (p.dueAt <= now) dueCount += 1;
    } else {
      learningCount += 1;
      if (p.dueAt <= now) dueCount += 1;
    }
  }

  return {
    total: cards.length,
    due: dueCount,
    fresh: newCount,
    learning: learningCount,
    mastered: masteredCount,
    ready: dueCount + Math.min(newCount, 12)
  };
}

export function getStreakDays(state) {
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);

  const todayKey = getTodayKey(cursor);
  const todayCount = state.history[todayKey]?.reviews || 0;

  // Bugün henüz çalışmadıysa dünden itibaren aktif seri kontrol edilir
  if (todayCount === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = getTodayKey(cursor);
    if ((state.history[key]?.reviews || 0) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

export function getLastNDaysActivity(state, days = 14) {
  const result = [];
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  cursor.setDate(cursor.getDate() - (days - 1));

  for (let i = 0; i < days; i++) {
    const key = getTodayKey(cursor);
    const count = state.history[key]?.reviews || 0;
    result.push({
      key,
      label: cursor.toLocaleDateString('tr-TR', { weekday: 'short' }).slice(0, 2),
      dayNum: cursor.getDate(),
      count
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
}

export function exportBackupJson(state) {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Parola Italiano PWA',
      data: state
    },
    null,
    2
  );
}

export function importBackupJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const candidate = parsed.data || parsed;
  if (!Array.isArray(candidate.cards) || !Array.isArray(candidate.decks)) {
    throw new Error('Geçersiz yedek dosyası formatı.');
  }
  const base = createInitialState();
  const merged = {
    ...base,
    ...candidate,
    settings: { ...base.settings, ...(candidate.settings || {}) },
    progress: candidate.progress || {},
    history: candidate.history || {}
  };
  saveState(merged);
  return merged;
}

export function resetProgressOnly(state) {
  state.progress = {};
  state.history = {};
  saveState(state);
  return state;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
