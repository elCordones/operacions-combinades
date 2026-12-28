(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});
  const AST = OpComb.AST;
  const Generator = OpComb.Generator;
  const Reasoning = OpComb.Reasoning;
  const Continuum = OpComb.Continuum;

  const STORAGE_KEY = 'opcomb_v1_session';
  const VALID_COURSES = new Set(['5e', '6e', 'custom']);
  const VALID_THEMES = new Set(['cosmos', 'lab', 'expedicio', 'codi', 'classic']);
  const VALID_MODES = new Set(['cascada', 'problemes', 'parentesis', 'error']);

  function normalizeConfig(config) {
    const course = VALID_COURSES.has(config && config.course) ? config.course : '6e';
    const themeId = VALID_THEMES.has(config && config.themeId) ? config.themeId : 'cosmos';
    const mode = VALID_MODES.has(config && config.mode) ? config.mode : 'cascada';
    const exNum = Number(config && config.exercisesPerChallenge);
    const exercisesPerChallenge = Number.isInteger(exNum) && exNum >= 1 && exNum <= 10 ? exNum : 3;

    let customOps;
    if (course === '6e') {
      customOps = { mult_div: true, parentesis: true, potencies: true, arrels: true };
    } else if (course === '5e') {
      customOps = {
        mult_div: true,
        parentesis: true,
        potencies: true,
        arrels: Boolean(config && config.customOps && config.customOps.arrels)
      };
    } else {
      customOps = Object.assign(
        { mult_div: true, parentesis: true, potencies: true, arrels: true },
        (config && config.customOps) || {}
      );
    }

    return {
      course,
      themeId,
      mode,
      exercisesPerChallenge,
      customOps
    };
  }

  function parseUrlConfig(searchStr) {
    if (!searchStr || typeof searchStr !== 'string') return null;
    const params = new URLSearchParams(searchStr);
    const hasAny = ['curs', 'tema', 'ex', 'mode', 'ops', 'auto', 'pdi'].some((k) => params.has(k));
    if (!hasAny) return null;

    const rawCourse = params.get('curs');
    const course = VALID_COURSES.has(rawCourse) ? rawCourse : '6e';
    const rawTheme = params.get('tema');
    const normTheme = rawTheme === 'laboratori' ? 'lab' : rawTheme;
    const themeId = VALID_THEMES.has(normTheme) ? normTheme : 'cosmos';
    const rawMode = params.get('mode');
    const mode = VALID_MODES.has(rawMode) ? rawMode : 'cascada';
    const rawEx = Number(params.get('ex'));
    const exercisesPerChallenge = rawEx === 3 || rawEx === 4 || rawEx === 5 ? rawEx : 3;

    let customOps = {
      mult_div: true,
      parentesis: true,
      potencies: true,
      arrels: course === '6e'
    };

    if (params.has('ops')) {
      const tokens = new Set(
        params
          .get('ops')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      );
      customOps = {
        mult_div: tokens.has('md'),
        parentesis: tokens.has('par'),
        potencies: tokens.has('pot'),
        arrels: tokens.has('arr')
      };
    }

    const cfg = normalizeConfig({
      course,
      themeId,
      mode,
      exercisesPerChallenge,
      customOps
    });
    cfg.auto = params.get('auto') === '1' || params.get('auto') === 'true';
    cfg.pdi = params.get('pdi') === '1' || params.get('pdi') === 'true';
    return cfg;
  }

  function buildShareUrl(baseHref, config) {
    const cfg = normalizeConfig(config);
    const url = new URL(baseHref);
    url.search = '';
    url.hash = '';
    url.searchParams.set('curs', cfg.course);
    url.searchParams.set('tema', cfg.themeId);
    if (cfg.mode !== 'cascada') {
      url.searchParams.set('mode', cfg.mode);
    }
    if (cfg.mode === 'cascada' || cfg.mode === 'problemes') {
      url.searchParams.set('ex', String(cfg.exercisesPerChallenge));
    }
    if (cfg.course === 'custom') {
      const opsTokens = [];
      if (cfg.customOps.mult_div) opsTokens.push('md');
      if (cfg.customOps.parentesis) opsTokens.push('par');
      if (cfg.customOps.potencies) opsTokens.push('pot');
      if (cfg.customOps.arrels) opsTokens.push('arr');
      url.searchParams.set('ops', opsTokens.join(','));
    }
    return url.toString();
  }

  function getActiveAxesForConfig(config) {
    const set = new Set(['jerarquia', 'sum_rest']);
    if (config.course === '6e') {
      set.add('parentesis');
      set.add('potencies');
      set.add('arrels');
      set.add('mult_div');
    } else if (config.course === '5e') {
      set.add('parentesis');
      set.add('potencies');
      set.add('mult_div');
      if (config.customOps && config.customOps.arrels) set.add('arrels');
    } else {
      const ops = config.customOps || {};
      if (ops.parentesis) set.add('parentesis');
      if (ops.potencies) set.add('potencies');
      if (ops.arrels) set.add('arrels');
      if (ops.mult_div) set.add('mult_div');
    }
    return set;
  }

  function hasMissingIds(node) {
    if (!node || typeof node !== 'object') return false;
    if (!node.id) return true;
    if (node.type === 'bin') return hasMissingIds(node.left) || hasMissingIds(node.right);
    if (node.type === 'pow') return hasMissingIds(node.base);
    if (node.type === 'sqrt') return hasMissingIds(node.arg);
    if (node.type === 'paren') return hasMissingIds(node.inner);
    return false;
  }

  function ensureIds(ast) {
    if (!ast) return ast;
    return hasMissingIds(ast) ? AST.assignIds(ast) : AST.clone(ast);
  }

  function createExerciseState(rawAst, problemMeta) {
    const ast = ensureIds(rawAst);
    return {
      initialAst: ast,
      currentAst: AST.clone(ast),
      initialExpr: AST.toPlainString(ast),
      steps: [],
      selectedNodeId: null,
      hadErrorInCurrentStep: false,
      hierarchyScoredThisStep: false,
      hadAnyHint: false,
      problem: problemMeta
        ? Object.assign(
            {
              solved: false,
              discardedIndices: []
            },
            problemMeta
          )
        : null
    };
  }

  function generateExerciseStateForChallenge(sessionMode, challengeDef, seenSet) {
    if (sessionMode === 'problemes' && OpComb.Problems) {
      const prob = OpComb.Problems.generateProblem(challengeDef, seenSet);
      return createExerciseState(prob.ast, {
        story: prob.story,
        question: prob.question,
        unit: prob.unit,
        options: prob.options
      });
    }
    const ast = Generator.generateExercise(challengeDef, seenSet);
    return createExerciseState(ast, null);
  }

  function createSession(config) {
    const normalizedConfig = normalizeConfig(config);
    const sessionMode = normalizedConfig.mode === 'problemes' ? 'problemes' : 'cascada';

    const challenges = Generator.getChallengesForConfig(normalizedConfig);
    const activeAxes = getActiveAxesForConfig(normalizedConfig);
    const seen = [];
    const seenSet = new Set();
    const firstExercise = generateExerciseStateForChallenge(sessionMode, challenges[0], seenSet);
    seen.push(...seenSet);

    return {
      version: 1,
      view: 'game',
      mode: sessionMode,
      config: normalizedConfig,
      challenges,
      currentChallengeIdx: 0,
      currentExerciseIdx: 0,
      seenExpressions: seen,
      currentExercise: firstExercise,
      trophies: [],
      completedExercises: [],
      errorLog: [],
      continuum: Continuum.createInitial(activeAxes),
      reflection: {
        confidence: null,
        note: ''
      },
      targeted: null,
      assemblyCompleted: false,
      assemblyPlaced: [],
      assemblyOrder: null
    };
  }

  function createReasoningSession(config) {
    const normalizedConfig = normalizeConfig(config);
    const mode = normalizedConfig.mode === 'error' ? 'error' : 'parentesis';
    const activeAxes = getActiveAxesForConfig(normalizedConfig);
    if (mode === 'parentesis') activeAxes.add('parentesis');

    const exercises = Reasoning
      ? Reasoning.generateReasoningSeries(mode, normalizedConfig, 6)
      : [];

    return {
      version: 1,
      view: 'reasoning',
      mode,
      config: normalizedConfig,
      challenges: [],
      currentChallengeIdx: 0,
      currentExerciseIdx: 0,
      seenExpressions: [],
      currentExercise: null,
      reasoning: {
        mode,
        exercises,
        index: 0,
        completedCurrent: false,
        hadHintCurrent: false,
        startTermIdx: null,
        endTermIdx: null,
        bugFound: false
      },
      trophies: [],
      completedExercises: [],
      errorLog: [],
      continuum: Continuum.createInitial(activeAxes),
      reflection: {
        confidence: null,
        note: ''
      },
      targeted: null,
      assemblyCompleted: false,
      assemblyPlaced: [],
      assemblyOrder: null
    };
  }

  function startTargetedTraining(session, axis) {
    session.view = 'game';
    if (session.mode === 'problemes' && OpComb.Problems) {
      const problems = OpComb.Problems.generateTargetedProblems(axis, session.config, 3);
      session.targeted = {
        active: true,
        axis,
        exercises: problems.map((p) => p.ast),
        problems,
        index: 0
      };
      const firstProb = problems[0];
      session.currentExercise = createExerciseState(firstProb.ast, {
        story: firstProb.story,
        question: firstProb.question,
        unit: firstProb.unit,
        options: firstProb.options
      });
    } else {
      const exercises = Generator.generateTargetedExercises(axis, session.config, 3);
      const firstAst = exercises[0];
      session.targeted = {
        active: true,
        axis,
        exercises,
        problems: null,
        index: 0
      };
      session.currentExercise = createExerciseState(firstAst, null);
    }
    saveSession(session);
    return session;
  }

  function advanceAfterExerciseComplete(session) {
    const ex = session.currentExercise;
    const isTargeted = Boolean(session.targeted && session.targeted.active);
    const ch = isTargeted
      ? { title: 'Entrenament Dirigit' }
      : session.challenges[session.currentChallengeIdx];

    session.completedExercises.push({
      challengeTitle: ch ? ch.title : 'Repte',
      initialExpr: ex.initialExpr,
      finalValue: AST.evaluate(ex.currentAst),
      steps: ex.steps.slice(),
      hadAnyHint: ex.hadAnyHint,
      targeted: isTargeted,
      problemStory: ex.problem ? ex.problem.story : null,
      problemQuestion: ex.problem ? ex.problem.question : null,
      problemUnit: ex.problem ? ex.problem.unit : null
    });

    if (isTargeted) {
      const nextIdx = session.targeted.index + 1;
      if (nextIdx >= session.targeted.exercises.length) {
        session.targeted = null;
        session.view = 'report';
        saveSession(session);
        return { event: 'targeted_done' };
      }
      session.targeted.index = nextIdx;
      const nextProb = session.targeted.problems && session.targeted.problems[nextIdx];
      if (nextProb) {
        session.currentExercise = createExerciseState(nextProb.ast, {
          story: nextProb.story,
          question: nextProb.question,
          unit: nextProb.unit,
          options: nextProb.options
        });
      } else {
        const nextAst = session.targeted.exercises[nextIdx];
        session.currentExercise = createExerciseState(nextAst, null);
      }
      saveSession(session);
      return { event: 'next_exercise' };
    }

    const nextExIdx = session.currentExerciseIdx + 1;
    if (nextExIdx < session.config.exercisesPerChallenge) {
      session.currentExerciseIdx = nextExIdx;
      const seenSet = new Set(session.seenExpressions || []);
      session.currentExercise = generateExerciseStateForChallenge(
        session.mode,
        session.challenges[session.currentChallengeIdx],
        seenSet
      );
      session.seenExpressions = Array.from(seenSet);
      saveSession(session);
      return { event: 'next_exercise' };
    }

    // Repte completat -> atorguem trofeu!
    const earnedIdx = session.currentChallengeIdx;
    if (!session.trophies.includes(earnedIdx)) {
      session.trophies.push(earnedIdx);
    }

    const nextChIdx = session.currentChallengeIdx + 1;
    if (nextChIdx >= session.challenges.length) {
      session.view = 'assembly';
      saveSession(session);
      return { event: 'session_done', trophyIdx: earnedIdx };
    }

    session.currentChallengeIdx = nextChIdx;
    session.currentExerciseIdx = 0;
    const seenSet = new Set(session.seenExpressions || []);
    session.currentExercise = generateExerciseStateForChallenge(
      session.mode,
      session.challenges[nextChIdx],
      seenSet
    );
    session.seenExpressions = Array.from(seenSet);
    saveSession(session);
    return { event: 'challenge_done', trophyIdx: earnedIdx };
  }

  function saveSession(session) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      }
    } catch (_err) {
      // Ignora errors de quota o mode privat
    }
  }

  function loadSession() {
    try {
      if (!global.localStorage) return null;
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      const isReasoning = parsed.mode === 'parentesis' || parsed.mode === 'error';
      if (!isReasoning && !parsed.currentExercise) return null;
      if (isReasoning && (!parsed.reasoning || !Array.isArray(parsed.reasoning.exercises))) return null;

      if (parsed.currentExercise) {
        if (parsed.currentExercise.initialAst && hasMissingIds(parsed.currentExercise.initialAst)) {
          parsed.currentExercise.initialAst = AST.assignIds(parsed.currentExercise.initialAst);
        }
        if (parsed.currentExercise.currentAst && hasMissingIds(parsed.currentExercise.currentAst)) {
          parsed.currentExercise.currentAst = AST.assignIds(parsed.currentExercise.currentAst);
          parsed.currentExercise.selectedNodeId = null;
        }
        if (parsed.currentExercise.hierarchyScoredThisStep === undefined) {
          parsed.currentExercise.hierarchyScoredThisStep = false;
        }
        if (parsed.currentExercise.problem) {
          parsed.currentExercise.problem.solved = Boolean(parsed.currentExercise.problem.solved);
          if (!Array.isArray(parsed.currentExercise.problem.discardedIndices)) {
            parsed.currentExercise.problem.discardedIndices = [];
          }
        } else {
          parsed.currentExercise.problem = null;
        }
      }
      parsed.assemblyCompleted = Boolean(parsed.assemblyCompleted);
      parsed.assemblyPlaced = Array.isArray(parsed.assemblyPlaced) ? parsed.assemblyPlaced : [];
      if (!Array.isArray(parsed.assemblyOrder)) {
        parsed.assemblyOrder = null;
      }
      return parsed;
    } catch (_err) {
      return null;
    }
  }

  function clearSavedSession() {
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_err) {
      // Ignora
    }
  }

  const MAX_IMPORT_BYTES = 512 * 1024;
  const VALID_VIEWS = new Set(['game', 'reasoning', 'assembly', 'report']);
  const VALID_OPS = new Set(['+', '-', '*', '/']);
  const VALID_CONFIDENCE = new Set(['segur', 'proces', 'ajuda']);

  function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
  }

  function cleanStr(v, maxLen) {
    return typeof v === 'string' ? v.slice(0, maxLen) : '';
  }

  function clampInt(v, min, max, fallback) {
    return Number.isInteger(v) && v >= min && v <= max ? v : fallback;
  }

  function sanitizeAstNode(node, depth) {
    if (!isPlainObject(node) || depth > 12) return null;
    if (node.type === 'num') {
      if (!Number.isInteger(node.value) || node.value < 0 || node.value > 200) return null;
      return { type: 'num', value: node.value };
    }
    if (node.type === 'bin') {
      if (!VALID_OPS.has(node.op)) return null;
      const left = sanitizeAstNode(node.left, depth + 1);
      const right = sanitizeAstNode(node.right, depth + 1);
      if (!left || !right) return null;
      return { type: 'bin', op: node.op, left, right };
    }
    if (node.type === 'pow') {
      if (node.exp !== 2 && node.exp !== 3) return null;
      const base = sanitizeAstNode(node.base, depth + 1);
      if (!base) return null;
      return { type: 'pow', base, exp: node.exp };
    }
    if (node.type === 'sqrt') {
      const arg = sanitizeAstNode(node.arg, depth + 1);
      if (!arg) return null;
      return { type: 'sqrt', arg };
    }
    if (node.type === 'paren') {
      const inner = sanitizeAstNode(node.inner, depth + 1);
      if (!inner) return null;
      return { type: 'paren', inner };
    }
    return null;
  }

  function sanitizeValidatedAst(rawNode) {
    const clean = sanitizeAstNode(rawNode, 0);
    if (!clean) return null;
    if (!AST.validate(clean, 200)) return null;
    return AST.assignIds(clean);
  }

  function sanitizeContinuum(rawCont, activeAxesSet) {
    const clean = Continuum.createInitial(activeAxesSet);
    if (!isPlainObject(rawCont)) return clean;
    for (const meta of Continuum.AXES_META) {
      if (!Object.prototype.hasOwnProperty.call(rawCont, meta.id)) continue;
      const rawAxis = rawCont[meta.id];
      if (!isPlainObject(rawAxis)) continue;
      const recent = Array.isArray(rawAxis.recent)
        ? rawAxis.recent.slice(-8).map((b) => Boolean(b))
        : [];
      const totalAttempts = clampInt(rawAxis.totalAttempts, 0, 10000, recent.length);
      const totalCorrect = clampInt(rawAxis.totalCorrect, 0, totalAttempts, recent.filter(Boolean).length);
      clean[meta.id] = {
        recent,
        totalAttempts,
        totalCorrect,
        active: typeof rawAxis.active === 'boolean' ? rawAxis.active : activeAxesSet.has(meta.id)
      };
    }
    return clean;
  }

  function sanitizeExerciseSteps(rawSteps) {
    if (!Array.isArray(rawSteps)) return [];
    const out = [];
    for (const st of rawSteps.slice(0, 25)) {
      if (!isPlainObject(st)) continue;
      out.push({
        expr: cleanStr(st.expr, 180),
        opText: cleanStr(st.opText, 120),
        result: clampInt(st.result, -10000, 10000, 0),
        hadHint: Boolean(st.hadHint)
      });
    }
    return out;
  }

  function sanitizeProblemMeta(rawProb) {
    if (!isPlainObject(rawProb)) return null;
    const story = cleanStr(rawProb.story, 320);
    const question = cleanStr(rawProb.question, 220);
    const unit = cleanStr(rawProb.unit, 40);
    const solved = Boolean(rawProb.solved);
    const discardedIndices = Array.isArray(rawProb.discardedIndices)
      ? Array.from(new Set(rawProb.discardedIndices.filter((n) => Number.isInteger(n) && n >= 0 && n <= 2)))
      : [];
    const options = [];
    if (Array.isArray(rawProb.options)) {
      for (const opt of rawProb.options.slice(0, 3)) {
        if (!isPlainObject(opt)) continue;
        options.push({
          exprPlain: cleanStr(opt.exprPlain, 160),
          isCorrect: Boolean(opt.isCorrect),
          feedbackTitle: cleanStr(opt.feedbackTitle, 120),
          feedbackMsg: cleanStr(opt.feedbackMsg, 260)
        });
      }
    }
    if (!solved && (options.length !== 3 || !options.some((o) => o.isCorrect))) {
      return null;
    }
    return {
      story,
      question,
      unit,
      solved,
      discardedIndices,
      options
    };
  }

  function sanitizeCurrentExercise(rawEx) {
    if (!isPlainObject(rawEx)) return null;
    const initialAst = sanitizeValidatedAst(rawEx.initialAst);
    const currentAst = sanitizeValidatedAst(rawEx.currentAst);
    if (!initialAst || !currentAst) return null;

    let problem = null;
    if (rawEx.problem !== null && rawEx.problem !== undefined) {
      problem = sanitizeProblemMeta(rawEx.problem);
      if (!problem) return null;
    }

    return {
      initialAst,
      currentAst,
      initialExpr: AST.toPlainString(initialAst),
      steps: sanitizeExerciseSteps(rawEx.steps),
      selectedNodeId: null,
      hadErrorInCurrentStep: Boolean(rawEx.hadErrorInCurrentStep),
      hierarchyScoredThisStep: Boolean(rawEx.hierarchyScoredThisStep),
      hadAnyHint: Boolean(rawEx.hadAnyHint),
      problem
    };
  }

  function sanitizeReasoningState(rawR, mode) {
    if (!isPlainObject(rawR) || !Array.isArray(rawR.exercises) || rawR.exercises.length === 0) {
      return null;
    }
    const cleanExercises = [];
    for (const p of rawR.exercises.slice(0, 20)) {
      if (!isPlainObject(p)) return null;
      if (mode === 'parentesis') {
        if (!Array.isArray(p.terms) || p.terms.length < 2 || p.terms.length > 8) return null;
        if (!Array.isArray(p.ops) || p.ops.length !== p.terms.length - 1) return null;
        if (!Number.isInteger(p.target) || p.target < 0 || p.target > 500) return null;
        const terms = [];
        for (const t of p.terms) {
          if (!isPlainObject(t) || !Number.isInteger(t.value) || t.value < 0 || t.value > 200) return null;
          terms.push({
            label: cleanStr(t.label, 24) || String(t.value),
            value: t.value
          });
        }
        const ops = [];
        for (const op of p.ops) {
          if (!VALID_OPS.has(op)) return null;
          ops.push(op);
        }
        cleanExercises.push({
          kind: 'paren',
          terms,
          ops,
          target: p.target,
          exprPlain: cleanStr(p.exprPlain, 160),
          solution: isPlainObject(p.solution)
            ? {
                start: clampInt(p.solution.start, 0, terms.length - 2, 0),
                end: clampInt(p.solution.end, 1, terms.length - 1, 1)
              }
            : null,
          hint: cleanStr(p.hint, 240)
        });
      } else {
        if (!Array.isArray(p.buggySteps) || p.buggySteps.length === 0 || p.buggySteps.length > 10) return null;
        if (!Array.isArray(p.options) || p.options.length < 2 || p.options.length > 5) return null;
        if (!Array.isArray(p.correctSteps) || p.correctSteps.length === 0 || p.correctSteps.length > 10) return null;
        const bugStepIdx = clampInt(p.bugStepIdx, 0, p.buggySteps.length - 1, -1);
        if (bugStepIdx < 0) return null;
        const buggySteps = p.buggySteps.map((s) => ({
          expr: isPlainObject(s) ? cleanStr(s.expr, 160) : '',
          note: isPlainObject(s) ? cleanStr(s.note, 140) : ''
        }));
        const correctSteps = p.correctSteps.map((s) => ({
          expr: isPlainObject(s) ? cleanStr(s.expr, 160) : '',
          note: isPlainObject(s) ? cleanStr(s.note, 140) : ''
        }));
        const options = p.options.map((o) => ({
          text: isPlainObject(o) ? cleanStr(o.text, 220) : '',
          isCorrect: isPlainObject(o) ? Boolean(o.isCorrect) : false
        }));
        if (!options.some((o) => o.isCorrect)) return null;
        cleanExercises.push({
          kind: 'error',
          initialExpr: cleanStr(p.initialExpr, 160),
          buggySteps,
          bugStepIdx,
          options,
          correctSteps,
          correctFinal: clampInt(p.correctFinal, 0, 500, 0),
          explanation: cleanStr(p.explanation, 280),
          axis: cleanStr(p.axis, 30) || 'jerarquia'
        });
      }
    }

    const index = clampInt(rawR.index, 0, cleanExercises.length - 1, 0);
    return {
      mode,
      exercises: cleanExercises,
      index,
      completedCurrent: Boolean(rawR.completedCurrent),
      hadHintCurrent: Boolean(rawR.hadHintCurrent),
      startTermIdx: Number.isInteger(rawR.startTermIdx) ? rawR.startTermIdx : null,
      endTermIdx: Number.isInteger(rawR.endTermIdx) ? rawR.endTermIdx : null,
      bugFound: Boolean(rawR.bugFound)
    };
  }

  function sanitizeImportedSession(raw) {
    if (!isPlainObject(raw)) return null;

    const rawCfg = isPlainObject(raw.config) ? raw.config : {};
    const config = normalizeConfig(rawCfg);
    const mode = VALID_MODES.has(raw.mode) ? raw.mode : config.mode;
    config.mode = mode;

    const isReasoning = mode === 'parentesis' || mode === 'error';
    let view = VALID_VIEWS.has(raw.view) ? raw.view : isReasoning ? 'reasoning' : 'game';
    if (isReasoning && view !== 'report') view = 'reasoning';
    if (!isReasoning && view === 'reasoning') view = 'game';

    const activeAxes = getActiveAxesForConfig(config);
    if (mode === 'parentesis') activeAxes.add('parentesis');
    const continuum = sanitizeContinuum(raw.continuum, activeAxes);

    const completedExercises = [];
    if (Array.isArray(raw.completedExercises)) {
      for (const item of raw.completedExercises.slice(0, 120)) {
        if (!isPlainObject(item)) continue;
        completedExercises.push({
          challengeTitle: cleanStr(item.challengeTitle, 80) || 'Repte',
          initialExpr: cleanStr(item.initialExpr, 180),
          finalValue: clampInt(item.finalValue, -10000, 10000, 0),
          steps: sanitizeExerciseSteps(item.steps),
          hadAnyHint: Boolean(item.hadAnyHint),
          targeted: Boolean(item.targeted),
          problemStory: item.problemStory ? cleanStr(item.problemStory, 320) : null,
          problemQuestion: item.problemQuestion ? cleanStr(item.problemQuestion, 220) : null,
          problemUnit: item.problemUnit ? cleanStr(item.problemUnit, 40) : null
        });
      }
    }

    const errorLog = [];
    if (Array.isArray(raw.errorLog)) {
      for (const err of raw.errorLog.slice(0, 200)) {
        if (!isPlainObject(err)) continue;
        errorLog.push({
          code: cleanStr(err.code, 40),
          kind: cleanStr(err.kind, 30),
          axis: cleanStr(err.axis, 30),
          expr: cleanStr(err.expr, 160),
          detail: cleanStr(err.detail, 200)
        });
      }
    }

    const rawRefl = isPlainObject(raw.reflection) ? raw.reflection : {};
    const reflection = {
      confidence: VALID_CONFIDENCE.has(rawRefl.confidence) ? rawRefl.confidence : null,
      note: cleanStr(rawRefl.note, 160)
    };

    if (isReasoning) {
      const reasoning = sanitizeReasoningState(raw.reasoning, mode);
      if (!reasoning) return null;
      return {
        version: 1,
        view,
        mode,
        config,
        challenges: [],
        currentChallengeIdx: 0,
        currentExerciseIdx: 0,
        seenExpressions: [],
        currentExercise: null,
        reasoning,
        trophies: [],
        completedExercises,
        errorLog,
        continuum,
        reflection,
        targeted: null,
        assemblyCompleted: false,
        assemblyPlaced: [],
        assemblyOrder: null
      };
    }

    const challenges = Generator.getChallengesForConfig(config);
    const maxCh = challenges.length - 1;
    const currentChallengeIdx = clampInt(raw.currentChallengeIdx, 0, maxCh, 0);
    const currentExerciseIdx = clampInt(raw.currentExerciseIdx, 0, config.exercisesPerChallenge - 1, 0);

    const trophies = Array.isArray(raw.trophies)
      ? Array.from(new Set(raw.trophies.filter((n) => Number.isInteger(n) && n >= 0 && n <= maxCh)))
      : [];

    const assemblyPlaced = Array.isArray(raw.assemblyPlaced)
      ? Array.from(new Set(raw.assemblyPlaced.filter((n) => Number.isInteger(n) && n >= 0 && n <= maxCh)))
      : [];

    let assemblyOrder = null;
    if (Array.isArray(raw.assemblyOrder) && raw.assemblyOrder.length === challenges.length) {
      const uniq = new Set(raw.assemblyOrder.filter((n) => Number.isInteger(n) && n >= 0 && n <= maxCh));
      if (uniq.size === challenges.length) {
        assemblyOrder = raw.assemblyOrder.slice();
      }
    }

    let currentExercise = sanitizeCurrentExercise(raw.currentExercise);
    if (!currentExercise) {
      if (view === 'game') return null;
      currentExercise = generateExerciseStateForChallenge(mode, challenges[currentChallengeIdx], new Set());
    }

    const seenExpressions = Array.isArray(raw.seenExpressions)
      ? raw.seenExpressions.filter((s) => typeof s === 'string').slice(0, 120).map((s) => s.slice(0, 180))
      : [];

    return {
      version: 1,
      view,
      mode,
      config,
      challenges,
      currentChallengeIdx,
      currentExerciseIdx,
      seenExpressions,
      currentExercise,
      trophies,
      completedExercises,
      errorLog,
      continuum,
      reflection,
      targeted: null,
      assemblyCompleted: Boolean(raw.assemblyCompleted),
      assemblyPlaced,
      assemblyOrder
    };
  }

  function exportBackupPayload(session, album) {
    return {
      app: 'operacions-combinades',
      formatVersion: 1,
      appVersion: '3.0',
      exportedAt: new Date().toISOString(),
      session: session || null,
      album: OpComb.Album ? OpComb.Album.sanitizeAlbum(album) : null
    };
  }

  function buildBackupFilename(session) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    if (session && session.config) {
      const c = VALID_COURSES.has(session.config.course) ? session.config.course : '6e';
      const t = VALID_THEMES.has(session.config.themeId) ? session.config.themeId : 'cosmos';
      return `operacions-combinades-${c}-${t}-${dateStr}.json`;
    }
    return `operacions-combinades-album-${dateStr}.json`;
  }

  function parseImportedBackup(rawText) {
    if (typeof rawText !== 'string' || rawText.trim().length === 0) {
      return { ok: false, error: 'El fitxer seleccionat està buit.' };
    }
    if (rawText.length > MAX_IMPORT_BYTES) {
      return { ok: false, error: 'El fitxer és massa gran (màxim 512 KB).' };
    }

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (_err) {
      return { ok: false, error: 'El fitxer no té un format JSON vàlid.' };
    }

    if (!isPlainObject(parsed)) {
      return { ok: false, error: 'El contingut del fitxer JSON no és vàlid.' };
    }

    if (parsed.app !== undefined && parsed.app !== 'operacions-combinades') {
      return { ok: false, error: 'Aquest fitxer no pertany a Operacions Combinades.' };
    }

    let rawSession = null;
    let rawAlbum = null;

    if (
      parsed.app === 'operacions-combinades' ||
      Object.prototype.hasOwnProperty.call(parsed, 'session') ||
      Object.prototype.hasOwnProperty.call(parsed, 'album')
    ) {
      rawSession = Object.prototype.hasOwnProperty.call(parsed, 'session') ? parsed.session : null;
      rawAlbum = Object.prototype.hasOwnProperty.call(parsed, 'album') ? parsed.album : null;
    } else if (parsed.version === 1) {
      rawSession = parsed;
    } else {
      return { ok: false, error: 'Format de còpia desconegut.' };
    }

    let cleanSession = null;
    if (rawSession !== null && rawSession !== undefined) {
      cleanSession = sanitizeImportedSession(rawSession);
      if (!cleanSession) {
        return { ok: false, error: 'Les dades de la sessió del fitxer no són vàlides o estan malmeses.' };
      }
    }

    let cleanAlbum = null;
    if (rawAlbum !== null && rawAlbum !== undefined) {
      if (!isPlainObject(rawAlbum)) {
        return { ok: false, error: 'Les dades de l’àlbum del fitxer no són vàlides.' };
      }
      cleanAlbum = OpComb.Album ? OpComb.Album.sanitizeAlbum(rawAlbum) : null;
    }

    if (!cleanSession && !cleanAlbum) {
      return { ok: false, error: 'El fitxer no conté cap sessió ni àlbum per importar.' };
    }

    return {
      ok: true,
      session: cleanSession,
      album: cleanAlbum
    };
  }

  OpComb.Session = {
    STORAGE_KEY,
    MAX_IMPORT_BYTES,
    getActiveAxesForConfig,
    normalizeConfig,
    parseUrlConfig,
    buildShareUrl,
    createExerciseState,
    generateExerciseStateForChallenge,
    createSession,
    createReasoningSession,
    startTargetedTraining,
    advanceAfterExerciseComplete,
    saveSession,
    loadSession,
    clearSavedSession,
    exportBackupPayload,
    buildBackupFilename,
    parseImportedBackup
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
