<div align="center">
  <img src="favicon.svg" alt="Logo Operacions Combinades" width="96" height="96">

  <h1>Operacions Combinades · Cicle Superior</h1>

  <p>
    <strong>Aplicació web educativa gamificada per consolidar la jerarquia de les operacions combinades a 5è i 6è de Primària amb resolució guiada en cascada i avaluació formativa.</strong>
  </p>

  <p>
    <a href="https://elcordones.github.io/operacions-combinades/"><img src="https://img.shields.io/badge/Demo-GitHub%20Pages-0369a1?style=flat-square&logo=githubpages&logoColor=white" alt="Demo GitHub Pages"></a>
    <img src="https://img.shields.io/badge/Versi%C3%B3-3.0-0ea5e9?style=flat-square" alt="Versió 3.0">
    <img src="https://img.shields.io/badge/Privacitat-100%25%20Local-10b981?style=flat-square" alt="100% Local Client-Side">
    <a href="LICENSE"><img src="https://img.shields.io/badge/Codi-AGPL%20v3-f97316?style=flat-square&logo=gnu&logoColor=white" alt="Llicència codi AGPL v3"></a>
    <a href="https://creativecommons.org/licenses/by-sa/4.0/"><img src="https://img.shields.io/badge/Continguts-CC%20BY--SA%204.0-64748b?style=flat-square&logo=creativecommons&logoColor=white" alt="CC BY-SA 4.0"></a>
  </p>

  <p>
    <a href="https://elcordones.github.io/operacions-combinades/"><strong>🌐 Obrir l'Aplicació en directe</strong></a>
    &nbsp;·&nbsp;
    <a href="#-guia-ràpida-dús"><strong>🚀 Guia d'ús</strong></a>
    &nbsp;·&nbsp;
    <a href="https://github.com/elCordones/operacions-combinades/issues"><strong>🐛 Informar d'un error o millora</strong></a>
  </p>
</div>

---

## 📸 Vista prèvia de l'aplicació

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/home-light.png">
    <img src="docs/screenshots/home-light.png" alt="Pantalla inicial d'Operacions Combinades amb selecció de curs, modalitats i temàtiques" width="100%">
  </picture>
</p>

<table>
  <tr>
    <td width="50%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/cascade-game-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/cascade-game-light.png">
        <img src="docs/screenshots/cascade-game-light.png" alt="Tauler de resolució pas a pas en cascada amb el panell del Contínuum de Coneixement" width="100%">
      </picture>
      <br>
      <sub><b>Resolució pas a pas en cascada i Contínuum de Coneixement en directe</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/reasoning-mode-light.png" alt="Mode de raonament Col·loca els parèntesis" width="100%">
      <br>
      <sub><b>Reptes de raonament · «Col·loca els parèntesis» i «Detecta l'error»</b></sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="docs/screenshots/hierarchy-guide-light.png" alt="Guia ràpida de la piràmide de jerarquia DUA" width="85%">
      <br>
      <sub><b>Guia ràpida DUA de la piràmide de jerarquia accessible en qualsevol moment</b></sub>
    </td>
  </tr>
</table>

---

## 🎯 Què és i a qui s'adreça?

**Operacions Combinades** és un recurs educatiu obert dissenyat per treballar la **jerarquia de les operacions combinades** amb un enfocament competencial, alineat amb el currículum de Catalunya (**Decret 175/2022**). En lloc de demanar només un resultat final, un motor matemàtic basat en arbres sintàctics (**AST**) guia l'alumnat en cada decisió de prioritat i ofereix pistes formatives específiques davant de cada tipus d'error.

* **Destinataris:** Alumnat de **5è i 6è de Primària** (10–12 anys) i docents d'aula. Optimitzada per a Chromebooks, tauletes, ordinadors i pissarres digitals (PDI).
* **Privacitat total (RGPD):** Processament **100 % *client-side*** al navegador. No hi ha comptes, servidors ni rastrejadors; el progrés local es desa únicament a `localStorage` i el nom opcional de l'informe PDF mai no surt del dispositiu.

---

## ✨ Funcionalitats principals

* **4 modalitats d'activitat competencial:**
  * **Resolució en cascada guiada (2 micro-passos):** Primer tria l'operació prioritària i després calcula el resultat parcial fins a reduir tota l'expressió.
  * **Mini-problemes d'aula:** Llegeix una situació breu, tria quina de les 3 expressions combinades la planteja bé (amb pistes formatives per a cada distractor) i resol-la pas a pas en cascada.
  * **Col·loca els parèntesis:** Raonament invers per fer que una expressió arribi a un valor objectiu.
  * **Detecta l'error:** Anàlisi crítica d'una resolució simulada per identificar en quin pas s'ha trencat la jerarquia.
* **Pensada per a tauletes i Pissarra Digital (PDI):**
  * **Mode PDI** activable des de la barra superior (o amb `?pdi=1`): tipografia ampliada, vista neta d'1 columna, Contínuum accessible en modal i botons docents *«Reinicia»* i *«Nou exemple»*.
  * **Teclat numèric integrat en pantalla** al càlcul parcial (automàtic en tauleta/PDI o activable amb un clic), evitant que el teclat virtual del sistema tapi l'expressió.
* **Progressió adaptada (5è, 6è i Personalitzat):** Invariants estrictes de Primària (nombres naturals $\ge 0$, divisions i arrels quadrades sempre exactes fins a $\sqrt{144}$ i càlcul mental controlat).
* **5 temàtiques + Muntatge final i Àlbum col·leccionable:** *Missió Cosmos*, *El Gran Laboratori*, *Expedició Perduda*, *Mestre del Codi* i **Mode Clàssic (DUA)** de baix estímul visual, amb trofeus desbloquejables, trencaclosques final, celebració discreta respectuosa amb `prefers-reduced-motion` i **Àlbum persistent dels 5 elements finals** a la pantalla d'inici (*Nau*, *Fórmula*, *Temple*, *Robot*, *Piràmide*).
* **Lectura en veu alta (DUA · `ca-ES`):** Botó opcional *«Escolta»* (`Web Speech API` en català amb normalització matemàtica natural de `4²`, `√25`, `×`, `÷`, `−` i `( )`) als enunciats de mini-problemes, pistes formatives i Guia ràpida de la piràmide (més opció de lectura automàtica de pistes).
* **Contínuum de Coneixement en 6 eixos (sense notes punitives):** Seguiment viu amb mitjana mòbil ponderada (*Ordre i jerarquia*, *Parèntesis*, *Potències*, *Arrels*, *Multiplicacions/Divisions* i *Sumes/Restes*) i botó d'**Entrenament Dirigit** cap a l'eix més feble.
* **Continuïtat entre Chromebooks (`.json`) i Enllaç docent:** Exportació i importació validada de sessió i àlbum en fitxer `.json` (100 % local i sense dades personals) i botó *«Copiar enllaç per a la classe»* per compartir sessions preconfigurades a Google Classroom o Moodle.
* **Informe formatiu imprimible en PDF A4** (`@media print` compacte en mode clar amb síntesi executiva a la pàgina 1), **Guia ràpida DUA** i **Mode Clar / Fosc / Dispositiu 🌓**.

---

## 🚀 Guia ràpida d'ús

### Opció 1: Directament en línia (recomanat per a l'aula)
1. Obre **[https://elcordones.github.io/operacions-combinades/](https://elcordones.github.io/operacions-combinades/)** des de qualsevol Chromebook, tauleta o navegador modern.
2. Configura curs, modalitat i temàtica (o genera un **enllaç preconfigurat** amb un clic per enviar-lo a tota la classe).

### Opció 2: Execució en local (sense servidor ni dependències)
1. Descarrega o clona aquest repositori:
   ```bash
   git clone https://github.com/elCordones/operacions-combinades.git
   ```
2. Fes **doble clic sobre [`index.html`](index.html)** per obrir-la directament al navegador (100 % compatible amb `file://`).
3. Opcionalment, executa la bateria de verificació unitària i de generació:
   ```bash
   node tests/verify-v1.js
   ```

---

<details>
<summary><strong>🧱 Arquitectura tècnica i estructura del projecte</strong></summary>

Desenvolupada en **HTML5 semàntic** (`<dialog>`, `<details>`), **CSS3 modular** (`color-scheme`, `light-dark()`, `@container`, `@media print`) i **Vanilla JavaScript** (mòduls IIFE sota `OpComb`, zero dependències, zero *build step*).

```text
operacions-combinades/
├── index.html                  # App Shell semàntic + Open Graph + modals natius
├── favicon.svg                 # Icona vectorial (+ − × ÷)
├── css/
│   ├── theme.css               # Design tokens, mode clar/fosc i 5 paletes temàtiques
│   ├── layout.css              # Graella responsive (main + aside) i Container Queries
│   ├── components.css          # Targetes, cascada interactiva, contínuum i trofeus
│   └── print.css               # Estils nets d'impressió / PDF en mode clar
├── js/
│   ├── math/                   # Motor AST, generador, mini-problemes, pistes i raonament
│   ├── state/                  # Contínuum en 6 eixos, àlbum global (5 elements), sessió i JSON
│   ├── ui/                     # Vistes (setup, cascada/teclat, raonament, muntatge, veu ca-ES, confeti, informe, so)
│   ├── themes.js               # 5 temàtiques, narratives i trofeus SVG
│   └── main.js                 # Enrutament, Mode PDI, guia DUA i coordinació general
├── tests/verify-v1.js          # Bateria automatitzada (2.100+ exercicis validats)
├── LICENSE                     # Llicència completa GNU AGPL v3
└── docs/screenshots/           # Captures adaptatives clar/fosc
```

</details>

<details>
<summary><strong>🔗 Paràmetres d'URL per a enllaços preconfigurats d'aula</strong></summary>

Pots construir enllaços directes per a Google Classroom o compartir-los des del botó *«Copiar enllaç per a la classe»*:

| Paràmetre | Valors vàlids | Exemple |
| :--- | :--- | :--- |
| `curs` | `5e`, `6e`, `personalitzat` | `curs=6e` |
| `tema` | `cosmos`, `lab` (o `laboratori`), `expedicio`, `codi`, `classic` | `tema=cosmos` |
| `mode` | `cascada`, `problemes`, `parentesis`, `error` | `mode=problemes` |
| `ex` | `3`, `4`, `5` (exercicis per repte en `cascada` i `problemes`) | `ex=3` |
| `ops` | `md`, `par`, `pot`, `arr` (separats per comes en `personalitzat`) | `ops=md,par,pot` |
| `pdi` | `1` (activa el Mode Pissarra Digital en obrir l'enllaç) | `pdi=1` |
| `auto` | `1` (inicia directament la partida sense passar per la pantalla inicial) | `auto=1` |

Exemple complet: `https://elcordones.github.io/operacions-combinades/?curs=6e&tema=cosmos&mode=cascada&auto=1`

</details>

---

## 📄 Llicència i autoria

© **David Cordones · 2026**

* **Codi font:** Llicenciat sota [**GNU AGPL v3**](LICENSE).
* **Continguts i recursos pedagògics:** Llicenciats sota [**Creative Commons BY-SA 4.0**](https://creativecommons.org/licenses/by-sa/4.0/).
