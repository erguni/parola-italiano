let cachedItalianVoice = null;

function pickItalianVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;

  const exact = voices.find((v) => v.lang.toLowerCase() === 'it-it' && /google|alice|luca|federica|elsa|isabella/i.test(v.name));
  if (exact) return exact;

  const itIt = voices.find((v) => v.lang.toLowerCase() === 'it-it');
  if (itIt) return itIt;

  return voices.find((v) => v.lang.toLowerCase().startsWith('it')) || null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const refresh = () => {
    cachedItalianVoice = pickItalianVoice();
  };
  refresh();
  window.speechSynthesis.onvoiceschanged = refresh;
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * İtalyanca metni seslendirir.
 * @param {string} text
 * @param {object} options { slow?: boolean, onStart?: () => void, onEnd?: () => void }
 */
export function speakItalian(text, { slow = false, onStart, onEnd } = {}) {
  if (!isSpeechSupported() || !text) {
    onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    // "Bello / Brutto" gibi çift ifadelerde doğal akış için slash yerine virgül koy
    const cleanText = text.replace(/\s*\/\s*/g, ', ');
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'it-IT';
    utter.rate = slow ? 0.7 : 0.96;
    utter.pitch = 1.0;

    const voice = cachedItalianVoice || pickItalianVoice();
    if (voice) {
      cachedItalianVoice = voice;
      utter.voice = voice;
    }

    utter.onstart = () => onStart?.();
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();

    window.speechSynthesis.speak(utter);
    return true;
  } catch (err) {
    console.warn('Seslendirme hatası:', err);
    onEnd?.();
    return false;
  }
}

export function stopSpeaking() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
