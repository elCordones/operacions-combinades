(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});
  const Themes = OpComb.Themes;
  const Session = OpComb.Session;
  const Album = OpComb.Album;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function init(callbacks) {
    const form = document.getElementById('setup-form');
    const customPanel = document.getElementById('custom-ops-panel');
    const exCountWrap = document.getElementById('ex-count-wrap');
    const themeContainer = document.getElementById('theme-options');
    const sharedBanner = document.getElementById('shared-config-banner');
    const resumeBanner = document.getElementById('resume-banner');
    const resumeSummary = document.getElementById('resume-summary');
    const btnResume = document.getElementById('btn-resume-session');
    const btnExportSetup = document.getElementById('btn-export-session-setup');
    const btnDiscard = document.getElementById('btn-discard-session');
    const btnCopyShare = document.getElementById('btn-copy-share-link');
    const shareStatus = document.getElementById('share-link-status');
    const albumGrid = document.getElementById('album-grid');
    const albumProgressPill = document.getElementById('album-progress-pill');
    const btnImportJson = document.getElementById('btn-import-json');
    const inputImportJson = document.getElementById('input-import-json');
    const btnExportAlbum = document.getElementById('btn-export-album-json');
    const btnResetAlbum = document.getElementById('btn-reset-album');
    const resetAlbumDialog = document.getElementById('reset-album-dialog');
    const backupStatusMsg = document.getElementById('backup-status-msg');

    // Renderitza les 5 temàtiques
    const themes = Themes.getAllThemes();
    themeContainer.innerHTML = themes
      .map(
        (t, idx) =>
          `<label class="theme-card">` +
            `<input type="radio" name="themeId" value="${t.id}"${idx === 0 ? ' checked' : ''}>` +
            '<div class="theme-card-head">' +
              `<span class="theme-card-icon">${t.iconSvg}</span>` +
              '<div>' +
                `<span class="theme-card-title">${t.name}</span>` +
                `<span class="theme-card-tagline">${t.tagline}</span>` +
              '</div>' +
            '</div>' +
            `<p class="theme-card-desc">${t.shortDesc}</p>` +
          '</label>'
      )
      .join('');

    function syncCustomVisibility() {
      const checkedCourse = form.querySelector('input[name="course"]:checked');
      const isCustom = checkedCourse && checkedCourse.value === 'custom';
      customPanel.hidden = !isCustom;
    }

    function syncExCountVisibility() {
      const mode = form.querySelector('input[name="activityMode"]:checked')?.value || 'cascada';
      const usesCascadeCount = mode === 'cascada' || mode === 'problemes';
      if (exCountWrap) exCountWrap.hidden = !usesCascadeCount;
    }

    function getCurrentConfig() {
      const course = form.querySelector('input[name="course"]:checked')?.value || '6e';
      const themeId = form.querySelector('input[name="themeId"]:checked')?.value || 'cosmos';
      const mode = form.querySelector('input[name="activityMode"]:checked')?.value || 'cascada';
      const exercisesPerChallenge = Number(form.querySelector('input[name="exCount"]:checked')?.value || 3);

      const customOps =
        course === 'custom'
          ? {
              mult_div: document.getElementById('op-mult-div').checked,
              parentesis: document.getElementById('op-parentesis').checked,
              potencies: document.getElementById('op-potencies').checked,
              arrels: document.getElementById('op-arrels').checked
            }
          : {
              mult_div: true,
              parentesis: true,
              potencies: true,
              arrels: course === '6e'
            };

      return {
        course,
        themeId,
        mode,
        exercisesPerChallenge,
        customOps
      };
    }

    function applyConfig(cfg, fromUrl) {
      if (!cfg) return;
      const courseRadio = form.querySelector(`input[name="course"][value="${cfg.course}"]`);
      if (courseRadio) courseRadio.checked = true;

      const modeRadio = form.querySelector(`input[name="activityMode"][value="${cfg.mode || 'cascada'}"]`);
      if (modeRadio) modeRadio.checked = true;

      const exRadio = form.querySelector(`input[name="exCount"][value="${cfg.exercisesPerChallenge || 3}"]`);
      if (exRadio) exRadio.checked = true;

      const themeRadio = form.querySelector(`input[name="themeId"][value="${cfg.themeId}"]`);
      if (themeRadio) {
        themeRadio.checked = true;
        document.documentElement.dataset.theme = cfg.themeId;
      }

      if (cfg.customOps) {
        document.getElementById('op-mult-div').checked = Boolean(cfg.customOps.mult_div);
        document.getElementById('op-parentesis').checked = Boolean(cfg.customOps.parentesis);
        document.getElementById('op-potencies').checked = Boolean(cfg.customOps.potencies);
        document.getElementById('op-arrels').checked = Boolean(cfg.customOps.arrels);
      }

      syncCustomVisibility();
      syncExCountVisibility();
      if (sharedBanner) sharedBanner.hidden = !fromUrl;
    }

    form.addEventListener('change', (e) => {
      if (e.target.name === 'course') {
        syncCustomVisibility();
      }
      if (e.target.name === 'activityMode') {
        syncExCountVisibility();
      }
      if (e.target.name === 'themeId') {
        document.documentElement.dataset.theme = e.target.value;
      }
      if (shareStatus) shareStatus.textContent = '';
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      callbacks.onStart(getCurrentConfig());
    });

    if (btnCopyShare) {
      btnCopyShare.addEventListener('click', async () => {
        const shareUrl = Session.buildShareUrl(global.location.href, getCurrentConfig());
        let copied = false;
        try {
          if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
            await global.navigator.clipboard.writeText(shareUrl);
            copied = true;
          }
        } catch (_err) {
          copied = false;
        }
        if (!copied && document.execCommand) {
          try {
            const ta = document.createElement('textarea');
            ta.value = shareUrl;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            copied = document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (_err2) {
            copied = false;
          }
        }
        if (shareStatus) {
          shareStatus.textContent = copied
            ? 'Enllaç copiat! Enganxa’l a Classroom o Moodle.'
            : `Enllaç llest: ${shareUrl}`;
        }
      });
    }

    btnResume.addEventListener('click', () => {
      callbacks.onResume();
    });

    if (btnExportSetup) {
      btnExportSetup.addEventListener('click', () => {
        if (callbacks.onExportSavedSession) {
          callbacks.onExportSavedSession();
        }
      });
    }

    btnDiscard.addEventListener('click', () => {
      callbacks.onDiscard();
      resumeBanner.hidden = true;
    });

    function showBackupStatus(kind, message) {
      if (!backupStatusMsg) return;
      backupStatusMsg.hidden = false;
      backupStatusMsg.className = 'backup-status ' + (kind === 'error' ? 'is-error' : 'is-ok');
      backupStatusMsg.textContent = message;
    }

    function renderAlbum() {
      if (!albumGrid || !Album) return;
      const album = Album.loadAlbum();
      const allThemes = Themes.getAllThemes();
      let unlockedCount = 0;

      albumGrid.innerHTML = allThemes
        .map((theme) => {
          const entry = album.unlocked && album.unlocked[theme.id];
          const isUnlocked = Boolean(entry);
          if (isUnlocked) unlockedCount += 1;
          const finalName = theme.assembly ? theme.assembly.finalName : theme.name;
          const finalSvg = theme.assembly ? theme.assembly.finalSvg : theme.iconSvg;
          const statusLabel = isUnlocked
            ? entry.count > 1
              ? `✓ Desbloquejat (×${entry.count})`
              : '✓ Desbloquejat'
            : '🔒 Per descobrir';

          return (
            `<button type="button" class="album-item ${isUnlocked ? 'is-unlocked' : 'is-locked'}" role="listitem" data-album-theme="${escapeHtml(theme.id)}" title="Selecciona la temàtica ${escapeHtml(theme.name)}">` +
              `<span class="album-item-art">${finalSvg}</span>` +
              `<span class="album-item-name">${escapeHtml(finalName)}</span>` +
              `<span class="album-item-theme">${escapeHtml(theme.name)}</span>` +
              `<span class="album-item-status">${escapeHtml(statusLabel)}</span>` +
            '</button>'
          );
        })
        .join('');

      if (albumProgressPill) {
        albumProgressPill.textContent = `${unlockedCount} de ${allThemes.length} desbloquejats`;
      }
      if (btnExportAlbum) {
        btnExportAlbum.hidden = unlockedCount === 0;
      }
      if (btnResetAlbum) {
        btnResetAlbum.hidden = unlockedCount === 0;
      }
    }

    if (albumGrid) {
      albumGrid.addEventListener('click', (e) => {
        const card = e.target.closest('button.album-item[data-album-theme]');
        if (!card) return;
        const themeId = card.dataset.albumTheme;
        const themeRadio = form.querySelector(`input[name="themeId"][value="${themeId}"]`);
        if (themeRadio) {
          themeRadio.checked = true;
          document.documentElement.dataset.theme = themeId;
          themeRadio.focus();
        }
      });
    }

    if (btnExportAlbum) {
      btnExportAlbum.addEventListener('click', () => {
        if (callbacks.onExportAlbum) {
          callbacks.onExportAlbum();
          showBackupStatus('ok', 'Àlbum exportat en format .json correctament!');
        }
      });
    }

    if (btnResetAlbum && resetAlbumDialog) {
      btnResetAlbum.addEventListener('click', () => {
        resetAlbumDialog.returnValue = '';
        resetAlbumDialog.showModal();
      });
      resetAlbumDialog.addEventListener('close', () => {
        const choice = resetAlbumDialog.returnValue;
        resetAlbumDialog.returnValue = '';
        if (choice === 'confirm' && Album) {
          Album.clearAlbum();
          renderAlbum();
          showBackupStatus('ok', 'L’àlbum s’ha reiniciat en aquest dispositiu.');
        }
      });
    }

    if (btnImportJson && inputImportJson) {
      btnImportJson.addEventListener('click', () => {
        inputImportJson.click();
      });

      inputImportJson.addEventListener('change', async () => {
        const file = inputImportJson.files && inputImportJson.files[0];
        inputImportJson.value = '';
        if (!file) return;

        if (file.size > Session.MAX_IMPORT_BYTES) {
          showBackupStatus('error', 'El fitxer és massa gran (màxim 512 KB).');
          return;
        }

        try {
          const text =
            typeof file.text === 'function'
              ? await file.text()
              : await new Promise((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => resolve(String(reader.result || ''));
                  reader.onerror = () => reject(new Error('Error de lectura'));
                  reader.readAsText(file, 'utf-8');
                });

          const parsed = Session.parseImportedBackup(text);
          if (!parsed.ok) {
            showBackupStatus('error', parsed.error || 'No s’ha pogut importar aquest fitxer.');
            return;
          }

          if (callbacks.onImportBackup) {
            callbacks.onImportBackup(parsed, showBackupStatus);
          }
        } catch (_err) {
          showBackupStatus('error', 'No s’ha pogut llegir el fitxer seleccionat.');
        }
      });
    }

    function refreshResumeBanner(savedSession) {
      if (!savedSession) {
        resumeBanner.hidden = true;
        return;
      }
      const theme = Themes.getTheme(savedSession.config.themeId);
      if (savedSession.mode === 'parentesis' || savedSession.mode === 'error') {
        const r = savedSession.reasoning || { index: 0, exercises: [] };
        const modeTitle = savedSession.mode === 'error' ? "Detecta l'error" : 'Col·loca els parèntesis';
        resumeSummary.textContent = `${theme.name} · ${modeTitle} · Repte ${(r.index || 0) + 1} de ${(r.exercises && r.exercises.length) || 6}`;
      } else {
        const chNum = (savedSession.currentChallengeIdx || 0) + 1;
        const totalCh = (savedSession.challenges && savedSession.challenges.length) || 6;
        const trophiesCount = (savedSession.trophies && savedSession.trophies.length) || 0;
        const modeTag = savedSession.mode === 'problemes' ? ' · Mini-problemes' : '';
        resumeSummary.textContent = `${theme.name}${modeTag} · Repte ${chNum} de ${totalCh} · ${trophiesCount} trofeus aconseguits`;
      }
      resumeBanner.hidden = false;
    }

    syncCustomVisibility();
    syncExCountVisibility();
    renderAlbum();

    return {
      refreshResumeBanner,
      renderAlbum,
      showBackupStatus,
      getCurrentConfig,
      applyConfig
    };
  }

  OpComb.SetupView = {
    init
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
