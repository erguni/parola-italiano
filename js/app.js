import {
  loadState,
  saveState,
  getCardProgress,
  getCardMastery,
  formatIntervalLabel,
  recordReview,
  buildStudyQueue,
  getDeckStats,
  getStreakDays,
  getLastNDaysActivity,
  getTodayKey,
  exportBackupJson,
  importBackupJson,
  resetProgressOnly
} from './srs.js';
import { speakItalian, stopSpeaking, isSpeechSupported } from './speech.js';
import { SENTENCE_PATTERNS, SENTENCE_EXERCISES } from '../data/sentences.js';

let state = loadState();
let activeTab = 'study';
let selectedDeckId = 'all';
let studyMode = 'due'; // 'due' | 'cram' | 'browse'
let studyStyle = 'flip'; // 'flip' | 'type'
let queue = [];
let browseIndex = 0;
let completedInSession = 0;
let initialSessionTotal = 0;
let isFlipped = false;
let deferredInstallPrompt = null;
let toastTimer = null;

// Sentence Workshop state
let sentencePatternId = 'all';
let sentenceMode = 'build'; // 'build' | 'blank'
let sentenceList = [];
let sentenceIndex = 0;
let bankTokens = []; // [{ id, text, used }]
let placedTokenIds = []; // [bankToken.id]
let blankAnswered = false;

const $ = (id) => document.getElementById(id);

// --- Initialization ---
function init() {
  applyTheme();
  registerServiceWorker();
  setupInstallPrompt();
  setupOfflineIndicator();
  bindEvents();
  populateDeckSelects();
  populateSentencePatterns();
  renderHeaderStats();
  startSession('all', 'due');
  loadSentenceList('all');
  renderDecks();
  renderCardsList();
  renderStatsView();

  // Manifest shortcut support
  if (window.location.hash === '#add') {
    openCardModal(null);
  }
}

// --- Theme ---
function resolveTheme() {
  if (state.settings.theme === 'dark') return 'dark';
  if (state.settings.theme === 'light') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme() {
  const effective = resolveTheme();
  document.documentElement.setAttribute('data-theme', effective);
  $('themeIcon').textContent = effective === 'dark' ? '☀️' : '🌙';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', effective === 'dark' ? '#161412' : '#C85A32');
  }
}

function toggleTheme() {
  const next = resolveTheme() === 'dark' ? 'light' : 'dark';
  state.settings.theme = next;
  saveState(state);
  applyTheme();
}

// --- PWA Service Worker & Install ---
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((err) => {
        console.warn('Service Worker kaydı başarısız:', err);
      });
    });
  }
}

function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    $('installBtn').classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    $('installBtn').classList.add('hidden');
    showToast('Parola cihazına yüklendi! 🎉');
  });
}

function setupOfflineIndicator() {
  const sync = () => {
    $('offlinePill').classList.toggle('hidden', navigator.onLine);
  };
  window.addEventListener('online', () => {
    sync();
    showToast('İnternet bağlantısı geri geldi.');
  });
  window.addEventListener('offline', () => {
    sync();
    showToast('Çevrimdışı moddasın — kartların çalışmaya devam ediyor.');
  });
  sync();
}

// --- Toast ---
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// --- Navigation ---
function switchTab(tab) {
  activeTab = tab;
  stopSpeaking();
  window.scrollTo({ top: 0, behavior: 'instant' });

  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $(`view-${tab}`).classList.add('active');

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });

  if (tab === 'sentences') renderSentenceExercise();
  if (tab === 'decks') renderDecks();
  if (tab === 'cards') renderCardsList();
  if (tab === 'stats') renderStatsView();
}

// --- Helpers ---
function getDeckById(deckId) {
  return state.decks.find((d) => d.id === deckId) || { title: 'Genel', icon: '🇮🇹', color: '#C85A32' };
}

function getCardById(cardId) {
  return state.cards.find((c) => c.id === cardId);
}

function populateDeckSelects() {
  const studySel = $('studyDeckSelect');
  const filterSel = $('cardDeckFilter');
  const modalSel = $('cardDeckInput');

  const allStats = getDeckStats(state, 'all');
  studySel.innerHTML = `<option value="all">Tüm Desteler (${allStats.ready} hazır)</option>`;
  filterSel.innerHTML = `<option value="all">Tüm Desteler</option>`;
  modalSel.innerHTML = '';

  for (const d of state.decks) {
    const st = getDeckStats(state, d.id);
    studySel.innerHTML += `<option value="${d.id}">${d.icon} ${escapeHtml(d.title)} (${st.ready})</option>`;
    filterSel.innerHTML += `<option value="${d.id}">${d.icon} ${escapeHtml(d.title)}</option>`;
    modalSel.innerHTML += `<option value="${d.id}">${d.icon} ${escapeHtml(d.title)}</option>`;
  }

  studySel.value = state.decks.some((d) => d.id === selectedDeckId) ? selectedDeckId : 'all';
}

function renderHeaderStats() {
  $('streakCount').textContent = String(getStreakDays(state));
}

function getCurrentCardId() {
  if (!queue.length) return null;
  if (studyMode === 'browse') {
    return queue[Math.min(Math.max(0, browseIndex), queue.length - 1)] || null;
  }
  return queue[0] || null;
}

function syncModePills() {
  const totalInDeck = state.cards.filter((c) => selectedDeckId === 'all' || c.deckId === selectedDeckId).length;
  $('browseModeBtn').textContent = `Tümünü Gez (${totalInDeck})`;

  document.querySelectorAll('[data-session-mode]').forEach((btn) => {
    const isBrowseBtn = btn.dataset.sessionMode === 'browse';
    const active = isBrowseBtn ? studyMode === 'browse' || studyMode === 'cram' : studyMode === 'due';
    btn.classList.toggle('active', active);
  });
  $('shuffleBrowseBtn').classList.toggle('hidden', studyMode !== 'browse');
}

// --- Study Engine ---
function startSession(deckId = selectedDeckId, mode = 'due', focusCardId = null) {
  selectedDeckId = deckId;
  studyMode = mode;
  stopSpeaking();

  if (studyMode === 'browse') {
    queue = state.cards
      .filter((c) => selectedDeckId === 'all' || c.deckId === selectedDeckId)
      .map((c) => c.id);
    browseIndex = focusCardId ? Math.max(0, queue.indexOf(focusCardId)) : 0;
  } else {
    queue = buildStudyQueue(state, selectedDeckId, studyMode);
    browseIndex = 0;
  }

  completedInSession = 0;
  initialSessionTotal = queue.length;
  isFlipped = false;

  $('studyDeckSelect').value = selectedDeckId;
  $('directionToggle').textContent = state.settings.direction === 'it-tr' ? 'IT → TR' : 'TR → IT';
  syncModePills();

  renderCurrentCard();
}

function renderCurrentCard() {
  stopSpeaking();
  isFlipped = false;
  $('flashcard').classList.remove('is-flipped');

  const isBrowse = studyMode === 'browse';
  $('flipActionBar').classList.toggle('hidden', isBrowse);
  $('ratingBar').classList.add('hidden');
  $('browseNavBar').classList.toggle('hidden', !isBrowse);

  const typeInput = $('typeAnswerInput');
  const typeFeedback = $('typeFeedback');
  typeInput.value = '';
  typeFeedback.className = 'type-feedback hidden';
  typeFeedback.textContent = '';

  if (isBrowse) {
    const total = queue.length;
    const currentNum = total ? browseIndex + 1 : 0;
    $('queueCounter').textContent = `${currentNum} / ${total}`;
    $('sessionProgressFill').style.width = total > 0 ? `${Math.round((currentNum / total) * 100)}%` : '0%';
    $('prevCardBtn').disabled = browseIndex <= 0;
    $('nextCardBtn').disabled = browseIndex >= total - 1;
  } else {
    const total = Math.max(initialSessionTotal, completedInSession + queue.length);
    const doneCount = Math.min(completedInSession, total);
    $('queueCounter').textContent = `${doneCount} / ${total}`;
    $('sessionProgressFill').style.width = total > 0 ? `${Math.round((doneCount / total) * 100)}%` : '0%';
  }

  if (!queue.length) {
    $('studyStage').classList.add('hidden');
    $('studyDoneState').classList.remove('hidden');
    const deckName = selectedDeckId === 'all' ? 'Tüm destelerde' : `${getDeckById(selectedDeckId).title} destesinde`;
    $('studyDoneText').textContent =
      studyMode === 'cram'
        ? `${deckName} serbest pratik turunu bitirdin! Yeni bir tur daha atabilirsin.`
        : `${deckName} bugünlük tekrar edilecek kartlar bitti. Harika gidiyorsun!`;
    return;
  }

  $('studyStage').classList.remove('hidden');
  $('studyDoneState').classList.add('hidden');

  const card = getCardById(getCurrentCardId());
  if (!card) {
    if (isBrowse) {
      queue.splice(browseIndex, 1);
      browseIndex = Math.max(0, Math.min(browseIndex, queue.length - 1));
    } else {
      queue.shift();
    }
    renderCurrentCard();
    return;
  }

  const deck = getDeckById(card.deckId);
  const isItToTr = state.settings.direction === 'it-tr';
  const showPron = state.settings.showPron && Boolean(card.pron);

  // Tags
  $('frontDeckTag').textContent = `${deck.icon} ${deck.title}`;
  $('backDeckTag').textContent = `${deck.icon} ${deck.title}`;
  $('frontPosTag').textContent = card.pos || 'kelime';
  $('backPosTag').textContent = card.pos || 'kelime';
  $('frontLevelTag').textContent = card.level || 'A1';
  $('backLevelTag').textContent = card.level || 'A1';

  // Front face
  $('frontLangLabel').textContent = isItToTr ? 'İTALYANCA' : 'TÜRKÇE';
  $('frontWord').textContent = isItToTr ? card.it : card.tr;
  $('frontPron').textContent = card.pron || '';
  $('frontPron').classList.toggle('hidden', !(isItToTr && showPron));
  $('frontAudioBar').classList.toggle('hidden', !isItToTr || !isSpeechSupported());

  // Typing form visibility
  const isTyping = studyStyle === 'type';
  $('typeForm').classList.toggle('hidden', !isTyping);
  $('tapHint').classList.toggle('hidden', isTyping);
  if (isTyping) {
    typeInput.placeholder = isItToTr ? 'Türkçe anlamını yaz...' : 'İtalyancasını yaz...';
    setTimeout(() => typeInput.focus(), 60);
  }

  // Back face
  $('backLangLabel').textContent = isItToTr ? 'TÜRKÇE' : 'İTALYANCA';
  $('backMeaning').textContent = isItToTr ? card.tr : card.it;
  $('backItalianRef').textContent = isItToTr ? card.it : card.tr;
  $('backPron').textContent = card.pron || '';
  $('backPron').classList.toggle('hidden', !showPron);

  // Example sentence
  const hasExample = Boolean(card.exIt);
  $('exampleBox').classList.toggle('hidden', !hasExample);
  if (hasExample) {
    $('exampleIt').textContent = card.exIt;
    $('exampleTr').textContent = card.exTr || '';
    $('exampleSpeakBtn').classList.toggle('hidden', !isSpeechSupported());
  }

  // Preview SM-2 intervals
  const prev = getCardProgress(state, card.id);
  $('int-1').textContent = formatIntervalLabel(prev, 1);
  $('int-2').textContent = formatIntervalLabel(prev, 2);
  $('int-3').textContent = formatIntervalLabel(prev, 3);
  $('int-4').textContent = formatIntervalLabel(prev, 4);

  if (state.settings.autoSpeak && isItToTr) {
    speakItalian(card.it);
  }
}

function flipCard(forceState) {
  if (!queue.length) return;
  const next = typeof forceState === 'boolean' ? forceState : !isFlipped;
  isFlipped = next;
  $('flashcard').classList.toggle('is-flipped', isFlipped);

  if (isFlipped) {
    if (studyMode !== 'browse') {
      $('flipActionBar').classList.add('hidden');
      $('ratingBar').classList.remove('hidden');
    }
    const card = getCardById(getCurrentCardId());
    if (card && state.settings.autoSpeak && state.settings.direction === 'tr-it') {
      speakItalian(card.it);
    }
  }
}

function stepBrowse(delta) {
  if (studyMode !== 'browse' || !queue.length) return;
  const nextIdx = browseIndex + delta;
  if (nextIdx < 0 || nextIdx >= queue.length) return;
  browseIndex = nextIdx;
  renderCurrentCard();
}

function shuffleBrowseQueue() {
  if (studyMode !== 'browse' || queue.length < 2) return;
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  browseIndex = 0;
  renderCurrentCard();
  showToast(`${queue.length} kart karıştırıldı!`);
}

function handleRate(rating) {
  if (!queue.length) return;
  const cardId = queue.shift();

  if (studyMode === 'due') {
    recordReview(state, cardId, rating);
  } else {
    // Serbest pratikte de aktiviteyi kaydet
    const today = getTodayKey();
    if (!state.history[today]) state.history[today] = { reviews: 0, again: 0, learned: 0 };
    state.history[today].reviews += 1;
    saveState(state);
  }

  if (rating === 1) {
    // Aynı oturumda kısa süre sonra tekrar sor
    const insertAt = Math.min(2, queue.length);
    queue.splice(insertAt, 0, cardId);
    showToast('Kısa süre sonra tekrar sorulacak.');
  } else {
    completedInSession += 1;
  }

  renderHeaderStats();
  populateDeckSelects();
  renderCurrentCard();
}

// Accent & punctuation forgiving comparison for typing mode
function normalizeText(str) {
  return (str || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCandidates(targetText) {
  // Parantez içi açıklamaları çıkar + "/" ile ayrılmış alternatifleri kabul et
  const withoutParens = targetText.replace(/\([^)]*\)/g, ' ');
  const parts = withoutParens
    .split('/')
    .map((p) => normalizeText(p))
    .filter(Boolean);

  // İtalyanca artikelleri (il, la, lo, l, i, gli, le, un, una) opsiyonel yap
  const expanded = new Set(parts);
  for (const p of parts) {
    expanded.add(p.replace(/^(il|la|lo|l|i|gli|le|un|una|uno)\s+/, ''));
  }
  return [...expanded].filter(Boolean);
}

function checkTypedAnswer(e) {
  e.preventDefault();
  if (!queue.length) return;
  const card = getCardById(getCurrentCardId());
  const userNorm = normalizeText($('typeAnswerInput').value);
  if (!userNorm) return;

  const isItToTr = state.settings.direction === 'it-tr';
  const expectedRaw = isItToTr ? card.tr : card.it;
  const candidates = extractCandidates(expectedRaw);

  const isExact = candidates.some((c) => c === userNorm || (userNorm.length >= 3 && c.includes(userNorm) && userNorm.length >= c.length * 0.72));
  const fb = $('typeFeedback');
  fb.classList.remove('hidden', 'ok', 'miss');

  if (isExact) {
    fb.classList.add('ok');
    fb.textContent = `✓ Doğru! (${expectedRaw})`;
    if (!isItToTr) speakItalian(card.it);
  } else {
    fb.classList.add('miss');
    fb.textContent = `✗ Doğrusu: ${expectedRaw}`;
  }

  setTimeout(() => flipCard(true), 520);
}

function speakCurrentWord(slow = false, btnEl = null) {
  if (!queue.length) return;
  const card = getCardById(getCurrentCardId());
  if (!card) return;
  speakItalian(card.it, {
    slow,
    onStart: () => btnEl?.classList.add('speaking'),
    onEnd: () => btnEl?.classList.remove('speaking')
  });
}

// --- Decks View ---
function renderDecks() {
  const grid = $('decksGrid');
  grid.innerHTML = '';

  for (const deck of state.decks) {
    const st = getDeckStats(state, deck.id);
    const pctMastered = st.total ? (st.mastered / st.total) * 100 : 0;
    const pctLearning = st.total ? (st.learning / st.total) * 100 : 0;

    const el = document.createElement('article');
    el.className = 'deck-card';
    el.innerHTML = `
      <div class="deck-top">
        <div class="deck-icon">${escapeHtml(deck.icon || '🇮🇹')}</div>
        <span class="tag tag-level">${escapeHtml(deck.level || 'A1')}</span>
      </div>
      <div>
        <h3>${escapeHtml(deck.title)}</h3>
        <div class="deck-sub">${escapeHtml(deck.subtitle || '')}</div>
      </div>
      <p class="deck-desc">${escapeHtml(deck.description || '')}</p>
      <div>
        <div class="deck-bar" title="Uzmanlaşılan: ${st.mastered}, Öğreniliyor: ${st.learning}">
          <div class="deck-bar-mastered" style="width:${pctMastered}%"></div>
          <div class="deck-bar-learning" style="width:${pctLearning}%"></div>
        </div>
        <div class="deck-counts" style="margin-top:6px;">
          <span>${st.total} kart · ${st.mastered} uzman</span>
          <strong>${st.ready} hazır</strong>
        </div>
      </div>
      <div class="deck-actions">
        <button class="primary-btn" data-study-deck="${deck.id}" data-mode="due" type="button">Çalış (${st.ready})</button>
        <button class="secondary-btn" data-study-deck="${deck.id}" data-mode="browse" type="button">Tümünü Gez</button>
      </div>
    `;
    grid.appendChild(el);
  }
}

// --- Dictionary / Cards View ---
function renderCardsList() {
  const q = normalizeText($('cardSearchInput').value);
  const deckFilter = $('cardDeckFilter').value;
  const masteryFilter = $('cardMasteryFilter').value;

  const filtered = state.cards.filter((c) => {
    if (deckFilter !== 'all' && c.deckId !== deckFilter) return false;
    const mastery = getCardMastery(state.progress[c.id]);
    if (masteryFilter !== 'all' && mastery !== masteryFilter) return false;
    if (q) {
      const hay = normalizeText(`${c.it} ${c.tr} ${c.pron || ''} ${c.exIt || ''}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  $('cardsSummaryText').textContent = `${filtered.length} / ${state.cards.length} kart gösteriliyor`;
  const list = $('cardsList');
  list.innerHTML = '';

  if (!filtered.length) {
    list.innerHTML = `<div class="empty-card"><p>Aramana uygun kart bulunamadı.</p></div>`;
    return;
  }

  const frag = document.createDocumentFragment();
  for (const card of filtered) {
    const mastery = getCardMastery(state.progress[card.id]);
    const deck = getDeckById(card.deckId);
    const masteryTitle = mastery === 'mastered' ? 'Uzmanlaşıldı' : mastery === 'learning' ? 'Öğreniliyor' : 'Yeni';

    const row = document.createElement('div');
    row.className = 'word-row';
    row.dataset.openCard = card.id;
    row.title = 'Kartı Çalış ekranında aç';
    row.innerHTML = `
      <span class="mastery-dot ${mastery}" title="${masteryTitle}"></span>
      <div class="word-main">
        <div class="word-title-line">
          <span class="word-it">${escapeHtml(card.it)}</span>
          ${card.pron ? `<span class="word-pron">${escapeHtml(card.pron)}</span>` : ''}
          <span class="tag tag-pos">${escapeHtml(deck.icon)} ${escapeHtml(card.level || 'A1')}</span>
        </div>
        <div class="word-tr">${escapeHtml(card.tr)}</div>
      </div>
      <div class="word-actions">
        ${isSpeechSupported() ? `<button class="mini-icon-btn" data-speak-text="${escapeAttr(card.it)}" title="Dinle" aria-label="Dinle">🔊</button>` : ''}
        <button class="mini-icon-btn" data-edit-card="${card.id}" title="Düzenle" aria-label="Düzenle">✎</button>
      </div>
    `;
    frag.appendChild(row);
  }
  list.appendChild(frag);
}

// --- Stats & Settings View ---
function renderStatsView() {
  const stats = getDeckStats(state, 'all');
  const todayReviews = state.history[getTodayKey()]?.reviews || 0;
  const goal = Number(state.settings.dailyGoal) || 20;
  const pct = Math.min(1, todayReviews / goal);
  const circumference = 263.89;

  $('goalRingFg').style.strokeDashoffset = String(circumference * (1 - pct));
  $('todayReviewsVal').textContent = String(todayReviews);
  $('todayGoalLabel').textContent = `/ ${goal}`;
  $('todayGoalNote').textContent =
    todayReviews >= goal
      ? 'Günlük hedefine ulaştın! Ottimo lavoro! 🎉'
      : `Hedefe ulaşmak için ${goal - todayReviews} tekrar kaldı.`;

  const streak = getStreakDays(state);
  $('statStreak').textContent = `${streak} gün`;
  $('statMastered').textContent = String(stats.mastered);
  $('statLearningSub').textContent = `${stats.learning} öğreniliyor`;
  $('statTotalCards').textContent = String(stats.total);
  $('statDueSub').textContent = `${stats.due} tekrar bekliyor`;

  // 14-day activity chart
  const activity = getLastNDaysActivity(state, 14);
  const maxCount = Math.max(5, ...activity.map((a) => a.count));
  const total14 = activity.reduce((acc, a) => acc + a.count, 0);
  $('last14Total').textContent = `${total14} tekrar`;

  const chart = $('activityChart');
  chart.innerHTML = '';
  for (const day of activity) {
    const heightPct = day.count ? Math.max(8, Math.round((day.count / maxCount) * 100)) : 0;
    const col = document.createElement('div');
    col.className = 'act-col';
    col.title = `${day.key}: ${day.count} tekrar`;
    col.innerHTML = `
      <div class="act-bar-wrap">
        <div class="act-bar" style="height:${heightPct}%"></div>
      </div>
      <span class="act-label">${day.dayNum}</span>
    `;
    chart.appendChild(col);
  }

  // Sync settings controls
  $('settingDailyGoal').value = String(goal);
  $('settingAutoSpeak').checked = Boolean(state.settings.autoSpeak);
  $('settingShowPron').checked = Boolean(state.settings.showPron);
}

// --- Modals (Card & Deck CRUD) ---
function openCardModal(cardId = null) {
  populateDeckSelects();
  const isEdit = Boolean(cardId);
  const card = isEdit ? getCardById(cardId) : null;

  $('cardModalTitle').textContent = isEdit ? 'Kartı Düzenle' : 'Yeni İtalyanca Kart';
  $('editCardId').value = card ? card.id : '';
  $('cardDeckInput').value = card ? card.deckId : selectedDeckId !== 'all' ? selectedDeckId : state.decks[0]?.id || 'saluti';
  $('cardLevelInput').value = card?.level || 'A1';
  $('cardItInput').value = card?.it || '';
  $('cardTrInput').value = card?.tr || '';
  $('cardPronInput').value = card?.pron || '';
  $('cardPosInput').value = card?.pos || '';
  $('cardExItInput').value = card?.exIt || '';
  $('cardExTrInput').value = card?.exTr || '';
  $('deleteCardModalBtn').classList.toggle('hidden', !isEdit);

  $('cardModal').showModal();
  setTimeout(() => $('cardItInput').focus(), 40);
}

function saveCardFromModal(e) {
  e.preventDefault();
  const id = $('editCardId').value.trim();
  const payload = {
    deckId: $('cardDeckInput').value,
    level: $('cardLevelInput').value,
    it: $('cardItInput').value.trim(),
    tr: $('cardTrInput').value.trim(),
    pron: $('cardPronInput').value.trim(),
    pos: $('cardPosInput').value.trim() || 'kelime',
    exIt: $('cardExItInput').value.trim(),
    exTr: $('cardExTrInput').value.trim()
  };

  if (!payload.it || !payload.tr) return;

  if (id) {
    const idx = state.cards.findIndex((c) => c.id === id);
    if (idx !== -1) {
      state.cards[idx] = { ...state.cards[idx], ...payload };
    }
    showToast('Kart güncellendi.');
  } else {
    const newCard = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...payload
    };
    state.cards.unshift(newCard);
    if (selectedDeckId === 'all' || selectedDeckId === newCard.deckId) {
      queue.unshift(newCard.id);
      initialSessionTotal += 1;
    }
    showToast('Yeni kart eklendi!');
  }

  saveState(state);
  $('cardModal').close();
  populateDeckSelects();
  renderCurrentCard();
  renderDecks();
  renderCardsList();
  renderStatsView();
}

function deleteCardFromModal() {
  const id = $('editCardId').value;
  if (!id) return;
  if (!confirm('Bu kartı silmek istediğine emin misin?')) return;

  state.cards = state.cards.filter((c) => c.id !== id);
  if (!id.startsWith('usr-')) {
    if (!Array.isArray(state.deletedBuiltInIds)) state.deletedBuiltInIds = [];
    if (!state.deletedBuiltInIds.includes(id)) state.deletedBuiltInIds.push(id);
  }
  delete state.progress[id];
  queue = queue.filter((qId) => qId !== id);
  saveState(state);

  $('cardModal').close();
  showToast('Kart silindi.');
  populateDeckSelects();
  renderCurrentCard();
  renderDecks();
  renderCardsList();
  renderStatsView();
}

function openDeckModal() {
  $('deckForm').reset();
  $('deckIconInput').value = '🇮🇹';
  $('deckModal').showModal();
  setTimeout(() => $('deckTitleInput').focus(), 40);
}

function saveDeckFromModal(e) {
  e.preventDefault();
  const title = $('deckTitleInput').value.trim();
  if (!title) return;

  const newDeck = {
    id: `deck-${Date.now().toString(36)}`,
    title,
    subtitle: $('deckSubInput').value.trim() || 'Personalizzato',
    icon: $('deckIconInput').value.trim() || '🇮🇹',
    color: '#C85A32',
    level: $('deckLevelInput').value,
    description: $('deckDescInput').value.trim() || 'Kendi oluşturduğun özel deste.'
  };

  state.decks.push(newDeck);
  saveState(state);
  $('deckModal').close();
  populateDeckSelects();
  renderDecks();
  showToast(`"${title}" destesi oluşturuldu!`);
}

// --- Event Bindings ---
function bindEvents() {
  // Tabs
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Theme & Install
  $('themeToggle').addEventListener('click', toggleTheme);
  $('installBtn').addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    $('installBtn').classList.add('hidden');
  });

  // Study Controls
  $('studyDeckSelect').addEventListener('change', (e) => {
    startSession(e.target.value, studyMode);
  });

  document.querySelectorAll('[data-session-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startSession(selectedDeckId, btn.dataset.sessionMode);
    });
  });

  $('shuffleBrowseBtn').addEventListener('click', shuffleBrowseQueue);
  $('prevCardBtn').addEventListener('click', () => stepBrowse(-1));
  $('nextCardBtn').addEventListener('click', () => stepBrowse(1));
  $('browseFlipBtn').addEventListener('click', () => flipCard());

  $('directionToggle').addEventListener('click', () => {
    state.settings.direction = state.settings.direction === 'it-tr' ? 'tr-it' : 'it-tr';
    saveState(state);
    $('directionToggle').textContent = state.settings.direction === 'it-tr' ? 'IT → TR' : 'TR → IT';
    renderCurrentCard();
  });

  document.querySelectorAll('[data-study-style]').forEach((btn) => {
    btn.addEventListener('click', () => {
      studyStyle = btn.dataset.studyStyle;
      document.querySelectorAll('[data-study-style]').forEach((b) => b.classList.toggle('active', b === btn));
      renderCurrentCard();
    });
  });

  // Card flip interaction (ignore clicks on buttons/inputs inside card)
  $('flashcard').addEventListener('click', (e) => {
    if (e.target.closest('button, input, form, a')) return;
    flipCard();
  });

  $('revealAnswerBtn').addEventListener('click', () => flipCard(true));

  // Audio buttons
  $('frontSpeakBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    speakCurrentWord(false, e.currentTarget);
  });
  $('frontSlowSpeakBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    speakCurrentWord(true, e.currentTarget);
  });
  $('backSpeakBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    speakCurrentWord(false, e.currentTarget);
  });
  $('backSlowSpeakBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    speakCurrentWord(true, e.currentTarget);
  });
  $('exampleSpeakBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    const card = getCardById(getCurrentCardId());
    if (card?.exIt) speakItalian(card.exIt);
  });

  // Edit current card from study stage
  const editCurr = (e) => {
    e.stopPropagation();
    const currId = getCurrentCardId();
    if (currId) openCardModal(currId);
  };
  $('editCurrentCardBtn').addEventListener('click', editCurr);
  $('editCurrentCardBtnBack').addEventListener('click', editCurr);

  // Typing form
  $('typeForm').addEventListener('submit', checkTypedAnswer);

  // Rating buttons
  $('ratingBar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rating]');
    if (!btn) return;
    handleRate(Number(btn.dataset.rating));
  });

  // Study done buttons
  $('startCramBtn').addEventListener('click', () => startSession(selectedDeckId, 'cram'));
  $('goToDecksBtn').addEventListener('click', () => switchTab('decks'));

  // Decks grid actions
  $('decksGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-study-deck]');
    if (!btn) return;
    switchTab('study');
    startSession(btn.dataset.studyDeck, btn.dataset.mode);
  });

  // Dictionary filters & actions
  $('cardSearchInput').addEventListener('input', renderCardsList);
  $('cardDeckFilter').addEventListener('change', renderCardsList);
  $('cardMasteryFilter').addEventListener('change', renderCardsList);

  $('cardsList').addEventListener('click', (e) => {
    const speakBtn = e.target.closest('[data-speak-text]');
    if (speakBtn) {
      speakItalian(speakBtn.dataset.speakText);
      return;
    }
    const editBtn = e.target.closest('[data-edit-card]');
    if (editBtn) {
      openCardModal(editBtn.dataset.editCard);
      return;
    }
    const row = e.target.closest('[data-open-card]');
    if (row) {
      switchTab('study');
      startSession('all', 'browse', row.dataset.openCard);
    }
  });

  // Modals
  $('openNewCardBtn').addEventListener('click', () => openCardModal(null));
  $('openNewDeckBtn').addEventListener('click', openDeckModal);
  $('cardForm').addEventListener('submit', saveCardFromModal);
  $('deleteCardModalBtn').addEventListener('click', deleteCardFromModal);
  $('deckForm').addEventListener('submit', saveDeckFromModal);

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => $(btn.dataset.closeModal).close());
  });

  // Settings
  $('settingDailyGoal').addEventListener('change', (e) => {
    state.settings.dailyGoal = Number(e.target.value);
    saveState(state);
    renderStatsView();
  });
  $('settingAutoSpeak').addEventListener('change', (e) => {
    state.settings.autoSpeak = e.target.checked;
    saveState(state);
  });
  $('settingShowPron').addEventListener('change', (e) => {
    state.settings.showPron = e.target.checked;
    saveState(state);
    renderCurrentCard();
  });

  // Backup Export / Import / Reset
  $('exportJsonBtn').addEventListener('click', () => {
    const blob = new Blob([exportBackupJson(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `parola-yedek-${getTodayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Yedek dosyası indirildi.');
  });

  $('importJsonInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      state = importBackupJson(text);
      populateDeckSelects();
      renderHeaderStats();
      startSession('all', 'due');
      renderDecks();
      renderCardsList();
      renderStatsView();
      showToast('Yedek başarıyla yüklendi!');
    } catch (err) {
      showToast('Yedek dosyası okunamadı: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });

  $('resetProgressBtn').addEventListener('click', () => {
    if (!confirm('Tüm tekrar geçmişin ve serin sıfırlanacak (kartların silinmez). Devam edilsin mi?')) return;
    state = resetProgressOnly(state);
    populateDeckSelects();
    renderHeaderStats();
    startSession(selectedDeckId, 'due');
    renderDecks();
    renderCardsList();
    renderStatsView();
    showToast('Öğrenme ilerlemesi sıfırlandı.');
  });

  // Sentence Workshop controls
  $('sentencePatternSelect').addEventListener('change', (e) => {
    loadSentenceList(e.target.value);
  });

  document.querySelectorAll('[data-sentence-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sentenceMode = btn.dataset.sentenceMode;
      document.querySelectorAll('[data-sentence-mode]').forEach((b) => b.classList.toggle('active', b === btn));
      renderSentenceExercise();
    });
  });

  $('sentenceWordBank').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-bank-id]');
    if (!chip) return;
    const id = Number(chip.dataset.bankId);
    const tok = bankTokens.find((t) => t.id === id);
    if (!tok || tok.used) return;
    tok.used = true;
    placedTokenIds.push(id);
    renderBuildChips();
  });

  $('sentenceAnswerZone').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-placed-idx]');
    if (!chip) return;
    const idx = Number(chip.dataset.placedIdx);
    const [removedId] = placedTokenIds.splice(idx, 1);
    const tok = bankTokens.find((t) => t.id === removedId);
    if (tok) tok.used = false;
    renderBuildChips();
  });

  $('sentenceClearBtn').addEventListener('click', () => {
    placedTokenIds = [];
    bankTokens.forEach((t) => (t.used = false));
    $('sentenceFeedback').classList.add('hidden');
    renderBuildChips();
  });

  $('sentenceHintBtn').addEventListener('click', giveSentenceHint);
  $('sentenceCheckBtn').addEventListener('click', checkBuiltSentence);

  $('sentenceBlankOptions').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-blank-opt]');
    if (!btn || blankAnswered) return;
    handleBlankChoice(btn.dataset.blankOpt, btn);
  });

  $('sentenceSpeakBtn').addEventListener('click', () => {
    const ex = sentenceList[sentenceIndex];
    if (ex) speakItalian(ex.it);
  });
  $('sentenceSlowSpeakBtn').addEventListener('click', () => {
    const ex = sentenceList[sentenceIndex];
    if (ex) speakItalian(ex.it, { slow: true });
  });

  $('sentencePrevBtn').addEventListener('click', () => stepSentence(-1));
  $('sentenceNextBtn').addEventListener('click', () => stepSentence(1));
  $('sentenceShuffleBtn').addEventListener('click', () => {
    shuffleInPlace(sentenceList);
    sentenceIndex = 0;
    renderSentenceExercise();
    showToast(`${sentenceList.length} cümle alıştırması karıştırıldı!`);
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (activeTab !== 'study') return;
    if (document.querySelector('dialog[open]')) return;
    if (e.target.matches('input, textarea, select')) return;
    if (!queue.length) return;

    if (e.code === 'Space') {
      e.preventDefault();
      flipCard();
    } else if (studyMode === 'browse' && e.code === 'ArrowRight') {
      e.preventDefault();
      stepBrowse(1);
    } else if (studyMode === 'browse' && e.code === 'ArrowLeft') {
      e.preventDefault();
      stepBrowse(-1);
    } else if (studyMode !== 'browse' && isFlipped && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      e.preventDefault();
      handleRate(Number(e.code.replace('Digit', '')));
    } else if (e.key.toLowerCase() === 's') {
      e.preventDefault();
      speakCurrentWord(false);
    } else if (e.key.toLowerCase() === 'l') {
      e.preventDefault();
      speakCurrentWord(true);
    }
  });
}

// --- Sentence Workshop (Cümle Atölyesi) ---
function populateSentencePatterns() {
  const sel = $('sentencePatternSelect');
  sel.innerHTML = `<option value="all">Tüm Cümle Kalıpları (${SENTENCE_EXERCISES.length})</option>`;
  for (const p of SENTENCE_PATTERNS) {
    const count = SENTENCE_EXERCISES.filter((ex) => ex.patternId === p.id).length;
    sel.innerHTML += `<option value="${p.id}">${escapeHtml(p.title)} — ${escapeHtml(p.itTitle)} (${count})</option>`;
  }
}

function getPatternById(id) {
  return SENTENCE_PATTERNS.find((p) => p.id === id) || SENTENCE_PATTERNS[0];
}

function loadSentenceList(patternId = 'all') {
  sentencePatternId = patternId;
  sentenceList = SENTENCE_EXERCISES.filter((ex) => patternId === 'all' || ex.patternId === patternId);
  sentenceIndex = 0;
  $('sentencePatternSelect').value = patternId;
  renderSentenceExercise();
}

function renderSentenceExercise() {
  if (!sentenceList.length) return;
  stopSpeaking();

  const ex = sentenceList[sentenceIndex];
  const pat = getPatternById(ex.patternId);

  const doneTotal = Object.keys(state.sentenceDone || {}).length;
  $('sentenceDoneCount').textContent = `✓ ${doneTotal} / ${SENTENCE_EXERCISES.length} tamamlandı`;
  $('sentenceCounter').textContent = `${sentenceIndex + 1} / ${sentenceList.length}`;
  $('sentenceProgressFill').style.width = `${Math.round(((sentenceIndex + 1) / sentenceList.length) * 100)}%`;

  $('sentencePatternTag').textContent = `${pat.title} · ${pat.itTitle}`;
  $('sentenceFormulaCode').textContent = pat.formula;
  $('sentencePatternTip').textContent = pat.tip;
  $('sentenceTrPrompt').textContent = ex.tr;

  $('sentencePrevBtn').disabled = sentenceIndex <= 0;
  $('sentenceNextBtn').disabled = sentenceIndex >= sentenceList.length - 1;

  $('sentenceFeedback').className = 'sentence-feedback hidden';
  $('sentenceBuildArea').classList.toggle('hidden', sentenceMode !== 'build');
  $('sentenceBlankArea').classList.toggle('hidden', sentenceMode !== 'blank');

  if (sentenceMode === 'build') {
    bankTokens = ex.tokens.map((text, idx) => ({ id: idx, text, used: false }));
    shuffleInPlace(bankTokens);
    // Karıştırma sonrası orijinal sırayla birebir aynıysa yer değiştir
    if (bankTokens.length > 2 && bankTokens.every((t, i) => t.text === ex.tokens[i])) {
      [bankTokens[0], bankTokens[bankTokens.length - 1]] = [bankTokens[bankTokens.length - 1], bankTokens[0]];
    }
    placedTokenIds = [];
    renderBuildChips();
  } else {
    blankAnswered = false;
    $('sentenceBlankText').innerHTML = escapeHtml(ex.blankText).replace(
      '___',
      '<span class="blank-slot" id="blankSlot">___</span>'
    );
    const opts = [...ex.blankOptions];
    shuffleInPlace(opts);
    const wrap = $('sentenceBlankOptions');
    wrap.innerHTML = '';
    for (const opt of opts) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'blank-opt';
      btn.dataset.blankOpt = opt;
      btn.textContent = opt;
      wrap.appendChild(btn);
    }
  }
}

function renderBuildChips() {
  const zone = $('sentenceAnswerZone');
  zone.classList.toggle('empty', placedTokenIds.length === 0);
  zone.innerHTML = '';

  placedTokenIds.forEach((id, idx) => {
    const tok = bankTokens.find((t) => t.id === id);
    if (!tok) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'word-chip placed';
    btn.dataset.placedIdx = String(idx);
    btn.textContent = tok.text;
    zone.appendChild(btn);
  });

  const bank = $('sentenceWordBank');
  bank.innerHTML = '';
  for (const tok of bankTokens) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `word-chip${tok.used ? ' used' : ''}`;
    btn.dataset.bankId = String(tok.id);
    btn.textContent = tok.text;
    bank.appendChild(btn);
  }
}

function giveSentenceHint() {
  const ex = sentenceList[sentenceIndex];
  if (!ex) return;
  // Yanlış yerleştirilmiş kuyruk varsa temizle, sonraki doğru kelimeyi ekle
  let correctPrefix = 0;
  for (let i = 0; i < placedTokenIds.length; i++) {
    const tok = bankTokens.find((t) => t.id === placedTokenIds[i]);
    if (tok && tok.text === ex.tokens[i]) {
      correctPrefix += 1;
    } else {
      break;
    }
  }

  // Yanlış kısımları geri bırak
  while (placedTokenIds.length > correctPrefix) {
    const removed = placedTokenIds.pop();
    const tok = bankTokens.find((t) => t.id === removed);
    if (tok) tok.used = false;
  }

  if (correctPrefix < ex.tokens.length) {
    const neededText = ex.tokens[correctPrefix];
    const nextTok = bankTokens.find((t) => !t.used && t.text === neededText);
    if (nextTok) {
      nextTok.used = true;
      placedTokenIds.push(nextTok.id);
      renderBuildChips();
    }
  }
}

function checkBuiltSentence() {
  const ex = sentenceList[sentenceIndex];
  if (!ex) return;
  if (!placedTokenIds.length) {
    showToast('Önce aşağıdaki kelimelerden cümleyi kur.');
    return;
  }

  const built = placedTokenIds
    .map((id) => bankTokens.find((t) => t.id === id)?.text || '')
    .join(' ');
  const isOk = normalizeText(built) === normalizeText(ex.it);

  showSentenceFeedback(isOk, ex);
}

function handleBlankChoice(choice, btnEl) {
  const ex = sentenceList[sentenceIndex];
  if (!ex) return;
  blankAnswered = true;

  const isOk = choice === ex.blankAnswer;
  const slot = $('blankSlot');
  if (slot) slot.textContent = ex.blankAnswer;

  document.querySelectorAll('#sentenceBlankOptions .blank-opt').forEach((b) => {
    if (b.dataset.blankOpt === ex.blankAnswer) {
      b.classList.add('correct');
    } else if (b === btnEl && !isOk) {
      b.classList.add('wrong');
    }
  });

  showSentenceFeedback(isOk, ex);
}

function showSentenceFeedback(isOk, ex) {
  const box = $('sentenceFeedback');
  box.classList.remove('hidden', 'ok', 'miss');
  box.classList.add(isOk ? 'ok' : 'miss');
  $('sentenceFeedbackTitle').textContent = isOk ? '✓ Bravissimo! Doğru cümle.' : '✗ Neredeyse! Doğru cümle şöyle:';
  $('sentenceFeedbackIt').textContent = ex.it;
  $('sentenceFeedbackNote').textContent = ex.note;
  $('sentenceSpeakBtn').classList.toggle('hidden', !isSpeechSupported());
  $('sentenceSlowSpeakBtn').classList.toggle('hidden', !isSpeechSupported());

  if (isOk) {
    if (!state.sentenceDone) state.sentenceDone = {};
    state.sentenceDone[ex.id] = true;
    const today = getTodayKey();
    if (!state.history[today]) state.history[today] = { reviews: 0, again: 0, learned: 0 };
    state.history[today].reviews += 1;
    saveState(state);
    renderHeaderStats();
    $('sentenceDoneCount').textContent = `✓ ${Object.keys(state.sentenceDone).length} / ${SENTENCE_EXERCISES.length} tamamlandı`;
    if (state.settings.autoSpeak) speakItalian(ex.it);
  }
}

function stepSentence(delta) {
  const next = sentenceIndex + delta;
  if (next < 0 || next >= sentenceList.length) return;
  sentenceIndex = next;
  renderSentenceExercise();
}

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

init();
