(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});
  const Session = OpComb.Session;
  const Album = OpComb.Album;
  const Sound = OpComb.Sound;
  const Speech = OpComb.Speech;
  const SetupView = OpComb.SetupView;
  const GameView = OpComb.GameView;
  const ReasoningView = OpComb.ReasoningView;
  const AssemblyView = OpComb.AssemblyView;
  const ReportView = OpComb.ReportView;

  function installDialogClosedByFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    installDialogClosedByFallback();

    const viewSetup = document.getElementById('view-setup');
    const viewGame = document.getElementById('view-game');
    const viewReasoning = document.getElementById('view-reasoning');
    const viewAssembly = document.getElementById('view-assembly');
    const viewReport = document.getElementById('view-report');
    const btnGoSetup = document.getElementById('btn-go-setup');
    const btnTogglePdi = document.getElementById('btn-toggle-pdi');
    const btnOpenGuide = document.getElementById('btn-open-guide');
    const guideDialog = document.getElementById('guide-dialog');
    const guideSpeechBar = document.getElementById('guide-speech-bar');
    const btnSpeakGuide = document.getElementById('btn-speak-guide');
    const chkAutoSpeech = document.getElementById('chk-auto-speech');
    const btnToggleSound = document.getElementById('btn-toggle-sound');
    const soundIcon = document.getElementById('sound-icon');
    const soundLabel = document.getElementById('sound-label');

    const btnMobileCont = document.getElementById('btn-mobile-continuum');
    const drawer = document.getElementById('continuum-drawer');
    const colorModeBtns = document.querySelectorAll('.color-mode-btn[data-color-mode]');
    const COLOR_MODE_KEY = 'opcomb_v1_color_mode';
    const PDI_KEY = 'opcomb_v1_pdi';
    const VALID_COLOR_MODES = new Set(['light', 'dark', 'system']);

    const SVG_SOUND_ON =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
      '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>' +
      '<path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>' +
      '</svg>';

    const SVG_SOUND_OFF =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>' +
      '<line x1="22" y1="9" x2="16" y2="15"/>' +
      '<line x1="16" y1="9" x2="22" y2="15"/>' +
      '</svg>';

    let activeSession = null;

    function syncSoundButton() {
      const muted = Sound.isMuted();
      btnToggleSound.setAttribute('aria-pressed', muted ? 'true' : 'false');
      soundIcon.innerHTML = muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
      soundLabel.textContent = muted ? 'So silenciat' : 'So activat';
    }

    function applyColorMode(mode, persist) {
      const safeMode = VALID_COLOR_MODES.has(mode) ? mode : 'system';
      document.documentElement.dataset.colorMode = safeMode;
      colorModeBtns.forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.dataset.colorMode === safeMode ? 'true' : 'false');
      });
      if (persist) {
        try {
          if (global.localStorage) {
            global.localStorage.setItem(COLOR_MODE_KEY, safeMode);
          }
        } catch (_e) {
          // Ignora errors de quota o mode privat
        }
      }
    }

    function downloadBackupJson(sessionToExport) {
      const albumData = Album ? Album.loadAlbum() : null;
      const payload = Session.exportBackupPayload(sessionToExport || null, albumData);
      const filename = Session.buildBackupFilename(sessionToExport || null);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return filename;
    }

    function applyViewSwitch(viewName) {
      viewSetup.hidden = viewName !== 'setup';
      viewGame.hidden = viewName !== 'game';
      if (viewReasoning) viewReasoning.hidden = viewName !== 'reasoning';
      if (viewAssembly) viewAssembly.hidden = viewName !== 'assembly';
      viewReport.hidden = viewName !== 'report';
      btnGoSetup.hidden = viewName === 'setup';
      if (drawer && drawer.open) drawer.close();
      if (OpComb.Confetti) OpComb.Confetti.stop();
      if (Speech) Speech.stop();
      if (viewName === 'setup' && setupView && setupView.renderAlbum) {
        setupView.renderAlbum();
      }
    }

    function getHeadingForView(viewName) {
      if (viewName === 'game') return document.getElementById('game-challenge-title');
      if (viewName === 'reasoning') return document.getElementById('reasoning-title');
      if (viewName === 'assembly') return document.getElementById('assembly-heading');
      if (viewName === 'report') return document.getElementById('report-heading');
      return document.getElementById('setup-heading');
    }

    function navigateTo(viewName) {
      if (!document.startViewTransition || document.hidden) {
        applyViewSwitch(viewName);
        getHeadingForView(viewName)?.focus();
        return;
      }
      const transition = document.startViewTransition(() => {
        applyViewSwitch(viewName);
      });
      transition.ready.catch(() => {});
      transition.finished
        .catch(() => {})
        .finally(() => {
          getHeadingForView(viewName)?.focus();
        });
    }

    const reasoningView = ReasoningView.init({
      onGoReport: () => {
        reportView.render(activeSession);
        navigateTo('report');
      },
      onOpenMobileContinuum: () => {
        if (drawer && !drawer.open) drawer.showModal();
      }
    });

    const assemblyView = AssemblyView.init({
      onGoReport: () => {
        reportView.render(activeSession);
        navigateTo('report');
      }
    });

    const gameView = GameView.init({
      onGoAssembly: () => {
        if (!activeSession) return;
        activeSession.view = 'assembly';
        Session.saveSession(activeSession);
        assemblyView.render(activeSession);
        navigateTo('assembly');
      },
      onGoReport: () => {
        reportView.render(activeSession);
        navigateTo('report');
      }
    });

    const reportView = ReportView.init({
      onStartTargeted: (axis) => {
        if (!activeSession) return;
        Session.startTargetedTraining(activeSession, axis);
        gameView.render(activeSession);
        navigateTo('game');
      },
      onGoAssembly: () => {
        if (!activeSession) return;
        activeSession.view = 'assembly';
        Session.saveSession(activeSession);
        assemblyView.render(activeSession);
        navigateTo('assembly');
      },
      onNewSession: () => {
        Session.clearSavedSession();
        activeSession = null;
        setupView.refreshResumeBanner(null);
        setupView.renderAlbum();
        navigateTo('setup');
      },
      onExportSession: (sess) => {
        downloadBackupJson(sess || activeSession);
      }
    });

    function startSessionFromConfig(config) {
      if (config.mode === 'parentesis' || config.mode === 'error') {
        activeSession = Session.createReasoningSession(config);
        Session.saveSession(activeSession);
        reasoningView.render(activeSession);
        navigateTo('reasoning');
      } else {
        activeSession = Session.createSession(config);
        Session.saveSession(activeSession);
        gameView.render(activeSession);
        navigateTo('game');
      }
    }

    function openLoadedSession(sess) {
      activeSession = sess;
      if (activeSession.view === 'report') {
        reportView.render(activeSession);
        navigateTo('report');
      } else if (activeSession.view === 'assembly') {
        assemblyView.render(activeSession);
        navigateTo('assembly');
      } else if (activeSession.view === 'reasoning' || activeSession.mode === 'parentesis' || activeSession.mode === 'error') {
        reasoningView.render(activeSession);
        navigateTo('reasoning');
      } else {
        gameView.render(activeSession);
        navigateTo('game');
      }
    }

    const setupView = SetupView.init({
      onStart: startSessionFromConfig,
      onResume: () => {
        const saved = Session.loadSession();
        if (!saved) return;
        openLoadedSession(saved);
      },
      onDiscard: () => {
        Session.clearSavedSession();
      },
      onExportSavedSession: () => {
        const saved = Session.loadSession();
        if (saved) {
          downloadBackupJson(saved);
          setupView.showBackupStatus('ok', 'Còpia de la sessió guardada en format .json!');
        }
      },
      onExportAlbum: () => {
        downloadBackupJson(null);
      },
      onImportBackup: (result, showStatus) => {
        if (result.album && Album) {
          Album.mergeImportedAlbum(result.album);
          setupView.renderAlbum();
        }
        if (result.session) {
          Session.saveSession(result.session);
          setupView.refreshResumeBanner(result.session);
          showStatus('ok', 'Sessió carregada correctament! Obrint la partida...');
          openLoadedSession(result.session);
        } else {
          showStatus('ok', 'Àlbum importat i fusionat correctament!');
        }
      }
    });

    function applyPdiMode(enabled, persist) {
      const isPdi = Boolean(enabled);
      document.documentElement.dataset.pdi = isPdi ? 'true' : 'false';
      if (btnTogglePdi) {
        btnTogglePdi.setAttribute('aria-pressed', isPdi ? 'true' : 'false');
      }
      if (persist) {
        try {
          if (global.localStorage) {
            global.localStorage.setItem(PDI_KEY, isPdi ? '1' : '0');
          }
        } catch (_e) {
          // Ignora
        }
      }
      if (gameView && gameView.syncPdiState) {
        gameView.syncPdiState(isPdi);
      }
    }

    if (btnTogglePdi) {
      btnTogglePdi.addEventListener('click', () => {
        const nextPdi = document.documentElement.dataset.pdi !== 'true';
        applyPdiMode(nextPdi, true);
      });
    }

    btnGoSetup.addEventListener('click', () => {
      setupView.refreshResumeBanner(Session.loadSession());
      navigateTo('setup');
    });

    btnOpenGuide.addEventListener('click', () => {
      guideDialog.showModal();
    });

    if (guideDialog) {
      guideDialog.addEventListener('close', () => {
        if (Speech) Speech.stop();
      });
    }

    if (guideSpeechBar) {
      if (!Speech || !Speech.isSupported()) {
        guideSpeechBar.hidden = true;
      } else {
        if (chkAutoSpeech) {
          chkAutoSpeech.checked = Speech.isAutoReadEnabled();
          chkAutoSpeech.addEventListener('change', () => {
            Speech.setAutoReadEnabled(chkAutoSpeech.checked);
          });
        }
        if (btnSpeakGuide) {
          btnSpeakGuide.addEventListener('click', () => {
            const guideText =
              'Piràmide de la jerarquia d’operacions. Resol sempre de dalt a baix seguint aquest ordre. ' +
              'Primer, parèntesis: tot el que hi ha dins dels parèntesis es fa primer. ' +
              'Segon, potències i arrels quadrades: recorda que 4² = 4 × 4 = 16 i √25 = 5. ' +
              'Tercer, multiplicacions i divisions: tenen la mateixa força, fes-les d’esquerra a dreta. ' +
              'Quart, sumes i restes: es fan al final i sempre d’esquerra a dreta.';
            Speech.speak(guideText, btnSpeakGuide);
          });
        }
      }
    }

    btnToggleSound.addEventListener('click', () => {
      Sound.toggleMute();
      syncSoundButton();
    });

    btnMobileCont.addEventListener('click', () => {
      if (drawer && !drawer.open) {
        drawer.showModal();
      }
    });

    colorModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyColorMode(btn.dataset.colorMode, true);
      });
    });

    let initialColorMode = document.documentElement.dataset.colorMode;
    let initialPdi = document.documentElement.dataset.pdi === 'true';
    try {
      const storedMode = global.localStorage && global.localStorage.getItem(COLOR_MODE_KEY);
      if (VALID_COLOR_MODES.has(storedMode)) initialColorMode = storedMode;
      const storedPdi = global.localStorage && global.localStorage.getItem(PDI_KEY);
      if (storedPdi === '1' || storedPdi === '0') initialPdi = storedPdi === '1';
    } catch (_e) {
      // Ignora
    }

    applyColorMode(initialColorMode, false);
    applyPdiMode(initialPdi, false);
    syncSoundButton();
    setupView.refreshResumeBanner(Session.loadSession());

    const urlConfig = Session.parseUrlConfig(global.location && global.location.search);
    if (urlConfig) {
      if (urlConfig.pdi) applyPdiMode(true, false);
      setupView.applyConfig(urlConfig, true);
      if (urlConfig.auto) {
        startSessionFromConfig(urlConfig);
      }
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
