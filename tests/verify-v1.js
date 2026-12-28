'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

// Carrega tots els mòduls de lògica i estat com al navegador
require(path.join(ROOT, 'js/math/ast.js'));
require(path.join(ROOT, 'js/math/generator.js'));
require(path.join(ROOT, 'js/math/problems.js'));
require(path.join(ROOT, 'js/math/hints.js'));
require(path.join(ROOT, 'js/math/reasoning.js'));
require(path.join(ROOT, 'js/themes.js'));
require(path.join(ROOT, 'js/state/continuum.js'));
require(path.join(ROOT, 'js/state/album.js'));
require(path.join(ROOT, 'js/state/session.js'));
require(path.join(ROOT, 'js/ui/speech.js'));
require(path.join(ROOT, 'js/ui/confetti.js'));

const { AST, Generator, Problems, Hints, Reasoning, Themes, Continuum, Album, Session, Speech, Confetti } = globalThis.OpComb;

console.log('1. Comprovant integritat d’index.html i peu de pàgina obligatori...');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
assert(html.includes('Operacions Combinades v3.0'), 'Falta nom i versió al peu de pàgina');
assert(html.includes('© 2026 David Cordones'), 'Falta atribució obligatòria');
assert(html.includes('AGPL v3') && html.includes('https://www.gnu.org/licenses/agpl-3.0.html'), 'Falta llicència AGPL v3');
assert(html.includes('CC BY-SA 4.0') && html.includes('https://creativecommons.org/licenses/by-sa/4.0/'), 'Falta llicència CC BY-SA 4.0');
assert(!html.includes('Aquesta obra està sota llicència'), 'Text redundant al peu de pàgina');
assert(html.includes('href="favicon.svg"'), 'Falta enllaç a favicon.svg');
assert(fs.existsSync(path.join(ROOT, 'favicon.svg')), 'Fitxer favicon.svg no trobat');
assert(fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8').includes('<svg'), 'favicon.svg no conté SVG vàlid');

// Verifica que tots els CSS, JS i recursos locals referenciats existeixen i usen rutes relatives (compatibles amb GitHub Pages)
const localRefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((u) => !u.startsWith('http://') && !u.startsWith('https://') && !u.startsWith('#'));
for (const ref of localRefs) {
  assert(!ref.startsWith('/'), 'Ruta absoluta incompatible amb subdirectori de GitHub Pages: ' + ref);
}
const assetRefs = [...html.matchAll(/(?:href|src)="(css\/[^"]+|js\/[^"]+)"/g)].map((m) => m[1]);
assert(assetRefs.length >= 15, 'Nombre inesperat de referències locals');
for (const rel of assetRefs) {
  const cleanRel = rel.split('?')[0];
  const full = path.join(ROOT, cleanRel);
  assert(fs.existsSync(full), 'Fitxer referenciat no trobat: ' + rel);
}

console.log('2. Comprovant les 5 temàtiques, els 6 trofeus i els plànols de muntatge...');
const themes = Themes.getAllThemes();
assert.strictEqual(themes.length, 5, 'Hi ha d’haver 5 temàtiques');
for (const t of themes) {
  assert.strictEqual(t.trophies.length, 6, `La temàtica ${t.id} ha de tenir 6 trofeus`);
  for (const tr of t.trophies) {
    assert(tr.svg.includes('<svg'), `Trofeu ${tr.id} sense SVG`);
  }
  assert(t.assembly && t.assembly.blueprintSvg.includes('<svg'), `Temàtica ${t.id} sense blueprintSvg`);
  assert(t.assembly && t.assembly.finalSvg.includes('<svg'), `Temàtica ${t.id} sense finalSvg`);
  assert.strictEqual(t.assembly.slots.length, 6, `Temàtica ${t.id} ha de tenir 6 ranures`);
}

console.log('3. Stress-test del generador i resolució en cascada (1.200 exercicis)...');
const configs = [
  { course: '5e', themeId: 'cosmos', exercisesPerChallenge: 3 },
  { course: '6e', themeId: 'lab', exercisesPerChallenge: 3 },
  { course: 'custom', themeId: 'expedicio', exercisesPerChallenge: 3, customOps: { mult_div: false, parentesis: true, potencies: false, arrels: false } },
  { course: 'custom', themeId: 'codi', exercisesPerChallenge: 3, customOps: { mult_div: true, parentesis: false, potencies: true, arrels: true } },
  { course: 'custom', themeId: 'classic', exercisesPerChallenge: 3, customOps: { mult_div: true, parentesis: true, potencies: false, arrels: true } }
];

let totalSolved = 0;
for (const cfg of configs) {
  const challenges = Generator.getChallengesForConfig(cfg);
  const seen = new Set();
  for (const ch of challenges) {
    for (let i = 0; i < 60; i++) {
      const ast = Generator.generateExercise(ch, seen);
      assert(AST.validate(ast, 200), `Expressió invàlida a ${ch.level}: ${AST.toPlainString(ast)}`);
      const directVal = AST.evaluate(ast);
      assert(Number.isInteger(directVal) && directVal >= 0 && directVal <= 200, `Valor fora de rang: ${directVal}`);

      // Resol pas a pas en cascada seguint getValidNextIds
      let cur = AST.assignIds(ast);
      let guard = 0;
      while (cur.type !== 'num') {
        guard++;
        assert(guard < 20, 'Massa passos en cascada');
        const validIds = AST.getValidNextIds(cur);
        assert(validIds.size >= 1, `Sense operacions vàlides a: ${AST.toPlainString(cur)}`);
        const nextId = Array.from(validIds)[0];
        const { byId } = AST.getOperationInfo(cur);
        const info = byId.get(nextId);
        assert(info && info.isReady, 'El node seleccionat no està llest');
        assert(Number.isInteger(info.value) && info.value >= 0 && info.value <= 200, 'Resultat intermedi fora de rang');
        cur = AST.replaceNode(cur, nextId, info.value);
      }
      assert.strictEqual(cur.value, directVal, 'La cascada no coincideix amb evaluate()');
      totalSolved++;
    }
  }
}

// També provem generateTargetedExercises per als 6 eixos
for (const axis of ['jerarquia', 'parentesis', 'potencies', 'arrels', 'mult_div', 'sum_rest']) {
  const list = Generator.generateTargetedExercises(axis, { course: '6e' }, 5);
  assert.strictEqual(list.length, 5);
  for (const ast of list) {
    assert(AST.validate(ast, 200), `Targeted ${axis} invàlid`);
  }
}
console.log(`   -> ${totalSolved} exercicis generats, validats i resolts en cascada al 100%!`);

console.log('4. Comprovant diagnòstics formatius (jerarquia i càlcul)...');
// Cas 1: 10 - 4 + 2 -> clicar '+' abans que '-' ha de detectar left_to_right_as
{
  const ast = AST.assignIds(AST.bin('+', AST.bin('-', AST.num(10), AST.num(4)), AST.num(2)));
  const plusId = ast.id;
  const diag = Hints.diagnoseHierarchyError(ast, plusId);
  assert.strictEqual(diag.code, 'left_to_right_as');
}

// Cas 2: 3 + 4 * 2 -> clicar '+' ha de detectar md_before_as
{
  const ast = AST.assignIds(AST.bin('+', AST.num(3), AST.bin('*', AST.num(4), AST.num(2))));
  const diag = Hints.diagnoseHierarchyError(ast, ast.id);
  assert.strictEqual(diag.code, 'md_before_as');
}

// Cas 3: (3 + 4) * 2 -> clicar '*' ha de detectar paren_first
{
  const ast = AST.assignIds(AST.bin('*', AST.paren(AST.bin('+', AST.num(3), AST.num(4))), AST.num(2)));
  const diag = Hints.diagnoseHierarchyError(ast, ast.id);
  assert.strictEqual(diag.code, 'paren_first');
  assert.strictEqual(diag.extraAxis, 'parentesis');
}

// Cas 4: 3^2 escrit com 6 -> pow_mult_trap
{
  const pNode = AST.pow(AST.num(3), 2);
  const diag = Hints.diagnoseCalculationError(pNode, 6);
  assert.strictEqual(diag.code, 'pow_mult_trap');
}

// Cas 5: sqrt(16) escrit com 8 -> sqrt_half_trap
{
  const sNode = AST.sqrt(AST.num(16));
  const diag = Hints.diagnoseCalculationError(sNode, 8);
  assert.strictEqual(diag.code, 'sqrt_half_trap');
}

console.log('5. Comprovant el model del Contínuum (mentalitat de creixement)...');
{
  const cState = Continuum.createInitial(new Set(['jerarquia', 'potencies', 'sum_rest']));
  let snap = Continuum.getSnapshot(cState);
  assert.strictEqual(snap.find((a) => a.id === 'potencies').stage.id, 'unexplored');

  // Falla 2 cops al principi i després encerta 6 cops seguits -> ha d'arribar a Dominat
  Continuum.recordAttempt(cState, 'potencies', false);
  Continuum.recordAttempt(cState, 'potencies', false);
  for (let i = 0; i < 6; i++) Continuum.recordAttempt(cState, 'potencies', true);
  snap = Continuum.getSnapshot(cState);
  assert.strictEqual(snap.find((a) => a.id === 'potencies').stage.id, 'mastered');
}

console.log('6. Comprovant flux de sessió complet i regressió d’IDs / renderitzat...');
function assertAstHasIds(node) {
  assert(node && typeof node.id === 'string' && node.id.length > 0, 'Node sense ID: ' + JSON.stringify(node));
  if (node.type === 'bin') {
    assertAstHasIds(node.left);
    assertAstHasIds(node.right);
  } else if (node.type === 'pow') {
    assertAstHasIds(node.base);
  } else if (node.type === 'sqrt') {
    assertAstHasIds(node.arg);
  } else if (node.type === 'paren') {
    assertAstHasIds(node.inner);
  }
}

{
  const sess = Session.createSession({ course: '5e', themeId: 'cosmos', exercisesPerChallenge: 2 });
  assert.strictEqual(sess.challenges.length, 5);
  assertAstHasIds(sess.currentExercise.currentAst);
  assert(!AST.renderHtml(sess.currentExercise.currentAst).includes('undefined'), 'renderHtml conté undefined en createSession');
  assert(AST.getValidNextIds(sess.currentExercise.currentAst).size >= 1);
  for (const vid of AST.getValidNextIds(sess.currentExercise.currentAst)) {
    assert.strictEqual(typeof vid, 'string');
    assert.notStrictEqual(vid, 'undefined');
  }

  const res1 = Session.advanceAfterExerciseComplete(sess);
  assert.strictEqual(res1.event, 'next_exercise');
  assertAstHasIds(sess.currentExercise.currentAst);
  assert(!AST.renderHtml(sess.currentExercise.currentAst).includes('undefined'));

  const res2 = Session.advanceAfterExerciseComplete(sess);
  assert.strictEqual(res2.event, 'challenge_done');
  assert.strictEqual(res2.trophyIdx, 0);
  assert.deepStrictEqual(sess.trophies, [0]);
  assertAstHasIds(sess.currentExercise.currentAst);

  Session.startTargetedTraining(sess, 'jerarquia');
  assertAstHasIds(sess.currentExercise.currentAst);
  assert(!AST.renderHtml(sess.currentExercise.currentAst).includes('undefined'));

  // Comprova la transició final cap a 'assembly' en completar tots els reptes
  const sessFull = Session.createSession({ course: '5e', themeId: 'lab', exercisesPerChallenge: 1 });
  assert.strictEqual(sessFull.assemblyCompleted, false);
  assert.deepStrictEqual(sessFull.assemblyPlaced, []);
  let lastOutcome = null;
  for (let i = 0; i < sessFull.challenges.length; i++) {
    lastOutcome = Session.advanceAfterExerciseComplete(sessFull);
  }
  assert.strictEqual(lastOutcome.event, 'session_done');
  assert.strictEqual(sessFull.view, 'assembly');
  assert.strictEqual(sessFull.trophies.length, sessFull.challenges.length);
}

console.log('7. Comprovant saneig de localStorage antic, dobles parèntesis i parèntesis independents...');
{
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };

  const broken = Session.createSession({ course: '6e', themeId: 'lab', exercisesPerChallenge: 3 });
  // Simulem una sessió antiga guardada sense IDs a currentAst ni initialAst
  function stripIds(node) {
    const copy = Object.assign({}, node);
    delete copy.id;
    if (copy.left) copy.left = stripIds(copy.left);
    if (copy.right) copy.right = stripIds(copy.right);
    if (copy.base) copy.base = stripIds(copy.base);
    if (copy.arg) copy.arg = stripIds(copy.arg);
    if (copy.inner) copy.inner = stripIds(copy.inner);
    return copy;
  }
  broken.currentExercise.initialAst = stripIds(broken.currentExercise.initialAst);
  broken.currentExercise.currentAst = stripIds(broken.currentExercise.currentAst);
  broken.currentExercise.selectedNodeId = 'undefined';
  Session.saveSession(broken);

  const repaired = Session.loadSession();
  assert(repaired, 'loadSession ha de recuperar la sessió');
  assertAstHasIds(repaired.currentExercise.initialAst);
  assertAstHasIds(repaired.currentExercise.currentAst);
  assert.strictEqual(repaired.currentExercise.selectedNodeId, null);
  assert(!AST.renderHtml(repaired.currentExercise.currentAst).includes('undefined'));
  delete globalThis.localStorage;
}

{
  const powParen = AST.assignIds(AST.pow(AST.paren(AST.bin('+', AST.num(3), AST.num(4))), 2));
  assert.strictEqual(AST.toPlainString(powParen), '(3 + 4)²');
  assert(!AST.renderHtml(powParen).includes('(('));

  const sqrtParen = AST.assignIds(AST.sqrt(AST.paren(AST.bin('+', AST.num(9), AST.num(16)))));
  assert.strictEqual(AST.toPlainString(sqrtParen), '√(9 + 16)');
  assert(!AST.renderHtml(sqrtParen).includes('(('));

  const leftParenInner = AST.bin('+', AST.num(4), AST.num(3));
  const rightParenInner = AST.bin('-', AST.num(9), AST.num(5));
  const mulNode = AST.bin('*', AST.paren(leftParenInner), AST.paren(rightParenInner));
  const fullAst = AST.assignIds(AST.bin('-', mulNode, AST.sqrt(AST.num(36))));
  const valid = AST.getValidNextIds(fullAst);
  const { list } = AST.getOperationInfo(fullAst);
  const leftId = list.find((i) => i.opType === '+' && i.parenDepth === 1).id;
  const rightId = list.find((i) => i.opType === '-' && i.parenDepth === 1).id;
  const mulId = list.find((i) => i.opType === '*').id;
  const sqrtId = list.find((i) => i.opType === 'sqrt').id;
  assert(valid.has(leftId), 'Ha d’acceptar (4 + 3)');
  assert(valid.has(rightId), 'Ha d’acceptar (9 − 5)');
  assert(!valid.has(mulId), 'No pot acceptar × abans dels parèntesis');
  assert(!valid.has(sqrtId), 'No pot acceptar √36 abans dels parèntesis');
}

console.log('8. Comprovant enllaç preconfigurat docent (URL) i modes de raonament (200+200 reptes)...');
{
  const cfg = {
    course: 'custom',
    themeId: 'codi',
    mode: 'parentesis',
    exercisesPerChallenge: 4,
    customOps: { mult_div: true, parentesis: true, potencies: false, arrels: false }
  };
  const urlStr = Session.buildShareUrl('https://elcordones.github.io/operacions-combinades/index.html', cfg);
  const parsed = Session.parseUrlConfig(new URL(urlStr).search);
  assert(parsed, 'parseUrlConfig ha de llegir la URL generada');
  assert.strictEqual(parsed.course, 'custom');
  assert.strictEqual(parsed.themeId, 'codi');
  assert.strictEqual(parsed.mode, 'parentesis');
  assert.strictEqual(parsed.customOps.mult_div, true);
  assert.strictEqual(parsed.customOps.potencies, false);
  assert.strictEqual(Session.parseUrlConfig(''), null);

  const testConfigs = [
    { course: '5e', themeId: 'cosmos', mode: 'parentesis' },
    { course: '6e', themeId: 'lab', mode: 'parentesis' },
    { course: 'custom', themeId: 'classic', mode: 'parentesis', customOps: { mult_div: false, parentesis: true, potencies: false, arrels: false } }
  ];
  let parenCount = 0;
  for (const c of testConfigs) {
    const seen = new Set();
    for (let i = 0; i < 70; i++) {
      const p = Reasoning.generateParenPuzzle(c, seen);
      assert.notStrictEqual(p.valNoParens, p.target, 'El resultat sense parèntesis ha de diferir de target');
      assert.strictEqual(
        Reasoning.evaluateFlatWithParens(p.terms, p.ops, p.solution[0], p.solution[1]),
        p.target,
        'La solució ha d’avaluar exactament a target'
      );
      parenCount++;
    }
  }

  let errCount = 0;
  for (const c of testConfigs) {
    const seen = new Set();
    for (let i = 0; i < 70; i++) {
      const e = Reasoning.generateErrorPuzzle(c, seen);
      assert.notStrictEqual(e.wrongFinal, e.correctFinal, 'El resultat erroni ha de diferir del correcte');
      assert.strictEqual(e.options.length, 3, 'Calen 3 opcions');
      assert.strictEqual(e.options.filter((o) => o.isCorrect).length, 1, 'Exactament 1 opció correcta');
      assert(e.bugStepIdx >= 0 && e.bugStepIdx < e.buggySteps.length);
      errCount++;
    }
  }

  // Persistència sessió de raonament
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  const rSess = Session.createReasoningSession({ course: '6e', themeId: 'expedicio', mode: 'error' });
  assert.strictEqual(rSess.reasoning.exercises.length, 6);
  Session.saveSession(rSess);
  const rLoaded = Session.loadSession();
  assert(rLoaded && rLoaded.mode === 'error' && rLoaded.reasoning.exercises.length === 6);
  delete globalThis.localStorage;

  console.log(`   -> ${parenCount} reptes de parèntesis i ${errCount} de detecció d’errors validats!`);
}

console.log('9. Comprovant V2.1: mini-problemes contextualitzats, URL PDI i confeti (reduced-motion)...');
{
  const probConfigs = [
    { course: '5e', themeId: 'cosmos', mode: 'problemes', exercisesPerChallenge: 3 },
    { course: '6e', themeId: 'lab', mode: 'problemes', exercisesPerChallenge: 3 },
    { course: 'custom', themeId: 'expedicio', mode: 'problemes', exercisesPerChallenge: 3, customOps: { mult_div: false, parentesis: true, potencies: false, arrels: false } },
    { course: 'custom', themeId: 'codi', mode: 'problemes', exercisesPerChallenge: 3, customOps: { mult_div: true, parentesis: false, potencies: true, arrels: true } }
  ];

  let probTotal = 0;
  for (const cfg of probConfigs) {
    const challenges = Generator.getChallengesForConfig(cfg);
    const seen = new Set();
    for (const ch of challenges) {
      for (let i = 0; i < 20; i++) {
        const p = Problems.generateProblem(ch, seen);
        assert(AST.validate(p.ast, 200), `Mini-problema invàlid a ${ch.level}: ${AST.toPlainString(p.ast)}`);
        assert(typeof p.story === 'string' && p.story.length > 10, 'Enunciat massa curt');
        assert(typeof p.question === 'string' && p.question.length > 5, 'Pregunta buida');
        assert(typeof p.unit === 'string' && p.unit.length > 0, 'Unitat buida');
        assert.strictEqual(p.options.length, 3, 'Calen 3 opcions');
        const correctOpts = p.options.filter((o) => o.isCorrect);
        assert.strictEqual(correctOpts.length, 1, 'Exactament 1 opció correcta');
        assert.strictEqual(correctOpts[0].exprPlain, AST.toPlainString(p.ast), 'L’opció correcta ha de coincidir amb AST');
        const uniqueExprs = new Set(p.options.map((o) => o.exprPlain));
        assert.strictEqual(uniqueExprs.size, 3, 'Les 3 opcions han de ser diferents');

        // Resol també la cascada completa del mini-problema
        let cur = AST.assignIds(p.ast);
        const directVal = AST.evaluate(cur);
        let guard = 0;
        while (cur.type !== 'num') {
          guard++;
          assert(guard < 20, 'Massa passos en cascada de mini-problema');
          const validIds = AST.getValidNextIds(cur);
          assert(validIds.size >= 1);
          const nextId = Array.from(validIds)[0];
          const info = AST.getOperationInfo(cur).byId.get(nextId);
          cur = AST.replaceNode(cur, nextId, info.value);
        }
        assert.strictEqual(cur.value, directVal);
        probTotal++;
      }
    }
  }

  for (const axis of ['jerarquia', 'parentesis', 'potencies', 'arrels', 'mult_div', 'sum_rest']) {
    const targetedProbs = Problems.generateTargetedProblems(axis, { course: '6e' }, 3);
    assert.strictEqual(targetedProbs.length, 3);
    for (const tp of targetedProbs) {
      assert(AST.validate(tp.ast, 200), `Targeted problem ${axis} invàlid`);
      assert.strictEqual(tp.options.length, 3);
    }
  }

  // Sessió en mode problemes + persistència + URL compartida + pdi=1
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  const pSess = Session.createSession({ course: '6e', themeId: 'cosmos', mode: 'problemes', exercisesPerChallenge: 4 });
  assert.strictEqual(pSess.mode, 'problemes');
  assert(pSess.currentExercise.problem && pSess.currentExercise.problem.solved === false);
  assert.strictEqual(pSess.currentExercise.problem.options.length, 3);
  Session.saveSession(pSess);
  const pLoaded = Session.loadSession();
  assert(pLoaded && pLoaded.mode === 'problemes' && pLoaded.currentExercise.problem.options.length === 3);

  const adv = Session.advanceAfterExerciseComplete(pSess);
  assert.strictEqual(adv.event, 'next_exercise');
  assert(pSess.completedExercises[0].problemQuestion, 'S’ha de guardar problemQuestion a completedExercises');
  assert(pSess.currentExercise.problem && pSess.currentExercise.problem.solved === false);

  Session.startTargetedTraining(pSess, 'parentesis');
  assert(pSess.currentExercise.problem && pSess.currentExercise.problem.options.length === 3);

  const probUrl = Session.buildShareUrl('https://elcordones.github.io/operacions-combinades/', {
    course: '6e',
    themeId: 'lab',
    mode: 'problemes',
    exercisesPerChallenge: 4
  });
  const parsedProbUrl = Session.parseUrlConfig(new URL(probUrl).search);
  assert.strictEqual(parsedProbUrl.mode, 'problemes');
  assert.strictEqual(parsedProbUrl.exercisesPerChallenge, 4);
  assert.strictEqual(parsedProbUrl.pdi, false);

  const parsedPdiUrl = Session.parseUrlConfig('?curs=5e&mode=problemes&pdi=1');
  assert(parsedPdiUrl && parsedPdiUrl.pdi === true && parsedPdiUrl.mode === 'problemes');
  delete globalThis.localStorage;

  // Confetti amb prefers-reduced-motion: reduce no ha de crear cap canvas
  const prevMatchMedia = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  const launched = Confetti.launch({ themeId: 'cosmos' });
  assert.strictEqual(launched, false, 'Confetti ha de respectar prefers-reduced-motion: reduce');
  globalThis.matchMedia = prevMatchMedia;

  console.log(`   -> ${probTotal} mini-problemes validats i resolts en cascada + URL PDI + Confetti OK!`);
}

console.log('10. Comprovant V3.0: Lectura en veu alta (Speech), Àlbum de 5 elements i Exportació/Importació segura (.json)...');
{
  // 10A. Normalització matemàtica en català + mock Web Speech API
  const spoken = Speech.normalizeMathForSpeech('💡 Recorda: 4² + √25 − 3³ ÷ 9 = 13 i ( )');
  assert(spoken.includes('4 al quadrat'), '4² mal normalitzat: ' + spoken);
  assert(spoken.includes('arrel quadrada de 25'), '√25 mal normalitzat: ' + spoken);
  assert(spoken.includes('3 al cub'), '3³ mal normalitzat: ' + spoken);
  assert(spoken.includes('dividit entre'), '÷ mal normalitzat: ' + spoken);
  assert(spoken.includes('menys'), '− mal normalitzat: ' + spoken);
  assert(spoken.includes('igual a'), '= mal normalitzat: ' + spoken);
  assert(spoken.includes('parèntesis'), '( ) mal normalitzat: ' + spoken);
  assert(!spoken.includes('💡'), 'No ha de deixar emojis decoratius');

  // En Node sense speechSynthesis ha de fer no-op segur
  assert.strictEqual(Speech.isSupported(), false);
  assert.strictEqual(Speech.speak('Hola'), false);

  // Mock Web Speech API
  let lastUtter = null;
  let cancelCount = 0;
  globalThis.SpeechSynthesisUtterance = function (t) {
    this.text = t;
    this.lang = '';
  };
  globalThis.speechSynthesis = {
    speaking: false,
    getVoices: () => [{ lang: 'ca-ES', localService: true, name: 'Català' }],
    speak: (u) => {
      lastUtter = u;
      globalThis.speechSynthesis.speaking = true;
    },
    cancel: () => {
      cancelCount++;
      globalThis.speechSynthesis.speaking = false;
    }
  };
  assert.strictEqual(Speech.isSupported(), true);
  const fakeBtn = {
    dataset: {},
    classList: { add: () => {}, remove: () => {} },
    setAttribute: () => {},
    querySelector: () => ({ textContent: 'Escolta' })
  };
  assert.strictEqual(Speech.speak('Primer 2 × 3', fakeBtn), true);
  assert(lastUtter && lastUtter.lang === 'ca-ES' && lastUtter.text.includes('2 per 3'), 'Utterance ca-ES incorrecta');
  // Segon clic al mateix botó mentre parla -> toggle stop()
  assert.strictEqual(Speech.speak('Primer 2 × 3', fakeBtn), false);
  assert(cancelCount >= 2, 'Toggle del mateix botó ha d’aturar la lectura');
  delete globalThis.speechSynthesis;
  delete globalThis.SpeechSynthesisUtterance;

  // 10B. Àlbum dels 5 elements finals + persistència + fusió
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  Album.clearAlbum();
  assert.strictEqual(Object.keys(Album.loadAlbum().unlocked).length, 0);

  for (const tid of ['cosmos', 'lab', 'expedicio', 'codi', 'classic']) {
    const res = Album.recordUnlock(tid, { course: '6e', mode: 'cascada' });
    assert.strictEqual(res.isNewUnlock, true, `Ha de marcar ${tid} com a nou desbloqueig`);
  }
  const repeat = Album.recordUnlock('cosmos', { course: '5e', mode: 'problemes' });
  assert.strictEqual(repeat.isNewUnlock, false);
  assert.strictEqual(repeat.album.unlocked.cosmos.count, 2);
  assert.strictEqual(repeat.totalUnlocked, 5);

  // Sanejament de localStorage corrupte
  globalThis.localStorage.setItem(Album.ALBUM_KEY, '{corrupt json');
  assert.strictEqual(Object.keys(Album.loadAlbum().unlocked).length, 0);

  // Fusió d'àlbum importat
  Album.recordUnlock('cosmos', { course: '6e', mode: 'cascada' });
  const merged = Album.mergeImportedAlbum({
    version: 1,
    unlocked: {
      cosmos: { unlockedAt: '2026-01-01T10:00:00.000Z', course: '6e', mode: 'cascada', count: 4 },
      codi: { unlockedAt: '2026-05-01T10:00:00.000Z', course: '6e', mode: 'problemes', count: 1 },
      evil: { unlockedAt: '2026-05-01T10:00:00.000Z', count: 9 }
    }
  });
  assert.strictEqual(merged.unlocked.cosmos.count, 4);
  assert.strictEqual(merged.unlocked.cosmos.unlockedAt, '2026-01-01T10:00:00.000Z');
  assert(merged.unlocked.codi && !merged.unlocked.evil, 'Només s’han d’acceptar temes de l’allowlist');

  // 10C. Exportació i importació segura (.json) + àlies ?tema=laboratori
  const labAlias = Session.parseUrlConfig('?curs=6e&tema=laboratori');
  assert.strictEqual(labAlias.themeId, 'lab', 'L’àlies tema=laboratori ha de mapejar a lab');

  const modesToRoundtrip = [
    Session.createSession({ course: '6e', themeId: 'cosmos', mode: 'cascada', exercisesPerChallenge: 3 }),
    Session.createSession({ course: '5e', themeId: 'lab', mode: 'problemes', exercisesPerChallenge: 3 }),
    Session.createReasoningSession({ course: '6e', themeId: 'expedicio', mode: 'parentesis' }),
    Session.createReasoningSession({ course: '6e', themeId: 'codi', mode: 'error' })
  ];
  for (const s of modesToRoundtrip) {
    const payload = Session.exportBackupPayload(s, Album.loadAlbum());
    const raw = JSON.stringify(payload);
    assert(!raw.includes('student-print-name'), 'No ha d’exportar PII');
    const imported = Session.parseImportedBackup(raw);
    assert.strictEqual(imported.ok, true, `Roundtrip fallat per mode ${s.mode}: ${imported.error}`);
    assert.strictEqual(imported.session.mode, s.mode);
    assert.strictEqual(imported.session.config.themeId, s.config.themeId);
    assert(imported.album && imported.album.unlocked.cosmos, 'Ha de preservar l’àlbum al backup');
  }

  // Backup només d'àlbum (session: null)
  const albumOnlyRaw = JSON.stringify(Session.exportBackupPayload(null, Album.loadAlbum()));
  const albumOnlyRes = Session.parseImportedBackup(albumOnlyRaw);
  assert.strictEqual(albumOnlyRes.ok, true);
  assert.strictEqual(albumOnlyRes.session, null);
  assert(albumOnlyRes.album && albumOnlyRes.album.unlocked.codi);

  // Casos d'abús i seguretat
  assert.strictEqual(Session.parseImportedBackup('').ok, false, 'Fitxer buit rebutjat');
  assert.strictEqual(Session.parseImportedBackup('{malformat').ok, false, 'JSON malformat rebutjat');
  assert.strictEqual(Session.parseImportedBackup('x'.repeat(Session.MAX_IMPORT_BYTES + 10)).ok, false, 'Fitxer >512KB rebutjat');
  assert.strictEqual(
    Session.parseImportedBackup(JSON.stringify({ app: 'una-altra-app', session: {} })).ok,
    false,
    'App desconeguda rebutjada'
  );
  // Prototype pollution
  const protoRaw = '{"app":"operacions-combinades","formatVersion":1,"__proto__":{"polluted":true},"album":{"version":1,"unlocked":{"__proto__":{"polluted":true},"cosmos":{"unlockedAt":"2026-12-28T00:00:00.000Z","count":1}}}}';
  const protoRes = Session.parseImportedBackup(protoRaw);
  assert.strictEqual(protoRes.ok, true);
  assert.strictEqual(({}).polluted, undefined, 'Prototype pollution ha de quedar neutralitzada');

  // AST manipulat (valor negatiu / tipus desconegut)
  const badAstSess = Session.createSession({ course: '6e', themeId: 'cosmos', mode: 'cascada', exercisesPerChallenge: 3 });
  badAstSess.currentExercise.currentAst = { type: 'num', value: -999 };
  const badAstRes = Session.parseImportedBackup(JSON.stringify(Session.exportBackupPayload(badAstSess, null)));
  assert.strictEqual(badAstRes.ok, false, 'AST invàlid ha de ser rebutjat en vista game');

  delete globalThis.localStorage;
  console.log('   -> Speech ca-ES + Àlbum 5 elements + Export/Import JSON segur (anti-pollution/AST) OK!');
}

console.log('TOTES LES PROVES DE V1/V2.1/V3.0 HAN PASSAT CORRECTAMENT!');
