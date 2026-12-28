(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});

  const AUTO_SPEECH_KEY = 'opcomb_v1_speech_auto';
  let activeBtn = null;
  let cachedVoices = [];

  function isSupported() {
    return Boolean(
      global.speechSynthesis &&
      typeof global.speechSynthesis.speak === 'function' &&
      typeof global.SpeechSynthesisUtterance === 'function'
    );
  }

  function refreshVoices() {
    if (!isSupported() || typeof global.speechSynthesis.getVoices !== 'function') return [];
    try {
      cachedVoices = global.speechSynthesis.getVoices() || [];
    } catch (_err) {
      cachedVoices = [];
    }
    return cachedVoices;
  }

  if (isSupported()) {
    refreshVoices();
    try {
      if (typeof global.speechSynthesis.addEventListener === 'function') {
        global.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      } else {
        global.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    } catch (_err) {
      // Ignora entorns sense voiceschanged
    }
  }

  function pickCatalanVoice() {
    const voices = cachedVoices.length > 0 ? cachedVoices : refreshVoices();
    const catalanVoices = voices.filter((v) => v && typeof v.lang === 'string' && /^ca([-_]|$)/i.test(v.lang));
    if (catalanVoices.length === 0) return null;
    const localMatch = catalanVoices.find((v) => v.localService);
    return localMatch || catalanVoices[0];
  }

  function normalizeMathForSpeech(rawText) {
    let text = String(rawText || '');
    text = text.replace(/[📖✅💡🧩🧠🎯★✕↺🔄🔊⏹😊🤔📂💾✨🔒]/gu, ' ');
    text = text.replace(/√\s*(\d+)/g, ' arrel quadrada de $1 ');
    text = text.replace(/√/g, ' arrel quadrada ');
    text = text.replace(/([0-9a-zA-Z]+)\s*²/g, '$1 al quadrat');
    text = text.replace(/([0-9a-zA-Z]+)\s*³/g, '$1 al cub');
    text = text.replace(/10ⁿ/g, ' deu elevat a ene ');
    text = text.replace(/aⁿ/g, ' potències ');
    text = text.replace(/\(\s*\)/g, ' parèntesis ');
    text = text.replace(/×/g, ' per ');
    text = text.replace(/÷/g, ' dividit entre ');
    text = text.replace(/−/g, ' menys ');
    text = text.replace(/(\d)\s*-\s*(\d)/g, '$1 menys $2');
    text = text.replace(/\+/g, ' més ');
    text = text.replace(/=/g, ' igual a ');
    text = text.replace(/·/g, ', ');
    text = text.replace(/\s+/g, ' ').trim();
    return text;
  }

  function isAutoReadEnabled() {
    try {
      return Boolean(global.localStorage && global.localStorage.getItem(AUTO_SPEECH_KEY) === '1');
    } catch (_err) {
      return false;
    }
  }

  function setAutoReadEnabled(enabled) {
    const val = Boolean(enabled);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(AUTO_SPEECH_KEY, val ? '1' : '0');
      }
    } catch (_err) {
      // Ignora
    }
    return val;
  }

  function resetActiveBtn() {
    if (!activeBtn) return;
    try {
      activeBtn.classList.remove('is-speaking');
      activeBtn.setAttribute('aria-pressed', 'false');
      const labelEl = activeBtn.querySelector('.speech-btn-label');
      if (labelEl) {
        labelEl.textContent = activeBtn.dataset.defaultLabel || 'Escolta';
      }
    } catch (_err) {
      // Ignora en entorns sense DOM complet
    }
    activeBtn = null;
  }

  function stop() {
    if (isSupported()) {
      try {
        global.speechSynthesis.cancel();
      } catch (_err) {
        // Ignora
      }
    }
    resetActiveBtn();
  }

  function speak(text, triggerBtn) {
    if (!isSupported()) return false;

    const btn = triggerBtn || null;
    if (btn && activeBtn === btn && global.speechSynthesis.speaking) {
      stop();
      return false;
    }

    stop();

    const normalized = normalizeMathForSpeech(text);
    if (!normalized) return false;

    try {
      const utter = new global.SpeechSynthesisUtterance(normalized);
      const voice = pickCatalanVoice();
      utter.lang = voice ? voice.lang : 'ca-ES';
      if (voice) utter.voice = voice;
      utter.rate = 0.96;
      utter.pitch = 1;

      if (btn) {
        activeBtn = btn;
        btn.classList.add('is-speaking');
        btn.setAttribute('aria-pressed', 'true');
        const labelEl = btn.querySelector('.speech-btn-label');
        if (labelEl) {
          if (!btn.dataset.defaultLabel) {
            btn.dataset.defaultLabel = labelEl.textContent.trim() || 'Escolta';
          }
          labelEl.textContent = 'Atura';
        }
      }

      const handleFinish = () => {
        if (!btn || activeBtn === btn) {
          resetActiveBtn();
        }
      };

      utter.onend = handleFinish;
      utter.onerror = handleFinish;

      global.speechSynthesis.speak(utter);
      return true;
    } catch (_err) {
      resetActiveBtn();
      return false;
    }
  }

  function maybeAutoSpeak(kind, title, message, triggerBtn) {
    if (kind !== 'hint') return false;
    if (!isAutoReadEnabled() || !isSupported()) return false;
    if (OpComb.Sound && typeof OpComb.Sound.isMuted === 'function' && OpComb.Sound.isMuted()) {
      return false;
    }
    const fullText = (title ? `${title}. ` : '') + (message || '');
    return speak(fullText, triggerBtn);
  }

  function isActiveButton(btn) {
    return Boolean(btn) && activeBtn === btn;
  }

  OpComb.Speech = {
    AUTO_SPEECH_KEY,
    isSupported,
    normalizeMathForSpeech,
    isAutoReadEnabled,
    setAutoReadEnabled,
    speak,
    maybeAutoSpeak,
    stop,
    isActiveButton
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
