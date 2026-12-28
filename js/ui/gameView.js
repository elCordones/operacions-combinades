(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});
  const AST = OpComb.AST;
  const Generator = OpComb.Generator;
  const Problems = OpComb.Problems;
  const Hints = OpComb.Hints;
  const Themes = OpComb.Themes;
  const Continuum = OpComb.Continuum;
  const ContinuumView = OpComb.ContinuumView;
  const Session = OpComb.Session;
  const Sound = OpComb.Sound;
  const Speech = OpComb.Speech;

  const NUMPAD_KEY = 'opcomb_v1_numpad';

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function init(callbacks) {
    const themePill = document.getElementById('game-theme-pill');
    const progressPill = document.getElementById('game-progress-pill');
    const targetedPill = document.getElementById('game-targeted-pill');
    const challengeTitle = document.getElementById('game-challenge-title');
    const challengeFocus = document.getElementById('game-challenge-focus');
    const trophyStrip = document.getElementById('trophy-strip');
    const exerciseDots = document.getElementById('exercise-dots');
    const stepBadge = document.getElementById('step-instruction-badge');
    const cascadeHistory = document.getElementById('cascade-history');
    const activeExprWrap = document.querySelector('.active-expression-wrap');
    const activeEqPrefix = document.getElementById('active-eq-prefix');
    const activeExprEl = document.getElementById('active-expression');
    const notebookHelper = document.getElementById('notebook-helper');
    const calcForm = document.getElementById('calc-step-form');
    const calcLabel = document.getElementById('calc-prompt-label');
    const calcInput = document.getElementById('calc-answer-input');
    const btnToggleNumpad = document.getElementById('btn-toggle-numpad');
    const onscreenNumpad = document.getElementById('onscreen-numpad');
    const btnCancelSel = document.getElementById('btn-cancel-selection');
    const problemBox = document.getElementById('problem-context-box');
    const problemSolvedPill = document.getElementById('problem-solved-pill');
    const btnSpeakProblem = document.getElementById('btn-speak-problem');
    const problemStoryEl = document.getElementById('problem-story-text');
    const problemQuestionEl = document.getElementById('problem-question-text');
    const problemOptionsWrap = document.getElementById('problem-options-wrap');
    const problemOptionsEl = document.getElementById('problem-options');
    const btnPdiReset = document.getElementById('btn-pdi-reset-exercise');
    const btnPdiNew = document.getElementById('btn-pdi-new-example');
    const feedbackBox = document.getElementById('game-feedback');
    const feedbackIcon = document.getElementById('feedback-icon');
    const feedbackTitle = document.getElementById('feedback-title');
    const feedbackMessage = document.getElementById('feedback-message');
    const btnSpeakFeedback = document.getElementById('btn-speak-game-feedback');
    const doneBar = document.getElementById('exercise-done-bar');
    const doneMessage = document.getElementById('done-message');
    const btnNextExercise = document.getElementById('btn-next-exercise');
    const btnFinishEarly = document.getElementById('btn-finish-early');

    const trophyDialog = document.getElementById('trophy-dialog');
    const trophyModalArt = document.getElementById('trophy-modal-art');
    const trophyModalTitle = document.getElementById('trophy-modal-title');
    const trophyModalDesc = document.getElementById('trophy-modal-desc');
    const trophyModalForm = document.getElementById('trophy-modal-form');
    const btnTrophyContinue = document.getElementById('btn-trophy-continue');

    let currentSession = null;
    let userNumpadPref = null;
    try {
      const storedNumpad = global.localStorage && global.localStorage.getItem(NUMPAD_KEY);
      if (storedNumpad === 'on' || storedNumpad === 'off') userNumpadPref = storedNumpad;
    } catch (_e) {
      userNumpadPref = null;
    }

    function computeDefaultNumpad() {
      const isPdi = document.documentElement.dataset.pdi === 'true';
      const isCoarse = Boolean(global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
      return isPdi || isCoarse;
    }

    let numpadOpen = userNumpadPref !== null ? userNumpadPref === 'on' : computeDefaultNumpad();
    let replaceOnNextDigit = false;
    let lastSelectedNodeId = null;

    function syncNumpadUi() {
      if (onscreenNumpad) onscreenNumpad.hidden = !numpadOpen;
      if (btnToggleNumpad) btnToggleNumpad.setAttribute('aria-pressed', numpadOpen ? 'true' : 'false');
      calcInput.inputMode = numpadOpen ? 'none' : 'numeric';
    }

    function syncPdiState(isPdi) {
      if (isPdi) {
        if (userNumpadPref !== 'off') {
          numpadOpen = true;
        }
      } else if (userNumpadPref === null) {
        numpadOpen = computeDefaultNumpad();
      }
      syncNumpadUi();
    }

    syncNumpadUi();

    if (btnSpeakProblem) {
      if (!Speech || !Speech.isSupported()) {
        btnSpeakProblem.hidden = true;
      } else {
        btnSpeakProblem.addEventListener('click', () => {
          const ex = currentSession && currentSession.currentExercise;
          if (!ex || !ex.problem) return;
          Speech.speak(`${ex.problem.story} ${ex.problem.question}`, btnSpeakProblem);
        });
      }
    }

    if (btnSpeakFeedback) {
      if (!Speech || !Speech.isSupported()) {
        btnSpeakFeedback.hidden = true;
      } else {
        btnSpeakFeedback.addEventListener('click', () => {
          Speech.speak(`${feedbackTitle.textContent}. ${feedbackMessage.textContent}`, btnSpeakFeedback);
        });
      }
    }

    function showFeedback(kind, title, message) {
      feedbackBox.hidden = false;
      feedbackBox.className = 'feedback-box ' + (kind === 'success' ? 'is-success' : 'is-hint');
      feedbackIcon.textContent = kind === 'success' ? '✅' : '💡';
      feedbackTitle.textContent = title;
      feedbackMessage.textContent = message;
      if (Speech) {
        Speech.maybeAutoSpeak(kind, title, message, btnSpeakFeedback);
      }
    }

    function hideFeedback() {
      feedbackBox.hidden = true;
      if (Speech && btnSpeakFeedback && Speech.isActiveButton(btnSpeakFeedback)) {
        Speech.stop();
      }
    }

    function renderTrophyStrip(session, theme) {
      trophyStrip.innerHTML = session.challenges
        .map((ch, idx) => {
          const trophy = theme.trophies[idx] || theme.trophies[theme.trophies.length - 1];
          const earned = session.trophies.includes(idx);
          return (
            `<div class="trophy-mini ${earned ? 'is-earned' : 'is-locked'}" title="${escapeHtml(trophy.name)}: ${escapeHtml(trophy.desc)}">` +
              `<span class="trophy-mini-svg">${trophy.svg}</span>` +
              `<span>${earned ? escapeHtml(trophy.name) : `Repte ${idx + 1}`}</span>` +
            '</div>'
          );
        })
        .join('');
    }

    function renderExerciseDots(session) {
      const isTargeted = Boolean(session.targeted && session.targeted.active);
      const total = isTargeted ? session.targeted.exercises.length : session.config.exercisesPerChallenge;
      const current = isTargeted ? session.targeted.index : session.currentExerciseIdx;
      const dots = [];
      for (let i = 0; i < total; i++) {
        const cls = i < current ? 'is-done' : i === current ? 'is-current' : '';
        dots.push(`<span class="ex-dot ${cls}" aria-hidden="true"></span>`);
      }
      exerciseDots.innerHTML =
        `<span>Exercici ${current + 1} de ${total}</span>` + dots.join('');
    }

    function render(session, pulsedAxes) {
      currentSession = session;
      const theme = Themes.getTheme(session.config.themeId);
      const isTargeted = Boolean(session.targeted && session.targeted.active);
      const ch = session.challenges[session.currentChallengeIdx];
      const ex = session.currentExercise;

      document.documentElement.dataset.theme = theme.id;
      themePill.textContent = theme.name;

      if (isTargeted) {
        targetedPill.hidden = false;
        progressPill.textContent = `Pràctica ${session.targeted.index + 1} de ${session.targeted.exercises.length}`;
        const axisMeta = Continuum.AXES_META.find((a) => a.id === session.targeted.axis);
        challengeTitle.textContent = 'Entrenament Dirigit';
        challengeFocus.textContent = axisMeta
          ? `Focus en ${axisMeta.label}: ${axisMeta.desc}`
          : 'Reforç personalitzat';
      } else {
        targetedPill.hidden = true;
        progressPill.textContent = `Repte ${session.currentChallengeIdx + 1} de ${session.challenges.length}`;
        challengeTitle.textContent = ch.title;
        challengeFocus.textContent = ch.focus;
      }

      renderTrophyStrip(session, theme);
      renderExerciseDots(session);

      const hasProblem = Boolean(ex && ex.problem);
      const awaitingProblemChoice = hasProblem && !ex.problem.solved;

      if (problemBox) {
        if (hasProblem) {
          problemBox.hidden = false;
          problemBox.classList.toggle('is-solved', Boolean(ex.problem.solved));
          if (problemSolvedPill) problemSolvedPill.hidden = !ex.problem.solved;
          if (problemStoryEl) problemStoryEl.textContent = ex.problem.story;
          if (problemQuestionEl) problemQuestionEl.textContent = ex.problem.question;
          if (problemOptionsWrap) problemOptionsWrap.hidden = Boolean(ex.problem.solved);

          if (awaitingProblemChoice && problemOptionsEl) {
            const letters = ['A', 'B', 'C'];
            const discarded = new Set(ex.problem.discardedIndices || []);
            problemOptionsEl.innerHTML = ex.problem.options
              .map((opt, idx) => {
                const isDisc = discarded.has(idx);
                return (
                  `<button type="button" class="problem-opt-btn${isDisc ? ' is-discarded' : ''}" data-problem-opt="${idx}"${isDisc ? ' disabled' : ''}>` +
                    `<span class="problem-opt-letter" aria-hidden="true">${letters[idx] || idx + 1}</span>` +
                    `<span class="problem-opt-expr">${escapeHtml(opt.exprPlain)}</span>` +
                  '</button>'
                );
              })
              .join('');
          }
        } else {
          problemBox.hidden = true;
        }
      }

      if (awaitingProblemChoice) {
        cascadeHistory.hidden = true;
        if (activeExprWrap) activeExprWrap.hidden = true;
        if (notebookHelper) notebookHelper.hidden = true;
        calcForm.hidden = true;
        doneBar.hidden = true;
        lastSelectedNodeId = null;
        stepBadge.textContent = 'Pas previ: Tria l’expressió del problema';
        ContinuumView.renderAll(session.continuum, pulsedAxes);
        return;
      }

      cascadeHistory.hidden = false;
      if (activeExprWrap) activeExprWrap.hidden = false;

      // Historial de passos en cascada de l'exercici actual
      if (ex.steps.length === 0) {
        cascadeHistory.innerHTML = '';
      } else {
        cascadeHistory.innerHTML = ex.steps
          .map(
            (s, i) =>
              '<div class="cascade-line">' +
                `<span class="eq-prefix" aria-hidden="true">${i === 0 ? '' : '='}</span>` +
                `<span>${escapeHtml(s.expr)}</span>` +
                `<span class="cascade-line-note">${escapeHtml(s.opText)} = ${escapeHtml(s.result)}</span>` +
              '</div>'
          )
          .join('');
      }

      const isDone = ex.currentAst.type === 'num';
      if (activeEqPrefix) activeEqPrefix.hidden = ex.steps.length === 0;
      if (activeExprWrap) activeExprWrap.classList.toggle('is-done', isDone);
      if (notebookHelper) notebookHelper.hidden = !(ex.steps.length === 0 && !ex.selectedNodeId && !isDone);
      activeExprEl.innerHTML = AST.renderHtml(ex.currentAst, ex.selectedNodeId, isDone);

      if (isDone) {
        lastSelectedNodeId = null;
        stepBadge.textContent = hasProblem ? 'Problema resolt!' : 'Exercici resolt!';
        calcForm.hidden = true;
        doneBar.hidden = false;
        const isLastTargeted = isTargeted && session.targeted.index + 1 >= session.targeted.exercises.length;
        const isLastOfChallenge = !isTargeted && session.currentExerciseIdx + 1 >= session.config.exercisesPerChallenge;
        const isLastOfAll = isLastOfChallenge && session.currentChallengeIdx + 1 >= session.challenges.length;
        const finalVal = AST.evaluate(ex.currentAst);
        const unitSuffix = hasProblem && ex.problem.unit ? ` ${ex.problem.unit}` : '';

        if (isLastTargeted) {
          doneMessage.textContent = `Resultat final: ${finalVal}${unitSuffix}. Has completat l’entrenament dirigit!`;
          btnNextExercise.textContent = 'Veure informe formatiu →';
        } else if (isLastOfAll) {
          doneMessage.textContent = `Resultat final: ${finalVal}${unitSuffix}. Has completat tots els reptes!`;
          btnNextExercise.textContent = 'Munta l’element final! →';
        } else if (isLastOfChallenge) {
          doneMessage.textContent = `Resultat final: ${finalVal}${unitSuffix}. Repte completat!`;
          btnNextExercise.textContent = 'Recull el teu trofeu →';
        } else {
          doneMessage.textContent = `Molt bé! Resultat final: ${finalVal}${unitSuffix}.`;
          btnNextExercise.textContent = 'Següent exercici →';
        }
        btnNextExercise.focus();
      } else if (ex.selectedNodeId) {
        const { byId } = AST.getOperationInfo(ex.currentAst);
        const selInfo = byId.get(ex.selectedNodeId);
        stepBadge.textContent = 'Pas 2: Calcula el bloc seleccionat';
        calcForm.hidden = false;
        doneBar.hidden = true;
        calcLabel.textContent = selInfo
          ? `Quant fa ${AST.formatSubexpression(selInfo.node)} ?`
          : 'Calcula el resultat:';
        if (ex.selectedNodeId !== lastSelectedNodeId) {
          calcInput.value = '';
          replaceOnNextDigit = false;
          lastSelectedNodeId = ex.selectedNodeId;
        }
        syncNumpadUi();
        calcInput.focus();
      } else {
        lastSelectedNodeId = null;
        stepBadge.textContent = 'Pas 1: Clica l’operació prioritària';
        calcForm.hidden = true;
        doneBar.hidden = true;
      }

      ContinuumView.renderAll(session.continuum, pulsedAxes);
    }

    // Fase prèvia (Mini-problemes): selecció de l'expressió combinada
    if (problemOptionsEl) {
      problemOptionsEl.addEventListener('click', (e) => {
        if (!currentSession) return;
        const ex = currentSession.currentExercise;
        if (!ex || !ex.problem || ex.problem.solved) return;
        const btn = e.target.closest('button.problem-opt-btn[data-problem-opt]');
        if (!btn || btn.disabled) return;
        const idx = Number(btn.dataset.problemOpt);
        const opt = ex.problem.options && ex.problem.options[idx];
        if (!opt) return;

        if (opt.isCorrect) {
          ex.problem.solved = true;
          Continuum.recordAttempt(currentSession.continuum, 'jerarquia', true);
          Sound.playStepOk();
          showFeedback(
            'success',
            'Plantejament correcte!',
            'Molt bé! Ara resol aquesta expressió pas a pas en cascada.'
          );
          Session.saveSession(currentSession);
          render(currentSession, ['jerarquia']);
        } else {
          ex.hadAnyHint = true;
          if (!Array.isArray(ex.problem.discardedIndices)) ex.problem.discardedIndices = [];
          if (!ex.problem.discardedIndices.includes(idx)) ex.problem.discardedIndices.push(idx);
          const axis = opt.axis || 'jerarquia';
          Continuum.recordAttempt(currentSession.continuum, axis, false);
          currentSession.errorLog.push({
            code: 'problem_modeling',
            kind: 'jerarquia',
            axis,
            expr: opt.exprPlain,
            detail: opt.feedback
          });
          Sound.playHint();
          Session.saveSession(currentSession);
          render(currentSession, [axis]);
          showFeedback('hint', 'Revisa el plantejament', opt.feedback);
        }
      });
    }

    // Teclat numèric integrat en pantalla (tauleta i PDI)
    if (btnToggleNumpad) {
      btnToggleNumpad.addEventListener('click', () => {
        numpadOpen = !numpadOpen;
        userNumpadPref = numpadOpen ? 'on' : 'off';
        try {
          if (global.localStorage) {
            global.localStorage.setItem(NUMPAD_KEY, userNumpadPref);
          }
        } catch (_e) {
          // Ignora
        }
        syncNumpadUi();
        if (!numpadOpen) calcInput.focus();
      });
    }

    if (onscreenNumpad) {
      onscreenNumpad.addEventListener('click', (e) => {
        const keyBtn = e.target.closest('button.numpad-key');
        if (!keyBtn) return;

        if (keyBtn.dataset.numpadDigit !== undefined) {
          const digit = keyBtn.dataset.numpadDigit;
          if (replaceOnNextDigit) {
            calcInput.value = '';
            replaceOnNextDigit = false;
          }
          if (calcInput.value === '0') {
            calcInput.value = digit;
          } else if (calcInput.value.length < 4) {
            calcInput.value += digit;
          }
          return;
        }

        const action = keyBtn.dataset.numpadAction;
        if (action === 'backspace') {
          if (replaceOnNextDigit) {
            calcInput.value = '';
            replaceOnNextDigit = false;
          } else {
            calcInput.value = calcInput.value.slice(0, -1);
          }
        } else if (action === 'clear') {
          calcInput.value = '';
          replaceOnNextDigit = false;
        } else if (action === 'submit') {
          if (calcForm.requestSubmit) {
            calcForm.requestSubmit();
          } else {
            calcForm.dispatchEvent(new Event('submit', { cancelable: true }));
          }
        }
      });
    }

    calcInput.addEventListener('input', () => {
      replaceOnNextDigit = false;
    });

    // Controls docents exclusius del Mode PDI (Reinicia / Nou exemple)
    if (btnPdiReset) {
      btnPdiReset.addEventListener('click', () => {
        if (!currentSession || !currentSession.currentExercise) return;
        const ex = currentSession.currentExercise;
        const resetProblemToChoices = Boolean(ex.problem && ex.problem.solved && ex.steps.length === 0);
        const preservedProblem = ex.problem
          ? Object.assign({}, ex.problem, {
              solved: resetProblemToChoices ? false : ex.problem.solved,
              discardedIndices: resetProblemToChoices ? [] : (ex.problem.discardedIndices || []).slice()
            })
          : null;
        currentSession.currentExercise = Session.createExerciseState(ex.initialAst, preservedProblem);
        lastSelectedNodeId = null;
        replaceOnNextDigit = false;
        hideFeedback();
        Session.saveSession(currentSession);
        render(currentSession);
      });
    }

    if (btnPdiNew) {
      btnPdiNew.addEventListener('click', () => {
        if (!currentSession) return;
        const isTargeted = Boolean(currentSession.targeted && currentSession.targeted.active);
        const seenSet = new Set(currentSession.seenExpressions || []);
        if (isTargeted) {
          if (currentSession.mode === 'problemes' && Problems) {
            const [prob] = Problems.generateTargetedProblems(currentSession.targeted.axis, currentSession.config, 1);
            currentSession.currentExercise = Session.createExerciseState(prob.ast, {
              story: prob.story,
              question: prob.question,
              unit: prob.unit,
              options: prob.options
            });
          } else {
            const [ast] = Generator.generateTargetedExercises(currentSession.targeted.axis, currentSession.config, 1);
            currentSession.currentExercise = Session.createExerciseState(ast, null);
          }
        } else {
          const ch = currentSession.challenges[currentSession.currentChallengeIdx];
          currentSession.currentExercise = Session.generateExerciseStateForChallenge(
            currentSession.mode,
            ch,
            seenSet
          );
          currentSession.seenExpressions = Array.from(seenSet);
        }
        lastSelectedNodeId = null;
        replaceOnNextDigit = false;
        hideFeedback();
        Session.saveSession(currentSession);
        render(currentSession);
      });
    }

    // Micro-pas 1: clicar una operació a l'expressió
    activeExprEl.addEventListener('click', (e) => {
      if (!currentSession) return;
      const btn = e.target.closest('button[data-node-id]');
      if (!btn || btn.disabled) return;

      const ex = currentSession.currentExercise;
      if (ex.currentAst.type === 'num') return;

      const clickedId = btn.dataset.nodeId;
      if (clickedId === ex.selectedNodeId) {
        calcInput.focus();
        return;
      }
      const validIds = AST.getValidNextIds(ex.currentAst);

      if (validIds.has(clickedId)) {
        if (!ex.hierarchyScoredThisStep) {
          Continuum.recordAttempt(currentSession.continuum, 'jerarquia', true);
          ex.hierarchyScoredThisStep = true;
        }
        ex.selectedNodeId = clickedId;
        ex.hadErrorInCurrentStep = false;
        Sound.playStepOk();
        hideFeedback();
        Session.saveSession(currentSession);
        render(currentSession, ['jerarquia']);
      } else {
        ex.hadErrorInCurrentStep = true;
        ex.hadAnyHint = true;
        btn.classList.remove('is-error-shake');
        void btn.offsetWidth;
        btn.classList.add('is-error-shake');
        const diag = Hints.diagnoseHierarchyError(ex.currentAst, clickedId);
        Continuum.recordAttempt(currentSession.continuum, 'jerarquia', false);
        const pulsed = ['jerarquia'];
        if (diag.extraAxis) {
          Continuum.recordAttempt(currentSession.continuum, diag.extraAxis, false);
          pulsed.push(diag.extraAxis);
        }
        currentSession.errorLog.push({
          code: diag.code,
          kind: 'jerarquia',
          axis: diag.axis,
          expr: AST.toPlainString(ex.currentAst),
          detail: diag.title
        });
        Sound.playHint();
        Session.saveSession(currentSession);
        ContinuumView.renderAll(currentSession.continuum, pulsed);
        showFeedback('hint', diag.title, diag.message);
      }
    });

    function cancelSelection() {
      if (!currentSession) return;
      currentSession.currentExercise.selectedNodeId = null;
      hideFeedback();
      Session.saveSession(currentSession);
      render(currentSession);
    }

    btnCancelSel.addEventListener('click', cancelSelection);

    calcInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelSelection();
      }
    });

    // Micro-pas 2: comprovar el càlcul parcial
    calcForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!currentSession) return;
      const ex = currentSession.currentExercise;
      if (!ex.selectedNodeId) return;

      const raw = calcInput.value.trim();
      if (raw === '' || !/^\d+$/.test(raw)) {
        showFeedback('hint', 'Escriu un nombre natural', 'Introdueix el resultat amb xifres (sense espais ni decimals).');
        calcInput.focus();
        return;
      }

      const userVal = Number(raw);
      const { byId } = AST.getOperationInfo(ex.currentAst);
      const opInfo = byId.get(ex.selectedNodeId);
      if (!opInfo) return;

      const expected = opInfo.value;
      if (userVal === expected) {
        const hadParens = AST.hasOperationType(ex.currentAst, 'paren');
        Continuum.recordAttempt(currentSession.continuum, opInfo.axis, true);
        const pulsed = [opInfo.axis];
        if (hadParens && opInfo.parenDepth > 0) {
          Continuum.recordAttempt(currentSession.continuum, 'parentesis', true);
          pulsed.push('parentesis');
        }

        const exprBefore = AST.toPlainString(ex.currentAst);
        const opText = AST.formatSubexpression(opInfo.node);
        ex.steps.push({
          expr: exprBefore,
          opText,
          result: expected,
          hadHint: ex.hadErrorInCurrentStep
        });

        ex.currentAst = AST.replaceNode(ex.currentAst, ex.selectedNodeId, expected);
        ex.selectedNodeId = null;
        ex.hadErrorInCurrentStep = false;
        ex.hierarchyScoredThisStep = false;

        Sound.playStepOk();
        showFeedback('success', 'Pas correcte!', `${opText} = ${expected}.`);
        Session.saveSession(currentSession);
        render(currentSession, pulsed);
      } else {
        ex.hadErrorInCurrentStep = true;
        ex.hadAnyHint = true;
        const diag = Hints.diagnoseCalculationError(opInfo.node, userVal);
        Continuum.recordAttempt(currentSession.continuum, diag.axis, false);
        currentSession.errorLog.push({
          code: diag.code,
          kind: 'calcul',
          axis: diag.axis,
          expr: AST.formatSubexpression(opInfo.node),
          detail: `${userVal} en lloc de ${expected}`
        });
        Sound.playHint();
        Session.saveSession(currentSession);
        ContinuumView.renderAll(currentSession.continuum, [diag.axis]);
        showFeedback('hint', diag.title, diag.message);
        replaceOnNextDigit = true;
        calcInput.select();
        calcInput.focus();
      }
    });

    btnNextExercise.addEventListener('click', () => {
      if (!currentSession) return;
      hideFeedback();
      const outcome = Session.advanceAfterExerciseComplete(currentSession);

      if (outcome.trophyIdx !== undefined) {
        const theme = Themes.getTheme(currentSession.config.themeId);
        const trophy = theme.trophies[outcome.trophyIdx] || theme.trophies[0];
        trophyModalArt.innerHTML = trophy.svg;
        trophyModalTitle.textContent = trophy.name;
        trophyModalDesc.textContent = trophy.desc;
        if (btnTrophyContinue) {
          btnTrophyContinue.textContent =
            outcome.event === 'session_done' ? 'Munta l’element final! →' : 'Continua!';
        }
        Sound.playTrophy();

        let handled = false;
        const finishTrophyStep = () => {
          if (handled) return;
          handled = true;
          trophyDialog.removeEventListener('close', onTrophyClosed);
          if (trophyModalForm) trophyModalForm.removeEventListener('submit', onTrophySubmit);
          if (outcome.event === 'session_done') {
            callbacks.onGoAssembly();
          } else {
            render(currentSession);
            challengeTitle.focus();
          }
        };
        const onTrophyClosed = () => finishTrophyStep();
        const onTrophySubmit = () => {
          queueMicrotask(() => {
            if (trophyDialog.open) trophyDialog.close();
            finishTrophyStep();
          });
        };
        trophyDialog.addEventListener('close', onTrophyClosed);
        if (trophyModalForm) trophyModalForm.addEventListener('submit', onTrophySubmit);
        trophyDialog.showModal();
        return;
      }

      if (outcome.event === 'targeted_done') {
        callbacks.onGoReport();
      } else if (outcome.event === 'session_done') {
        callbacks.onGoAssembly();
      } else {
        render(currentSession);
      }
    });

    btnFinishEarly.addEventListener('click', () => {
      if (!currentSession) return;
      const ex = currentSession.currentExercise;
      const isTargeted = Boolean(currentSession.targeted && currentSession.targeted.active);
      if (ex && ex.currentAst && ex.currentAst.type === 'num' && !isTargeted) {
        Session.advanceAfterExerciseComplete(currentSession);
      }
      currentSession.view = 'report';
      Session.saveSession(currentSession);
      callbacks.onGoReport();
    });

    return {
      render,
      syncPdiState
    };
  }

  OpComb.GameView = {
    init
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
