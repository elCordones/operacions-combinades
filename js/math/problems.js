(function (global) {
  'use strict';

  const OpComb = (global.OpComb = global.OpComb || {});
  const AST = OpComb.AST;

  const EXACT_SQUARES = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];
  const EXACT_SQUARES_MID = [9, 16, 25, 36, 49, 64, 81, 100];

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[randInt(0, arr.length - 1)];
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildTemplateForLevel(level, customOps) {
    const n = AST.num;
    const bin = AST.bin;
    const paren = AST.paren;
    const pow = AST.pow;
    const sqrt = AST.sqrt;

    switch (level) {
      case 'as_order': {
        const pat = randInt(0, 2);
        if (pat === 0) {
          // a - b + c: Biblioteca d'aula
          const b = randInt(4, 15);
          const a = b + randInt(5, 24);
          const c = randInt(3, 18);
          return {
            ast: bin('+', bin('-', n(a), n(b)), n(c)),
            story: `A la biblioteca d’aula hi havia ${a} llibres. Aquesta setmana se n’han prestat ${b} i avui n’han retornat ${c}.`,
            question: 'Quants llibres hi ha ara als prestatges?',
            unit: 'llibres',
            distractors: [
              {
                exprPlain: `${a} − (${b} + ${c})`,
                feedback: `Amb parèntesis restaries tant els ${b} llibres prestats com els ${c} que han retornat!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `${a} + ${b} − ${c}`,
                feedback: `Els ${b} llibres prestats surten de la biblioteca (es resten) i els ${c} retornats s’hi sumen.`,
                axis: 'sum_rest'
              }
            ]
          };
        }
        if (pat === 1) {
          // a + b - c: Sortida amb autocar
          const a = randInt(16, 26);
          const b = randInt(15, 25);
          const c = randInt(3, 10);
          return {
            ast: bin('-', bin('+', n(a), n(b)), n(c)),
            story: `A la sortida escolar s’hi han apuntat ${a} alumnes de 5è i ${b} de 6è, però al matí ${c} s’han quedat a casa malalts.`,
            question: 'Quants alumnes pugen finalment a l’autocar?',
            unit: 'alumnes',
            distractors: [
              {
                exprPlain: `${a} − ${b} + ${c}`,
                feedback: `Les dues classes s’ajunten (${a} + ${b}) i les absències (${c}) s’han de restar, no sumar.`,
                axis: 'sum_rest'
              },
              {
                exprPlain: `${a} − (${b} + ${c})`,
                feedback: `No pots restar tota la classe de 6è als de 5è: primer cal sumar les dues classes.`,
                axis: 'jerarquia'
              }
            ]
          };
        }
        // a - b - c: Ampolles d'aigua o punts
        const c = randInt(3, 12);
        const b = randInt(4, 15);
        const a = b + c + randInt(5, 22);
        return {
          ast: bin('-', bin('-', n(a), n(b)), n(c)),
          story: `Per a la cursa solidària teníem ${a} ampolles d’aigua. A la primera parada se n’han repartit ${b} i a la segona parada, ${c} més.`,
          question: 'Quantes ampolles d’aigua sobren al final?',
          unit: 'ampolles',
          distractors: [
            {
              exprPlain: `${a} − (${b} − ${c})`,
              feedback: `Si restes ${b} − ${c} dins del parèntesi, no estàs restant totes dues parades al total inicial!`,
              axis: 'parentesis'
            },
            {
              exprPlain: `${a} + ${b} − ${c}`,
              feedback: `A la primera parada les ${b} ampolles s’han repartit, així que s’han de restar del total.`,
              axis: 'sum_rest'
            }
          ]
        };
      }

      case 'md_priority': {
        const pat = randInt(0, 3);
        if (pat === 0) {
          // a + b * c: Capses de retoladors
          const a = randInt(4, 18);
          const b = randInt(3, 8);
          const c = randInt(4, 10);
          return {
            ast: bin('+', n(a), bin('*', n(b), n(c))),
            story: `A l’armari de plàstica hi ha ${a} retoladors solts i ${b} capses noves amb ${c} retoladors a cadascuna.`,
            question: 'Quants retoladors tenim en total?',
            unit: 'retoladors',
            distractors: [
              {
                exprPlain: `(${a} + ${b}) × ${c}`,
                feedback: `Els ${a} retoladors solts no van dins de capses: no els pots multiplicar per ${c}!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `${a} + ${b} + ${c}`,
                feedback: `Hi ha ${b} capses de ${c} retoladors cadascuna: cal multiplicar ${b} × ${c}, no sumar-ho.`,
                axis: 'mult_div'
              }
            ]
          };
        }
        if (pat === 1) {
          // a - b * c: Mercat solidari
          const b = randInt(3, 8);
          const c = randInt(3, 9);
          const a = b * c + randInt(6, 28);
          return {
            ast: bin('-', n(a), bin('*', n(b), n(c))),
            story: `La classe ha fet ${a} polseres per al mercat solidari. Durant el matí han venut ${b} lots de ${c} polseres cada lot.`,
            question: 'Quantes polseres queden encara per vendre?',
            unit: 'polseres',
            distractors: [
              {
                exprPlain: `(${a} − ${b}) × ${c}`,
                feedback: `Primer cal saber quantes polseres s’han venut (${b} × ${c}) i després restar-les de ${a}.`,
                axis: 'parentesis'
              },
              {
                exprPlain: `${a} − ${b} + ${c}`,
                feedback: `No es venen ${b} polseres soltes sinó ${b} lots de ${c} polseres (${b} × ${c}).`,
                axis: 'mult_div'
              }
            ]
          };
        }
        if (pat === 2) {
          // a + b / c: Pilotes d'Educació Física
          const c = randInt(3, 7);
          const q = randInt(3, 9);
          const b = c * q;
          const a = randInt(3, 15);
          return {
            ast: bin('+', n(a), bin('/', n(b), n(c))),
            story: `L’equip blau ja tenia ${a} pilotes. Ara el mestre reparteix un sac de ${b} pilotes a parts iguals entre ${c} equips i una part és per a l’equip blau.`,
            question: 'Quantes pilotes tindrà ara l’equip blau?',
            unit: 'pilotes',
            distractors: [
              {
                exprPlain: `(${a} + ${b}) ÷ ${c}`,
                feedback: `Les ${a} pilotes que ja tenia l’equip blau no es reparteixen: només es divideix el sac de ${b} pilotes!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `${a} + ${b} × ${c}`,
                feedback: `Repartir a parts iguals entre ${c} equips vol dir dividir (÷), no multiplicar (×).`,
                axis: 'mult_div'
              }
            ]
          };
        }
        // a * b + c / d: Hort escolar
        const a = randInt(3, 7);
        const b = randInt(4, 9);
        const d = randInt(2, 6);
        const q = randInt(3, 9);
        const c = d * q;
        return {
          ast: bin('+', bin('*', n(a), n(b)), bin('/', n(c), n(d))),
          story: `A l’hort escolar hem plantat ${a} files de ${b} enciams i hem repartit ${c} planters de tomàquet a parts iguals entre ${d} bancals (en comptem un bancal).`,
          question: 'Quantes plantes sumen tots els enciams i els tomàquets d’un bancal?',
          unit: 'plantes',
          distractors: [
            {
              exprPlain: `(${a} × ${b} + ${c}) ÷ ${d}`,
              feedback: `Els enciams (${a} × ${b}) no es divideixen entre ${d}: només es reparteixen els ${c} tomàquets.`,
              axis: 'parentesis'
            },
            {
              exprPlain: `${a} + ${b} × ${c} ÷ ${d}`,
              feedback: `Hi ha ${a} files de ${b} enciams (${a} × ${b}), no pas ${a} enciams solts!`,
              axis: 'mult_div'
            }
          ]
        };
      }

      case 'parens_as': {
        const pat = randInt(0, 1);
        if (pat === 0) {
          // m - (a + b): Compra a la papereria
          const a = randInt(6, 18);
          const b = randInt(4, 15);
          const m = a + b + randInt(5, 25);
          return {
            ast: bin('-', n(m), paren(bin('+', n(a), n(b)))),
            story: `La Martina porta ${m} € per comprar material d’escola. Paga ${a} € per un llibre i ${b} € per un estoig.`,
            question: 'Quants euros li tornen de canvi?',
            unit: '€',
            distractors: [
              {
                exprPlain: `${m} − ${a} + ${b}`,
                feedback: `Sense parèntesis sumaries els ${b} € de l’estoig als teus diners en lloc de restar tota la compra!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `${m} + (${a} − ${b})`,
                feedback: `Els diners que gastes s’han de sumar entre ells i restar-los dels ${m} € que portes.`,
                axis: 'sum_rest'
              }
            ]
          };
        }
        // a + (b - c): Punts de joc
        const c = randInt(3, 12);
        const b = c + randInt(4, 16);
        const a = randInt(8, 25);
        return {
          ast: bin('+', n(a), paren(bin('-', n(b), n(c)))),
          story: `Un equip tenia ${a} punts a la primera ronda. A la segona ronda guanya ${b} punts però li descompten ${c} punts per una falta.`,
          question: 'Quants punts suma l’equip en total?',
          unit: 'punts',
          distractors: [
            {
              exprPlain: `${a} − (${b} + ${c})`,
              feedback: `Els punts de la segona ronda s’afegeixen als ${a} inicials, no se’n resten.`,
              axis: 'sum_rest'
            },
            {
              exprPlain: `${a} + ${b} + ${c}`,
              feedback: `Els ${c} punts de falta es descompten (es resten), no se sumen.`,
              axis: 'sum_rest'
            }
          ]
        };
      }

      case 'parens_basic':
      case 'parens_combo': {
        const pat = randInt(0, 3);
        if (pat === 0) {
          // k * (a + b): Lots de material cooperatiu
          const k = randInt(3, 7);
          const a = randInt(3, 9);
          const b = randInt(2, 8);
          return {
            ast: bin('*', n(k), paren(bin('+', n(a), n(b)))),
            story: `A classe fem ${k} grups cooperatius. Cada grup rep una safata amb ${a} llapis i ${b} gomes d’esborrar.`,
            question: 'Quants estris s’han repartit en total entre tots els grups?',
            unit: 'estris',
            distractors: [
              {
                exprPlain: `${k} × ${a} + ${b}`,
                feedback: `Sense parèntesis només multipliques per ${k} els llapis i deixes ${b} gomes per a tota la classe!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `${k} + ${a} × ${b}`,
                feedback: `El nombre de grups (${k}) ha de multiplicar tota la suma (${a} + ${b}), no pas sumar-s’hi.`,
                axis: 'jerarquia'
              }
            ]
          };
        }
        if (pat === 1) {
          // k * (a - b): Entrades amb descompte
          const k = randInt(3, 7);
          const b = randInt(2, 6);
          const a = b + randInt(4, 11);
          return {
            ast: bin('*', n(k), paren(bin('-', n(a), n(b)))),
            story: `Un grup de ${k} amics va al museu. L’entrada val ${a} €, però amb el carnet escolar fan ${b} € de descompte a cadascuna.`,
            question: 'Quants euros paguen en total per totes les entrades?',
            unit: '€',
            distractors: [
              {
                exprPlain: `${k} × ${a} − ${b}`,
                feedback: `Sense parèntesis només aplicaries el descompte de ${b} € una sola vegada i no a cada entrada!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `(${k} + ${a}) − ${b}`,
                feedback: `Per calcular el cost de ${k} entrades iguals cal multiplicar, no sumar ${k} + ${a}.`,
                axis: 'mult_div'
              }
            ]
          };
        }
        if (pat === 2) {
          // (a + b) / d: Fruita en safates
          const d = randInt(3, 7);
          const q = randInt(3, 10);
          const total = d * q;
          const a = randInt(4, total - 4);
          const b = total - a;
          return {
            ast: bin('/', paren(bin('+', n(a), n(b))), n(d)),
            story: `Al menjador ajunten ${a} pomes d’una caixa i ${b} pomes d’una altra caixa, i les reparteixen a parts iguals en ${d} safates.`,
            question: 'Quantes pomes posen a cada safata?',
            unit: 'pomes',
            distractors: [
              {
                exprPlain: `${a} + ${b} ÷ ${d}`,
                feedback: `Sense parèntesis només dividiries entre ${d} la segona caixa (${b}) i deixaries ${a} sense repartir!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `(${a} + ${b}) × ${d}`,
                feedback: `Repartir a parts iguals en ${d} safates vol dir dividir (÷), no multiplicar (×).`,
                axis: 'mult_div'
              }
            ]
          };
        }
        // m - (a + b * c): Canvi d'una compra combinada
        const b = randInt(2, 5);
        const c = randInt(2, 6);
        const a = randInt(4, 15);
        const totalCost = a + b * c;
        const m = totalCost + randInt(5, 25);
        return {
          ast: bin('-', n(m), paren(bin('+', n(a), bin('*', n(b), n(c))))),
          story: `En Pol porta ${m} € a la motxilla. Compra un quadern de ${a} € i ${b} bolígrafs a ${c} € cadascun.`,
          question: 'Quants euros li sobren després de pagar tota la compra?',
          unit: '€',
          distractors: [
            {
              exprPlain: `${m} − ${a} + ${b} × ${c}`,
              feedback: `Sense parèntesis sumaries el preu dels bolígrafs als teus diners en lloc de restar tota la compra!`,
              axis: 'parentesis'
            },
            {
              exprPlain: `(${m} − ${a}) + ${b} × ${c}`,
              feedback: `Els ${b} bolígrafs també els pagues, així que s’han de sumar dins de la despesa que restes a ${m}.`,
              axis: 'parentesis'
            }
          ]
        };
      }

      case 'powers_5e': {
        const pat = randInt(0, 2);
        if (pat === 0) {
          // s^2 + m * n: Mosaic quadrat del pati
          const s = randInt(3, 8);
          const m = randInt(2, 6);
          const k = randInt(3, 8);
          return {
            ast: bin('+', pow(n(s), 2), bin('*', n(m), n(k))),
            story: `Decorem el pati amb un mosaic quadrat de ${s} rajoles per cada costat i, al costat, ${m} files rectangulars de ${k} rajoles cadascuna.`,
            question: 'Quantes rajoles necessitem en total?',
            unit: 'rajoles',
            distractors: [
              {
                exprPlain: `${s} × 2 + ${m} × ${k}`,
                feedback: `Un quadrat de ${s} per ${s} rajoles té ${s}² (${s} × ${s}) rajoles, no pas el doble (${s} × 2)!`,
                axis: 'potencies'
              },
              {
                exprPlain: `(${s} + ${m})² × ${k}`,
                feedback: `Només el primer mosaic és un quadrat de costat ${s}; les ${m} files de ${k} rajoles s’hi sumen a part.`,
                axis: 'potencies'
              }
            ]
          };
        }
        if (pat === 1) {
          // b^3 + c: Capsa cúbica de daus
          const b = randInt(2, 4);
          const c = randInt(5, 22);
          return {
            ast: bin('+', pow(n(b), 3), n(c)),
            story: `Al taller de geometria hem muntat un cub gran fet de ${b} daus d’ample, ${b} de fons i ${b} d’alt, i a la taula encara sobren ${c} daus solts.`,
            question: 'Quants daus tenim en total?',
            unit: 'daus',
            distractors: [
              {
                exprPlain: `${b} × 3 + ${c}`,
                feedback: `Un cub de ${b} × ${b} × ${b} s’escriu com a potència (${b}³), no pas multiplicant ${b} × 3!`,
                axis: 'potencies'
              },
              {
                exprPlain: `(${b} + ${c})³`,
                feedback: `Els ${c} daus solts no formen part de l’aresta del cub; s’hi sumen després de calcular ${b}³.`,
                axis: 'parentesis'
              }
            ]
          };
        }
        // (a + b)^2 - c: Hort quadrat ampliat
        const a = randInt(3, 6);
        const b = randInt(2, 4);
        const c = randInt(4, 18);
        return {
          ast: bin('-', pow(paren(bin('+', n(a), n(b))), 2), n(c)),
          story: `Un jardí quadrat tenia ${a} m de costat i l’hem ampliat ${b} m més per cada costat. Dins del nou quadrat reservem ${c} m² per a la caseta d’eines.`,
          question: 'Quants metres quadrats queden per plantar flors?',
          unit: 'm²',
          distractors: [
            {
              exprPlain: `${a}² + ${b} − ${c}`,
              feedback: `Si el costat sencer ara mesura (${a} + ${b}), cal elevar tot el parèntesi al quadrat: (${a} + ${b})²!`,
              axis: 'parentesis'
            },
            {
              exprPlain: `(${a} + ${b}) × 2 − ${c}`,
              feedback: `L’àrea d’un quadrat és costat², no costat × 2!`,
              axis: 'potencies'
            }
          ]
        };
      }

      case 'roots_only': {
        const pat = randInt(0, 1);
        if (pat === 0) {
          // sqrt(A) + k
          const sq = pick(EXACT_SQUARES_MID);
          const k = randInt(4, 20);
          return {
            ast: bin('+', sqrt(n(sq)), n(k)),
            story: `Tenim ${sq} fitxes col·locades formant un quadrat exacte. Agafem només les fitxes d’una fila del quadrat i hi afegim ${k} fitxes d’una bossa.`,
            question: 'Quantes fitxes tenim ara a la mà?',
            unit: 'fitxes',
            distractors: [
              {
                exprPlain: `${sq} ÷ 2 + ${k}`,
                feedback: `Per trobar el costat d’un quadrat de ${sq} fitxes fem l’arrel quadrada (√${sq}), no pas dividir entre 2!`,
                axis: 'arrels'
              },
              {
                exprPlain: `${sq}² + ${k}`,
                feedback: `Ja coneixem el total del quadrat (${sq}): per saber-ne una fila cal fer √${sq}, no elevar-lo al quadrat.`,
                axis: 'arrels'
              }
            ]
          };
        }
        // sqrt(a + b) + k
        const sq = pick([16, 25, 36, 49, 64]);
        const a = randInt(4, sq - 4);
        const b = sq - a;
        const k = randInt(3, 14);
        return {
          ast: bin('+', sqrt(paren(bin('+', n(a), n(b)))), n(k)),
          story: `Ajuntem ${a} rajoles blaves i ${b} rajoles blanques per muntar un quadrat perfecte. A les rajoles d’un sol costat d’aquest quadrat hi afegim ${k} rajoles de marc.`,
          question: 'Quantes rajoles hi ha en aquell costat amb el marc?',
          unit: 'rajoles',
          distractors: [
            {
              exprPlain: `(${a} + ${b}) ÷ 2 + ${k}`,
              feedback: `El costat d’un quadrat es troba amb l’arrel quadrada √(${a} + ${b}), no dividint entre 2!`,
              axis: 'arrels'
            },
            {
              exprPlain: `√${a} + ${b} + ${k}`,
              feedback: `Primer ajuntem totes les rajoles (${a} + ${b}) i després en fem l’arrel quadrada.`,
              axis: 'parentesis'
            }
          ]
        };
      }

      case 'powers_roots': {
        const pat = randInt(0, 2);
        if (pat === 0) {
          // 4 * sqrt(A) + b^2
          const sq = pick([9, 16, 25, 36, 49, 64]);
          const b = randInt(3, 7);
          return {
            ast: bin('+', bin('*', n(4), sqrt(n(sq))), pow(n(b), 2)),
            story: `Volem envoltar amb tanques els 4 costats d’un hort quadrat de ${sq} m² (un metre per tanca) i també posar rajoles a un pati quadrat de ${b} m de costat.`,
            question: 'Quantes peces (tanques + rajoles) necessitem en total?',
            unit: 'peces',
            distractors: [
              {
                exprPlain: `4 × (${sq} ÷ 2) + ${b} × 2`,
                feedback: `Ni l’arrel quadrada és dividir entre 2, ni la potència ${b}² és multiplicar per 2!`,
                axis: 'arrels'
              },
              {
                exprPlain: `4 + √${sq} × ${b}²`,
                feedback: `Els 4 costats multipliquen √${sq}, i les rajoles del pati (${b}²) s’hi sumen a part.`,
                axis: 'jerarquia'
              }
            ]
          };
        }
        if (pat === 1) {
          // b^2 + sqrt(A) - c
          const b = randInt(4, 9);
          const sq = pick(EXACT_SQUARES_MID);
          const c = randInt(3, 12);
          return {
            ast: bin('-', bin('+', pow(n(b), 2), sqrt(n(sq))), n(c)),
            story: `Al joc de taula guanyes les caselles d’un quadrat de ${b} × ${b}, hi sumes la longitud del costat d’un tauler quadrat de ${sq} caselles, i perds ${c} punts de penalització.`,
            question: 'Quants punts obtens al final?',
            unit: 'punts',
            distractors: [
              {
                exprPlain: `${b} × 2 + ${sq} ÷ 2 − ${c}`,
                feedback: `Recorda: un quadrat de ${b} × ${b} és ${b}² i el costat d’un quadrat de ${sq} és √${sq}.`,
                axis: 'potencies'
              },
              {
                exprPlain: `(${b} + √${sq})² − ${c}`,
                feedback: `Només el primer nombre (${b}) s’eleva al quadrat; √${sq} s’hi suma després.`,
                axis: 'parentesis'
              }
            ]
          };
        }
        // b^2 + sqrt(A)
        const b = randInt(3, 9);
        const sq = pick(EXACT_SQUARES);
        return {
          ast: bin('+', pow(n(b), 2), sqrt(n(sq))),
          story: `En una maqueta col·loquem un panell quadrat de ${b} leds per costat i una tira recta igual al costat d’un panell quadrat de ${sq} leds.`,
          question: 'Quants leds il·luminen la maqueta?',
          unit: 'leds',
          distractors: [
            {
              exprPlain: `${b} × 2 + √${sq}`,
              feedback: `Un panell quadrat de ${b} per ${b} té ${b}² leds, no pas ${b} × 2!`,
              axis: 'potencies'
            },
            {
              exprPlain: `${b}² + ${sq} ÷ 2`,
              feedback: `El costat d’un quadrat de ${sq} leds és √${sq}, no pas la meitat (${sq} ÷ 2).`,
              axis: 'arrels'
            }
          ]
        };
      }

      case 'full_5e':
      case 'full_5e_roots':
      case 'full_hierarchy': {
        const allowSqrt = level !== 'full_5e';
        const pat = randInt(0, 1);
        if (pat === 0) {
          // a + k * (c - d) + b^2
          const a = randInt(4, 15);
          const k = randInt(2, 5);
          const d = randInt(2, 6);
          const c = d + randInt(3, 7);
          const b = randInt(3, 6);
          return {
            ast: bin('+', bin('+', n(a), bin('*', n(k), paren(bin('-', n(c), n(d))))), pow(n(b), 2)),
            story: `Al taller de robòtica tenim ${a} peces soltes, ${k} kits que duien ${c} peces però a cada kit n’hi falten ${d}, i una base quadrada de ${b} × ${b} peces.`,
            question: 'Quantes peces útils tenim en total?',
            unit: 'peces',
            distractors: [
              {
                exprPlain: `${a} + ${k} × ${c} − ${d} + ${b}²`,
                feedback: `Com que falten ${d} peces a cada un dels ${k} kits, calen parèntesis: ${k} × (${c} − ${d})!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `${a} + ${k} × (${c} − ${d}) + ${b} × 2`,
                feedback: `Una base quadrada de ${b} × ${b} peces és ${b}², no pas ${b} × 2!`,
                axis: 'potencies'
              }
            ]
          };
        }
        // m - (b^2 + extra)
        const b = randInt(3, 7);
        const sq = pick([16, 25, 36, 49, 64]);
        const extraNode = allowSqrt ? sqrt(n(sq)) : n(randInt(5, 16));
        const extraPlain = allowSqrt ? `√${sq}` : String(extraNode.value);
        const inner = bin('+', pow(n(b), 2), extraNode);
        const m = AST.evaluate(inner) + randInt(8, 35);
        const extraStory = allowSqrt
          ? `i el costat d’una caixa quadrada de ${sq} adhesius`
          : `i ${extraNode.value} adhesius solts per a la portada`;
        return {
          ast: bin('-', n(m), paren(inner)),
          story: `Tenim un rotlle de ${m} adhesius per decorar l’exposició. En gastem un mural quadrat de ${b} × ${b} adhesius ${extraStory}.`,
          question: 'Quants adhesius sobren al rotlle?',
          unit: 'adhesius',
          distractors: [
            {
              exprPlain: `${m} − ${b}² + ${extraPlain}`,
              feedback: `Sense parèntesis sumaries ${extraPlain} al rotlle en lloc de restar tot el que s’ha gastat!`,
              axis: 'parentesis'
            },
            {
              exprPlain: `${m} − (${b} × 2 + ${extraPlain})`,
              feedback: `Un mural quadrat de ${b} × ${b} gasta ${b}² adhesius, no pas ${b} × 2.`,
              axis: 'potencies'
            }
          ]
        };
      }

      case 'master_6e': {
        const pat = randInt(0, 1);
        if (pat === 0) {
          // (a + b) * (c - d) - sqrt(A)
          const a = randInt(3, 6);
          const b = randInt(2, 5);
          const d = randInt(2, 5);
          const c = d + randInt(3, 6);
          const sq = pick([16, 25, 36, 49]);
          return {
            ast: bin('-', bin('*', paren(bin('+', n(a), n(b))), paren(bin('-', n(c), n(d)))), sqrt(n(sq))),
            story: `A la fira científica participen ${a} grups de 5è i ${b} de 6è. Cada grup prepara ${c} experiments però n’ha descartat ${d}. A més, reservem tants experiments com el costat d’una graella quadrada de ${sq} estands.`,
            question: 'Quants experiments queden fora de la reserva?',
            unit: 'experiments',
            distractors: [
              {
                exprPlain: `${a} + ${b} × ${c} − ${d} − √${sq}`,
                feedback: `Sense els dos parèntesis no es multiplica el total de grups (${a} + ${b}) pels experiments de cada grup (${c} − ${d})!`,
                axis: 'parentesis'
              },
              {
                exprPlain: `(${a} + ${b}) × (${c} − ${d}) − ${sq} ÷ 2`,
                feedback: `El costat d’una graella quadrada de ${sq} estands és √${sq}, no pas ${sq} ÷ 2!`,
                axis: 'arrels'
              }
            ]
          };
        }
        // (a^2 + b * c) / d + sqrt(A)
        const sq = pick([9, 16, 25, 36, 49, 64]);
        const a = randInt(4, 8);
        const b = randInt(2, 5);
        const c = randInt(2, 5);
        const sumNode = bin('+', pow(n(a), 2), bin('*', n(b), n(c)));
        const sv = AST.evaluate(sumNode);
        const divs = [2, 3, 4, 5, 6].filter((x) => sv % x === 0);
        const d = divs.length ? pick(divs) : 2;
        return {
          ast: bin('+', bin('/', paren(sumNode), n(d)), sqrt(n(sq))),
          story: `Ajuntem les ${a} × ${a} peces d’un panell quadrat i ${b} capses de ${c} peces, i les repartim en ${d} taules iguals. A la primera taula hi afegim les peces d’una fila d’un tauler quadrat de ${sq} peces.`,
          question: 'Quantes peces té la primera taula?',
          unit: 'peces',
          distractors: [
            {
              exprPlain: `${a}² + ${b} × ${c} ÷ ${d} + √${sq}`,
              feedback: `Sense parèntesis només es dividirien entre ${d} les capses, però no les ${a}² peces del panell!`,
              axis: 'parentesis'
            },
            {
              exprPlain: `(${a} × 2 + ${b} × ${c}) ÷ ${d} + ${sq} ÷ 2`,
              feedback: `Vigila: el panell quadrat és ${a}² (no ${a} × 2) i la fila del tauler quadrat és √${sq} (no ${sq} ÷ 2).`,
              axis: 'potencies'
            }
          ]
        };
      }

      case 'custom_mix': {
        const ops = customOps || { parentesis: true, potencies: true, arrels: true, mult_div: true };
        const pool = ['as_order'];
        if (ops.mult_div) pool.push('md_priority');
        if (ops.parentesis) pool.push(ops.mult_div ? 'parens_combo' : 'parens_as');
        if (ops.potencies && ops.arrels) pool.push('powers_roots');
        else if (ops.potencies) pool.push('powers_5e');
        else if (ops.arrels) pool.push('roots_only');

        if (ops.parentesis && ops.mult_div && ops.potencies && ops.arrels) {
          pool.push('full_hierarchy');
        } else if (ops.parentesis && ops.mult_div && ops.potencies) {
          pool.push('full_5e');
        }
        return buildTemplateForLevel(pick(pool), customOps);
      }

      default:
        return buildTemplateForLevel('md_priority');
    }
  }

  function getFallbackProblem(level) {
    const n = AST.num;
    const bin = AST.bin;
    const paren = AST.paren;
    if (level === 'as_order') {
      return {
        ast: bin('+', bin('-', n(18), n(7)), n(5)),
        story: 'A la biblioteca d’aula hi havia 18 llibres. Se n’han prestat 7 i avui n’han retornat 5.',
        question: 'Quants llibres hi ha ara als prestatges?',
        unit: 'llibres',
        distractors: [
          {
            exprPlain: '18 − (7 + 5)',
            feedback: 'Amb parèntesis restaries també els 5 llibres que han retornat!',
            axis: 'parentesis'
          },
          {
            exprPlain: '18 + 7 − 5',
            feedback: 'Els 7 llibres prestats es resten i els 5 retornats se sumen.',
            axis: 'sum_rest'
          }
        ]
      };
    }
    if (level === 'parens_as') {
      return {
        ast: bin('-', n(30), paren(bin('+', n(12), n(7)))),
        story: 'Portes 30 € i compres un llibre de 12 € i un estoig de 7 €.',
        question: 'Quants euros et tornen de canvi?',
        unit: '€',
        distractors: [
          {
            exprPlain: '30 − 12 + 7',
            feedback: 'Sense parèntesis sumaries els 7 € de l’estoig en lloc de restar tota la compra.',
            axis: 'parentesis'
          },
          {
            exprPlain: '30 + (12 − 7)',
            feedback: 'Tota la compra s’ha de restar dels 30 € inicials.',
            axis: 'sum_rest'
          }
        ]
      };
    }
    if (level === 'powers_5e') {
      return {
        ast: bin('+', AST.pow(n(4), 2), bin('*', n(3), n(5))),
        story: 'Decorem el pati amb un mosaic quadrat de 4 rajoles per costat i 3 files de 5 rajoles.',
        question: 'Quantes rajoles necessitem en total?',
        unit: 'rajoles',
        distractors: [
          {
            exprPlain: '4 × 2 + 3 × 5',
            feedback: 'Un quadrat de 4 per 4 té 4² rajoles, no pas 4 × 2.',
            axis: 'potencies'
          },
          {
            exprPlain: '(4 + 3)² × 5',
            feedback: 'Només el mosaic de 4 rajoles per costat és un quadrat.',
            axis: 'potencies'
          }
        ]
      };
    }
    if (level === 'roots_only' || level === 'powers_roots') {
      return {
        ast: bin('+', AST.pow(n(5), 2), AST.sqrt(n(36))),
        story: 'Col·loquem un panell quadrat de 5 leds per costat i una tira igual al costat d’un panell quadrat de 36 leds.',
        question: 'Quants leds il·luminen la maqueta?',
        unit: 'leds',
        distractors: [
          {
            exprPlain: '5 × 2 + √36',
            feedback: 'Un panell quadrat de 5 × 5 té 5² leds, no pas 5 × 2.',
            axis: 'potencies'
          },
          {
            exprPlain: '5² + 36 ÷ 2',
            feedback: 'El costat d’un quadrat de 36 leds és √36, no pas 36 ÷ 2.',
            axis: 'arrels'
          }
        ]
      };
    }
    return {
      ast: bin('*', n(4), paren(bin('+', n(6), n(3)))),
      story: 'A classe fem 4 grups cooperatius. Cada grup rep 6 llapis i 3 gomes.',
      question: 'Quants estris s’han repartit en total?',
      unit: 'estris',
      distractors: [
        {
          exprPlain: '4 × 6 + 3',
          feedback: 'Sense parèntesis només multipliques per 4 els llapis i deixes les 3 gomes soltes!',
          axis: 'parentesis'
        },
        {
          exprPlain: '4 + 6 × 3',
          feedback: 'El 4 ha de multiplicar tota la suma (6 + 3), no sumar-s’hi.',
          axis: 'jerarquia'
        }
      ]
    };
  }

  function finalizeProblem(tpl) {
    const ast = AST.assignIds(tpl.ast);
    const correctExpr = AST.toPlainString(ast);
    const options = shuffle([
      {
        exprPlain: correctExpr,
        isCorrect: true,
        feedback: 'Plantejament perfecte! Aquesta expressió reflecteix exactament la situació.',
        axis: 'jerarquia'
      },
      {
        exprPlain: tpl.distractors[0].exprPlain,
        isCorrect: false,
        feedback: tpl.distractors[0].feedback,
        axis: tpl.distractors[0].axis || 'jerarquia'
      },
      {
        exprPlain: tpl.distractors[1].exprPlain,
        isCorrect: false,
        feedback: tpl.distractors[1].feedback,
        axis: tpl.distractors[1].axis || 'jerarquia'
      }
    ]);

    return {
      ast,
      story: tpl.story,
      question: tpl.question,
      unit: tpl.unit,
      options
    };
  }

  function isValidCandidate(tpl) {
    if (!tpl || !tpl.ast || !Array.isArray(tpl.distractors) || tpl.distractors.length !== 2) return false;
    if (!AST.validate(tpl.ast, 200)) return false;
    const correctExpr = AST.toPlainString(tpl.ast);
    const d0 = tpl.distractors[0].exprPlain;
    const d1 = tpl.distractors[1].exprPlain;
    if (!d0 || !d1 || d0 === correctExpr || d1 === correctExpr || d0 === d1) return false;
    return true;
  }

  function generateProblem(challengeDef, seenSet) {
    const seen = seenSet || new Set();
    const level = (challengeDef && challengeDef.level) || 'md_priority';
    const customOps = challengeDef && challengeDef.customOps;

    for (let attempt = 0; attempt < 150; attempt++) {
      const tpl = buildTemplateForLevel(level, customOps);
      if (isValidCandidate(tpl)) {
        const plain = AST.toPlainString(tpl.ast);
        if (!seen.has(plain)) {
          seen.add(plain);
          return finalizeProblem(tpl);
        }
      }
    }

    const fb = getFallbackProblem(level);
    return finalizeProblem(fb);
  }

  function generateTargetedProblems(axis, config, count = 3) {
    const ops = (config && config.customOps) || {
      parentesis: true,
      potencies: true,
      arrels: config && config.course !== '5e',
      mult_div: true
    };

    const levelByAxis = {
      sum_rest: 'as_order',
      mult_div: 'md_priority',
      parentesis: ops.mult_div ? 'parens_combo' : 'parens_as',
      potencies: 'powers_5e',
      arrels: ops.potencies ? 'powers_roots' : 'roots_only',
      jerarquia: ops.arrels ? 'full_hierarchy' : ops.potencies ? 'full_5e' : 'parens_combo'
    };

    const level = levelByAxis[axis] || 'md_priority';
    const seen = new Set();
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push(generateProblem({ level, customOps: ops }, seen));
    }
    return list;
  }

  OpComb.Problems = {
    generateProblem,
    generateTargetedProblems
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
