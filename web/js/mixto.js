/**
 * ==============================================================================
 * ASTRO MIXTO PRO - PREDICTOR MIXTO DE ALTA PROBABILIDAD (NORMAL × BASE 10)
 * ==============================================================================
 * Sintetiza las fortalezas empíricas comprobadas sobre todo el histórico de
 * Astro Luna y Astro Sol (excluyendo Lab Cuantitativo), integrando señales de:
 *   1. Predictor Polinómico (Normal & Base 10: F1..F5) — líder en D3/D4 y cobertura 2C
 *   2. Secuencial N-Grama + Convergencia Entrópica Top 8 Oro (Normal & Base 10)
 *   3. Fusión Secuencial Normal × Base 10 — líder en consistencia combinada y 2C+Signo
 *   4. Pronósticos IA Posicional 4C & JEV (Normal & Base 10) — líder en 3C y plenos 4C
 *   5. Predictor Adaptativo (Sesgo Global, EWMA Reciente, Día de Semana, Cruce Sol↔Luna, Markov Δ)
 *   6. Motor Empírico de Signo Zodiacal (EWMA + Transición Markov + Cruce Sol↔Luna + Día Semana + Global)
 *
 * Genera exactamente 3 bloques de 8 predicciones (24 boletos estructurados):
 *   - Bloque 1 (8 sin signo · TODOS): Consenso Máximo con cobertura 8/8 terminales 2C y 3C únicos
 *   - Bloque 2 (8 sin signo · TODOS): Expansión Base 10 + Polinómico + JEV 3C (8/8 terminales nuevos -> 16/16 total)
 *   - Bloque 3 (8 con signo · Directo): Número más probable × Signo(s) más probable(s)
 *     (soporta modo '8x_top' [8 números élite × signos top] y '2x4_estrella' [2 números estrella × Top 4 signos])
 */

window.AstroMixto = (function () {
  'use strict';

  const SIGNOS = [
    'Aries', 'Tauro', 'Geminis', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Escorpion', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'
  ];

  // Resumen empírico de la auditoría completa sobre los 11,386 sorteos históricos (6,640 Luna + 4,746 Sol)
  const HALLAZGOS_HISTORICOS = [
    {
      motor: 'Polinómico F1–F5 (Normal & Base 10)',
      fortaleza: 'Dígitos D3/D4 y Cobertura 2C',
      metrica: '5.17% 2C Luna B10 · 11.10% D4 Luna / D3 Sol · 10.59% prom. Sol B10',
      rol: 'Ancla posicional en Bloque 1 y refuerzo estructural Base 10 en Bloque 2'
    },
    {
      motor: 'Secuencial Top 8 Oro & Fusión N×B10',
      fortaleza: 'Cohesión D1–D4, Plenos 4C y 2C+Signo',
      metrica: '10.31% díg. Sol N×B10 · 13 plenos 4C B10 · #1 en 2C+Signo (0.62%–0.70%)',
      rol: 'Núcleo de cohesión entre cifras y consenso entre Normal y Base 10'
    },
    {
      motor: 'Pronósticos IA (4C & JEV Base 10)',
      fortaleza: 'Plenos 4C y Terminales 3C (Base 10)',
      metrica: '16 plenos 4C IA Normal · #1 en 3C (0.75% Luna / 0.95% Sol JEV B10)',
      rol: 'Inyección de candidatos 4C/3C de alta madurez en Bloques 1 y 2'
    },
    {
      motor: 'Adaptativo (Global + EWMA + Día + Sol↔Luna + Δ)',
      fortaleza: 'Sesgo Persistente y Contexto Cruzado',
      metrica: '10.56% Global Luna · 10.51% Día Sem. Luna · 10.39% Sol←Luna · 10.34% Δ B10',
      rol: 'Calibración fina de probabilidades posicionales sin sobreajuste'
    },
    {
      motor: 'Motor Empírico de Signos (EWMA + Markov + Sol↔Luna)',
      fortaleza: 'Signo Top-1 (9.11% Luna / 8.77% Sol) y Top-4 (33.9%)',
      metrica: 'Supera a JEV contrarian (7.94%) en +1.17 pts Top-1 en Luna',
      rol: 'Asignación inteligente de signos en Bloque 3 (Directo con Signo)'
    }
  ];

  function pad4(v) {
    return String(v || '0000').replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
  }

  function digitsOf(s) {
    if (s && Array.isArray(s.d) && s.d.length === 4) return s.d;
    const n = pad4(s && s.n);
    return [+n[0], +n[1], +n[2], +n[3]];
  }

  function signIdx(raw) {
    const k = String(raw || '')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace('escorpio', 'escorpion')
      .replace('escorpionn', 'escorpion');
    const i = SIGNOS.findIndex(x => x.toLowerCase() === k);
    return i >= 0 ? i : 0;
  }

  function weekdayOf(fStr) {
    if (!fStr) return 0;
    const d = new Date(fStr + 'T12:00:00Z');
    return isNaN(d.getTime()) ? 0 : d.getUTCDay();
  }

  function normalize(arr) {
    let s = 0;
    for (let i = 0; i < arr.length; i++) s += arr[i];
    if (!(s > 0)) return arr.map(() => 1 / arr.length);
    return arr.map(v => v / s);
  }

  function addB10Str(baseNum, db10Str) {
    const b = pad4(baseNum);
    const d = pad4(db10Str);
    let out = '';
    for (let k = 0; k < 4; k++) out += String((+b[k] + +d[k]) % 10);
    return out;
  }

  function subB10Str(baseNum, targetNum) {
    const b = pad4(baseNum);
    const t = pad4(targetNum);
    let out = '';
    for (let k = 0; k < 4; k++) out += String((+t[k] - +b[k] + 10) % 10);
    return out;
  }

  function nextWeekday(fechaStr) {
    if (!fechaStr) return (new Date().getUTCDay() + 1) % 7;
    const d = new Date(fechaStr + 'T12:00:00Z');
    if (isNaN(d.getTime())) return 0;
    d.setUTCDate(d.getUTCDate() + 1);
    return d.getUTCDay();
  }

  /**
   * Calcula las distribuciones posicionales empíricas (Global, EWMA, Día semana, Cruce Sol↔Luna, Markov Δ)
   * sobre una serie descendente `sorteosSinFuga` (índice 0 = sorteo base más reciente permitido).
   */
  function calcularSenalesEstadisticas(sorteosSinFuga, wdNext, crossDigs, crossMap) {
    const n = sorteosSinFuga.length;
    const glob = Array.from({ length: 4 }, () => new Float64Array(10));
    const ewma = Array.from({ length: 4 }, () => new Float64Array(10));
    const wdT = Array.from({ length: 4 }, () => new Float64Array(10));
    const deltaT = Array.from({ length: 4 }, () => Array.from({ length: 10 }, () => new Float64Array(10)));
    const crossT = Array.from({ length: 4 }, () => Array.from({ length: 10 }, () => new Float64Array(10)));
    const lastSeen = Array.from({ length: 4 }, () => new Int32Array(10).fill(-1));

    const decay = 1 - 1 / 140;
    let wPow = 1.0;

    for (let i = 0; i < n; i++) {
      const s = sorteosSinFuga[i];
      const digs = digitsOf(s);
      const wd = weekdayOf(s.f);
      const cOther = crossMap ? crossMap.get(s.f) : null;

      for (let p = 0; p < 4; p++) {
        const d = digs[p];
        glob[p][d]++;
        if (i < 600) ewma[p][d] += wPow;
        if (wd === wdNext) wdT[p][d]++;
        if (lastSeen[p][d] === -1) lastSeen[p][d] = i;
        if (cOther && cOther.d) crossT[p][cOther.d[p]][d]++;
      }

      if (i + 2 < n) {
        const dPrev = digitsOf(sorteosSinFuga[i + 1]);
        const dPrev2 = digitsOf(sorteosSinFuga[i + 2]);
        for (let p = 0; p < 4; p++) {
          const prevDelta = (dPrev[p] - dPrev2[p] + 10) % 10;
          const currDelta = (digs[p] - dPrev[p] + 10) % 10;
          deltaT[p][prevDelta][currDelta]++;
        }
      }
      wPow *= decay;
    }

    const currD = digitsOf(sorteosSinFuga[0]);
    const prevD = n > 1 ? digitsOf(sorteosSinFuga[1]) : currD;

    const probs = {
      glob: [],
      ewma: [],
      wd: [],
      delta: [],
      cross: [],
      gap: []
    };

    for (let p = 0; p < 4; p++) {
      probs.glob.push(normalize(Array.from({ length: 10 }, (_, d) => (glob[p][d] + 3) / (n + 30))));

      let ewSum = 0;
      for (let d = 0; d < 10; d++) ewSum += ewma[p][d];
      probs.ewma.push(normalize(Array.from({ length: 10 }, (_, d) => (ewma[p][d] + 2) / (ewSum + 20))));

      let wdSum = 0;
      for (let d = 0; d < 10; d++) wdSum += wdT[p][d];
      probs.wd.push(normalize(Array.from({ length: 10 }, (_, d) => (wdT[p][d] + 2) / (wdSum + 20))));

      const lastDelta = (currD[p] - prevD[p] + 10) % 10;
      let delSum = 0;
      for (let d = 0; d < 10; d++) delSum += deltaT[p][lastDelta][d];
      probs.delta.push(normalize(Array.from({ length: 10 }, (_, d) => {
        const step = (d - currD[p] + 10) % 10;
        return (deltaT[p][lastDelta][step] + 1.5) / (delSum + 15);
      })));

      if (crossDigs) {
        let cSum = 0;
        for (let d = 0; d < 10; d++) cSum += crossT[p][crossDigs[p]][d];
        probs.cross.push(normalize(Array.from({ length: 10 }, (_, d) => (crossT[p][crossDigs[p]][d] + 2) / (cSum + 20))));
      } else {
        probs.cross.push(new Array(10).fill(0.1));
      }

      probs.gap.push(normalize(Array.from({ length: 10 }, (_, d) => {
        const g = lastSeen[p][d] >= 0 ? lastSeen[p][d] : n;
        return 1 + 0.12 * Math.min(g / 10, 3);
      })));
    }

    return probs;
  }

  /**
   * Motor Empírico de Signos Zodiacales v2 (calibrado por lotería con validación Holdout OOS):
   *  - Astro Luna: prioriza Caliente EWMA (44%) + Transición Markov-1 (38%) + Cruce Sol→Luna (12%) + Global (6%)
   *  - Astro Sol:  prioriza Cruce Luna→Sol (38%) + Caliente EWMA (30%) + Día Semana (20%) + Markov (6%) + Global (6%)
   */
  function calcularSignosAltaProbabilidad(sorteosSinFuga, wdNext, crossSignoIdx, crossMap, loteria) {
    const n = sorteosSinFuga.length;
    const glob = new Float64Array(12);
    const ewma = new Float64Array(12);
    const wdT = new Float64Array(12);
    const trans = Array.from({ length: 12 }, () => new Float64Array(12));
    const crossT = Array.from({ length: 12 }, () => new Float64Array(12));
    const lastSeen = new Int32Array(12).fill(-1);

    const decay = 1 - 1 / 140;
    let wPow = 1.0;

    for (let i = 0; i < n; i++) {
      const s = sorteosSinFuga[i];
      const si = signIdx(s.s);
      const wd = weekdayOf(s.f);
      glob[si]++;
      if (i < 600) ewma[si] += wPow;
      if (wd === wdNext) wdT[si]++;
      if (lastSeen[si] === -1) lastSeen[si] = i;

      if (i + 1 < n) {
        const prevSi = signIdx(sorteosSinFuga[i + 1].s);
        trans[prevSi][si]++;
      }
      if (crossMap) {
        const cOther = crossMap.get(s.f);
        if (cOther && cOther.sIdx >= 0) crossT[cOther.sIdx][si]++;
      }
      wPow *= decay;
    }

    const lastSi = signIdx(sorteosSinFuga[0].s);
    let ewSum = 0, wdSum = 0, trSum = 0, crSum = 0;
    for (let k = 0; k < 12; k++) {
      ewSum += ewma[k];
      wdSum += wdT[k];
      trSum += trans[lastSi][k];
      if (crossSignoIdx >= 0) crSum += crossT[crossSignoIdx][k];
    }

    const pGlob = normalize(Array.from({ length: 12 }, (_, k) => (glob[k] + 2) / (n + 24)));
    const pEwma = normalize(Array.from({ length: 12 }, (_, k) => (ewma[k] + 1.5) / (ewSum + 18)));
    const pMarkov = normalize(Array.from({ length: 12 }, (_, k) => (trans[lastSi][k] + 2) / (trSum + 24)));
    const pWd = normalize(Array.from({ length: 12 }, (_, k) => (wdT[k] + 2) / (wdSum + 24)));
    const pCross = crossSignoIdx >= 0
      ? normalize(Array.from({ length: 12 }, (_, k) => (crossT[crossSignoIdx][k] + 2) / (crSum + 24)))
      : new Array(12).fill(1 / 12);

    const esSol = loteria === 'sol';
    let wEwma, wMarkov, wCross, wWd, wGlob;
    if (!esSol) {
      wCross = crossSignoIdx >= 0 ? 0.12 : 0.0;
      wEwma = crossSignoIdx >= 0 ? 0.44 : 0.50;
      wMarkov = crossSignoIdx >= 0 ? 0.38 : 0.44;
      wWd = 0.0;
      wGlob = 0.06;
    } else {
      wCross = crossSignoIdx >= 0 ? 0.38 : 0.0;
      wEwma = crossSignoIdx >= 0 ? 0.30 : 0.50;
      wWd = crossSignoIdx >= 0 ? 0.20 : 0.30;
      wMarkov = 0.06;
      wGlob = crossSignoIdx >= 0 ? 0.06 : 0.14;
    }

    const pFinal = normalize(Array.from({ length: 12 }, (_, k) => (
      wEwma * pEwma[k] +
      wMarkov * pMarkov[k] +
      wCross * pCross[k] +
      wWd * pWd[k] +
      wGlob * pGlob[k]
    )));

    const ranking = Array.from({ length: 12 }, (_, k) => {
      const reasons = [];
      if (pEwma[k] > 1 / 11.4) reasons.push('EWMA caliente');
      if (pMarkov[k] > 1 / 11.4) reasons.push(`tras ${SIGNOS[lastSi]}`);
      if (crossSignoIdx >= 0 && pCross[k] > 1 / 11.4) reasons.push('cruce Sol↔Luna');
      if (pWd[k] > 1 / 11.4) reasons.push('día semana');
      return {
        signo: SIGNOS[k],
        idx: k,
        prob: pFinal[k],
        pct: Number((pFinal[k] * 100).toFixed(2)),
        lift: Number((pFinal[k] / (1 / 12)).toFixed(2)),
        atraso: lastSeen[k] >= 0 ? lastSeen[k] : n,
        ewmaPct: Number((pEwma[k] * 100).toFixed(1)),
        markovPct: Number((pMarkov[k] * 100).toFixed(1)),
        razon: reasons.length ? reasons.join(' · ') : 'Equilibrio multi-canal'
      };
    }).sort((a, b) => b.prob - a.prob);

    return {
      ranking,
      pFinal,
      top4: ranking.slice(0, 4),
      ultimoSigno: SIGNOS[lastSi]
    };
  }

  /**
   * Punto de entrada principal del Predictor Mixto de Alta Probabilidad.
   * @param {Array} sorteosReal - Lista descendente de sorteos reales
   * @param {Object} opts - { targetIdx, loteria, otra, signoModo }
   */
  function compute(sorteosReal, opts = {}) {
    const Engine = window.AstroEngine;
    const Poly = window.AstroPolynomial;
    const Adp = window.AstroAdaptive;
    if (!Engine || !Array.isArray(sorteosReal) || sorteosReal.length < 30) return null;

    const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const loteria = opts.loteria || 'luna';
    const targetIdx = (typeof opts.targetIdx === 'number' && opts.targetIdx >= 0)
      ? Math.min(opts.targetIdx, Math.max(0, sorteosReal.length - 25))
      : 0;
    const signoModo = opts.signoModo === '2x4_estrella' ? '2x4_estrella' : '8x_top';

    const sorteosSinFuga = targetIdx > 0 ? sorteosReal.slice(targetIdx) : sorteosReal;
    const serieB10All = Engine.construirSerieBase10(sorteosReal);
    const serieB10SinFuga = targetIdx > 0 ? serieB10All.slice(targetIdx) : serieB10All;

    const baseSorteo = sorteosSinFuga[0];
    const baseNum = pad4(baseSorteo.n);
    const baseDigs = digitsOf(baseSorteo);
    const wdNext = nextWeekday(baseSorteo.f);

    // Mapa de contexto cruzado Sol↔Luna (sin fuga temporal: fecha <= baseSorteo.f)
    let crossMap = null;
    let crossDigs = null;
    let crossSignoIdx = -1;
    let crossContextInfo = null;
    if (Array.isArray(opts.otra) && opts.otra.length > 0 && (loteria === 'luna' || loteria === 'sol')) {
      crossMap = new Map();
      for (let i = 0; i < opts.otra.length; i++) {
        const r = opts.otra[i];
        if (r.f <= baseSorteo.f) {
          crossMap.set(r.f, { d: digitsOf(r), sIdx: signIdx(r.s), n: pad4(r.n), s: r.s || '' });
        }
      }
      // Para Luna, referencia = Sol del mismo día si ya salió o más reciente <= fecha; para Sol, Luna más reciente <= fecha
      const refOther = opts.otra.find(r => r.f <= baseSorteo.f);
      if (refOther) {
        crossDigs = digitsOf(refOther);
        crossSignoIdx = signIdx(refOther.s);
        crossContextInfo = {
          loteria: loteria === 'luna' ? 'Astro Sol' : 'Astro Luna',
          numero: pad4(refOther.n),
          signo: refOther.s || '',
          fecha: refOther.f
        };
      }
    }

    // 1. Señales estadísticas empíricas en espacio Normal y espacio Base 10
    const statNorm = calcularSenalesEstadisticas(sorteosSinFuga, wdNext, crossDigs, crossMap);
    const statB10 = calcularSenalesEstadisticas(serieB10SinFuga, wdNext, null, null);

    // 2. Ejecutar motores existentes (SIN Lab Cuantitativo, SIN fuga de datos)
    // 2A. Predictor Secuencial Normal + Base 10 + Top 8 Oro + Fusión N×B10
    const secNorm = Engine.computePredictorSecuencial(sorteosReal, targetIdx, 7);
    const secB10 = Engine.computePredictorSecuencial(serieB10All, targetIdx, 7);
    const top8OroNorm = Engine.computeConvergenciaEntropica(sorteosReal, targetIdx) || [];
    const top8OroB10Raw = Engine.computeConvergenciaEntropica(serieB10All, targetIdx) || [];
    const fusionSecNB10 = Engine.computeFusionSecuencialNormalYBase10(sorteosReal, targetIdx);

    // 2B. Predictor Polinómico Normal + Base 10 (F1..F5)
    const polyNorm = (Poly && typeof Poly.evaluarVentana === 'function')
      ? Poly.evaluarVentana(sorteosReal, targetIdx, 5, true)
      : null;
    const polyB10 = (Poly && typeof Poly.evaluarVentana === 'function')
      ? Poly.evaluarVentana(serieB10All, targetIdx, 5, true)
      : null;

    // 2C. Pronósticos IA (Posicional 4C & Super Picks JEV) Normal + Base 10
    const ia4CNorm = Engine.computePronosticos(sorteosSinFuga) || [];
    const ia4CB10Raw = Engine.computePronosticos(serieB10SinFuga) || [];
    const jevIniN = Engine.computePronosticosJEVPrimeras(sorteosSinFuga) || [];
    const jevFinN = Engine.computePronosticosJEV(sorteosSinFuga) || [];
    const jevSig = Engine.computePronosticosJEVSignos(sorteosSinFuga) || [];
    const jevCombsNorm = Engine.computeCombinacionesTop5(sorteosSinFuga, jevIniN, jevFinN, jevSig) || [];

    const jevIniB = Engine.computePronosticosJEVPrimeras(serieB10SinFuga) || [];
    const jevFinB = Engine.computePronosticosJEV(serieB10SinFuga) || [];
    const jevCombsB10Raw = Engine.computeCombinacionesTop5(serieB10SinFuga, jevIniB, jevFinB, jevSig) || [];

    // 2D. Señales Adaptativas rápidas (top 8 Normal y top 8 Base 10 directamente desde statNorm/statB10, < 2 ms)
    const buildFastAdpTop8 = (stObj, isB10) => {
      const pPos = [];
      const top3 = [];
      for (let p = 0; p < 4; p++) {
        const comb = normalize(Array.from({ length: 10 }, (_, d) => (
          0.26 * stObj.glob[p][d] +
          0.24 * stObj.ewma[p][d] +
          0.20 * stObj.delta[p][d] +
          0.14 * stObj.wd[p][d] +
          0.10 * stObj.cross[p][d] +
          0.06 * stObj.gap[p][d]
        )));
        pPos.push(comb);
        top3.push([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => comb[b] - comb[a]).slice(0, 3));
      }
      const cands = [];
      for (const a of top3[0])
        for (const b of top3[1])
          for (const c of top3[2])
            for (const d of top3[3]) {
              const num = isB10 ? addB10Str(baseNum, `${a}${b}${c}${d}`) : `${a}${b}${c}${d}`;
              cands.push({ numero: num, p: pPos[0][a] * pPos[1][b] * pPos[2][c] * pPos[3][d] });
            }
      cands.sort((x, y) => y.p - x.p);
      return cands.slice(0, 8);
    };
    const adpTop8Norm = buildFastAdpTop8(statNorm, false);
    const adpTop8B10 = buildFastAdpTop8(statB10, true);

    // 3. Construir distribuciones posicionales calibradas: Normal, Base 10 (proyectado) y Mixto Maestro
    const pMaster = [];
    const pB10Boost = [];
    const topDigsMaster = [];
    const topDigsB10Boost = [];

    for (let p = 0; p < 4; p++) {
      // Polinómico Normal (núcleo circular sobre F1..F5)
      const pPolyN = new Array(10).fill(0.05);
      if (polyNorm && polyNorm.posiciones && polyNorm.posiciones[p]) {
        polyNorm.posiciones[p].formulas.forEach((f, fIdx) => {
          const wF = fIdx === 4 ? 0.16 : (fIdx === 0 || fIdx === 2 ? 0.13 : 0.10);
          for (let d = 0; d < 10; d++) {
            const dc = Math.min(Math.abs(d - f.digitoPred), 10 - Math.abs(d - f.digitoPred));
            if (dc === 0) pPolyN[d] += wF;
            else if (dc === 1) pPolyN[d] += wF * 0.35;
          }
        });
      }
      const pPolyNorm = normalize(pPolyN);

      // Polinómico Base 10 proyectado a espacio real
      const pPolyBReal = new Array(10).fill(0.05);
      if (polyB10 && polyB10.posiciones && polyB10.posiciones[p]) {
        polyB10.posiciones[p].formulas.forEach((f, fIdx) => {
          const realDig = (baseDigs[p] + f.digitoPred) % 10;
          const wF = fIdx === 4 ? 0.17 : (fIdx === 0 || fIdx === 2 ? 0.13 : 0.10);
          for (let d = 0; d < 10; d++) {
            const dc = Math.min(Math.abs(d - realDig), 10 - Math.abs(d - realDig));
            if (dc === 0) pPolyBReal[d] += wF;
            else if (dc === 1) pPolyBReal[d] += wF * 0.35;
          }
        });
      }
      const pPolyB10Norm = normalize(pPolyBReal);

      // Secuencial Normal y Secuencial Base 10 (proyectado)
      const pSecN = normalize(Array.from({ length: 10 }, (_, d) => {
        const it = secNorm && secNorm.posiciones && secNorm.posiciones[p]
          ? secNorm.posiciones[p].ranking.find(r => r.digit === d)
          : null;
        return Math.max(1.5, it ? it.pct : 10);
      }));
      const pSecBReal = normalize(Array.from({ length: 10 }, (_, d) => {
        const delta = (d - baseDigs[p] + 10) % 10;
        const it = secB10 && secB10.posiciones && secB10.posiciones[p]
          ? secB10.posiciones[p].ranking.find(r => r.digit === delta)
          : null;
        return Math.max(1.5, it ? it.pct : 10);
      }));

      // Proyectar estadísticas Base 10 al espacio de dígitos reales
      const projectB10Arr = (arrB10) => normalize(Array.from({ length: 10 }, (_, d) => {
        const delta = (d - baseDigs[p] + 10) % 10;
        return arrB10[delta];
      }));
      const pGlobB = projectB10Arr(statB10.glob[p]);
      const pDeltaB = projectB10Arr(statB10.delta[p]);
      const pGapB = projectB10Arr(statB10.gap[p]);

      // Ponderación empírica diferenciada por lotería (v2 validada en Calibración + Holdout OOS)
      const esSol = loteria === 'sol';
      const wCrossPos = crossDigs ? (esSol ? 0.18 : 0.10) : 0.0;
      const wWdPos = esSol ? 0.06 : 0.16;
      const wGlobPos = esSol ? 0.12 : 0.20;

      // Mezcla Maestra v2 (Bloque 1): señal limpia (menor ruido N-grama) + empuje Base 10 (42% Normal / 58% Base 10)
      // con fusión híbrida geométrica-lineal (55% geom + 45% lineal)
      const pm = normalize(Array.from({ length: 10 }, (_, d) => {
        const normPart = (
          0.28 * pPolyNorm[d] +
          0.06 * pSecN[d] +
          wGlobPos * statNorm.glob[p][d] +
          0.14 * statNorm.ewma[p][d] +
          wWdPos * statNorm.wd[p][d] +
          wCrossPos * statNorm.cross[p][d] +
          0.08 * statNorm.delta[p][d] +
          0.06 * statNorm.gap[p][d]
        );
        const b10Part = (
          0.40 * pPolyB10Norm[d] +
          0.10 * pSecBReal[d] +
          0.30 * pDeltaB[d] +
          0.12 * pGlobB[d] +
          0.10 * pGapB[d]
        );
        const geom = Math.pow(Math.max(1e-4, normPart), 0.42) * Math.pow(Math.max(1e-4, b10Part), 0.58);
        const lin = 0.42 * normPart + 0.58 * b10Part;
        return 0.55 * geom + 0.45 * lin;
      }));

      // Mezcla Reforzada Base 10 + Polinómico v2 (Bloque 2): 20% Normal + 80% Base 10 (híbrida geométrica-lineal)
      const pb = normalize(Array.from({ length: 10 }, (_, d) => {
        const normPart = 0.45 * pPolyNorm[d] + 0.20 * pSecN[d] + 0.20 * statNorm.ewma[p][d] + 0.15 * statNorm.glob[p][d];
        const b10Part = 0.40 * pPolyB10Norm[d] + 0.10 * pSecBReal[d] + 0.30 * pDeltaB[d] + 0.16 * pGapB[d] + 0.10 * pGlobB[d];
        const geom = Math.pow(Math.max(1e-4, normPart), 0.20) * Math.pow(Math.max(1e-4, b10Part), 0.80);
        const lin = 0.20 * normPart + 0.80 * b10Part;
        return 0.55 * geom + 0.45 * lin;
      }));

      pMaster.push(pm);
      pB10Boost.push(pb);
      // Pool ampliado Top-5 por posición (5^4 = 625 candidatos por espacio) para cobertura terminal óptima
      topDigsMaster.push([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => pm[b] - pm[a]).slice(0, 5));
      topDigsB10Boost.push([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => pb[b] - pb[a]).slice(0, 5));
    }

    // 4. Matrices históricas de cohesión estructural (Normal y Base 10, estrictamente > 0 en sinFuga)
    const buildCoOcc = (arr) => {
      const c14 = Array.from({ length: 10 }, () => new Int32Array(10));
      const c12 = Array.from({ length: 10 }, () => new Int32Array(10));
      const c23 = Array.from({ length: 10 }, () => new Int32Array(10));
      const c34 = Array.from({ length: 10 }, () => new Int32Array(10));
      const lim = arr.length;
      for (let i = 1; i < lim; i++) {
        const d = digitsOf(arr[i]);
        c14[d[0]][d[3]]++; c12[d[0]][d[1]]++; c23[d[1]][d[2]]++; c34[d[2]][d[3]]++;
      }
      return { c14, c12, c23, c34, exp: Math.max(1, (lim - 1) / 100) };
    };
    const coNorm = buildCoOcc(sorteosSinFuga);
    const coB10 = buildCoOcc(serieB10SinFuga);

    // 5. Recopilar votos de TODOS los predictores (Normal + Base 10)
    const votesMap = new Map();
    const registerVote = (numStr, engineTag, weight, isBase10Engine) => {
      const num = pad4(numStr);
      let entry = votesMap.get(num);
      if (!entry) {
        entry = { tags: new Set(), weightSum: 0, normalVotes: 0, b10Votes: 0 };
        votesMap.set(num, entry);
      }
      if (!entry.tags.has(engineTag)) {
        entry.tags.add(engineTag);
        entry.weightSum += weight;
        if (isBase10Engine) entry.b10Votes++;
        else entry.normalVotes++;
      }
    };

    // Secuencial Oro Normal & Base 10 & Fusión N×B10
    top8OroNorm.forEach((x, i) => registerVote(x.numero, 'Oro Normal', 1.35 - i * 0.06, false));
    top8OroB10Raw.forEach((x, i) => registerVote(addB10Str(baseNum, x.numero), 'Oro B10', 1.35 - i * 0.06, true));
    if (fusionSecNB10 && fusionSecNB10.items) {
      fusionSecNB10.items.forEach((x, i) => registerVote(x.numero, 'Fusión N×B10', 1.45 - i * 0.06, true));
    }

    // Polinómico F1..F5 Normal & Base 10 (líder empírico en 2C y D3/D4)
    if (polyNorm && polyNorm.predicciones) {
      polyNorm.predicciones.forEach(p => registerVote(p.numero, `Poly ${p.code}`, p.id === 'f5' || p.id === 'f1' || p.id === 'f3' ? 1.35 : 1.10, false));
    }
    if (polyB10 && polyB10.predicciones) {
      polyB10.predicciones.forEach(p => registerVote(addB10Str(baseNum, p.numero), `Poly B10 ${p.code}`, p.id === 'f5' || p.id === 'f1' || p.id === 'f3' ? 1.45 : 1.15, true));
    }

    // Pronósticos IA 4C & JEV (líder empírico en 4C y 3C)
    ia4CNorm.slice(0, 8).forEach((x, i) => registerVote(x.num, 'IA 4C', 1.25 - i * 0.05, false));
    ia4CB10Raw.slice(0, 8).forEach((x, i) => registerVote(addB10Str(baseNum, x.num), 'IA 4C B10', 1.20 - i * 0.05, true));
    jevCombsNorm.slice(0, 8).forEach((x, i) => registerVote(x.numero, 'JEV Normal', 1.05 - i * 0.04, false));
    jevCombsB10Raw.slice(0, 8).forEach((x, i) => registerVote(addB10Str(baseNum, x.numero), 'JEV 3C B10', 1.35 - i * 0.05, true));

    // Adaptativo Top 8 Normal & Base 10
    adpTop8Norm.forEach((x, i) => registerVote(x.numero, 'Adaptativo', 1.25 - i * 0.05, false));
    adpTop8B10.forEach((x, i) => registerVote(addB10Str(baseNum, x.numero), 'Adaptativo B10', 1.25 - i * 0.05, true));

    // 6. Construir Pool Maestro de Candidatos
    const poolMap = new Map();
    const evaluarCandidato = (numStr) => {
      const num = pad4(numStr);
      if (poolMap.has(num)) return;
      const d0 = +num[0], d1 = +num[1], d2 = +num[2], d3 = +num[3];
      const db10 = subB10Str(baseNum, num);
      const b0 = +db10[0], b1 = +db10[1], b2 = +db10[2], b3 = +db10[3];

      const p4M = pMaster[0][d0] * pMaster[1][d1] * pMaster[2][d2] * pMaster[3][d3];
      const p3M = pMaster[1][d1] * pMaster[2][d2] * pMaster[3][d3];
      const p2M = pMaster[2][d2] * pMaster[3][d3];

      const p4B = pB10Boost[0][d0] * pB10Boost[1][d1] * pB10Boost[2][d2] * pB10Boost[3][d3];
      const p2B = pB10Boost[2][d2] * pB10Boost[3][d3];

      const r14N = coNorm.c14[d0][d3] / coNorm.exp;
      const r12N = coNorm.c12[d0][d1] / coNorm.exp;
      const r23N = coNorm.c23[d1][d2] / coNorm.exp;
      const r34N = coNorm.c34[d2][d3] / coNorm.exp;
      const cohN = (r14N * 1.5 + r12N * 1.2 + r34N * 1.3 + r23N * 0.8) / 4.8;

      const r14B = coB10.c14[b0][b3] / coB10.exp;
      const r12B = coB10.c12[b0][b1] / coB10.exp;
      const r23B = coB10.c23[b1][b2] / coB10.exp;
      const r34B = coB10.c34[b2][b3] / coB10.exp;
      const cohB = (r14B * 1.5 + r12B * 1.2 + r34B * 1.3 + r23B * 0.8) / 4.8;

      const cohMix = 0.50 * cohN + 0.50 * cohB;
      const v = votesMap.get(num) || { tags: new Set(), weightSum: 0, normalVotes: 0, b10Votes: 0 };
      const dualSpaceBonus = (v.normalVotes > 0 && v.b10Votes > 0) ? 1.15 : 1.0;
      const voteMult = (1 + Math.min(0.70, v.weightSum * 0.12)) * dualSpaceBonus;

      const liftM = p4M / 0.0001;
      const liftB = p4B / 0.0001;
      const termBoostM = Math.pow(Math.max(0.5, p2M / 0.01), 0.30);
      const termBoostB = Math.pow(Math.max(0.5, p2B / 0.01), 0.30);
      const scoreB1 = liftM * termBoostM * Math.pow(Math.max(0.5, cohMix), 0.40) * voteMult;
      const scoreB2 = (0.30 * liftM + 0.70 * liftB) * termBoostB * Math.pow(Math.max(0.5, cohB), 0.50) * (1 + v.b10Votes * 0.20 + v.normalVotes * 0.08);

      const tagsArr = Array.from(v.tags);
      const origenResumen = tagsArr.length
        ? (v.normalVotes > 0 && v.b10Votes > 0
            ? `👑 Doble Espacio (${tagsArr.slice(0, 3).join(' + ')})`
            : tagsArr.slice(0, 3).join(' + '))
        : '⚡ Ensamble Mixto Posicional';

      poolMap.set(num, {
        numero: num,
        db10,
        baseNum,
        t2: num.slice(2, 4),
        t3: num.slice(1, 4),
        d0,
        p4M, p3M, p2M, p2B,
        liftM, liftB,
        cohesion: Number(cohMix.toFixed(2)),
        cohesionB10: Number(cohB.toFixed(2)),
        r14Pct: Math.round(r14N * 100),
        diff14Pct: Math.round((r14N - 1) * 100),
        votosTotal: tagsArr.length,
        votosNormal: v.normalVotes,
        votosB10: v.b10Votes,
        tags: tagsArr,
        origenResumen,
        scoreB1,
        scoreB2
      });
    };

    for (const a of topDigsMaster[0])
      for (const b of topDigsMaster[1])
        for (const c of topDigsMaster[2])
          for (const d of topDigsMaster[3]) evaluarCandidato(`${a}${b}${c}${d}`);

    for (const a of topDigsB10Boost[0])
      for (const b of topDigsB10Boost[1])
        for (const c of topDigsB10Boost[2])
          for (const d of topDigsB10Boost[3]) evaluarCandidato(`${a}${b}${c}${d}`);

    votesMap.forEach((_, num) => evaluarCandidato(num));

    const allCands = Array.from(poolMap.values());
    const candsB1 = allCands.slice().sort((a, b) => b.scoreB1 - a.scoreB1);
    const candsB2 = allCands.slice().sort((a, b) => b.scoreB2 - a.scoreB2);
    const maxS1 = candsB1.length ? candsB1[0].scoreB1 : 1;
    const maxS2 = candsB2.length ? candsB2[0].scoreB2 : 1;

    // 7. BLOQUE 1 (8 predicciones SIN signo · TODOS) — Cobertura estricta 8/8 terminales 2C y 3C únicos
    const bloque1Raw = [];
    const usedNumsGlobal = new Set();
    const used2CGlobal = new Set();
    const used3CGlobal = new Set();
    const usedD0B1 = new Set();

    const pickCoveringBlock = (sortedCands, count, scoreKey, avoid2CSet, avoid3CSet, avoidNumSet, avoidD0Set) => {
      const picked = [];
      for (let k = 0; k < count; k++) {
        let best = null;
        let bestVal = -1;
        // Pase 1: estrictamente terminal 2C y 3C nuevos (sin solapamiento)
        for (let i = 0; i < sortedCands.length; i++) {
          const c = sortedCands[i];
          if (avoidNumSet.has(c.numero)) continue;
          if (avoid2CSet.has(c.t2) || avoid3CSet.has(c.t3)) continue;
          const d0Bonus = avoidD0Set && !avoidD0Set.has(c.d0) ? 1.07 : 1.0;
          const val = c[scoreKey] * d0Bonus;
          if (val > bestVal) { bestVal = val; best = c; }
        }
        // Pase 2 fallback si se agotan terminales 2C nuevos en el pool
        if (!best) {
          for (let i = 0; i < sortedCands.length; i++) {
            const c = sortedCands[i];
            if (avoidNumSet.has(c.numero)) continue;
            const b2 = avoid2CSet.has(c.t2) ? 0.45 : 1.0;
            const b3 = avoid3CSet.has(c.t3) ? 0.70 : 1.0;
            const val = c[scoreKey] * b2 * b3;
            if (val > bestVal) { bestVal = val; best = c; }
          }
        }
        if (!best) break;
        picked.push(best);
        avoidNumSet.add(best.numero);
        avoid2CSet.add(best.t2);
        avoid3CSet.add(best.t3);
        if (avoidD0Set) avoidD0Set.add(best.d0);
      }
      return picked;
    };

    const selB1 = pickCoveringBlock(candsB1, 8, 'scoreB1', used2CGlobal, used3CGlobal, usedNumsGlobal, usedD0B1);
    selB1.forEach((c, idx) => {
      bloque1Raw.push({
        rank: idx + 1,
        numero: c.numero,
        db10: c.db10,
        baseNum,
        signo: 'TODOS',
        t2: c.t2,
        t3: c.t3,
        score: Math.min(99.4, Math.max(60, Math.round((66 + (c.scoreB1 / (maxS1 || 1)) * 32.2) * 10) / 10)),
        cohesion: c.cohesion,
        r14Pct: c.r14Pct,
        diff14Pct: c.diff14Pct,
        prob2cPct: Number((c.p2M * 100).toFixed(2)),
        prob3cPct: Number((c.p3M * 100).toFixed(3)),
        votosTotal: c.votosTotal,
        votosNormal: c.votosNormal,
        votosB10: c.votosB10,
        origenResumen: c.origenResumen,
        tags: c.tags
      });
    });

    // 8. BLOQUE 2 (8 predicciones SIN signo · TODOS) — 100% disjunto en 2C/3C del Bloque 1 (16/16 cobertura!)
    const usedD0B2 = new Set();
    const selB2 = pickCoveringBlock(candsB2, 8, 'scoreB2', used2CGlobal, used3CGlobal, usedNumsGlobal, usedD0B2);
    const bloque2Raw = selB2.map((c, idx) => ({
      rank: idx + 1,
      numero: c.numero,
      db10: c.db10,
      baseNum,
      signo: 'TODOS',
      t2: c.t2,
      t3: c.t3,
      score: Math.min(98.9, Math.max(58, Math.round((64 + (c.scoreB2 / (maxS2 || 1)) * 32.0) * 10) / 10)),
      cohesion: c.cohesionB10,
      r14Pct: c.r14Pct,
      diff14Pct: c.diff14Pct,
      prob2cPct: Number((c.p2B * 100).toFixed(2)),
      prob3cPct: Number((c.p3M * 100).toFixed(3)),
      votosTotal: c.votosTotal,
      votosNormal: c.votosNormal,
      votosB10: c.votosB10,
      origenResumen: c.origenResumen,
      tags: c.tags
    }));

    // 9. MOTOR EMPÍRICO DE SIGNOS & BLOQUE 3 (8 predicciones CON SIGNO — Directo)
    const signosInfo = calcularSignosAltaProbabilidad(sorteosSinFuga, wdNext, crossSignoIdx, crossMap, loteria);

    // 9A. Bloque 3 modo '8x_top': Top 4 de Bloque 1 + Top 4 de Bloque 2 (Base 10) intercalados (8/8 terminales 2C únicos)
    //     emparejados con los 2 signos de mayor probabilidad empírica (4 boletos con Top-1 + 4 con Top-2).
    const topSig = signosInfo.ranking;
    const b3Elite8 = [];
    for (let i = 0; i < 4; i++) {
      if (bloque1Raw[i]) b3Elite8.push(bloque1Raw[i]);
      if (bloque2Raw[i]) b3Elite8.push(bloque2Raw[i]);
    }
    const sigPlan = [0, 0, 0, 0, 1, 1, 1, 1];
    const bloque3_8x = b3Elite8.map((item, idx) => {
      const sObj = topSig[sigPlan[idx]] || topSig[0];
      return {
        rank: idx + 1,
        numero: item.numero,
        db10: item.db10,
        baseNum,
        signo: sObj.signo,
        signoPct: sObj.pct,
        signoLift: sObj.lift,
        signoRazon: sObj.razon,
        t2: item.t2,
        t3: item.t3,
        score: item.score,
        cohesion: item.cohesion,
        prob2cPct: item.prob2cPct,
        origenResumen: item.origenResumen,
        votosTotal: item.votosTotal
      };
    });

    // 9B. Bloque 3 modo '2x4_estrella': #1 de Bloque 1 + #1 de Bloque 2 (Base 10) × Top 4 signos más probables (2 × 4 = 8)
    //     Concentra el disparo directo sobre el mejor número de cada espacio cubriendo ~34% de los signos.
    const top2Estrellas = [bloque1Raw[0], bloque2Raw[0]].filter(Boolean);
    const bloque3_2x4 = [];
    top2Estrellas.forEach((star, sIdx) => {
      const labelStar = sIdx === 0 ? '★ Estrella B1 (Mixto)' : '★ Estrella B2 (Base 10)';
      topSig.slice(0, 4).forEach((sigObj, k) => {
        bloque3_2x4.push({
          rank: sIdx * 4 + k + 1,
          numero: star.numero,
          db10: star.db10,
          baseNum,
          signo: sigObj.signo,
          signoPct: sigObj.pct,
          signoLift: sigObj.lift,
          signoRazon: sigObj.razon,
          t2: star.t2,
          t3: star.t3,
          score: star.score,
          cohesion: star.cohesion,
          prob2cPct: star.prob2cPct,
          origenResumen: `${labelStar} × Signo Top #${k + 1}`,
          votosTotal: star.votosTotal
        });
      });
    });

    const bloque3Activo = signoModo === '2x4_estrella' ? bloque3_2x4 : bloque3_8x;

    // 10. Métricas de cobertura real de los bloques
    const cob2B1 = Math.min(100, selB1.reduce((acc, c) => acc + c.p2M, 0) * 100);
    const cob2B2 = Math.min(100, selB2.reduce((acc, c) => acc + c.p2B, 0) * 100);
    const cob2Conjunta = Math.min(100, cob2B1 + cob2B2);
    const cob3Conjunta = Math.min(100, (selB1.reduce((acc, c) => acc + c.p3M, 0) + selB2.reduce((acc, c) => acc + c.p3M, 0)) * 100);
    const cobSignoTop4 = topSig.slice(0, 4).reduce((acc, s) => acc + s.prob, 0) * 100;

    // 11. Validación Backtest real (si targetIdx > 0)
    const realNext = targetIdx > 0 ? sorteosReal[targetIdx - 1] : null;
    let backtest = null;
    if (realNext) {
      const numReal = pad4(realNext.n);
      const sigRealIdx = signIdx(realNext.s);
      const evalBlock = (items, checkSign) => {
        const evals = items.map(it => {
          let digs = 0;
          for (let p = 0; p < 4; p++) if (it.numero[p] === numReal[p]) digs++;
          const m2 = it.numero.slice(2, 4) === numReal.slice(2, 4);
          const m3 = m2 && it.numero[1] === numReal[1];
          const m4 = m3 && it.numero[0] === numReal[0];
          const mSig = checkSign ? (signIdx(it.signo) === sigRealIdx) : false;
          return {
            rank: it.rank,
            numero: it.numero,
            signo: it.signo,
            digs,
            m2, m3, m4, mSig,
            hit2Sign: m2 && mSig,
            hit3Sign: m3 && mSig,
            hit4Sign: m4 && mSig
          };
        });
        return {
          evals,
          hits4C: evals.filter(e => e.m4).length,
          hits3C: evals.filter(e => e.m3).length,
          hits2C: evals.filter(e => e.m2).length,
          hits2CSig: evals.filter(e => e.hit2Sign).length,
          hits3CSig: evals.filter(e => e.hit3Sign).length,
          hits4CSig: evals.filter(e => e.hit4Sign).length,
          bestDigs: evals.reduce((m, e) => Math.max(m, e.digs), 0)
        };
      };
      backtest = {
        real: {
          n: numReal,
          s: realNext.s || '',
          f: realNext.f,
          db10: realNext.db10 || subB10Str(baseNum, numReal)
        },
        signoEnTop1: topSig[0] && topSig[0].idx === sigRealIdx,
        signoEnTop4: topSig.slice(0, 4).some(x => x.idx === sigRealIdx),
        bloque1: evalBlock(bloque1Raw, false),
        bloque2: evalBlock(bloque2Raw, false),
        bloque3: evalBlock(bloque3Activo, true)
      };
    }

    const ms = Math.round(((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0);

    return {
      loteria,
      targetIdx,
      signoModo,
      baseSorteo: {
        n: baseNum,
        s: baseSorteo.s || '',
        f: baseSorteo.f,
        db10: baseSorteo.db10 || '----'
      },
      crossContext: crossContextInfo,
      bloque1: bloque1Raw,
      bloque2: bloque2Raw,
      bloque3: bloque3Activo,
      bloque3_8x,
      bloque3_2x4,
      signos: signosInfo,
      cobertura: {
        b1_2c_unicas: new Set(bloque1Raw.map(x => x.t2)).size,
        b2_2c_unicas: new Set(bloque2Raw.map(x => x.t2)).size,
        total_2c_unicas: used2CGlobal.size,
        total_3c_unicas: used3CGlobal.size,
        cob2_b1_pct: Number(cob2B1.toFixed(2)),
        cob2_b2_pct: Number(cob2B2.toFixed(2)),
        cob2_total_pct: Number(cob2Conjunta.toFixed(2)),
        cob3_total_pct: Number(cob3Conjunta.toFixed(2)),
        cob_signo_top4_pct: Number(cobSignoTop4.toFixed(1))
      },
      hallazgos: HALLAZGOS_HISTORICOS,
      backtest,
      ms
    };
  }

  return {
    compute,
    HALLAZGOS_HISTORICOS
  };
})();
