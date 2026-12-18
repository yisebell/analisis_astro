/**
 * ==============================================================================
 * ASTRO ENGINE - MOTOR DE CÁLCULO ESTADÍSTICO EN JAVASCRIPT
 * Realiza en el navegador todos los cálculos analíticos de Excel y Python
 * Optimizaciones de alta velocidad (ejecución < 50ms sobre 10,000 sorteos)
 * ==============================================================================
 */

window.AstroEngine = (function () {
  'use strict';

  // Auxiliar para formatear cadenas numéricas con ceros a la izquierda
  function pad(num, size) {
    let s = num + '';
    while (s.length < size) s = '0' + s;
    return s;
  }

  // Normaliza nombres de signos zodiacales (tildes, mayúsculas, espacios)
  const SIGNOS_MAP = {
    aries: 'Aries', tauro: 'Tauro', geminis: 'Geminis', cancer: 'Cancer',
    leo: 'Leo', virgo: 'Virgo', libra: 'Libra', escorpion: 'Escorpion',
    escorpio: 'Escorpion', sagitario: 'Sagitario', capricornio: 'Capricornio',
    acuario: 'Acuario', piscis: 'Piscis'
  };

  function normalizarSigno(raw) {
    if (!raw) return '';
    const clean = (raw + '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return SIGNOS_MAP[clean] || ((raw + '').trim());
  }

  // Diferencia de días entre dos fechas 'YYYY-MM-DD'
  function diffDays(fechaRecienteStr, fechaAntiguaStr) {
    if (!fechaAntiguaStr) return 9999;
    const d1 = new Date(fechaRecienteStr);
    const d2 = new Date(fechaAntiguaStr);
    const diffTime = d1 - d2;
    return Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
  }

  return {
    /**
     * Calcula métricas para 4 Cifras (0000 a 9999)
     * Reproduce la hoja '4C' de resultados.xlsx
     */
    computeCifras4: function (sorteos, fechaReferencia) {
      const hoy = fechaReferencia || (sorteos[0] ? sorteos[0].f : new Date().toISOString().slice(0, 10));
      const totalSorteos = sorteos.length;
      
      // Inicializar estructura de 10,000 números
      const data = new Array(10000);
      for (let i = 0; i < 10000; i++) {
        data[i] = {
          num: pad(i, 4),
          freq: 0,
          ultimoIndice: -1,
          ultimaFecha: null,
          sorteosAtraso: totalSorteos,
          diasAtraso: 9999,
          freq10: 0,
          freq100: 0,
          freq1000: 0
        };
      }

      // Recorrer sorteos (sorteos viene en orden descendente: 0 es el más reciente)
      for (let idx = 0; idx < totalSorteos; idx++) {
        const s = sorteos[idx];
        const val = parseInt(s.n, 10);
        if (val >= 0 && val < 10000) {
          const item = data[val];
          item.freq++;
          if (item.ultimoIndice === -1) {
            item.ultimoIndice = idx;
            item.ultimaFecha = s.f;
            item.sorteosAtraso = idx;
            item.diasAtraso = diffDays(hoy, s.f);
          }
          if (idx < 10) item.freq10++;
          if (idx < 100) item.freq100++;
          if (idx < 1000) item.freq1000++;
        }
      }

      return data;
    },

    /**
     * Calcula métricas para 3 Cifras (000 a 999)
     * Reproduce la hoja '3C' (3 Primeros y 3 Últimos)
     */
    computeCifras3: function (sorteos, fechaReferencia) {
      const hoy = fechaReferencia || (sorteos[0] ? sorteos[0].f : new Date().toISOString().slice(0, 10));
      const totalSorteos = sorteos.length;

      const data = new Array(1000);
      for (let i = 0; i < 1000; i++) {
        data[i] = {
          num: pad(i, 3),
          // 3 Primeros
          freqIni: 0,
          ultimoIniIdx: -1,
          atrasoIni: totalSorteos,
          diasIni: 9999,
          // 3 Últimos
          freqFin: 0,
          ultimoFinIdx: -1,
          atrasoFin: totalSorteos,
          diasFin: 9999
        };
      }

      for (let idx = 0; idx < totalSorteos; idx++) {
        const s = sorteos[idx];
        const numStr = s.n;
        const pIni = parseInt(numStr.substring(0, 3), 10);
        const pFin = parseInt(numStr.substring(1, 4), 10);

        // 3 Primeros
        if (!isNaN(pIni)) {
          const itemIni = data[pIni];
          itemIni.freqIni++;
          if (itemIni.ultimoIniIdx === -1) {
            itemIni.ultimoIniIdx = idx;
            itemIni.atrasoIni = idx;
            itemIni.diasIni = diffDays(hoy, s.f);
          }
        }

        // 3 Últimos
        if (!isNaN(pFin)) {
          const itemFin = data[pFin];
          itemFin.freqFin++;
          if (itemFin.ultimoFinIdx === -1) {
            itemFin.ultimoFinIdx = idx;
            itemFin.atrasoFin = idx;
            itemFin.diasFin = diffDays(hoy, s.f);
          }
        }
      }

      return data;
    },

    /**
     * Calcula métricas para 2 Cifras (00 a 99)
     * Reproduce la hoja '2C' (2 Primeros, 2 Centro, 2 Últimos)
     */
    computeCifras2: function (sorteos, fechaReferencia) {
      const hoy = fechaReferencia || (sorteos[0] ? sorteos[0].f : new Date().toISOString().slice(0, 10));
      const totalSorteos = sorteos.length;

      const data = new Array(100);
      for (let i = 0; i < 100; i++) {
        data[i] = {
          num: pad(i, 2),
          // 2 Primeros
          freqIni: 0,
          ultimoIniIdx: -1,
          atrasoIni: totalSorteos,
          diasIni: 9999,
          // 2 Centro
          freqMid: 0,
          ultimoMidIdx: -1,
          atrasoMid: totalSorteos,
          diasMid: 9999,
          // 2 Últimos
          freqFin: 0,
          ultimoFinIdx: -1,
          atrasoFin: totalSorteos,
          diasFin: 9999,
          // Total Frecuencia
          totalFreq: 0
        };
      }

      for (let idx = 0; idx < totalSorteos; idx++) {
        const s = sorteos[idx];
        const numStr = s.n;
        const pIni = parseInt(numStr.substring(0, 2), 10);
        const pMid = parseInt(numStr.substring(1, 3), 10);
        const pFin = parseInt(numStr.substring(2, 4), 10);

        if (!isNaN(pIni)) {
          const it = data[pIni];
          it.freqIni++;
          if (it.ultimoIniIdx === -1) {
            it.ultimoIniIdx = idx;
            it.atrasoIni = idx;
            it.diasIni = diffDays(hoy, s.f);
          }
        }

        if (!isNaN(pMid)) {
          const it = data[pMid];
          it.freqMid++;
          if (it.ultimoMidIdx === -1) {
            it.ultimoMidIdx = idx;
            it.atrasoMid = idx;
            it.diasMid = diffDays(hoy, s.f);
          }
        }

        if (!isNaN(pFin)) {
          const it = data[pFin];
          it.freqFin++;
          if (it.ultimoFinIdx === -1) {
            it.ultimoFinIdx = idx;
            it.atrasoFin = idx;
            it.diasFin = diffDays(hoy, s.f);
          }
        }
      }

      for (let i = 0; i < 100; i++) {
        data[i].totalFreq = data[i].freqIni + data[i].freqMid + data[i].freqFin;
      }

      return data;
    },

    /**
     * Calcula métricas para 1 Cifra (0 a 9) en cada una de las 4 posiciones
     * Reproduce la hoja '1C' y calcula los Scores Ponderados
     */
    computeCifras1: function (sorteos, fechaReferencia) {
      const hoy = fechaReferencia || (sorteos[0] ? sorteos[0].f : new Date().toISOString().slice(0, 10));
      const totalSorteos = sorteos.length;

      const data = new Array(10);
      for (let i = 0; i < 10; i++) {
        data[i] = {
          num: i + '',
          pos: [
            { freq: 0, atraso: totalSorteos, dias: 9999, ultimoIdx: -1, score: 0 },
            { freq: 0, atraso: totalSorteos, dias: 9999, ultimoIdx: -1, score: 0 },
            { freq: 0, atraso: totalSorteos, dias: 9999, ultimoIdx: -1, score: 0 },
            { freq: 0, atraso: totalSorteos, dias: 9999, ultimoIdx: -1, score: 0 }
          ],
          totalFreq: 0
        };
      }

      for (let idx = 0; idx < totalSorteos; idx++) {
        const s = sorteos[idx];
        for (let p = 0; p < 4; p++) {
          const dig = s.d[p];
          if (dig >= 0 && dig <= 9) {
            const it = data[dig].pos[p];
            it.freq++;
            data[dig].totalFreq++;
            if (it.ultimoIdx === -1) {
              it.ultimoIdx = idx;
              it.atraso = idx;
              it.dias = diffDays(hoy, s.f);
            }
          }
        }
      }

      // Cálculo de sumatorias para el Score Ponderado del Excel:
      // score = (dias / sumDias) + (freq / sumFreq)
      for (let p = 0; p < 4; p++) {
        let sumDias = 0;
        let sumFreq = 0;
        for (let d = 0; d < 10; d++) {
          sumDias += data[d].pos[p].dias;
          sumFreq += data[d].pos[p].freq;
        }
        for (let d = 0; d < 10; d++) {
          const itemPos = data[d].pos[p];
          const partDias = sumDias > 0 ? (itemPos.dias / sumDias) : 0;
          const partFreq = sumFreq > 0 ? (itemPos.freq / sumFreq) : 0;
          itemPos.score = (partDias + partFreq) * 100; // Porcentaje
        }
      }

      return data;
    },

    /**
     * Calcula las Matrices de Posición y Frecuencia en múltiples ventanas
     * Reproduce la hoja 'Matrices' (10, 100, 1000 días y pares)
     */
    computeMatrices: function (sorteos) {
      const ventanas = [10, 100, 1000, sorteos.length];
      const res = {};

      ventanas.forEach(tam => {
        const limite = Math.min(tam, sorteos.length);
        const mat = [];
        for (let d = 0; d < 10; d++) {
          mat.push({
            digito: d,
            pos1: 0,
            pos2: 0,
            pos3: 0,
            pos4: 0,
            pct1: 0,
            pct2: 0,
            pct3: 0,
            pct4: 0
          });
        }

        for (let i = 0; i < limite; i++) {
          const s = sorteos[i];
          mat[s.d[0]].pos1++;
          mat[s.d[1]].pos2++;
          mat[s.d[2]].pos3++;
          mat[s.d[3]].pos4++;
        }

        if (limite > 0) {
          for (let d = 0; d < 10; d++) {
            mat[d].pct1 = (mat[d].pos1 / limite) * 100;
            mat[d].pct2 = (mat[d].pos2 / limite) * 100;
            mat[d].pct3 = (mat[d].pos3 / limite) * 100;
            mat[d].pct4 = (mat[d].pos4 / limite) * 100;
          }
        }

        // Matriz de pares (últimos 2 dígitos: Pos3 y Pos4)
        const pares = new Array(100).fill(0);
        for (let i = 0; i < limite; i++) {
          const par = parseInt(sorteos[i].n.substring(2, 4), 10);
          if (!isNaN(par)) pares[par]++;
        }

        const paresRanking = [];
        for (let p = 0; p < 100; p++) {
          paresRanking.push({ par: pad(p, 2), count: pares[p], pct: (pares[p] / limite) * 100 });
        }
        paresRanking.sort((a, b) => b.count - a.count);

        res[tam] = {
          tamano: limite,
          matriz: mat,
          paresRanking: paresRanking
        };
      });

      return res;
    },

    /**
     * Recalcula Calc_Diferencias (c), Distancias modulares (0-5) (dist) y
     * Distancia Base 10 (db10) comparando cada sorteo con el inmediatamente
     * anterior en la secuencia (índice i + 1), sin separar por lotería.
     * Útil en modo Combinado para visualizar el salto entre sorteo y sorteo.
     */
    recalcularMetricasEnConjunto: function (sorteos) {
      if (!Array.isArray(sorteos) || sorteos.length === 0) return [];
      const total = sorteos.length;
      const resultado = new Array(total);

      for (let i = 0; i < total; i++) {
        const curr = sorteos[i];
        const ant = (i + 1 < total) ? sorteos[i + 1] : null;
        const d = curr.d || [0, 0, 0, 0];
        const calcs = [0, 0, 0, 0];
        const dists = [0, 0, 0, 0];

        if (ant && ant.d) {
          const antD = ant.d;
          for (let k = 0; k < 4; k++) {
            // 1. Calc_Digito (Diferencias base 10 con ajuste)
            if (d[k] >= antD[k]) {
              calcs[k] = d[k] - antD[k];
            } else {
              calcs[k] = Math.abs((antD[k] - 10) - d[k]);
            }

            // 2. Distancias mínimas modulares (0 a 5, corregido: diff === 5 es 5)
            const diff = Math.abs(d[k] - antD[k]);
            dists[k] = Math.min(diff, 10 - diff);
          }
        }

        resultado[i] = {
          f: curr.f,
          n: curr.n,
          s: curr.s,
          l: curr.l,
          d: curr.d,
          c: calcs,
          dist: dists,
          db10: calcs.join('')
        };
      }

      return resultado;
    },

    /**
     * Calcula Distancias Modulares, Tuplas y Distancias Base 10
     * Reproduce las hojas 'Distancias', 'DistTotales' y 'DistanciasBase10'
     */
    computeDistancias: function (sorteos) {
      const ventanas = [10, 100, 1000, sorteos.length];
      const distPorVentana = {};

      ventanas.forEach(tam => {
        const limite = Math.min(tam, sorteos.length);
        // Distancias van de 0 a 5
        const tabla = [];
        for (let dist = 0; dist <= 5; dist++) {
          tabla.push({
            distancia: dist,
            pos1: 0, pos2: 0, pos3: 0, pos4: 0,
            pct1: 0, pct2: 0, pct3: 0, pct4: 0
          });
        }

        for (let i = 0; i < limite; i++) {
          const d = sorteos[i].dist;
          for (let p = 0; p < 4; p++) {
            const val = d[p];
            if (val >= 0 && val <= 5) {
              tabla[val]['pos' + (p + 1)]++;
            }
          }
        }

        if (limite > 0) {
          for (let dist = 0; dist <= 5; dist++) {
            for (let p = 1; p <= 4; p++) {
              tabla[dist]['pct' + p] = (tabla[dist]['pos' + p] / limite) * 100;
            }
          }
        }

        distPorVentana[tam] = { limite, tabla };
      });

      // Cálculo de "Mayor Probabilidad" proyectada (promedio ponderado de ventanas 10, 100, 1000, total)
      const mayorProb = [];
      for (let dist = 0; dist <= 5; dist++) {
        const item = { distancia: dist, pos1: 0, pos2: 0, pos3: 0, pos4: 0, promedio: 0 };
        let countV = 0;
        [10, 100, 1000, sorteos.length].forEach(tam => {
          const v = distPorVentana[tam];
          if (v && v.limite > 0) {
            item.pos1 += v.tabla[dist].pct1;
            item.pos2 += v.tabla[dist].pct2;
            item.pos3 += v.tabla[dist].pct3;
            item.pos4 += v.tabla[dist].pct4;
            countV++;
          }
        });
        if (countV > 0) {
          item.pos1 /= countV;
          item.pos2 /= countV;
          item.pos3 /= countV;
          item.pos4 /= countV;
          item.promedio = (item.pos1 + item.pos2 + item.pos3 + item.pos4) / 4;
        }
        mayorProb.push(item);
      }

      // Frecuencia de Tuplas de Distancias (DistTotales)
      const tuplasMap = {};
      const limiteTuplas = Math.min(2000, sorteos.length);
      for (let i = 0; i < limiteTuplas; i++) {
        const clave = sorteos[i].dist.join('-');
        tuplasMap[clave] = (tuplasMap[clave] || 0) + 1;
      }
      const tuplasRanking = Object.keys(tuplasMap).map(k => ({
        tupla: k,
        count: tuplasMap[k],
        pct: (tuplasMap[k] / limiteTuplas) * 100
      })).sort((a, b) => b.count - a.count);

      // Frecuencia de Distancias Base 10 (DistanciasBase10)
      const db10Map = {};
      for (let i = 0; i < sorteos.length; i++) {
        const b10 = sorteos[i].db10;
        if (!db10Map[b10]) {
          db10Map[b10] = { clave: b10, freq: 0, ultimoIdx: i, atraso: i };
        }
        db10Map[b10].freq++;
      }
      const db10Ranking = Object.values(db10Map).sort((a, b) => b.freq - a.freq);

      return {
        distPorVentana,
        mayorProb,
        tuplasRanking: tuplasRanking.slice(0, 30),
        db10Ranking: db10Ranking.slice(0, 50),
        db10RankingAll: db10Ranking
      };
    },

    /**
     * Búsqueda de Vecinos y Análisis de Transiciones
     * Reproduce `analisis_astro.py` y la hoja 'anterior_proximo'
     */
    computeVecinos: function (sorteos, numConsulta) {
      if (!numConsulta) return null;
      const numStr = (numConsulta + '').trim();
      const len = numStr.length;
      if (len === 0 || len > 4) return null;

      const totalSorteos = sorteos.length;
      const coincidencias = [];
      const signosCount = {};

      for (let i = 0; i < totalSorteos; i++) {
        const s = sorteos[i];
        let match = false;

        // Comprobación según longitud (4D exacto, 3D terminación, 2D terminación, 1D terminación)
        if (len === 4 && s.n === numStr) match = true;
        else if (len === 3 && s.n.substring(1, 4) === numStr) match = true;
        else if (len === 2 && s.n.substring(2, 4) === numStr) match = true;
        else if (len === 1 && s.n.substring(3, 4) === numStr) match = true;

        if (match) {
          // Sorteo ANTERIOR (salió antes cronológicamente -> índice i + 1 en arreglo descendente)
          const ant = (i + 1 < totalSorteos) ? sorteos[i + 1] : null;
          // Sorteo POSTERIOR (salió después cronológicamente -> índice i - 1 en arreglo descendente)
          const post = (i - 1 >= 0) ? sorteos[i - 1] : null;

          coincidencias.push({
            indice: i,
            fecha: s.f,
            numero: s.n,
            signo: s.s,
            loteria: s.l,
            db10: s.db10 || '-',
            anterior: ant ? { fecha: ant.f, numero: ant.n, signo: ant.s, db10: ant.db10 || '-' } : null,
            posterior: post ? { fecha: post.f, numero: post.n, signo: post.s, db10: post.db10 || '-' } : null,
            intervaloConSiguiente: 0 // Se calcula abajo
          });

          const signoNorm = normalizarSigno(s.s);
          signosCount[signoNorm] = (signosCount[signoNorm] || 0) + 1;
        }
      }

      // Calcular intervalos entre apariciones
      let sumaIntervalos = 0;
      for (let j = 0; j < coincidencias.length - 1; j++) {
        const intervalo = coincidencias[j + 1].indice - coincidencias[j].indice;
        coincidencias[j].intervaloConSiguiente = intervalo;
        sumaIntervalos += intervalo;
      }

      const totalReps = coincidencias.length;
      const promedioIntervalo = totalReps > 1 ? (sumaIntervalos / (totalReps - 1)) : 0;
      const sorteosDesdeUltimo = coincidencias[0] ? coincidencias[0].indice : totalSorteos;

      // Ranking de signos
      const signosRanking = Object.keys(signosCount).map(k => ({
        signo: k,
        count: signosCount[k],
        pct: (signosCount[k] / (totalReps || 1)) * 100
      })).sort((a, b) => b.count - a.count);

      return {
        numero: numStr,
        longitud: len,
        totalReps,
        sorteosDesdeUltimo,
        promedioIntervalo: promedioIntervalo.toFixed(1),
        signosRanking,
        coincidencias
      };
    },

    /**
     * Búsqueda de Vecinos y Transiciones por Distancia Base 10
     * Analiza el comportamiento cuando ocurre un patrón DB10: qué ocurrió antes y qué ocurre después
     */
    computeVecinosBase10: function (sorteos, db10Consulta) {
      if (db10Consulta === undefined || db10Consulta === null) return null;
      let queryStr = (db10Consulta + '').trim().replace(/[^0-9]/g, '');
      const len = queryStr.length;
      if (len === 0 || len > 4) return null;

      const totalSorteos = sorteos.length;
      const coincidencias = [];
      const signosCount = {};
      const db10PosterioresCount = {};
      const numPosterioresCount = {};

      for (let i = 0; i < totalSorteos; i++) {
        const s = sorteos[i];
        if (!s.db10) continue;
        const target = s.db10 + '';
        let match = false;

        // Comprobación de coincidencia según longitud
        if (len === 4 && target === queryStr) match = true;
        else if (len === 3 && (target.substring(1, 4) === queryStr || target.substring(0, 3) === queryStr)) match = true;
        else if (len === 2 && (target.substring(2, 4) === queryStr || target.substring(0, 2) === queryStr)) match = true;
        else if (len === 1 && target.substring(3, 4) === queryStr) match = true;

        if (match) {
          const ant = (i + 1 < totalSorteos) ? sorteos[i + 1] : null;
          const post = (i - 1 >= 0) ? sorteos[i - 1] : null;

          coincidencias.push({
            indice: i,
            fecha: s.f,
            numero: s.n,
            signo: s.s,
            loteria: s.l,
            db10: target,
            anterior: ant ? { fecha: ant.f, numero: ant.n, signo: ant.s, db10: ant.db10 || '-' } : null,
            posterior: post ? { fecha: post.f, numero: post.n, signo: post.s, db10: post.db10 || '-' } : null,
            intervaloConSiguiente: 0
          });

          const signoNorm = normalizarSigno(s.s);
          signosCount[signoNorm] = (signosCount[signoNorm] || 0) + 1;

          if (post) {
            if (post.db10) {
              db10PosterioresCount[post.db10] = (db10PosterioresCount[post.db10] || 0) + 1;
            }
            if (post.n) {
              // Guardar terminación 2D posterior para estadísticas rápidas
              const t2 = post.n.slice(-2);
              numPosterioresCount[t2] = (numPosterioresCount[t2] || 0) + 1;
            }
          }
        }
      }

      // Intervalos entre apariciones
      let sumaIntervalos = 0;
      for (let j = 0; j < coincidencias.length - 1; j++) {
        const intervalo = coincidencias[j + 1].indice - coincidencias[j].indice;
        coincidencias[j].intervaloConSiguiente = intervalo;
        sumaIntervalos += intervalo;
      }

      const totalReps = coincidencias.length;
      const promedioIntervalo = totalReps > 1 ? (sumaIntervalos / (totalReps - 1)) : 0;
      const sorteosDesdeUltimo = coincidencias[0] ? coincidencias[0].indice : totalSorteos;

      // Ranking de signos
      const signosRanking = Object.keys(signosCount).map(k => ({
        signo: k,
        count: signosCount[k],
        pct: (signosCount[k] / (totalReps || 1)) * 100
      })).sort((a, b) => b.count - a.count);

      // Ranking de DB10 más frecuentes en el sorteo posterior
      const repPostTotal = Math.max(1, coincidencias.length - (coincidencias[0] && coincidencias[0].indice === 0 ? 1 : 0));
      const db10PosterioresRanking = Object.keys(db10PosterioresCount).map(k => ({
        db10: k,
        count: db10PosterioresCount[k],
        pct: (db10PosterioresCount[k] / repPostTotal) * 100
      })).sort((a, b) => b.count - a.count).slice(0, 10);

      // Ranking de terminaciones 2D más frecuentes en sorteo posterior
      const numPosterioresRanking = Object.keys(numPosterioresCount).map(k => ({
        term2D: k,
        count: numPosterioresCount[k],
        pct: (numPosterioresCount[k] / repPostTotal) * 100
      })).sort((a, b) => b.count - a.count).slice(0, 8);

      return {
        db10: queryStr,
        longitud: len,
        totalReps,
        sorteosDesdeUltimo,
        promedioIntervalo: promedioIntervalo.toFixed(1),
        signosRanking,
        db10PosterioresRanking,
        numPosterioresRanking,
        coincidencias
      };
    },

    /**
     * Radiografía / Evaluador de una Lista de Números
     * Reproduce `tabla_analisis_numeros.py`
     */
    computeEvaluadorLista: function (sorteos, listaStr) {
      if (!listaStr) return [];
      const tokens = listaStr.replace(/[\n\r,;]+/g, ' ').split(/\s+/).filter(Boolean);
      const hoy = sorteos[0] ? sorteos[0].f : new Date().toISOString().slice(0, 10);
      const totalSorteos = sorteos.length;

      // Mapas rápidos
      const map4C = {};
      const map3Ini = {}, map3Fin = {};
      const map2Ini = {}, map2Mid = {}, map2Fin = {};

      for (let i = 0; i < totalSorteos; i++) {
        const s = sorteos[i];
        const n = s.n;
        const p3i = n.substring(0, 3);
        const p3f = n.substring(1, 4);
        const p2i = n.substring(0, 2);
        const p2m = n.substring(1, 3);
        const p2f = n.substring(2, 4);

        if (!map4C[n]) map4C[n] = { idx: i, fecha: s.f, freq: 0 };
        map4C[n].freq++;

        if (!map3Ini[p3i]) map3Ini[p3i] = { idx: i, freq: 0 };
        map3Ini[p3i].freq++;

        if (!map3Fin[p3f]) map3Fin[p3f] = { idx: i, freq: 0 };
        map3Fin[p3f].freq++;

        if (!map2Ini[p2i]) map2Ini[p2i] = { idx: i, freq: 0 };
        map2Ini[p2i].freq++;

        if (!map2Mid[p2m]) map2Mid[p2m] = { idx: i, freq: 0 };
        map2Mid[p2m].freq++;

        if (!map2Fin[p2f]) map2Fin[p2f] = { idx: i, freq: 0 };
        map2Fin[p2f].freq++;
      }

      const resultados = [];
      const vistos = new Set();

      tokens.forEach(tok => {
        const numClean = tok.trim().padStart(4, '0');
        if (numClean.length === 4 && !vistos.has(numClean)) {
          vistos.add(numClean);
          const p3i = numClean.substring(0, 3);
          const p3f = numClean.substring(1, 4);
          const p2i = numClean.substring(0, 2);
          const p2m = numClean.substring(1, 3);
          const p2f = numClean.substring(2, 4);

          const c4 = map4C[numClean] || { idx: totalSorteos, fecha: null, freq: 0 };
          const c3i = map3Ini[p3i] || { idx: totalSorteos, freq: 0 };
          const c3f = map3Fin[p3f] || { idx: totalSorteos, freq: 0 };
          const c2i = map2Ini[p2i] || { idx: totalSorteos, freq: 0 };
          const c2m = map2Mid[p2m] || { idx: totalSorteos, freq: 0 };
          const c2f = map2Fin[p2f] || { idx: totalSorteos, freq: 0 };

          // Score ponderado de probabilidad
          // Premia números con terminaciones frecuentes y atrasos cercanos al ciclo estadístico
          const score = Math.round(
            (c2f.freq * 2.5) + (c3f.freq * 5) + (c4.freq * 12) +
            Math.min(50, c2f.idx * 0.2) + Math.min(30, c3f.idx * 0.1)
          );

          resultados.push({
            numero: numClean,
            freq4: c4.freq,
            atraso4: c4.idx,
            dias4: c4.fecha ? diffDays(hoy, c4.fecha) : 9999,
            p3Ini: p3i, atraso3Ini: c3i.idx, freq3Ini: c3i.freq,
            p3Fin: p3f, atraso3Fin: c3f.idx, freq3Fin: c3f.freq,
            p2Ini: p2i, atraso2Ini: c2i.idx,
            p2Mid: p2m, atraso2Mid: c2m.idx,
            p2Fin: p2f, atraso2Fin: c2f.idx, freq2Fin: c2f.freq,
            score
          });
        }
      });

      return resultados.sort((a, b) => b.score - a.score);
    },

    /**
     * Generador de Pronósticos y Proyecciones Estadísticas
     * Combina matrices recientes, saltos modulares de mayor probabilidad
     * y atrasos para generar candidatos altamente fundamentados.
     */
    computePronosticos: function (sorteos) {
      if (!sorteos || sorteos.length < 10) return [];
      const ultimo = sorteos[0];
      const ultDigs = ultimo.d;

      // 1. Obtener matriz de 100 sorteos
      const mat100 = this.computeMatrices(sorteos)[100].matriz;
      // 2. Obtener distancias más probables
      const distInfo = this.computeDistancias(sorteos);
      const topDistancias = distInfo.mayorProb.slice().sort((a, b) => b.promedio - a.promedio);
      const distPredilecta = topDistancias[0] ? topDistancias[0].distancia : 1;
      const distAlterna = topDistancias[1] ? topDistancias[1].distancia : 2;

      // Top 3 dígitos por posición según matriz de calor
      const topDigsPorPos = [[], [], [], []];
      for (let p = 1; p <= 4; p++) {
        const col = 'pos' + p;
        const ordenados = mat100.slice().sort((a, b) => b[col] - a[col]);
        topDigsPorPos[p - 1] = ordenados.slice(0, 3).map(x => x.digito);
      }

      // Proyectar posibles dígitos sumando o restando distancias predilectas
      function saltar(d, dist) {
        return [(d + dist) % 10, (d - dist + 10) % 10];
      }

      const candidatos = [];

      // Calcular compatibilidad de distancias para cada dígito candidato
      // respecto al último sorteo, usando las distancias predilectas
      function factorCompatibilidad(digsCandidato, ultDigs, distPred, distAlt) {
        let compatibles = 0;
        for (let p = 0; p < 4; p++) {
          const distReal = (digsCandidato[p] - ultDigs[p] + 10) % 10;
          const distRealInv = (ultDigs[p] - digsCandidato[p] + 10) % 10;
          const minDist = Math.min(distReal, distRealInv);
          if (minDist === distPred || minDist === distAlt) compatibles++;
        }
        // Factor de 1.0 (0 compatibles) a 1.5 (4 compatibles)
        return 1.0 + (compatibles / 4) * 0.5;
      }

      // Generar todas las combinaciones candidatas y ordenarlas por score descendente
      for (let p1 of topDigsPorPos[0]) {
        for (let p2 of topDigsPorPos[1].slice(0, 2)) {
          for (let p3 of topDigsPorPos[2].slice(0, 2)) {
            for (let p4 of topDigsPorPos[3].slice(0, 2)) {
              const num = `${p1}${p2}${p3}${p4}`;
              const digs = [p1, p2, p3, p4];

              // Score basado en pct de cada dígito en su posición (matriz 100d)
              const promedioPct = (
                mat100[p1].pct1 + mat100[p2].pct2 +
                mat100[p3].pct3 + mat100[p4].pct4
              ) / 4;

              // Factor de compatibilidad con distancias predilectas
              const factor = factorCompatibilidad(digs, ultDigs, distPredilecta, distAlterna);

              // Score final: promedio de pct * factor, limitado entre 0 y 99
              const score = Math.min(99, Math.max(0, Math.round(promedioPct * factor)));

              candidatos.push({
                num,
                score,
                razon: `Dígitos calientes en matriz 100d [${p1}, ${p2}, ${p3}, ${p4}] con saltos compatibles a ${distPredilecta} y ${distAlterna}`
              });
            }
          }
        }
      }

      return candidatos.sort((a, b) => b.score - a.score).slice(0, 12);
    },

    /**
     * Pronósticos JEV - Ley de Equilibrio Vecinal
     * A largo plazo cada par de 2 cifras (últimas 2 posiciones) tiende a salir
     * con la misma frecuencia. Detecta pares con déficit y atraso alto.
     */
    computePronosticosJEV: function (sorteos) {
      if (!sorteos || sorteos.length < 30) return [];
      const totalSorteos = sorteos.length;
      const frecEsperada = totalSorteos / 100;

      // Frecuencia y último atraso de cada par (últimas 2 cifras)
      const pares = new Array(100);
      for (let i = 0; i < 100; i++) {
        pares[i] = { par: pad(i, 2), freq: 0, ultimoIdx: -1, freq100: 0 };
      }

      for (let idx = 0; idx < totalSorteos; idx++) {
        const p2f = parseInt(sorteos[idx].n.substring(2, 4), 10);
        if (p2f >= 0 && p2f < 100) {
          pares[p2f].freq++;
          if (pares[p2f].ultimoIdx === -1) pares[p2f].ultimoIdx = idx;
          if (idx < 100) pares[p2f].freq100++;
        }
      }

      const frecEsperada100 = Math.min(100, totalSorteos) / 100;

      const resultados = pares.map(function (p) {
        const atraso = p.ultimoIdx === -1 ? totalSorteos : p.ultimoIdx;
        const deficit = frecEsperada - p.freq;
        const deficitNorm = deficit / frecEsperada; // -1 a +1 aprox

        // Atraso relativo: cuánto ha tardado vs lo esperado
        const intervaloEsperado = p.freq > 0 ? totalSorteos / p.freq : totalSorteos;
        const atrasoRelativo = atraso / intervaloEsperado;

        // Tendencia reciente: comparar freq en últimos 100 vs lo esperado en 100
        const deficitReciente = frecEsperada100 - p.freq100;
        var tendencia = 'neutro';
        if (p.freq100 > frecEsperada100 * 1.3) tendencia = 'caliente';
        else if (p.freq100 < frecEsperada100 * 0.7) tendencia = 'frío';

        // Score JEV: combina déficit histórico, atraso relativo y tendencia reciente
        const scoreJEV = (
          Math.max(0, deficitNorm) * 40 +          // Déficit histórico (max 40pts)
          Math.min(atrasoRelativo, 3) * 10 +       // Atraso relativo (max 30pts)
          Math.max(0, deficitReciente) * 15         // Déficit reciente (variable)
        );

        // Construir razón textual
        var razon = 'Frecuencia real: ' + p.freq + ' vs esperada: ' + frecEsperada.toFixed(1);
        if (deficit > 0) razon += ' (déficit de ' + deficit.toFixed(1) + ')';
        else razon += ' (superávit de ' + Math.abs(deficit).toFixed(1) + ')';
        razon += '. Atraso: ' + atraso + ' sorteos (' + atrasoRelativo.toFixed(1) + 'x su ciclo).';
        razon += ' Tendencia reciente: ' + tendencia + '.';
        if (tendencia === 'frío' && deficit > 0) razon += ' ⚡ Doble señal de equilibrio pendiente.';

        return {
          par: p.par,
          scoreJEV: Math.round(scoreJEV * 10) / 10,
          deficit: Math.round(deficit * 10) / 10,
          atraso: atraso,
          frecuencia: p.freq,
          esperada: Math.round(frecEsperada * 10) / 10,
          atrasoRelativo: atrasoRelativo.toFixed(1),
          tendencia: tendencia,
          razon: razon
        };
      });

      return resultados.sort(function (a, b) { return b.scoreJEV - a.scoreJEV; }).slice(0, 20);
    },

    /**
     * Pronósticos JEV - Primeras 2 Cifras (Posiciones 1 y 2: 00-99)
     * Aplica la Ley de los Grandes Números al par inicial de cada sorteo.
     */
    computePronosticosJEVPrimeras: function (sorteos) {
      if (!sorteos || sorteos.length < 30) return [];
      const totalSorteos = sorteos.length;
      const frecEsperada = totalSorteos / 100;

      // Frecuencia y último atraso de cada par en primeras 2 cifras
      const pares = new Array(100);
      for (let i = 0; i < 100; i++) {
        pares[i] = { par: pad(i, 2), freq: 0, ultimoIdx: -1, freq100: 0 };
      }

      for (let idx = 0; idx < totalSorteos; idx++) {
        const p2i = parseInt(sorteos[idx].n.substring(0, 2), 10);
        if (p2i >= 0 && p2i < 100) {
          pares[p2i].freq++;
          if (pares[p2i].ultimoIdx === -1) pares[p2i].ultimoIdx = idx;
          if (idx < 100) pares[p2i].freq100++;
        }
      }

      const frecEsperada100 = Math.min(100, totalSorteos) / 100;

      const resultados = pares.map(function (p) {
        const atraso = p.ultimoIdx === -1 ? totalSorteos : p.ultimoIdx;
        const deficit = frecEsperada - p.freq;
        const deficitNorm = deficit / frecEsperada;

        const intervaloEsperado = p.freq > 0 ? totalSorteos / p.freq : totalSorteos;
        const atrasoRelativo = atraso / intervaloEsperado;

        const deficitReciente = frecEsperada100 - p.freq100;
        var tendencia = 'neutro';
        if (p.freq100 > frecEsperada100 * 1.3) tendencia = 'caliente';
        else if (p.freq100 < frecEsperada100 * 0.7) tendencia = 'frío';

        const scoreJEV = (
          Math.max(0, deficitNorm) * 40 +
          Math.min(atrasoRelativo, 3) * 10 +
          Math.max(0, deficitReciente) * 15
        );

        var razon = 'Frecuencia inicial: ' + p.freq + ' vs esperada: ' + frecEsperada.toFixed(1);
        if (deficit > 0) razon += ' (déficit de ' + deficit.toFixed(1) + ')';
        else razon += ' (superávit de ' + Math.abs(deficit).toFixed(1) + ')';
        razon += '. Atraso inicial: ' + atraso + ' sorteos (' + atrasoRelativo.toFixed(1) + 'x su ciclo).';
        razon += ' Tendencia reciente: ' + tendencia + '.';
        if (tendencia === 'frío' && deficit > 0) razon += ' ⚡ Doble señal de reaparición inicial.';

        return {
          par: p.par,
          scoreJEV: Math.round(scoreJEV * 10) / 10,
          deficit: Math.round(deficit * 10) / 10,
          atraso: atraso,
          frecuencia: p.freq,
          esperada: Math.round(frecEsperada * 10) / 10,
          atrasoRelativo: atrasoRelativo.toFixed(1),
          tendencia: tendencia,
          razon: razon
        };
      });

      return resultados.sort(function (a, b) { return b.scoreJEV - a.scoreJEV; }).slice(0, 20);
    },

    /**
     * Pronósticos JEV - Signos Zodiacales (12 Signos)
     * Frecuencia esperada = totalSorteos / 12
     */
    computePronosticosJEVSignos: function (sorteos) {
      if (!sorteos || sorteos.length < 12) return [];
      const totalSorteos = sorteos.length;
      const frecEsperada = totalSorteos / 12;

      const signosConocidos = [
        'Aries', 'Tauro', 'Geminis', 'Cancer',
        'Leo', 'Virgo', 'Libra', 'Escorpion',
        'Sagitario', 'Capricornio', 'Acuario', 'Piscis'
      ];

      // Mapeo inicial
      const mapaSignos = {};
      signosConocidos.forEach(function (s) {
        mapaSignos[s.toLowerCase()] = {
          nombre: s,
          freq: 0,
          ultimoIdx: -1,
          freq100: 0
        };
      });

      // Recorrer sorteos
      for (let idx = 0; idx < totalSorteos; idx++) {
        const rawSigno = (sorteos[idx].s || '').trim();
        // Normalizar acentos
        const normalizado = rawSigno
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();

        if (mapaSignos[normalizado]) {
          mapaSignos[normalizado].freq++;
          if (mapaSignos[normalizado].ultimoIdx === -1) {
            mapaSignos[normalizado].ultimoIdx = idx;
          }
          if (idx < 100) {
            mapaSignos[normalizado].freq100++;
          }
        }
      }

      const frecEsperada100 = Math.min(100, totalSorteos) / 12;

      const resultados = Object.values(mapaSignos).map(function (item) {
        const atraso = item.ultimoIdx === -1 ? totalSorteos : item.ultimoIdx;
        const deficit = frecEsperada - item.freq;
        const deficitNorm = deficit / frecEsperada;

        const intervaloEsperado = item.freq > 0 ? totalSorteos / item.freq : 12;
        const atrasoRelativo = atraso / intervaloEsperado;

        const deficitReciente = frecEsperada100 - item.freq100;
        var tendencia = 'neutro';
        if (item.freq100 > frecEsperada100 * 1.3) tendencia = 'caliente';
        else if (item.freq100 < frecEsperada100 * 0.7) tendencia = 'frío';

        const scoreJEV = (
          Math.max(0, deficitNorm) * 40 +
          Math.min(atrasoRelativo, 3) * 10 +
          Math.max(0, deficitReciente) * 15
        );

        var razon = 'Frecuencia total: ' + item.freq + ' vs esperada: ' + frecEsperada.toFixed(1);
        if (deficit > 0) razon += ' (déficit de ' + deficit.toFixed(1) + ')';
        else razon += ' (superávit de ' + Math.abs(deficit).toFixed(1) + ')';
        razon += '. Atraso: ' + atraso + ' sorteos (' + atrasoRelativo.toFixed(1) + 'x intervalo esperado).';
        razon += ' En los últimos 100 sorteos ha salido ' + item.freq100 + ' veces (' + tendencia + ').';

        return {
          signo: item.nombre,
          scoreJEV: Math.round(scoreJEV * 10) / 10,
          deficit: Math.round(deficit * 10) / 10,
          atraso: atraso,
          frecuencia: item.freq,
          esperada: Math.round(frecEsperada * 10) / 10,
          atrasoRelativo: atrasoRelativo.toFixed(1),
          tendencia: tendencia,
          razon: razon
        };
      });

      return resultados.sort(function (a, b) { return b.scoreJEV - a.scoreJEV; });
    },

    /**
     * Combina los Top 5 de Primeras 2 Cifras + Top 5 Últimas 2 Cifras + Signos Top
     * Genera combinaciones recomendadas de 4 cifras y signo
     */
    computeCombinacionesTop5: function (sorteos, topPrimeras, topUltimas, topSignos) {
      if (!topPrimeras || !topUltimas || !topPrimeras.length || !topUltimas.length) return [];
      
      const pIniList = topPrimeras.slice(0, 5);
      const pFinList = topUltimas.slice(0, 5);
      const signosTop = (topSignos && topSignos.length) ? topSignos.slice(0, 5) : [{ signo: 'Aries', scoreJEV: 20 }];

      // Histórico de números de 4 cifras para comprobar si han salido
      const mapHist4C = {};
      if (sorteos && sorteos.length) {
        for (let i = 0; i < sorteos.length; i++) {
          const s = sorteos[i];
          if (!mapHist4C[s.n]) {
            mapHist4C[s.n] = { freq: 0, ultimoIdx: i, ultimaFecha: s.f };
          }
          mapHist4C[s.n].freq++;
        }
      }

      const combinaciones = [];
      let rank = 1;

      for (let i = 0; i < pIniList.length; i++) {
        for (let j = 0; j < pFinList.length; j++) {
          const ini = pIniList[i];
          const fin = pFinList[j];
          const num4 = ini.par + fin.par;

          // Asignar signo predilecto según rotación o compatibilidad
          const idxSigno = (i + j) % signosTop.length;
          const signoElegido = signosTop[idxSigno];

          // Score ponderado conjunto
          const scoreBasePares = (ini.scoreJEV * 0.5) + (fin.scoreJEV * 0.5);
          const scoreGlobal = Math.round(((scoreBasePares * 0.75) + (signoElegido.scoreJEV * 0.25)) * 10) / 10;

          const hist = mapHist4C[num4] || { freq: 0, ultimoIdx: -1, ultimaFecha: null };

          combinaciones.push({
            rank: rank++,
            numero: num4,
            parIni: ini.par,
            parFin: fin.par,
            scoreIni: ini.scoreJEV,
            scoreFin: fin.scoreJEV,
            atrasoIni: ini.atraso,
            atrasoFin: fin.atraso,
            signo: signoElegido.signo,
            scoreSigno: signoElegido.scoreJEV,
            atrasoSigno: signoElegido.atraso,
            scoreGlobal: scoreGlobal,
            historia4C: hist.freq === 0 ? 'Sin salidas previas (Inédito)' : `Ha salido ${hist.freq}x (hace ${hist.ultimoIdx} sort.)`,
            esInedito: hist.freq === 0,
            razon: `Par inicial ${ini.par} (Score JEV ${ini.scoreIni || ini.scoreJEV}, atraso ${ini.atraso}) + Par final ${fin.par} (Score JEV ${fin.scoreFin || fin.scoreJEV}, atraso ${fin.atraso}) con Signo ${signoElegido.signo} (Score JEV ${signoElegido.scoreJEV})`
          });
        }
      }

      // Ordenar por scoreGlobal descendente
      return combinaciones.sort(function (a, b) { return b.scoreGlobal - a.scoreGlobal; });
    },

    /**
     * ==============================================================================
     * PREDICTOR SECUENCIAL (N-GRAMAS / CADENAS DE PATRONES HISTÓRICOS)
     * ==============================================================================
     * Rastrea secuencias históricas hacia atrás (desde longitud 2 hasta la más larga)
     * para cada posición (D1, D2, D3, D4), 2 cifras y 3 cifras.
     * Consolida todas las profundidades en porcentajes ponderados para predecir
     * el próximo número con base en lo que históricamente ocurrió tras esa secuencia.
     */
    computePredictorSecuencial: function (sorteos, targetIdx, maxDepth) {
      if (!sorteos || sorteos.length < 5) return null;
      targetIdx = (typeof targetIdx === 'number' && targetIdx >= 0) ? Math.min(targetIdx, sorteos.length - 4) : 0;
      maxDepth = maxDepth || 7;

      const totalSorteos = sorteos.length;
      const sorteoBase = sorteos[targetIdx];
      const esBacktest = targetIdx > 0;
      const sorteoReal = esBacktest ? sorteos[targetIdx - 1] : null;

      // Cadena de sorteos previos para visualización (hasta 6 sorteos)
      const sorteosVisual = [];
      const cantVisual = Math.min(6, totalSorteos - targetIdx);
      for (let k = cantVisual - 1; k >= 0; k--) {
        const s = sorteos[targetIdx + k];
        sorteosVisual.push({
          idx: targetIdx + k,
          fecha: s.f,
          numero: s.n,
          signo: s.s,
          loteria: s.l,
          esActual: (k === 0)
        });
      }

      // Función auxiliar para extraer dígitos seguros [d0, d1, d2, d3]
      function getDigits(s) {
        if (s.d && Array.isArray(s.d) && s.d.length === 4) return s.d;
        const str = pad(s.n || 0, 4);
        return [parseInt(str[0], 10), parseInt(str[1], 10), parseInt(str[2], 10), parseInt(str[3], 10)];
      }

      // ========================================================================
      // 1. ANÁLISIS DE LAS 4 POSICIONES (DÍGITO A DÍGITO)
      // ========================================================================
      const nombresPos = [
        { id: 0, label: 'Posición 1 (Miles)', short: 'D1' },
        { id: 1, label: 'Posición 2 (Centenas)', short: 'D2' },
        { id: 2, label: 'Posición 3 (Decenas)', short: 'D3' },
        { id: 3, label: 'Posición 4 (Unidades)', short: 'D4' }
      ];

      const analisisPosiciones = [];

      for (let pos = 0; pos < 4; pos++) {
        // Extraer los valores recientes de esta posición
        const seqValores = [];
        const limiteSeq = Math.min(maxDepth, totalSorteos - targetIdx);
        for (let k = 0; k < limiteSeq; k++) {
          const d = getDigits(sorteos[targetIdx + k]);
          seqValores.push(d[pos]);
        }

        // Buscar coincidencias históricas para longitudes L = 2 hasta maxDepth
        // Estructura: matchesPorLongitud[L] = [ { histIdx, fecha, num, nextDigit, numSig, fechaSig } ]
        const matchesPorLongitud = {};
        let Lmax = 0;

        for (let L = 2; L <= seqValores.length; L++) {
          const patronBuscado = seqValores.slice(0, L); // [v0, v1, ..., v(L-1)]
          const matchesL = [];

          // Recorrer el histórico estrictamente antes del target (i > targetIdx y debe existir i-1)
          for (let i = targetIdx + 1; i <= totalSorteos - L; i++) {
            let coincide = true;
            for (let k = 0; k < L; k++) {
              const digHist = getDigits(sorteos[i + k])[pos];
              if (digHist !== patronBuscado[k]) {
                coincide = false;
                break;
              }
            }

            if (coincide && (i - 1) >= 0) {
              const sorteoSig = sorteos[i - 1];
              const digSig = getDigits(sorteoSig)[pos];
              matchesL.push({
                histIdx: i,
                fecha: sorteos[i].f,
                num: sorteos[i].n,
                fechaSig: sorteoSig.f,
                numSig: sorteoSig.n,
                nextDigit: digSig,
                longitud: L
              });
            }
          }

          matchesPorLongitud[L] = matchesL;
          if (matchesL.length > 0) {
            Lmax = L;
          }
        }

        // Si no hubo ninguna de L>=2, buscamos coincidencia simple L=1 para tener base estadística
        if (Lmax < 2) {
          const patron1 = [seqValores[0]];
          const matches1 = [];
          for (let i = targetIdx + 1; i < totalSorteos; i++) {
            if (getDigits(sorteos[i])[pos] === patron1[0] && (i - 1) >= 0) {
              matches1.push({
                histIdx: i,
                fecha: sorteos[i].f,
                num: sorteos[i].n,
                fechaSig: sorteos[i - 1].f,
                numSig: sorteos[i - 1].n,
                nextDigit: getDigits(sorteos[i - 1])[pos],
                longitud: 1
              });
            }
          }
          matchesPorLongitud[1] = matches1;
          Lmax = 1;
        }

        // CONSOLIDACIÓN MULTI-NIVEL Y CÁLCULO DE PORCENTAJES
        // Ponderamos con mayor fuerza las secuencias más largas, pero integrando todas
        const scoresDigitos = new Array(10).fill(0);
        const conteoDigitosPorLongitud = {};
        let sumaPesos = 0;

        for (let L = (Lmax >= 2 ? 2 : 1); L <= Lmax; L++) {
          const list = matchesPorLongitud[L] || [];
          if (list.length === 0) continue;

          // Peso proporcional a la profundidad (L^1.5 para premiar patrones largos)
          const pesoL = Math.pow(L, 1.5);
          sumaPesos += pesoL;

          // Contar frecuencias en este nivel L
          const distL = new Array(10).fill(0);
          for (let m = 0; m < list.length; m++) {
            distL[list[m].nextDigit]++;
          }
          conteoDigitosPorLongitud[L] = {
            total: list.length,
            dist: distL
          };

          // Añadir al score consolidado
          for (let d = 0; d < 10; d++) {
            const probL = distL[d] / list.length;
            scoresDigitos[d] += pesoL * probL;
          }
        }

        // Convertir scores a porcentajes (suman 100%)
        const digitosRanking = [];
        const totalScore = scoresDigitos.reduce((a, b) => a + b, 0);

        for (let d = 0; d < 10; d++) {
          const pct = totalScore > 0 ? ((scoresDigitos[d] / totalScore) * 100) : 10;
          digitosRanking.push({
            digit: d,
            score: Math.round(scoresDigitos[d] * 100) / 100,
            pct: Math.round(pct * 10) / 10
          });
        }

        digitosRanking.sort((a, b) => b.pct - a.pct);

        // Secuencia más larga (en orden cronológico para mostrar: más antiguo -> más reciente)
        const patronCronologico = seqValores.slice(0, Lmax).reverse();

        analisisPosiciones.push({
          pos: pos,
          info: nombresPos[pos],
          Lmax: Lmax,
          patronCronologico: patronCronologico,
          matchesLmax: matchesPorLongitud[Lmax] || [],
          matchesPorLongitud: matchesPorLongitud,
          conteoDigitosPorLongitud: conteoDigitosPorLongitud,
          topPick: digitosRanking[0],
          runnerUp: digitosRanking[1],
          thirdPick: digitosRanking[2],
          ranking: digitosRanking
        });
      }

      // ========================================================================
      // 2. ANÁLISIS DE 2 CIFRAS (TERMINALES FINALES: DECENAS Y UNIDADES)
      // ========================================================================
      const seq2C = [];
      const lim2C = Math.min(5, totalSorteos - targetIdx);
      for (let k = 0; k < lim2C; k++) {
        seq2C.push(sorteos[targetIdx + k].n.slice(2, 4));
      }

      const matches2C = [];
      let Lmax2C = 0;

      // Buscar para L=2 (par anterior -> par actual)
      if (seq2C.length >= 2) {
        for (let i = targetIdx + 1; i < totalSorteos - 1; i++) {
          const par1 = sorteos[i].n.slice(2, 4);
          const par2 = sorteos[i + 1].n.slice(2, 4);
          if (par1 === seq2C[0] && par2 === seq2C[1] && (i - 1) >= 0) {
            matches2C.push({
              histIdx: i,
              fecha: sorteos[i].f,
              num: sorteos[i].n,
              fechaSig: sorteos[i - 1].f,
              numSig: sorteos[i - 1].n,
              next2C: sorteos[i - 1].n.slice(2, 4)
            });
          }
        }
        if (matches2C.length > 0) Lmax2C = 2;
      }

      // Si no hubo L=2, buscar L=1 (cuándo ha salido este mismo par terminal y qué siguió)
      if (matches2C.length === 0) {
        for (let i = targetIdx + 1; i < totalSorteos; i++) {
          if (sorteos[i].n.slice(2, 4) === seq2C[0] && (i - 1) >= 0) {
            matches2C.push({
              histIdx: i,
              fecha: sorteos[i].f,
              num: sorteos[i].n,
              fechaSig: sorteos[i - 1].f,
              numSig: sorteos[i - 1].n,
              next2C: sorteos[i - 1].n.slice(2, 4)
            });
          }
        }
        Lmax2C = 1;
      }

      // Contar frecuencias del par terminal siguiente
      const mapa2C = {};
      matches2C.forEach(m => {
        mapa2C[m.next2C] = (mapa2C[m.next2C] || 0) + 1;
      });

      const top2C = Object.keys(mapa2C).map(par => ({
        par: par,
        freq: mapa2C[par],
        pct: Math.round((mapa2C[par] / matches2C.length) * 1000) / 10
      })).sort((a, b) => b.freq - a.freq);

      // ========================================================================
      // 3. ANÁLISIS DE 3 CIFRAS (TERMINALES FINALES: 3 ÚLTIMOS DÍGITOS)
      // ========================================================================
      const curr3C = sorteos[targetIdx].n.slice(1, 4);
      const prev3C = (totalSorteos - targetIdx > 1) ? sorteos[targetIdx + 1].n.slice(1, 4) : null;
      const matches3C = [];
      let Lmax3C = 1;

      // Buscar si la secuencia de 2 sorteos ocurrió (prev3C -> curr3C)
      if (prev3C) {
        for (let i = targetIdx + 1; i < totalSorteos - 1; i++) {
          if (sorteos[i].n.slice(1, 4) === curr3C && sorteos[i + 1].n.slice(1, 4) === prev3C && (i - 1) >= 0) {
            matches3C.push({
              histIdx: i,
              fecha: sorteos[i].f,
              num: sorteos[i].n,
              fechaSig: sorteos[i - 1].f,
              numSig: sorteos[i - 1].n,
              next3C: sorteos[i - 1].n.slice(1, 4)
            });
          }
        }
        if (matches3C.length > 0) Lmax3C = 2;
      }

      // Si no hubo de longitud 2, buscar salidas de curr3C
      if (matches3C.length === 0) {
        for (let i = targetIdx + 1; i < totalSorteos; i++) {
          if (sorteos[i].n.slice(1, 4) === curr3C && (i - 1) >= 0) {
            matches3C.push({
              histIdx: i,
              fecha: sorteos[i].f,
              num: sorteos[i].n,
              fechaSig: sorteos[i - 1].f,
              numSig: sorteos[i - 1].n,
              next3C: sorteos[i - 1].n.slice(1, 4)
            });
          }
        }
        Lmax3C = 1;
      }

      const mapa3C = {};
      matches3C.forEach(m => {
        mapa3C[m.next3C] = (mapa3C[m.next3C] || 0) + 1;
      });

      const top3C = Object.keys(mapa3C).map(trio => ({
        trio: trio,
        freq: mapa3C[trio],
        pct: matches3C.length > 0 ? Math.round((mapa3C[trio] / matches3C.length) * 1000) / 10 : 0
      })).sort((a, b) => b.freq - a.freq);

      // ========================================================================
      // 4. ANÁLISIS DE 4 CIFRAS COMPLETO
      // ========================================================================
      const curr4C = sorteos[targetIdx].n;
      const matches4C = [];
      for (let i = targetIdx + 1; i < totalSorteos; i++) {
        if (sorteos[i].n === curr4C && (i - 1) >= 0) {
          matches4C.push({
            histIdx: i,
            fecha: sorteos[i].f,
            num: sorteos[i].n,
            signo: sorteos[i].s,
            fechaSig: sorteos[i - 1].f,
            numSig: sorteos[i - 1].n,
            signoSig: sorteos[i - 1].s
          });
        }
      }

      // ========================================================================
      // 5. SUPER PRONÓSTICO SECUENCIAL CONSOLIDADO
      // ========================================================================
      const d1 = analisisPosiciones[0].topPick.digit;
      const d2 = analisisPosiciones[1].topPick.digit;
      const d3 = analisisPosiciones[2].topPick.digit;
      const d4 = analisisPosiciones[3].topPick.digit;
      const numeroEstrella = `${d1}${d2}${d3}${d4}`;

      // Fuerza o nivel de confianza promedio (%)
      const confianzaPromedio = Math.round(
        (analisisPosiciones[0].topPick.pct +
         analisisPosiciones[1].topPick.pct +
         analisisPosiciones[2].topPick.pct +
         analisisPosiciones[3].topPick.pct) / 4 * 10
      ) / 10;

      // Profundidad máxima promedio
      const profundidadPromedio = Math.round(
        (analisisPosiciones[0].Lmax +
         analisisPosiciones[1].Lmax +
         analisisPosiciones[2].Lmax +
         analisisPosiciones[3].Lmax) / 4 * 10
      ) / 10;

      // Generar 4 números alternativos cruzando los top 2 de cada posición
      const numsAlternativos = [];
      const r1 = analisisPosiciones[0].runnerUp.digit;
      const r2 = analisisPosiciones[1].runnerUp.digit;
      const r3 = analisisPosiciones[2].runnerUp.digit;
      const r4 = analisisPosiciones[3].runnerUp.digit;

      const altCandidates = [
        `${d1}${d2}${d3}${r4}`,
        `${d1}${d2}${r3}${d4}`,
        `${d1}${r2}${d3}${d4}`,
        `${r1}${d2}${d3}${d4}`,
        `${d1}${r2}${r3}${d4}`
      ];

      altCandidates.forEach((cand, idx) => {
        if (cand !== numeroEstrella && !numsAlternativos.includes(cand)) {
          numsAlternativos.push(cand);
        }
      });

      // Comparación si está en modo Backtest
      let backtestResult = null;
      if (esBacktest && sorteoReal) {
        const dReal = getDigits(sorteoReal);
        backtestResult = {
          fechaReal: sorteoReal.f,
          numReal: sorteoReal.n,
          signoReal: sorteoReal.s,
          aciertoTotal: sorteoReal.n === numeroEstrella,
          acierto3C: sorteoReal.n.slice(1, 4) === numeroEstrella.slice(1, 4),
          acierto2C: sorteoReal.n.slice(2, 4) === numeroEstrella.slice(2, 4),
          aciertoD1: dReal[0] === d1,
          aciertoD2: dReal[1] === d2,
          aciertoD3: dReal[2] === d3,
          aciertoD4: dReal[3] === d4,
          totalDigitosAcertados: (dReal[0] === d1 ? 1 : 0) +
                                 (dReal[1] === d2 ? 1 : 0) +
                                 (dReal[2] === d3 ? 1 : 0) +
                                 (dReal[3] === d4 ? 1 : 0)
        };
      }

      return {
        targetIdx: targetIdx,
        sorteoBase: sorteoBase,
        sorteosVisual: sorteosVisual,
        esBacktest: esBacktest,
        sorteoReal: sorteoReal,
        backtestResult: backtestResult,
        posiciones: analisisPosiciones,
        dosCifras: {
          seqActual: seq2C,
          Lmax: Lmax2C,
          matches: matches2C,
          top: top2C
        },
        tresCifras: {
          curr3C: curr3C,
          prev3C: prev3C,
          Lmax: Lmax3C,
          matches: matches3C,
          top: top3C
        },
        cuatroCifras: {
          curr4C: curr4C,
          matches: matches4C
        },
        consolidado: {
          numeroEstrella: numeroEstrella,
          confianzaPromedio: confianzaPromedio,
          profundidadPromedio: profundidadPromedio,
          alternativos: numsAlternativos.slice(0, 4),
          top2CFinal: top2C.length > 0 ? top2C[0] : null,
          top3CFinal: top3C.length > 0 ? top3C[0] : null
        }
      };
    },

    /**
     * ==============================================================================
     * MOTOR DE CONVERGENCIA ENTRÓPICA — LOS 8 NÚMEROS DE ORO
     * ==============================================================================
     * Cierra la brecha de probabilidad combinando los porcentajes máximos:
     * 1. Momento y viabilidad posicional individual (Secuencial + Matrices + Distancias)
     * 2. Cohesión y probabilidad de acompañamiento multivariado:
     *    - El primer dígito y el último (D1 - D4)
     *    - Pareja inicial (D1 - D2)
     *    - Pareja terminal (D3 - D4)
     *    - Pareja central (D2 - D3)
     * 3. Saltos modulares desde el último sorteo ocurrido
     * 4. Compatibilidad con los signos zodiacales más maduros (Ley de Equilibrio JEV)
     */
    computeConvergenciaEntropica: function (sorteos, targetIdx) {
      if (!sorteos || sorteos.length < 10) return [];
      targetIdx = (typeof targetIdx === 'number' && targetIdx >= 0) ? Math.min(targetIdx, sorteos.length - 4) : 0;
      const total = sorteos.length;
      const base = sorteos[targetIdx];
      const ultDigs = [parseInt(base.n[0], 10), parseInt(base.n[1], 10), parseInt(base.n[2], 10), parseInt(base.n[3], 10)];

      // 1. Obtener modelos base SIN fuga de datos (restringido estrictamente a sorteos >= targetIdx)
      const sorteosSinFuga = targetIdx > 0 ? sorteos.slice(targetIdx) : sorteos;
      const sec = this.computePredictorSecuencial(sorteos, targetIdx, 7);
      const distInfo = this.computeDistancias(sorteosSinFuga);
      const mat100 = this.computeMatrices(sorteosSinFuga)[100].matriz;
      const topDists = distInfo.mayorProb
        .slice()
        .sort((a, b) => b.promedio - a.promedio)
        .map(x => x.distancia)
        .slice(0, 2);

      // Signos más probables según equilibrio JEV (sin fuga de datos)
      let topSignos = [];
      if (typeof this.computePronosticosJEVSignos === 'function') {
        topSignos = this.computePronosticosJEVSignos(sorteosSinFuga).slice(0, 4);
      }
      const signoPrincipal = (topSignos.length > 0) ? topSignos[0].signo : 'Aries';

      // 2. Matrices de co-ocurrencia y acompañamiento entre cifras
      const c14 = Array.from({ length: 10 }, () => new Array(10).fill(0)); // Primero y Último
      const c12 = Array.from({ length: 10 }, () => new Array(10).fill(0)); // Inicial
      const c23 = Array.from({ length: 10 }, () => new Array(10).fill(0)); // Centro
      const c34 = Array.from({ length: 10 }, () => new Array(10).fill(0)); // Terminal

      for (let i = targetIdx + 1; i < total; i++) {
        const n = pad(sorteos[i].n || 0, 4);
        const d0 = parseInt(n[0], 10), d1 = parseInt(n[1], 10), d2 = parseInt(n[2], 10), d3 = parseInt(n[3], 10);
        if (!isNaN(d0) && !isNaN(d1) && !isNaN(d2) && !isNaN(d3)) {
          c14[d0][d3]++;
          c12[d0][d1]++;
          c23[d1][d2]++;
          c34[d2][d3]++;
        }
      }

      const exp = Math.max(1, (total - targetIdx - 1) / 100);

      // 3. Score individual por posición integrando Secuencial + Matriz 100d + Distancias
      const scoresPos = [[], [], [], []];
      for (let p = 0; p < 4; p++) {
        const colPct = 'pct' + (p + 1);
        const posSec = sec ? sec.posiciones[p] : null;
        for (let d = 0; d < 10; d++) {
          const secItem = posSec ? (posSec.ranking.find(x => x.digit === d) || { pct: 10 }) : { pct: 10 };
          const matPct = mat100[d][colPct] || 10;
          const distReal = Math.min((d - ultDigs[p] + 10) % 10, (ultDigs[p] - d + 10) % 10);
          const isTopDist = topDists.includes(distReal);
          const distBonus = isTopDist ? 15 : 0;
          const scoreIndividual = (secItem.pct * 0.55) + (matPct * 0.30) + distBonus;
          scoresPos[p].push({
            digit: d,
            score: scoreIndividual,
            secPct: secItem.pct,
            matPct: matPct,
            distReal: distReal,
            isTopDist: isTopDist
          });
        }
        scoresPos[p].sort((a, b) => b.score - a.score);
      }

      // Tomar los top 3 mejores dígitos por posición (81 combinaciones a evaluar)
      const topCandsPorPos = scoresPos.map(list => list.slice(0, 3));

      // 4. Evaluar la función de convergencia entrópica para todas las combinaciones
      const combinations = [];
      const vistos = new Set();

      for (let d0 of topCandsPorPos[0]) {
        for (let d1 of topCandsPorPos[1]) {
          for (let d2 of topCandsPorPos[2]) {
            for (let d3 of topCandsPorPos[3]) {
              const numStr = `${d0.digit}${d1.digit}${d2.digit}${d3.digit}`;
              if (vistos.has(numStr)) continue;
              vistos.add(numStr);

              // Ratios de acompañamiento respecto a la frecuencia esperada teórica
              const r14 = c14[d0.digit][d3.digit] / exp;
              const r12 = c12[d0.digit][d1.digit] / exp;
              const r23 = c23[d1.digit][d2.digit] / exp;
              const r34 = c34[d2.digit][d3.digit] / exp;

              // Cohesión estructural multivariada (mayor peso a primero-último y parejas extremas)
              const cohesion = (r14 * 1.5 + r12 * 1.2 + r34 * 1.3 + r23 * 0.8) / 4.8;

              // Promedio de fuerza posicional
              const pAvg = (d0.score + d1.score + d2.score + d3.score) / 4;
              const secAvg = (d0.secPct + d1.secPct + d2.secPct + d3.secPct) / 4;

              // Score final compuesto (escala 0 - 100)
              const scoreFinal = Math.min(99.4, Math.round(((pAvg * 0.46) + (cohesion * 48)) * 10) / 10);

              // Signo sugerido alternado de los top signos
              const signoIdx = (d0.digit + d3.digit) % (topSignos.length || 1);
              const signoElegido = topSignos[signoIdx] ? topSignos[signoIdx].signo : signoPrincipal;

              // Nivel de convergencia
              const nivel = scoreFinal >= 66 ? 'Máxima Convergencia ★★★' :
                            scoreFinal >= 60 ? 'Alta Convergencia ★★' : 'Convergencia Sólida ★';

              // Saltos modulares
              const saltos = [d0.distReal, d1.distReal, d2.distReal, d3.distReal];

              // Fundamentación estadística
              const diff14Pct = Math.round((r14 - 1) * 100);
              const diff12Pct = Math.round((r12 - 1) * 100);
              const diff34Pct = Math.round((r34 - 1) * 100);

              const razon14 = diff14Pct >= 0
                ? `Acompañamiento D1-D4 superior a la media (+${diff14Pct}%)`
                : `Acompañamiento D1-D4 estándar (${diff14Pct}%)`;

              combinations.push({
                numero: numStr,
                score: scoreFinal,
                nivel: nivel,
                signo: signoElegido,
                cohesionScore: Math.round(cohesion * 100) / 100,
                secAvg: Math.round(secAvg * 10) / 10,
                r14: Math.round(r14 * 100),
                r12: Math.round(r12 * 100),
                r34: Math.round(r34 * 100),
                r23: Math.round(r23 * 100),
                diff14Pct: diff14Pct,
                diff12Pct: diff12Pct,
                diff34Pct: diff34Pct,
                saltos: saltos,
                digitos: [d0.digit, d1.digit, d2.digit, d3.digit],
                fundamentacion: `${razon14}. Fuerza secuencial promedio de ${Math.round(secAvg)}%. Cohesión de pares inicial ${d0.digit}${d1.digit} (${Math.round(r12*100)}%) y terminal ${d2.digit}${d3.digit} (${Math.round(r34*100)}%).`
              });
            }
          }
        }
      }

      // Ordenar por score convergente descendente y retornar los Top 8
      combinations.sort((a, b) => b.score - a.score);
      const top8 = combinations.slice(0, 8);
      top8.forEach((item, idx) => {
        item.rank = idx + 1;
      });

      return top8;
    },

    /**
     * ==============================================================================
     * MOTOR DE CONVERGENCIA DIAMANTE — LOS 8 NÚMEROS DE DIAMANTE
     * ==============================================================================
     * Evolución estadística multi-escala del Motor de Convergencia Entrópica:
     *  1. N-gramas secuenciales por dígitos (L=2..7) + EWMA doble escala (corto/medio)
     *  2. Transiciones secuenciales de las 4 parejas (P12, P23, P34, P14) en L=1 y L=2
     *     + vecindario modular ±1 con suavizado Bayesiano (Empirical Bayes / Dirichlet)
     *  3. Transiciones secuenciales de Primera Terna (T123 = D1D2D3) y Segunda Terna
     *     (T234 = D2D3D4), integrando coincidencias exactas y análogos 2/3 cercanos
     *  4. Señal Dual Base 10 (transiciones de saltos Δ por posición y pareja terminal ΔP34)
     *  5. Cohesión estructural de orden superior (parejas + ternas) + presión JEV
     *  6. Optimización submodular de cobertura 8/8 en terminales 2C y 3C únicos
     *  7. Motor de signos reforzado (Markov de transiciones + Equilibrio JEV)
     * 100% causal (sin fuga de datos respecto a targetIdx).
     */
    computeDiamanteEntropico: function (sorteos, targetIdx, opts) {
      if (!Array.isArray(sorteos) || sorteos.length < 25) return null;
      opts = opts || {};
      targetIdx = (typeof targetIdx === 'number' && targetIdx >= 0)
        ? Math.min(targetIdx, sorteos.length - 10)
        : 0;
      const total = sorteos.length;
      const isAlreadyB10 = Boolean(opts.isBase10Series);
      const useDualB10 = opts.useDualB10 !== false;

      const normSig = (s) => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const modDist = (a, b) => {
        const diff = Math.abs(a - b);
        return diff <= 5 ? diff : 10 - diff;
      };

      const base = sorteos[targetIdx];
      const baseStr = pad(base.n || 0, 4);
      const bDigs = [
        baseStr.charCodeAt(0) - 48,
        baseStr.charCodeAt(1) - 48,
        baseStr.charCodeAt(2) - 48,
        baseStr.charCodeAt(3) - 48
      ];

      const prev1 = sorteos[targetIdx + 1];
      const prev1Str = prev1 ? pad(prev1.n || 0, 4) : null;
      const p1Digs = prev1Str ? [
        prev1Str.charCodeAt(0) - 48,
        prev1Str.charCodeAt(1) - 48,
        prev1Str.charCodeAt(2) - 48,
        prev1Str.charCodeAt(3) - 48
      ] : null;

      const sorteosSinFuga = targetIdx > 0 ? sorteos.slice(targetIdx) : sorteos;

      // 1. Señales base causales
      const sec = this.computePredictorSecuencial(sorteos, targetIdx, 7);
      const distInfo = this.computeDistancias(sorteosSinFuga);
      const matsObj = this.computeMatrices(sorteosSinFuga) || {};
      const mat100 = (matsObj[100] || matsObj[sorteosSinFuga.length] || Object.values(matsObj)[0] || {}).matriz || [];
      const topDists = (distInfo && distInfo.mayorProb ? distInfo.mayorProb : [])
        .slice().sort((a, b) => b.promedio - a.promedio).map(x => x.distancia).slice(0, 2);

      // 2. Patrones actuales de parejas y ternas
      const curP12 = bDigs[0] * 10 + bDigs[1];
      const curP23 = bDigs[1] * 10 + bDigs[2];
      const curP34 = bDigs[2] * 10 + bDigs[3];
      const curP14 = bDigs[0] * 10 + bDigs[3];
      const curT123 = bDigs[0] * 100 + bDigs[1] * 10 + bDigs[2];
      const curT234 = bDigs[1] * 100 + bDigs[2] * 10 + bDigs[3];

      const prevP12 = p1Digs ? p1Digs[0] * 10 + p1Digs[1] : -1;
      const prevP23 = p1Digs ? p1Digs[1] * 10 + p1Digs[2] : -1;
      const prevP34 = p1Digs ? p1Digs[2] * 10 + p1Digs[3] : -1;
      const prevP14 = p1Digs ? p1Digs[0] * 10 + p1Digs[3] : -1;

      const ewmaShort = [new Float64Array(10), new Float64Array(10), new Float64Array(10), new Float64Array(10)];
      const ewmaMed = [new Float64Array(10), new Float64Array(10), new Float64Array(10), new Float64Array(10)];
      let sumWShort = 0;
      let sumWMed = 0;

      const c12 = new Int32Array(100);
      const c23 = new Int32Array(100);
      const c34 = new Int32Array(100);
      const c14 = new Int32Array(100);
      const c123 = new Int32Array(1000);
      const c234 = new Int32Array(1000);

      const lastSeenP12 = new Int32Array(100).fill(-1);
      const lastSeenP34 = new Int32Array(100).fill(-1);

      const transP12 = new Float64Array(100); let nTransP12 = 0; let exactP12 = 0; let exactL2P12 = 0;
      const transP23 = new Float64Array(100); let nTransP23 = 0; let exactP23 = 0; let exactL2P23 = 0;
      const transP34 = new Float64Array(100); let nTransP34 = 0; let exactP34 = 0; let exactL2P34 = 0;
      const transP14 = new Float64Array(100); let nTransP14 = 0; let exactP14 = 0; let exactL2P14 = 0;

      const transT123 = new Float64Array(1000); let nTransT123 = 0; let exactT123 = 0; let nearT123 = 0;
      const transT234 = new Float64Array(1000); let nTransT234 = 0; let exactT234 = 0; let nearT234 = 0;

      // Señal Dual Base 10
      const transDeltaPos = [new Float64Array(10), new Float64Array(10), new Float64Array(10), new Float64Array(10)];
      const nTransDeltaPos = new Float64Array(4);
      const transDeltaP34 = new Float64Array(100); let nTransDeltaP34 = 0;
      const curDelta = p1Digs ? [
        (bDigs[0] - p1Digs[0] + 10) % 10,
        (bDigs[1] - p1Digs[1] + 10) % 10,
        (bDigs[2] - p1Digs[2] + 10) % 10,
        (bDigs[3] - p1Digs[3] + 10) % 10
      ] : null;
      const curDeltaP34 = curDelta ? (curDelta[2] * 10 + curDelta[3]) : -1;

      // Markov de signos
      const curSigNorm = normSig(base.s);
      const sigTransCounts = Object.create(null);
      let nSigTrans = 0;

      // Extracción rápida de dígitos en TypedArray
      const histLen = total - targetIdx;
      const digs = new Uint8Array(histLen * 4);
      for (let k = 0; k < histLen; k++) {
        const str = pad(sorteos[targetIdx + k].n || 0, 4);
        digs[k * 4] = str.charCodeAt(0) - 48;
        digs[k * 4 + 1] = str.charCodeAt(1) - 48;
        digs[k * 4 + 2] = str.charCodeAt(2) - 48;
        digs[k * 4 + 3] = str.charCodeAt(3) - 48;
      }

      let wS = 1.0;
      let wM = 1.0;
      const nHist = Math.max(1, histLen - 1);

      for (let k = 0; k < histLen; k++) {
        const o = k * 4;
        const d0 = digs[o], d1 = digs[o + 1], d2 = digs[o + 2], d3 = digs[o + 3];
        const p12 = d0 * 10 + d1;
        const p23 = d1 * 10 + d2;
        const p34 = d2 * 10 + d3;
        const p14 = d0 * 10 + d3;

        ewmaShort[0][d0] += wS; ewmaShort[1][d1] += wS; ewmaShort[2][d2] += wS; ewmaShort[3][d3] += wS;
        ewmaMed[0][d0] += wM; ewmaMed[1][d1] += wM; ewmaMed[2][d2] += wM; ewmaMed[3][d3] += wM;
        sumWShort += wS;
        sumWMed += wM;
        wS *= 0.96;
        wM *= 0.992;

        if (lastSeenP12[p12] === -1) lastSeenP12[p12] = k;
        if (lastSeenP34[p34] === -1) lastSeenP34[p34] = k;

        if (k === 0) continue; // Estrictamente causal: k >= 1 predice a k - 1 >= 0

        const t123 = d0 * 100 + d1 * 10 + d2;
        const t234 = d1 * 100 + d2 * 10 + d3;
        c12[p12]++; c23[p23]++; c34[p34]++; c14[p14]++;
        c123[t123]++; c234[t234]++;

        const no = (k - 1) * 4;
        const nd0 = digs[no], nd1 = digs[no + 1], nd2 = digs[no + 2], nd3 = digs[no + 3];
        const np12 = nd0 * 10 + nd1;
        const np23 = nd1 * 10 + nd2;
        const np34 = nd2 * 10 + nd3;
        const np14 = nd0 * 10 + nd3;
        const nt123 = nd0 * 100 + nd1 * 10 + nd2;
        const nt234 = nd1 * 100 + nd2 * 10 + nd3;

        const recBoost = 0.72 + 0.56 * Math.exp(-k / 900);

        const hasPrev = (k + 1) < histLen;
        let kp12 = -1, kp23 = -1, kp34 = -1, kp14 = -1;
        if (hasPrev) {
          const po = (k + 1) * 4;
          kp12 = digs[po] * 10 + digs[po + 1];
          kp23 = digs[po + 1] * 10 + digs[po + 2];
          kp34 = digs[po + 2] * 10 + digs[po + 3];
          kp14 = digs[po] * 10 + digs[po + 3];
        }

        // Transiciones de las 4 parejas (exactas L=1, L=2 y vecindario ±1)
        if (p12 === curP12) {
          let w = recBoost;
          exactP12++;
          if (hasPrev && prevP12 >= 0 && kp12 === prevP12) { w *= 3.0; exactL2P12++; }
          transP12[np12] += w; nTransP12 += w;
        } else if ((modDist(d0, bDigs[0]) + modDist(d1, bDigs[1])) === 1) {
          const w = 0.12 * recBoost;
          transP12[np12] += w; nTransP12 += w;
        }

        if (p23 === curP23) {
          let w = recBoost;
          exactP23++;
          if (hasPrev && prevP23 >= 0 && kp23 === prevP23) { w *= 3.0; exactL2P23++; }
          transP23[np23] += w; nTransP23 += w;
        } else if ((modDist(d1, bDigs[1]) + modDist(d2, bDigs[2])) === 1) {
          const w = 0.12 * recBoost;
          transP23[np23] += w; nTransP23 += w;
        }

        if (p34 === curP34) {
          let w = recBoost;
          exactP34++;
          if (hasPrev && prevP34 >= 0 && kp34 === prevP34) { w *= 3.0; exactL2P34++; }
          transP34[np34] += w; nTransP34 += w;
        } else if ((modDist(d2, bDigs[2]) + modDist(d3, bDigs[3])) === 1) {
          const w = 0.12 * recBoost;
          transP34[np34] += w; nTransP34 += w;
        }

        if (p14 === curP14) {
          let w = recBoost;
          exactP14++;
          if (hasPrev && prevP14 >= 0 && kp14 === prevP14) { w *= 3.0; exactL2P14++; }
          transP14[np14] += w; nTransP14 += w;
        } else if ((modDist(d0, bDigs[0]) + modDist(d3, bDigs[3])) === 1) {
          const w = 0.12 * recBoost;
          transP14[np14] += w; nTransP14 += w;
        }

        // Transiciones Primera Terna (T123 = D1D2D3)
        if (t123 === curT123) {
          const w = 1.6 * recBoost;
          exactT123++;
          transT123[nt123] += w; nTransT123 += w;
        } else {
          const m0 = (d0 === bDigs[0]) ? 1 : 0;
          const m1 = (d1 === bDigs[1]) ? 1 : 0;
          const m2 = (d2 === bDigs[2]) ? 1 : 0;
          if (m0 + m1 + m2 === 2) {
            const diffOther = !m0 ? modDist(d0, bDigs[0]) : (!m1 ? modDist(d1, bDigs[1]) : modDist(d2, bDigs[2]));
            if (diffOther <= 2) {
              const w = (diffOther === 1 ? 0.22 : 0.09) * recBoost;
              nearT123++;
              transT123[nt123] += w; nTransT123 += w;
            }
          }
        }

        // Transiciones Segunda Terna (T234 = D2D3D4)
        if (t234 === curT234) {
          const w = 1.6 * recBoost;
          exactT234++;
          transT234[nt234] += w; nTransT234 += w;
        } else {
          const m1 = (d1 === bDigs[1]) ? 1 : 0;
          const m2 = (d2 === bDigs[2]) ? 1 : 0;
          const m3 = (d3 === bDigs[3]) ? 1 : 0;
          if (m1 + m2 + m3 === 2) {
            const diffOther = !m1 ? modDist(d1, bDigs[1]) : (!m2 ? modDist(d2, bDigs[2]) : modDist(d3, bDigs[3]));
            if (diffOther <= 2) {
              const w = (diffOther === 1 ? 0.22 : 0.09) * recBoost;
              nearT234++;
              transT234[nt234] += w; nTransT234 += w;
            }
          }
        }

        // Señal Dual Base 10 (transición de saltos Δ)
        if (useDualB10 && !isAlreadyB10 && hasPrev && curDelta) {
          const po = (k + 1) * 4;
          const delK0 = (d0 - digs[po] + 10) % 10;
          const delK1 = (d1 - digs[po + 1] + 10) % 10;
          const delK2 = (d2 - digs[po + 2] + 10) % 10;
          const delK3 = (d3 - digs[po + 3] + 10) % 10;

          const delNext0 = (nd0 - d0 + 10) % 10;
          const delNext1 = (nd1 - d1 + 10) % 10;
          const delNext2 = (nd2 - d2 + 10) % 10;
          const delNext3 = (nd3 - d3 + 10) % 10;

          if (delK0 === curDelta[0]) { transDeltaPos[0][delNext0] += recBoost; nTransDeltaPos[0] += recBoost; }
          if (delK1 === curDelta[1]) { transDeltaPos[1][delNext1] += recBoost; nTransDeltaPos[1] += recBoost; }
          if (delK2 === curDelta[2]) { transDeltaPos[2][delNext2] += recBoost; nTransDeltaPos[2] += recBoost; }
          if (delK3 === curDelta[3]) { transDeltaPos[3][delNext3] += recBoost; nTransDeltaPos[3] += recBoost; }

          const delKP34 = delK2 * 10 + delK3;
          if (delKP34 === curDeltaP34) {
            const delNextP34 = delNext2 * 10 + delNext3;
            transDeltaP34[delNextP34] += recBoost;
            nTransDeltaP34 += recBoost;
          }
        }

        // Transición Markov de Signos
        if (curSigNorm && normSig(sorteos[targetIdx + k].s) === curSigNorm) {
          const ns = normSig(sorteos[targetIdx + k - 1].s);
          if (ns) {
            sigTransCounts[ns] = (sigTransCounts[ns] || 0) + recBoost;
            nSigTrans += recBoost;
          }
        }
      }

      // 3. Distribuciones Bayesianas (Dirichlet shrinkage)
      const alphaPar = 35;
      const probP12 = new Float64Array(100);
      const probP23 = new Float64Array(100);
      const probP34 = new Float64Array(100);
      const probP14 = new Float64Array(100);
      for (let i = 0; i < 100; i++) {
        const m12 = (c12[i] + 1) / (nHist + 100);
        const m23 = (c23[i] + 1) / (nHist + 100);
        const m34 = (c34[i] + 1) / (nHist + 100);
        const m14 = (c14[i] + 1) / (nHist + 100);
        probP12[i] = (transP12[i] + alphaPar * m12) / (nTransP12 + alphaPar);
        probP23[i] = (transP23[i] + alphaPar * m23) / (nTransP23 + alphaPar);
        probP34[i] = (transP34[i] + alphaPar * m34) / (nTransP34 + alphaPar);
        probP14[i] = (transP14[i] + alphaPar * m14) / (nTransP14 + alphaPar);
      }

      const probDualP34 = new Float64Array(100);
      if (useDualB10 && !isAlreadyB10 && nTransDeltaP34 > 0) {
        const alphaDP = 40;
        for (let d2 = 0; d2 < 10; d2++) {
          for (let d3 = 0; d3 < 10; d3++) {
            const del2 = (d2 - bDigs[2] + 10) % 10;
            const del3 = (d3 - bDigs[3] + 10) % 10;
            probDualP34[d2 * 10 + d3] = (transDeltaP34[del2 * 10 + del3] + alphaDP * 0.01) / (nTransDeltaP34 + alphaDP);
          }
        }
      } else {
        probDualP34.fill(0.01);
      }

      const alphaTerna = 45;
      const probT123 = new Float64Array(1000);
      const probT234 = new Float64Array(1000);
      for (let i = 0; i < 1000; i++) {
        const m123 = (c123[i] + 0.5) / (nHist + 500);
        const m234 = (c234[i] + 0.5) / (nHist + 500);
        probT123[i] = (transT123[i] + alphaTerna * m123) / (nTransT123 + alphaTerna);
        probT234[i] = (transT234[i] + alphaTerna * m234) / (nTransT234 + alphaTerna);
      }

      // Marginales proyectadas desde Parejas y Ternas hacia cada dígito
      const margPar = [new Float64Array(10), new Float64Array(10), new Float64Array(10), new Float64Array(10)];
      for (let a = 0; a < 10; a++) {
        for (let b = 0; b < 10; b++) {
          const idx = a * 10 + b;
          margPar[0][a] += probP12[idx] * 0.5 + probP14[idx] * 0.5;
          margPar[1][b] += probP12[idx] * 0.5;
          margPar[1][a] += probP23[idx] * 0.5;
          margPar[2][b] += probP23[idx] * 0.5;
          margPar[2][a] += probP34[idx] * 0.5;
          margPar[3][b] += probP34[idx] * 0.5 + probP14[idx] * 0.5;
        }
      }

      const margTerna = [new Float64Array(10), new Float64Array(10), new Float64Array(10), new Float64Array(10)];
      for (let i = 0; i < 1000; i++) {
        const a = Math.floor(i / 100);
        const b = Math.floor((i % 100) / 10);
        const c = i % 10;
        const p1 = probT123[i];
        const p2 = probT234[i];
        margTerna[0][a] += p1;
        margTerna[1][b] += (p1 + p2) * 0.5;
        margTerna[2][c] += p1 * 0.5;
        margTerna[2][b] += p2 * 0.5;
        margTerna[3][c] += p2;
      }

      // 4. Score posicional unificado
      const posProb = [];
      const scoresPos = [[], [], [], []];
      for (let p = 0; p < 4; p++) {
        const colPct = 'pct' + (p + 1);
        const posSec = sec ? sec.posiciones[p] : null;
        const rawArr = new Float64Array(10);
        let sumRaw = 0;

        for (let d = 0; d < 10; d++) {
          const secItem = posSec ? (posSec.ranking.find(x => x.digit === d) || { pct: 10 }) : { pct: 10 };
          const matPct = (mat100[d] && mat100[d][colPct]) ? mat100[d][colPct] : 10;
          const ewS = (ewmaShort[p][d] / (sumWShort || 1)) * 100;
          const ewM = (ewmaMed[p][d] / (sumWMed || 1)) * 100;
          const distR = modDist(d, bDigs[p]);
          const distBonus = topDists.includes(distR) ? 8 : 0;

          const parPct = margPar[p][d] * 100;
          const terPct = margTerna[p][d] * 100;

          let dualB10Pct = 10;
          if (useDualB10 && !isAlreadyB10 && nTransDeltaPos[p] > 0) {
            const del = (d - bDigs[p] + 10) % 10;
            dualB10Pct = ((transDeltaPos[p][del] + 20 * 0.1) / (nTransDeltaPos[p] + 20)) * 100;
          }

          const sc = (secItem.pct * 0.30) +
            (parPct * 0.22) +
            (terPct * 0.18) +
            (ewS * 0.10) +
            (ewM * 0.08) +
            (matPct * 0.06) +
            (dualB10Pct * 0.06) +
            distBonus;

          rawArr[d] = Math.max(0.5, sc);
          sumRaw += rawArr[d];
          scoresPos[p].push({ digit: d, score: sc, secPct: secItem.pct, parPct, terPct, distReal: distR });
        }
        const normP = new Float64Array(10);
        for (let d = 0; d < 10; d++) normP[d] = rawArr[d] / (sumRaw || 1);
        posProb.push(normP);
        scoresPos[p].sort((a, b) => b.score - a.score);
      }

      // 5. Espacio de candidatos ampliado (Dígitos + Parejas P12/P34 + 1ª Terna T123 + 2ª Terna T234)
      const candSet = new Set();
      const top4Pos = scoresPos.map(list => list.slice(0, 4).map(x => x.digit));
      for (let i0 = 0; i0 < top4Pos[0].length; i0++) {
        for (let i1 = 0; i1 < top4Pos[1].length; i1++) {
          for (let i2 = 0; i2 < top4Pos[2].length; i2++) {
            for (let i3 = 0; i3 < top4Pos[3].length; i3++) {
              candSet.add(`${top4Pos[0][i0]}${top4Pos[1][i1]}${top4Pos[2][i2]}${top4Pos[3][i3]}`);
            }
          }
        }
      }

      const topP12List = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => probP12[b] - probP12[a]);
      const topP23List = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => probP23[b] - probP23[a]);
      const topP34List = Array.from({ length: 100 }, (_, i) => i)
        .sort((a, b) => (probP34[b] * 0.75 + probDualP34[b] * 0.25) - (probP34[a] * 0.75 + probDualP34[a] * 0.25));
      const topP14List = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => probP14[b] - probP14[a]);

      for (let i = 0; i < 6; i++) {
        const s12 = pad(topP12List[i], 2);
        for (let j = 0; j < 14; j++) {
          candSet.add(s12 + pad(topP34List[j], 2));
        }
      }

      const topT123List = Array.from({ length: 1000 }, (_, i) => i).sort((a, b) => probT123[b] - probT123[a]);
      for (let i = 0; i < 10; i++) {
        const st1 = pad(topT123List[i], 3);
        for (let k = 0; k < 3; k++) candSet.add(st1 + top4Pos[3][k]);
      }

      const topT234List = Array.from({ length: 1000 }, (_, i) => i).sort((a, b) => probT234[b] - probT234[a]);
      for (let i = 0; i < 14; i++) {
        const st2 = pad(topT234List[i], 3);
        for (let k = 0; k < 3; k++) candSet.add(top4Pos[0][k] + st2);
      }

      // Signos: combinar JEV + Markov de transiciones de signos
      const jevSignos = typeof this.computePronosticosJEVSignos === 'function'
        ? this.computePronosticosJEVSignos(sorteosSinFuga)
        : [];
      const signoScores = (jevSignos || []).map(item => {
        const sn = normSig(item.signo);
        const pMarkov = ((sigTransCounts[sn] || 0) + 18 * (1 / 12)) / (nSigTrans + 18);
        const scJev = (item.scoreJEV || 50) / 100;
        return {
          signo: item.signo,
          score: scJev * 0.55 + (pMarkov * 12) * 0.45,
          markovPct: Math.round(pMarkov * 1000) / 10
        };
      }).sort((a, b) => b.score - a.score);
      const topSignos = signoScores.length ? signoScores.slice(0, 4) : [{ signo: 'Aries', score: 1, markovPct: 8.3 }];

      // 6. Evaluación de energía Diamante para todos los candidatos
      const expPar = Math.max(1, nHist / 100);
      const expTerna = Math.max(1, nHist / 1000);
      const scored = [];

      candSet.forEach((numStr) => {
        const d0 = numStr.charCodeAt(0) - 48;
        const d1 = numStr.charCodeAt(1) - 48;
        const d2 = numStr.charCodeAt(2) - 48;
        const d3 = numStr.charCodeAt(3) - 48;

        const p12 = d0 * 10 + d1;
        const p23 = d1 * 10 + d2;
        const p34 = d2 * 10 + d3;
        const p14 = d0 * 10 + d3;
        const t123 = d0 * 100 + d1 * 10 + d2;
        const t234 = d1 * 100 + d2 * 10 + d3;

        const r14 = (c14[p14] + 3) / (expPar + 3);
        const r12 = (c12[p12] + 3) / (expPar + 3);
        const r23 = (c23[p23] + 3) / (expPar + 3);
        const r34 = (c34[p34] + 3) / (expPar + 3);
        const cohesionPar = (r14 * 1.45 + r34 * 1.45 + r12 * 1.15 + r23 * 0.75) / 4.8;

        const r123 = (c123[t123] + 2.5) / (expTerna + 2.5);
        const r234 = (c234[t234] + 2.5) / (expTerna + 2.5);
        const cohesionTerna = (r123 * 0.45 + r234 * 0.55);

        const liftP12 = probP12[p12] * 100;
        const liftP23 = probP23[p23] * 100;
        const liftP34 = (probP34[p34] * 0.78 + probDualP34[p34] * 0.22) * 100;
        const liftP14 = probP14[p14] * 100;
        const liftParejas = (liftP34 * 1.55 + liftP12 * 1.15 + liftP14 * 1.15 + liftP23 * 0.75) / 4.6;

        const liftT123 = probT123[t123] * 1000;
        const liftT234 = probT234[t234] * 1000;
        const liftTernas = (liftT234 * 0.58 + liftT123 * 0.42);

        const liftPos = (posProb[0][d0] + posProb[1][d1] + posProb[2][d2] + posProb[3][d3]) * 2.5;
        const atraso34 = lastSeenP34[p34] === -1 ? 150 : lastSeenP34[p34];
        const jevBonus34 = Math.min(0.18, (atraso34 / 100) * 0.05);

        const rawEnergy = (
          liftPos * 0.34 +
          liftParejas * 0.24 +
          liftTernas * 0.20 +
          cohesionPar * 0.12 +
          cohesionTerna * 0.06 +
          jevBonus34
        );

        // Etiqueta del motor dominante para transparencia en la tarjeta
        let origenDominante = '💎 Convergencia Multi-Nivel';
        if (liftT234 >= 1.25 && liftT234 >= liftT123 && liftT234 >= liftP34) {
          origenDominante = '🔥 2ª Terna (D2–D4)';
        } else if (liftT123 >= 1.25 && liftT123 >= liftP34) {
          origenDominante = '🌟 1ª Terna (D1–D3)';
        } else if (liftP34 >= 1.22) {
          origenDominante = '⚡ Pareja Terminal (P34)';
        } else if (liftP12 >= 1.20 || liftP14 >= 1.20) {
          origenDominante = '🔗 Parejas P12 / D1–D4';
        }

        scored.push({
          numero: numStr,
          p34,
          t234,
          p12,
          d0, d1, d2, d3,
          rawEnergy,
          liftPos,
          liftParejas,
          liftTernas,
          liftP12: Math.round(liftP12 * 100),
          liftP34: Math.round(liftP34 * 100),
          liftP14: Math.round(liftP14 * 100),
          liftT123: Math.round(liftT123 * 100),
          liftT234: Math.round(liftT234 * 100),
          cohesionScore: Math.round(((cohesionPar * 0.65 + cohesionTerna * 0.35)) * 100) / 100,
          r14: Math.round(r14 * 100),
          r12: Math.round(r12 * 100),
          r34: Math.round(r34 * 100),
          atraso34,
          origenDominante
        });
      });

      scored.sort((a, b) => b.rawEnergy - a.rawEnergy);
      const maxEnergy = scored.length ? scored[0].rawEnergy : 1;

      // 7. Selección Submodular Diversificada (8/8 terminales 2C únicos y 8/8 ternas 3C únicas)
      const selected = [];
      const used2C = new Set();
      const used3C = new Set();
      const usedP12 = new Map();

      for (let slot = 0; slot < 8; slot++) {
        let bestIdx = -1;
        let bestVal = -1e9;
        const limitCheck = Math.min(scored.length, 240);
        for (let i = 0; i < limitCheck; i++) {
          const c = scored[i];
          if (!c || c._picked) continue;
          if (used3C.has(c.t234) || used2C.has(c.p34)) continue;
          const cnt12 = usedP12.get(c.p12) || 0;
          const penP12 = cnt12 > 0 ? Math.pow(0.95, cnt12) : 1.0;
          const val = c.rawEnergy * penP12;
          if (val > bestVal) {
            bestVal = val;
            bestIdx = i;
          }
        }
        if (bestIdx === -1) break;
        const pick = scored[bestIdx];
        pick._picked = true;
        used3C.add(pick.t234);
        used2C.add(pick.p34);
        usedP12.set(pick.p12, (usedP12.get(pick.p12) || 0) + 1);

        // Escalar score visual en 60–98.8% preservando el orden real
        const rel = maxEnergy > 0 ? (pick.rawEnergy / maxEnergy) : 1;
        const scorePct = Math.min(98.8, Math.max(58.0, Math.round((56 + rel * 36 + Math.min(6.8, (pick.rawEnergy - 1) * 8)) * 10) / 10));
        const nivel = scorePct >= 86 ? 'Diamante Puro 💎💎💎'
          : (scorePct >= 78 ? 'Diamante Alto 💎💎' : 'Diamante Sólido 💎');

        const signoObj = topSignos[slot % topSignos.length];
        const t1Str = pick.numero.slice(0, 3);
        const t2Str = pick.numero.slice(1, 4);
        const p34Str = pick.numero.slice(2, 4);

        selected.push({
          rank: slot + 1,
          numero: pick.numero,
          score: scorePct,
          nivel,
          signo: signoObj.signo,
          origenDominante: pick.origenDominante,
          cohesionScore: pick.cohesionScore,
          liftP12: pick.liftP12,
          liftP34: pick.liftP34,
          liftP14: pick.liftP14,
          liftT123: pick.liftT123,
          liftT234: pick.liftT234,
          r14: pick.r14,
          r12: pick.r12,
          r34: pick.r34,
          atraso34: pick.atraso34,
          fundamentacion: `2ª Terna *${t2Str} (${pick.liftT234}% rel.) · 1ª Terna ${t1Str}* (${pick.liftT123}% rel.) · Pareja terminal *${p34Str} (${pick.liftP34}% rel., atraso ${pick.atraso34}s) · Cohesión ${pick.cohesionScore}x.`
        });
      }

      return {
        items: selected,
        baseNum: baseStr,
        baseFecha: base.f || '',
        baseSigno: base.s || '',
        terminales2CUnicas: used2C.size,
        terminales3CUnicas: used3C.size,
        signosTop: topSignos,
        telemetria: {
          parejas: {
            p12: { actual: pad(curP12, 2), exactas: exactP12, exactasL2: exactL2P12, top: topP12List.slice(0, 3).map(v => pad(v, 2)) },
            p23: { actual: pad(curP23, 2), exactas: exactP23, exactasL2: exactL2P23, top: topP23List.slice(0, 3).map(v => pad(v, 2)) },
            p34: { actual: pad(curP34, 2), exactas: exactP34, exactasL2: exactL2P34, top: topP34List.slice(0, 3).map(v => pad(v, 2)) },
            p14: { actual: pad(curP14, 2), exactas: exactP14, exactasL2: exactL2P14, top: topP14List.slice(0, 3).map(v => pad(v, 2)) }
          },
          ternas: {
            t123: { actual: pad(curT123, 3), exactas: exactT123, analogos: nearT123, top: topT123List.slice(0, 3).map(v => pad(v, 3)) },
            t234: { actual: pad(curT234, 3), exactas: exactT234, analogos: nearT234, top: topT234List.slice(0, 3).map(v => pad(v, 3)) }
          }
        }
      };
    },

    /**
     * ==============================================================================
     * MOTOR NEURONAL SECUENCIAL AUTOCALIBRADO — LOS 8 NÚMEROS DE PLATINO
     * ==============================================================================
     * Recorre cronológicamente TODO el histórico desde el primer sorteo hasta targetIdx
     * en O(N) sin fuga de datos, evaluando el error real (Cross-Entropy / Log-Loss) en
     * cada paso y reajustando los pesos de:
     *  - 9 Cabezas de Atención Posicionales (Markov-1, N-grama-2, N-grama-3, Cross-Attn,
     *    Salto-B10, EWMA-Dual, Equil-JEV, Par/Terna, DíaSem/Prior) por cada dígito D1..D4
     *  - 5 Cabezas de Estructura 2C/3C (Pos-Neuronal, Trans-P34, Salto-ΔP34, 2ª Terna, Equil-JEV)
     *  - 4 Cabezas de Signo (Markov-Sig, EWMA-Sig, Equil-JEV, Prior-Unif)
     * mediante Multiplicative Weights (Hedge) + Fixed-Share mixing para adaptarse a
     * cambios de régimen, entregando el diagnóstico real de aciertos, los pesos aprendidos
     * y Los 8 Números de Platino (8/8 terminales 2C y 3C únicos).
     */
    computePlatinoAutocalibrado: function (sorteosReal, targetIdx, opts) {
      if (!Array.isArray(sorteosReal) || sorteosReal.length < 40) return null;
      opts = opts || {};
      const modoB10 = opts.modo === 'base10';
      const skipBacktestTop8 = Boolean(opts.skipBacktestTop8);
      const maxT = Math.max(0, sorteosReal.length - 35);
      const tIdx = (typeof targetIdx === 'number' && targetIdx >= 0) ? Math.min(targetIdx, maxT) : 0;

      const serieAll = modoB10 ? this.construirSerieBase10(sorteosReal) : sorteosReal;
      if (!serieAll || serieAll.length <= tIdx + 25) return null;

      const workDesc = tIdx > 0 ? serieAll.slice(tIdx) : serieAll;
      const realDesc = tIdx > 0 ? sorteosReal.slice(tIdx) : sorteosReal;
      const N = workDesc.length;
      if (N < 25) return null;

      const SIGNOS_CANON = [
        'Aries', 'Tauro', 'Geminis', 'Cancer', 'Leo', 'Virgo',
        'Libra', 'Escorpion', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'
      ];
      const normSig = (s) => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const SIG_IDX = Object.create(null);
      SIGNOS_CANON.forEach((s, i) => { SIG_IDX[normSig(s)] = i; });
      SIG_IDX['ESCORPIO'] = 7;

      const crono = new Array(N);
      const cronoReal = new Array(N);
      for (let i = 0; i < N; i++) {
        crono[i] = workDesc[N - 1 - i];
        cronoReal[i] = realDesc[N - 1 - i];
      }

      const etaPos = 0.14;
      const sharePos = 0.006;
      const etaStruct = 0.10;
      const shareStruct = 0.008;
      const evalWindow = Math.min(500, Math.max(30, N - 80));
      const evalStart = Math.max(20, N - evalWindow);

      const K_POS = 9;
      const posExpNames = [
        'Markov-1', 'N-grama-2', 'N-grama-3', 'Cross-Attn',
        'Salto-B10', 'EWMA-Dual', 'Equil-JEV', 'Par/Terna', 'DíaSem/Prior'
      ];
      const K_2C = 5;
      const structNames = ['Pos-Neuronal', 'Trans-P34', 'Salto-ΔP34', '2ª Terna', 'Equil-JEV'];
      const K_SIG = 4;
      const sigNames = ['Markov-Sig', 'EWMA-Sig', 'Equil-JEV', 'Prior-Unif'];

      const wPos = Array.from({ length: 4 }, () => new Float64Array(K_POS).fill(1 / K_POS));
      const w2C = new Float64Array(K_2C).fill(1 / K_2C);
      const wSig = new Float64Array(K_SIG).fill(1 / K_SIG);

      // Memorias incrementales O(1)
      const m1 = Array.from({ length: 4 }, () => new Float64Array(100));
      const m1Tot = Array.from({ length: 4 }, () => new Float64Array(10));
      const m2 = Array.from({ length: 4 }, () => new Float64Array(1000));
      const m2Tot = Array.from({ length: 4 }, () => new Float64Array(100));
      const m3Map = [new Map(), new Map(), new Map(), new Map()];

      const cross = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => new Float64Array(100)));
      const crossTot = Array.from({ length: 4 }, () => new Float64Array(10));

      const d1Mark = Array.from({ length: 4 }, () => new Float64Array(100));
      const d1Tot = Array.from({ length: 4 }, () => new Float64Array(10));

      const ewmaS = Array.from({ length: 4 }, () => new Float64Array(10).fill(0.1));
      const ewmaM = Array.from({ length: 4 }, () => new Float64Array(10).fill(0.1));
      const freqPos = Array.from({ length: 4 }, () => new Int32Array(10));
      const lastSeenPos = Array.from({ length: 4 }, () => new Int32Array(10).fill(-1));
      const dowPos = Array.from({ length: 4 }, () => new Float64Array(70));
      const dowTot = new Float64Array(7);

      const cP12 = new Int32Array(100);
      const cP34 = new Int32Array(100);
      const cP14 = new Int32Array(100);
      const lastP34 = new Int32Array(100).fill(-1);
      const transP12 = new Map();
      const transP34 = new Map();
      const transP14 = new Map();
      const transDeltaP34 = new Map();
      const transT123 = new Map();
      const transT234 = new Map();

      const p34ToD = [new Float64Array(1000), new Float64Array(1000)];
      const p34Tot = new Float64Array(100);
      const p12ToD = [new Float64Array(1000), new Float64Array(1000)];
      const p12Tot = new Float64Array(100);

      const sigMark = new Float64Array(144);
      const sigMarkTot = new Float64Array(12);
      const sigEwma = new Float64Array(12).fill(1 / 12);
      const sigFreq = new Int32Array(12);
      const sigLast = new Int32Array(12).fill(-1);

      // Pre-extracción rápida
      const histDigs = new Uint8Array(N * 4);
      const histSigs = new Int8Array(N);
      const histDow = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        const s = pad(crono[i].n || 0, 4);
        histDigs[i * 4] = s.charCodeAt(0) - 48;
        histDigs[i * 4 + 1] = s.charCodeAt(1) - 48;
        histDigs[i * 4 + 2] = s.charCodeAt(2) - 48;
        histDigs[i * 4 + 3] = s.charCodeAt(3) - 48;
        const si = SIG_IDX[normSig(cronoReal[i].s)];
        histSigs[i] = si !== undefined ? si : -1;
        const fStr = cronoReal[i].f || '';
        if (fStr.length >= 10) {
          const dt = new Date(`${fStr.slice(0, 10)}T12:00:00Z`);
          histDow[i] = isNaN(dt.getTime()) ? 0 : dt.getUTCDay();
        }
      }

      const pExpPos = Array.from({ length: 4 }, () => Array.from({ length: K_POS }, () => new Float64Array(10)));
      const pFinalPos = Array.from({ length: 4 }, () => new Float64Array(10));
      const pExp2C = Array.from({ length: K_2C }, () => new Float64Array(100));
      const pFinal2C = new Float64Array(100);
      const pExpSig = Array.from({ length: K_SIG }, () => new Float64Array(12));
      const pFinalSig = new Float64Array(12);

      let llPosAll = 0, ll2CAll = 0, llSigAll = 0, nLLAll = 0, nSigLLAll = 0;
      let llPosRec = 0, ll2CRec = 0, nLLRec = 0;
      const recStats = {
        n: 0, h4: 0, h3: 0, h2: 0,
        sigTop1: 0, sigTop4: 0,
        bestDigSum: 0, near1Miss4C: 0,
        posHits: [0, 0, 0, 0]
      };

      const computeExperts = (t, dowTarget) => {
        const o1 = (t - 1) * 4;
        const prev1 = [histDigs[o1], histDigs[o1 + 1], histDigs[o1 + 2], histDigs[o1 + 3]];
        const o2 = (t - 2) * 4;
        const prev2 = [histDigs[o2], histDigs[o2 + 1], histDigs[o2 + 2], histDigs[o2 + 3]];
        const o3 = (t - 3) * 4;
        const prev3 = [histDigs[o3], histDigs[o3 + 1], histDigs[o3 + 2], histDigs[o3 + 3]];

        const prevP12 = prev1[0] * 10 + prev1[1];
        const prevP34 = prev1[2] * 10 + prev1[3];
        const prevP14 = prev1[0] * 10 + prev1[3];
        const prevT123 = prev1[0] * 100 + prev1[1] * 10 + prev1[2];
        const prevT234 = prev1[1] * 100 + prev1[2] * 10 + prev1[3];
        const prevDelta = [
          (prev1[0] - prev2[0] + 10) % 10,
          (prev1[1] - prev2[1] + 10) % 10,
          (prev1[2] - prev2[2] + 10) % 10,
          (prev1[3] - prev2[3] + 10) % 10
        ];
        const prevDeltaP34 = prevDelta[2] * 10 + prevDelta[3];

        for (let p = 0; p < 4; p++) {
          const ex = pExpPos[p];
          const dPrev1 = prev1[p];
          const dPrev2 = prev2[p];
          const dPrev3 = prev3[p];

          const tot1 = m1Tot[p][dPrev1];
          const base1 = dPrev1 * 10;
          for (let d = 0; d < 10; d++) ex[0][d] = (m1[p][base1 + d] + 4.5) / (tot1 + 45);

          const idx2 = dPrev2 * 10 + dPrev1;
          const tot2 = m2Tot[p][idx2];
          const base2 = idx2 * 10;
          for (let d = 0; d < 10; d++) ex[1][d] = (m2[p][base2 + d] + 65 * ex[0][d]) / (tot2 + 65);

          const key3 = dPrev3 * 100 + dPrev2 * 10 + dPrev1;
          const arr3 = m3Map[p].get(key3);
          if (arr3 && arr3[10] > 0) {
            const tot3 = arr3[10];
            for (let d = 0; d < 10; d++) ex[2][d] = (arr3[d] + 45 * ex[1][d]) / (tot3 + 45);
          } else {
            for (let d = 0; d < 10; d++) ex[2][d] = ex[1][d];
          }

          let sumC = 0;
          for (let d = 0; d < 10; d++) {
            let acc = 0;
            for (let sp = 0; sp < 4; sp++) {
              if (sp === p) continue;
              const sd = prev1[sp];
              const cTot = crossTot[sp][sd];
              acc += (cross[sp][p][sd * 10 + d] + 5.0) / (cTot + 50);
            }
            ex[3][d] = acc / 3;
            sumC += ex[3][d];
          }
          for (let d = 0; d < 10; d++) ex[3][d] /= (sumC || 1);

          const pd = prevDelta[p];
          const dTot = d1Tot[p][pd];
          const dBase = pd * 10;
          for (let d = 0; d < 10; d++) {
            const neededDelta = (d - dPrev1 + 10) % 10;
            ex[4][d] = (d1Mark[p][dBase + neededDelta] + 4.5) / (dTot + 45);
          }

          let sEs = 0, sEm = 0;
          for (let d = 0; d < 10; d++) { sEs += ewmaS[p][d]; sEm += ewmaM[p][d]; }
          for (let d = 0; d < 10; d++) {
            ex[5][d] = 0.28 * (ewmaS[p][d] / (sEs || 1)) + 0.37 * (ewmaM[p][d] / (sEm || 1)) + 0.035;
          }

          const expF = Math.max(1, t / 10);
          let sJev = 0;
          for (let d = 0; d < 10; d++) {
            const def = Math.max(0, (expF - freqPos[p][d]) / Math.sqrt(expF));
            const atr = lastSeenPos[p][d] >= 0 ? Math.min(30, (t - 1) - lastSeenPos[p][d]) : 10;
            ex[6][d] = 1.0 + 0.045 * def + 0.006 * atr;
            sJev += ex[6][d];
          }
          for (let d = 0; d < 10; d++) ex[6][d] /= (sJev || 1);

          if (p === 0 || p === 1) {
            const pt = p12Tot[prevP12];
            const arrP = p12ToD[p];
            const bIdx = prevP12 * 10;
            for (let d = 0; d < 10; d++) ex[7][d] = (arrP[bIdx + d] + 5.5) / (pt + 55);
          } else {
            const pt = p34Tot[prevP34];
            const arrP = p34ToD[p - 2];
            const bIdx = prevP34 * 10;
            for (let d = 0; d < 10; d++) ex[7][d] = (arrP[bIdx + d] + 5.5) / (pt + 55);
          }

          const dTotW = dowTot[dowTarget];
          const dBaseW = dowTarget * 10;
          for (let d = 0; d < 10; d++) {
            ex[8][d] = (dowPos[p][dBaseW + d] + 7.0) / (dTotW + 70);
          }

          const pf = pFinalPos[p];
          let sP = 0;
          for (let d = 0; d < 10; d++) {
            let v = 0;
            for (let k = 0; k < K_POS; k++) v += wPos[p][k] * ex[k][d];
            pf[d] = v; sP += v;
          }
          for (let d = 0; d < 10; d++) pf[d] /= (sP || 1);
        }

        // 5 Cabezas 2C Terminal (P34)
        for (let a = 0; a < 10; a++) {
          for (let b = 0; b < 10; b++) {
            pExp2C[0][a * 10 + b] = pFinalPos[2][a] * pFinalPos[3][b];
          }
        }
        const arrTP34 = transP34.get(prevP34);
        const totTP34 = arrTP34 ? arrTP34[100] : 0;
        for (let i = 0; i < 100; i++) {
          const marg = (cP34[i] + 1) / (t + 100);
          pExp2C[1][i] = ((arrTP34 ? arrTP34[i] : 0) + 140 * marg) / (totTP34 + 140);
        }
        const arrTDP34 = transDeltaP34.get(prevDeltaP34);
        const totTDP34 = arrTDP34 ? arrTDP34[100] : 0;
        for (let a = 0; a < 10; a++) {
          for (let b = 0; b < 10; b++) {
            const da = (a - prev1[2] + 10) % 10;
            const db = (b - prev1[3] + 10) % 10;
            pExp2C[2][a * 10 + b] = ((arrTDP34 ? arrTDP34[da * 10 + db] : 0) + 140 * 0.01) / (totTDP34 + 140);
          }
        }
        pExp2C[3].fill(0);
        const mapT2 = transT234.get(prevT234);
        let totT2 = 0;
        if (mapT2) {
          mapT2.forEach((cnt, nextT) => { pExp2C[3][nextT % 100] += cnt; totT2 += cnt; });
        }
        for (let i = 0; i < 100; i++) {
          pExp2C[3][i] = (pExp2C[3][i] + 70 * pExp2C[0][i]) / (totT2 + 70);
        }
        const expP = Math.max(1, t / 100);
        let sJ2 = 0;
        for (let i = 0; i < 100; i++) {
          const def = Math.max(0, (expP - cP34[i]) / Math.sqrt(expP));
          const atr = lastP34[i] >= 0 ? Math.min(280, (t - 1) - lastP34[i]) : 100;
          pExp2C[4][i] = 1.0 + 0.03 * def + 0.0011 * atr;
          sJ2 += pExp2C[4][i];
        }
        for (let i = 0; i < 100; i++) pExp2C[4][i] /= (sJ2 || 1);

        let s2C = 0;
        for (let i = 0; i < 100; i++) {
          let v = 0;
          for (let k = 0; k < K_2C; k++) v += w2C[k] * pExp2C[k][i];
          pFinal2C[i] = v; s2C += v;
        }
        for (let i = 0; i < 100; i++) pFinal2C[i] /= (s2C || 1);

        // 4 Cabezas de Signo
        const prevS = histSigs[t - 1];
        const sTotM = prevS >= 0 ? sigMarkTot[prevS] : 0;
        for (let s = 0; s < 12; s++) {
          pExpSig[0][s] = prevS >= 0 ? (sigMark[prevS * 12 + s] + 4.0) / (sTotM + 48) : 1 / 12;
        }
        let sEwSig = 0;
        for (let s = 0; s < 12; s++) sEwSig += sigEwma[s];
        for (let s = 0; s < 12; s++) pExpSig[1][s] = 0.4 * (sigEwma[s] / (sEwSig || 1)) + 0.6 / 12;
        const expS = Math.max(1, t / 12);
        let sJevS = 0;
        for (let s = 0; s < 12; s++) {
          const def = Math.max(0, (expS - sigFreq[s]) / Math.sqrt(expS));
          const atr = sigLast[s] >= 0 ? Math.min(36, (t - 1) - sigLast[s]) : 12;
          pExpSig[2][s] = 1 + 0.05 * def + 0.01 * atr;
          sJevS += pExpSig[2][s];
        }
        for (let s = 0; s < 12; s++) pExpSig[2][s] /= (sJevS || 1);
        pExpSig[3].fill(1 / 12);

        let sSF = 0;
        for (let s = 0; s < 12; s++) {
          pFinalSig[s] = wSig[0]*pExpSig[0][s] + wSig[1]*pExpSig[1][s] + wSig[2]*pExpSig[2][s] + wSig[3]*pExpSig[3][s];
          sSF += pFinalSig[s];
        }
        for (let s = 0; s < 12; s++) pFinalSig[s] /= (sSF || 1);

        return { prevP12, prevP14, prevT123, prevT234 };
      };

      const buildTop8FromCurrent = (t, ctx, detallado) => {
        const top2CIdx = [];
        const usedTmp = new Uint8Array(100);
        for (let r = 0; r < 14; r++) {
          let bi = -1, bv = -1;
          for (let i = 0; i < 100; i++) {
            if (!usedTmp[i] && pFinal2C[i] > bv) { bv = pFinal2C[i]; bi = i; }
          }
          if (bi === -1) break;
          usedTmp[bi] = 1;
          top2CIdx.push(bi);
        }

        const topD0 = [0,1,2,3,4,5,6,7,8,9].sort((a, b) => pFinalPos[0][b] - pFinalPos[0][a]).slice(0, 5);
        const topD1 = [0,1,2,3,4,5,6,7,8,9].sort((a, b) => pFinalPos[1][b] - pFinalPos[1][a]).slice(0, 5);
        const mapT1 = transT123.get(ctx.prevT123);
        const mapT2 = transT234.get(ctx.prevT234);
        const arrTP12 = transP12.get(ctx.prevP12);
        const arrTP14 = transP14.get(ctx.prevP14);
        const totTP12 = arrTP12 ? arrTP12[100] : 0;
        const totTP14 = arrTP14 ? arrTP14[100] : 0;

        const bestPer2C = [];
        for (let m = 0; m < top2CIdx.length; m++) {
          const p34 = top2CIdx[m];
          const d2 = (p34 / 10) | 0;
          const d3 = p34 % 10;
          let bestScore = -1e9;
          let bestRec = null;
          for (let i0 = 0; i0 < 5; i0++) {
            const d0 = topD0[i0];
            for (let i1 = 0; i1 < 5; i1++) {
              const d1 = topD1[i1];
              const p12 = d0 * 10 + d1;
              const p14 = d0 * 10 + d3;
              const t123 = d0 * 100 + d1 * 10 + d2;
              const t234 = d1 * 100 + d2 * 10 + d3;

              const probP12 = ((arrTP12 ? arrTP12[p12] : 0) + 120 * ((cP12[p12] + 1) / (t + 100))) / (totTP12 + 120);
              const probP14 = ((arrTP14 ? arrTP14[p14] : 0) + 120 * ((cP14[p14] + 1) / (t + 100))) / (totTP14 + 120);
              const t1Hit = (mapT1 && mapT1.get(t123)) ? mapT1.get(t123) : 0;
              const t2Hit = (mapT2 && mapT2.get(t234)) ? mapT2.get(t234) : 0;

              const score = Math.log(pFinal2C[p34] + 1e-6) * 1.2 +
                Math.log(pFinalPos[0][d0] + 1e-6) * 0.9 +
                Math.log(pFinalPos[1][d1] + 1e-6) * 0.9 +
                Math.log(probP12 * 100 + 1e-3) * 0.22 +
                Math.log(probP14 * 100 + 1e-3) * 0.25 +
                Math.min(0.4, t1Hit * 0.14) + Math.min(0.5, t2Hit * 0.18);

              if (score > bestScore) {
                bestScore = score;
                bestRec = detallado ? {
                  num: `${d0}${d1}${d2}${d3}`,
                  p34, score, d0, d1, d2, d3,
                  prob2C: pFinal2C[p34],
                  probPosAvg: (pFinalPos[0][d0] + pFinalPos[1][d1] + pFinalPos[2][d2] + pFinalPos[3][d3]) / 4,
                  probP12, probP14, t1Hit, t2Hit
                } : { num: `${d0}${d1}${d2}${d3}`, p34, score };
              }
            }
          }
          if (bestRec) bestPer2C.push(bestRec);
        }
        bestPer2C.sort((a, b) => b.score - a.score);
        const topSigs = [0,1,2,3,4,5,6,7,8,9,10,11].sort((a, b) => pFinalSig[b] - pFinalSig[a]).slice(0, 4);
        return { top8: bestPer2C.slice(0, 8), topSigs };
      };

      const updateWeights = (t) => {
        const o = t * 4;
        const realD = [histDigs[o], histDigs[o + 1], histDigs[o + 2], histDigs[o + 3]];
        const realP34 = realD[2] * 10 + realD[3];
        const realS = histSigs[t];

        let stepPosLL = 0;
        for (let p = 0; p < 4; p++) {
          const y = realD[p];
          const ex = pExpPos[p];
          stepPosLL += -Math.log(Math.max(1e-6, pFinalPos[p][y]));
          let sumW = 0;
          for (let k = 0; k < K_POS; k++) {
            const lossK = -Math.log(Math.max(1e-6, ex[k][y]));
            wPos[p][k] *= Math.exp(-etaPos * lossK);
            sumW += wPos[p][k];
          }
          for (let k = 0; k < K_POS; k++) {
            wPos[p][k] = (1 - sharePos) * (wPos[p][k] / (sumW || 1)) + sharePos / K_POS;
          }
        }

        const step2CLL = -Math.log(Math.max(1e-6, pFinal2C[realP34]));
        let sW2 = 0;
        for (let k = 0; k < K_2C; k++) {
          const loss2 = -Math.log(Math.max(1e-6, pExp2C[k][realP34]));
          w2C[k] *= Math.exp(-etaStruct * loss2);
          sW2 += w2C[k];
        }
        for (let k = 0; k < K_2C; k++) {
          w2C[k] = (1 - shareStruct) * (w2C[k] / (sW2 || 1)) + shareStruct / K_2C;
        }

        if (realS >= 0) {
          llSigAll += -Math.log(Math.max(1e-6, pFinalSig[realS]));
          nSigLLAll++;
          let sWS = 0;
          for (let k = 0; k < K_SIG; k++) {
            const lossS = -Math.log(Math.max(1e-6, pExpSig[k][realS]));
            wSig[k] *= Math.exp(-0.10 * lossS);
            sWS += wSig[k];
          }
          for (let k = 0; k < K_SIG; k++) {
            wSig[k] = 0.992 * (wSig[k] / (sWS || 1)) + 0.008 / K_SIG;
          }
        }

        llPosAll += stepPosLL;
        ll2CAll += step2CLL;
        nLLAll++;
        if (t >= evalStart) {
          llPosRec += stepPosLL;
          ll2CRec += step2CLL;
          nLLRec++;
        }
      };

      const ingestDraw = (t) => {
        const o = t * 4;
        const d0 = histDigs[o], d1 = histDigs[o + 1], d2 = histDigs[o + 2], d3 = histDigs[o + 3];
        const curD = [d0, d1, d2, d3];
        const p12 = d0 * 10 + d1, p34 = d2 * 10 + d3, p14 = d0 * 10 + d3;
        const t123 = d0 * 100 + d1 * 10 + d2, t234 = d1 * 100 + d2 * 10 + d3;
        const dw = histDow[t];

        dowTot[dw]++;
        for (let p = 0; p < 4; p++) {
          for (let x = 0; x < 10; x++) { ewmaS[p][x] *= 0.95; ewmaM[p][x] *= 0.99; }
          ewmaS[p][curD[p]] += 0.05;
          ewmaM[p][curD[p]] += 0.01;
          freqPos[p][curD[p]]++;
          lastSeenPos[p][curD[p]] = t;
          dowPos[p][dw * 10 + curD[p]]++;
        }

        cP12[p12]++; cP34[p34]++; cP14[p14]++;
        lastP34[p34] = t;

        const sig = histSigs[t];
        if (sig >= 0) {
          for (let s = 0; s < 12; s++) sigEwma[s] *= 0.96;
          sigEwma[sig] += 0.04;
          sigFreq[sig]++;
          sigLast[sig] = t;
        }

        if (t >= 1) {
          const o1 = (t - 1) * 4;
          const prev1 = [histDigs[o1], histDigs[o1 + 1], histDigs[o1 + 2], histDigs[o1 + 3]];
          for (let p = 0; p < 4; p++) {
            m1[p][prev1[p] * 10 + curD[p]]++;
            m1Tot[p][prev1[p]]++;
            crossTot[p][prev1[p]]++;
            for (let dp = 0; dp < 4; dp++) cross[p][dp][prev1[p] * 10 + curD[dp]]++;
          }
          const prevP12 = prev1[0]*10 + prev1[1], prevP34 = prev1[2]*10 + prev1[3], prevP14 = prev1[0]*10 + prev1[3];
          p12ToD[0][prevP12*10 + d0]++; p12ToD[1][prevP12*10 + d1]++; p12Tot[prevP12]++;
          p34ToD[0][prevP34*10 + d2]++; p34ToD[1][prevP34*10 + d3]++; p34Tot[prevP34]++;

          let a12 = transP12.get(prevP12); if (!a12) { a12 = new Float64Array(101); transP12.set(prevP12, a12); }
          a12[p12]++; a12[100]++;
          let a34 = transP34.get(prevP34); if (!a34) { a34 = new Float64Array(101); transP34.set(prevP34, a34); }
          a34[p34]++; a34[100]++;
          let a14 = transP14.get(prevP14); if (!a14) { a14 = new Float64Array(101); transP14.set(prevP14, a14); }
          a14[p14]++; a14[100]++;

          const prevT123 = prev1[0]*100 + prev1[1]*10 + prev1[2];
          const prevT234 = prev1[1]*100 + prev1[2]*10 + prev1[3];
          let mt1 = transT123.get(prevT123); if (!mt1) { mt1 = new Map(); transT123.set(prevT123, mt1); }
          mt1.set(t123, (mt1.get(t123) || 0) + 1);
          let mt2 = transT234.get(prevT234); if (!mt2) { mt2 = new Map(); transT234.set(prevT234, mt2); }
          mt2.set(t234, (mt2.get(t234) || 0) + 1);

          const prevS = histSigs[t - 1];
          if (prevS >= 0 && sig >= 0) { sigMark[prevS*12 + sig]++; sigMarkTot[prevS]++; }
        }

        if (t >= 2) {
          const o1 = (t - 1) * 4, o2 = (t - 2) * 4;
          const p1 = [histDigs[o1], histDigs[o1+1], histDigs[o1+2], histDigs[o1+3]];
          const p2 = [histDigs[o2], histDigs[o2+1], histDigs[o2+2], histDigs[o2+3]];
          for (let p = 0; p < 4; p++) {
            const idx2 = p2[p]*10 + p1[p];
            m2[p][idx2*10 + curD[p]]++; m2Tot[p][idx2]++;
            const prevDel = (p1[p] - p2[p] + 10) % 10;
            const curDel = (curD[p] - p1[p] + 10) % 10;
            d1Mark[p][prevDel*10 + curDel]++; d1Tot[p][prevDel]++;
          }
          const prevDP34 = ((p1[2]-p2[2]+10)%10)*10 + ((p1[3]-p2[3]+10)%10);
          const curDP34 = ((curD[2]-p1[2]+10)%10)*10 + ((curD[3]-p1[3]+10)%10);
          let ad34 = transDeltaP34.get(prevDP34); if (!ad34) { ad34 = new Float64Array(101); transDeltaP34.set(prevDP34, ad34); }
          ad34[curDP34]++; ad34[100]++;
        }

        if (t >= 3) {
          const o1 = (t - 1) * 4, o2 = (t - 2) * 4, o3 = (t - 3) * 4;
          for (let p = 0; p < 4; p++) {
            const key3 = histDigs[o3+p]*100 + histDigs[o2+p]*10 + histDigs[o1+p];
            let a3 = m3Map[p].get(key3);
            if (!a3) { a3 = new Float64Array(11); m3Map[p].set(key3, a3); }
            a3[curD[p]]++; a3[10]++;
          }
        }
      };

      // Recorrido cronológico completo t = 0 .. N - 1 (calibración causal paso a paso)
      for (let t = 0; t < N; t++) {
        if (t >= 10) {
          const ctx = computeExperts(t, histDow[t]);
          if (!skipBacktestTop8 && t >= evalStart) {
            const pred = buildTop8FromCurrent(t, ctx, false);
            const realN = pad(cronoReal[t].n || 0, 4);
            const baseRealN = pad(cronoReal[t - 1].n || 0, 4);
            const realS = histSigs[t];

            recStats.n++;
            let a4 = false, a3 = false, a2 = false, bestDig = 0, near4 = false;
            const hitMask = [false, false, false, false];
            for (let j = 0; j < pred.top8.length; j++) {
              const numP = modoB10 ? this.sumarDB10ANumero(baseRealN, pred.top8[j].num) : pred.top8[j].num;
              if (numP === realN) a4 = true;
              if (numP.slice(1, 4) === realN.slice(1, 4)) a3 = true;
              if (numP.slice(2, 4) === realN.slice(2, 4)) a2 = true;
              let dg = 0;
              for (let p = 0; p < 4; p++) {
                if (numP[p] === realN[p]) { dg++; hitMask[p] = true; }
              }
              if (dg > bestDig) bestDig = dg;
              if (dg === 3) near4 = true;
            }
            if (a4) recStats.h4++;
            if (a3) recStats.h3++;
            if (a2) recStats.h2++;
            if (!a4 && near4) recStats.near1Miss4C++;
            recStats.bestDigSum += bestDig;
            for (let p = 0; p < 4; p++) if (hitMask[p]) recStats.posHits[p]++;
            if (realS >= 0) {
              if (pred.topSigs[0] === realS) recStats.sigTop1++;
              if (pred.topSigs.includes(realS)) recStats.sigTop4++;
            }
          }
          updateWeights(t);
        }
        ingestDraw(t);
      }

      // Forward Pass final (t = N) con los pesos ya autocalibrados hasta el sorteo base actual
      const nextDow = (histDow[N - 1] + 1) % 7;
      const finalCtx = computeExperts(N, nextDow);
      const finalPred = buildTop8FromCurrent(N, finalCtx, true);

      const topSignos = finalPred.topSigs.map(si => ({
        signo: SIGNOS_CANON[si] || 'Aries',
        probPct: Math.round(pFinalSig[si] * 1000) / 10
      }));

      // Construir tabla de pesos aprendidos para transparencia visual
      const pesosPos = posExpNames.map((nombre, k) => {
        const porPos = [0, 1, 2, 3].map(p => Math.round(wPos[p][k] * 1000) / 10);
        const avg = Math.round(((wPos[0][k] + wPos[1][k] + wPos[2][k] + wPos[3][k]) / 4) * 1000) / 10;
        return { nombre, pesoPct: avg, porPos, deltaVsInit: Math.round((avg - 11.1) * 10) / 10 };
      }).sort((a, b) => b.pesoPct - a.pesoPct);

      const pesos2C = structNames.map((nombre, k) => {
        const pct = Math.round(w2C[k] * 1000) / 10;
        return { nombre, pesoPct: pct, deltaVsInit: Math.round((pct - 20.0) * 10) / 10 };
      }).sort((a, b) => b.pesoPct - a.pesoPct);

      const pesosSig = sigNames.map((nombre, k) => ({
        nombre,
        pesoPct: Math.round(wSig[k] * 1000) / 10
      })).sort((a, b) => b.pesoPct - a.pesoPct);

      // Formatear Los 8 Números de Platino
      const topScore = finalPred.top8.length ? finalPred.top8[0].score : -10;
      const minScore = finalPred.top8.length ? finalPred.top8[finalPred.top8.length - 1].score : -12;
      const spanScore = Math.max(0.15, topScore - minScore);

      const items = finalPred.top8.map((rec, idx) => {
        const rel = (rec.score - minScore) / spanScore;
        const scorePct = Math.min(98.9, Math.max(62.0, Math.round((70 + rel * 24 + (rec.prob2C * 100 - 1) * 6) * 10) / 10));
        const nivel = scorePct >= 90 ? 'Platino Maestro 💠💠💠'
          : (scorePct >= 80 ? 'Platino Calibrado 💠💠' : 'Platino Sólido 💠');
        const sigObj = topSignos[idx % topSignos.length] || { signo: 'Aries', probPct: 8.3 };

        // Identificar el motor de estructura 2C con mayor contribución en este boleto
        let bestK2 = 0, bestV2 = -1;
        for (let k = 0; k < K_2C; k++) {
          const contrib = w2C[k] * pExp2C[k][rec.p34];
          if (contrib > bestV2) { bestV2 = contrib; bestK2 = k; }
        }
        const motorDom = rec.t2Hit > 0 ? `🔥 2ª Terna (${rec.t2Hit}x)`
          : (rec.t1Hit > 0 ? `🌟 1ª Terna (${rec.t1Hit}x)` : `🧠 ${structNames[bestK2]}`);

        const prob2CPct = Math.round(rec.prob2C * 10000) / 100;
        const lift2C = Math.round(rec.prob2C * 10000) / 100; // 1.00% = azar (100% rel)
        const lift2CRel = Math.round(rec.prob2C * 10000);
        const posRelPct = Math.round(rec.probPosAvg * 1000); // 100% = azar
        const p34Str = pad(rec.p34, 2);

        return {
          rank: idx + 1,
          numero: rec.num,
          score: scorePct,
          nivel,
          signo: sigObj.signo,
          signoProbPct: sigObj.probPct,
          prob2CPct,
          lift2CRel,
          posRelPct,
          motorDom,
          t1Hit: rec.t1Hit,
          t2Hit: rec.t2Hit,
          fundamentacion: `Terminal *${p34Str} con prob. calibrada ${prob2CPct}% (${lift2CRel}% vs azar) · Fuerza posicional online ${posRelPct}% · Motor líder: ${structNames[bestK2]} (${Math.round(w2C[bestK2]*100)}% peso).`
        };
      });

      const llAzarPos = Math.log(10) * 4;
      const llAzar2C = Math.log(100);
      const llAzarSig = Math.log(12);
      const nRec = Math.max(1, recStats.n);

      const calibracion = {
        deltaLLPosAll: Math.round(((llAzarPos - llPosAll / Math.max(1, nLLAll)) * 1000) * 100) / 100,
        deltaLL2CAll: Math.round(((llAzar2C - ll2CAll / Math.max(1, nLLAll)) * 1000) * 100) / 100,
        deltaLLPosRec: Math.round(((llAzarPos - llPosRec / Math.max(1, nLLRec)) * 1000) * 100) / 100,
        deltaLL2CRec: Math.round(((llAzar2C - ll2CRec / Math.max(1, nLLRec)) * 1000) * 100) / 100,
        deltaLLSigAll: Math.round(((llAzarSig - llSigAll / Math.max(1, nSigLLAll)) * 1000) * 100) / 100
      };

      const aciertos = {
        ventana: recStats.n,
        h4: recStats.h4,
        pct4: Math.round((recStats.h4 / nRec) * 10000) / 100,
        h3: recStats.h3,
        pct3: Math.round((recStats.h3 / nRec) * 10000) / 100,
        h2: recStats.h2,
        pct2: Math.round((recStats.h2 / nRec) * 10000) / 100,
        casi4C: recStats.near1Miss4C,
        pctCasi4C: Math.round((recStats.near1Miss4C / nRec) * 1000) / 10,
        mejorDigProm: Math.round((recStats.bestDigSum / nRec) * 100) / 100,
        sigTop1Pct: Math.round((recStats.sigTop1 / nRec) * 1000) / 10,
        sigTop4Pct: Math.round((recStats.sigTop4 / nRec) * 1000) / 10,
        posHitPct: recStats.posHits.map(c => Math.round((c / nRec) * 1000) / 10)
      };

      const top3PosTxt = pesosPos.slice(0, 3).map(x => `${x.nombre} (${x.pesoPct}%)`).join(', ');
      const top2StructTxt = pesos2C.slice(0, 2).map(x => `${x.nombre} (${x.pesoPct}%)`).join(' + ');
      const minPosIdx = aciertos.posHitPct.reduce((bi, v, i, arr) => v < arr[bi] ? i : bi, 0);

      return {
        items,
        modo: modoB10 ? 'base10' : 'numeros',
        totalEntrenados: N,
        terminales2CUnicas: new Set(items.map(x => x.numero.slice(2, 4))).size,
        terminales3CUnicas: new Set(items.map(x => x.numero.slice(1, 4))).size,
        signosTop: topSignos,
        calibracion,
        aciertos,
        pesosPos,
        pesos2C,
        pesosSig,
        diagnostico: `Pesos dominantes hoy → Posicional: ${top3PosTxt} · Estructura 2C: ${top2StructTxt}. Posición con más margen de ajuste: D${minPosIdx + 1} (${aciertos.posHitPct[minPosIdx]}% cobertura en bloque).`
      };
    },

    /**
     * ==============================================================================
     * ANÁLISIS DE RESULTADOS & UMBRALES (NÚMEROS Y DISTANCIAS BASE 10)
     * ==============================================================================
     * Replica el cuadro de analisis_resultados.py directamente en el navegador y
     * extiende exactamente el mismo análisis a las Distancias Base 10 (db10):
     *  - Top 10 dígitos más frecuentes por posición (1º..10º)
     *  - Combinaciones 2D (últimos 2), 3D (últimos 3) y 4D (completas) que superan
     *    el umbral estadístico dinámico (ceil(N * factor)), con frecuencia y sorteos s/s
     *  - En modo Base 10, calcula el número equivalente proyectado desde el último sorteo
     */
    computeAnalisisResultados: function (sorteos, opts) {
      if (!Array.isArray(sorteos) || sorteos.length === 0) return null;
      opts = opts || {};

      const modo = (opts.modo === 'base10') ? 'base10' : 'numeros';
      const loteria = (opts.loteria || 'luna').toLowerCase();
      const cantidadDias = (typeof opts.cantidadDias === 'number' && !isNaN(opts.cantidadDias)) ? opts.cantidadDias : 3652;
      const ordenarPor = opts.ordenarPor || 'freq_dias';
      const umbralesCustom = opts.umbralesCustom || {};

      // Dataset base: en modo base10 excluimos el sorteo más antiguo sin predecesor
      const totalBD = sorteos.length;
      const maxIdxValido = (modo === 'base10' && totalBD > 1) ? totalBD - 1 : totalBD;

      // Fecha de inicio según cantidadDias (relativa al sorteo más reciente de la BD)
      const fechaUltimo = sorteos[0].f;
      const fechaMasAntigua = sorteos[maxIdxValido - 1] ? sorteos[maxIdxValido - 1].f : fechaUltimo;
      let fechaInicioAnalisis = fechaMasAntigua;

      if (cantidadDias > 0) {
        const dtMax = new Date(fechaUltimo + 'T12:00:00Z');
        dtMax.setUTCDate(dtMax.getUTCDate() - cantidadDias);
        const fCalc = dtMax.toISOString().slice(0, 10);
        fechaInicioAnalisis = fCalc > fechaMasAntigua ? fCalc : fechaMasAntigua;
      }

      // Helper para extraer el código de 4 dígitos según el modo
      const getCodigo = (s) => {
        if (modo === 'base10') {
          if (s.db10 && String(s.db10).length === 4) return String(s.db10);
          if (Array.isArray(s.c) && s.c.length === 4) return s.c.join('');
          return '0000';
        }
        return pad(s.n || 0, 4);
      };

      // Último índice de aparición (sorteos s/s = idx en orden descendente) sobre toda la BD
      const lastSeen2D = Object.create(null);
      const lastSeen3D = Object.create(null);
      const lastSeen4D = Object.create(null);
      const lastFecha2D = Object.create(null);
      const lastFecha3D = Object.create(null);
      const lastFecha4D = Object.create(null);

      // Conteos dentro de la ventana fecha >= fechaInicioAnalisis
      const posCounts = [
        new Array(10).fill(0),
        new Array(10).fill(0),
        new Array(10).fill(0),
        new Array(10).fill(0)
      ];
      const freq2D = Object.create(null);
      const freq3D = Object.create(null);
      const freq4D = Object.create(null);
      let totalVentana = 0;

      for (let i = 0; i < maxIdxValido; i++) {
        const s = sorteos[i];
        const cod = getCodigo(s);
        if (cod.length !== 4) continue;
        const c2 = cod.slice(2, 4);
        const c3 = cod.slice(1, 4);
        const c4 = cod;

        // Como sorteos está en orden descendente (más reciente = índice 0),
        // la primera vez que vemos un código nos da exactamente su atraso en sorteos (i)
        if (lastSeen2D[c2] === undefined) { lastSeen2D[c2] = i; lastFecha2D[c2] = s.f; }
        if (lastSeen3D[c3] === undefined) { lastSeen3D[c3] = i; lastFecha3D[c3] = s.f; }
        if (lastSeen4D[c4] === undefined) { lastSeen4D[c4] = i; lastFecha4D[c4] = s.f; }

        if (s.f >= fechaInicioAnalisis) {
          totalVentana++;
          const d0 = cod.charCodeAt(0) - 48;
          const d1 = cod.charCodeAt(1) - 48;
          const d2 = cod.charCodeAt(2) - 48;
          const d3 = cod.charCodeAt(3) - 48;
          if (d0 >= 0 && d0 <= 9) posCounts[0][d0]++;
          if (d1 >= 0 && d1 <= 9) posCounts[1][d1]++;
          if (d2 >= 0 && d2 <= 9) posCounts[2][d2]++;
          if (d3 >= 0 && d3 <= 9) posCounts[3][d3]++;

          freq2D[c2] = (freq2D[c2] || 0) + 1;
          freq3D[c3] = (freq3D[c3] || 0) + 1;
          freq4D[c4] = (freq4D[c4] || 0) + 1;
        }
      }

      // Top 10 dígitos más frecuentes por posición (1º..10º)
      const topsPosicion = posCounts.map((arr, pos) => {
        const items = arr.map((count, digit) => ({
          digit: String(digit),
          count: count,
          pct: totalVentana > 0 ? Math.round((count / totalVentana) * 1000) / 10 : 0
        }));
        items.sort((a, b) => b.count - a.count || a.digit.localeCompare(b.digit));
        return {
          pos: pos,
          label: modo === 'base10' ? `Salto Δ${pos + 1}` : `Dígito ${pos + 1}`,
          items: items
        };
      });

      // Factores estadísticos calibrados (basados en analisis_resultados.py, calibrados
      // para que Sol, Luna y Combinados arrojen combinaciones útiles en cualquier ventana)
      const factoresPorLot = {
        sol: { f2: 0.008, f3: 0.0008, f4: 0.00004 },
        luna: { f2: 0.008, f3: 0.0008, f4: 0.00004 },
        combinados: { f2: 0.01, f3: 0.0012, f4: 0.0001 }
      };
      const fLot = factoresPorLot[loteria] || factoresPorLot.luna;

      const calcUmbralAuto = (factor) => Math.max(Math.ceil(totalVentana * factor), 2);
      const umbralAuto = {
        u2: calcUmbralAuto(fLot.f2),
        u3: calcUmbralAuto(fLot.f3),
        u4: calcUmbralAuto(fLot.f4)
      };

      const parseUmbral = (val, fallback) => {
        if (val === null || val === undefined || val === '') return fallback;
        const n = parseInt(val, 10);
        return (!isNaN(n) && n >= 0) ? n : fallback;
      };

      const umbral2D = parseUmbral(umbralesCustom.u2, umbralAuto.u2);
      const umbral3D = parseUmbral(umbralesCustom.u3, umbralAuto.u3);
      const umbral4D = parseUmbral(umbralesCustom.u4, umbralAuto.u4);

      // Proyección de número equivalente hoy (solo aplica en modo base10)
      const ultStr = pad(sorteos[0].n || 0, 4);
      const ultDigs = [0, 1, 2, 3].map(k => parseInt(ultStr[k], 10));
      const proyectarDesdeBase10 = (cod, startPos) => {
        if (modo !== 'base10') return null;
        let out = '';
        for (let k = 0; k < cod.length; k++) {
          const delta = parseInt(cod[k], 10);
          out += String((ultDigs[startPos + k] + delta) % 10);
        }
        return out;
      };

      const buildLista = (freqMap, lastMap, fechaMap, umbral, startPos) => {
        const res = [];
        for (const codigo in freqMap) {
          const freq = freqMap[codigo];
          if (freq > umbral) {
            res.push({
              codigo: codigo,
              freq: freq,
              dias: lastMap[codigo] !== undefined ? lastMap[codigo] : totalBD,
              ultimaFecha: fechaMap[codigo] || '',
              equivHoy: proyectarDesdeBase10(codigo, startPos)
            });
          }
        }
        res.sort((a, b) => {
          if (ordenarPor === 'dias') return (b.dias - a.dias) || (b.freq - a.freq) || a.codigo.localeCompare(b.codigo);
          if (ordenarPor === 'freq') return (b.freq - a.freq) || a.codigo.localeCompare(b.codigo);
          return (b.freq - a.freq) || (b.dias - a.dias) || a.codigo.localeCompare(b.codigo);
        });
        return res;
      };

      const data2D = buildLista(freq2D, lastSeen2D, lastFecha2D, umbral2D, 2);
      const data3D = buildLista(freq3D, lastSeen3D, lastFecha3D, umbral3D, 1);
      const data4D = buildLista(freq4D, lastSeen4D, lastFecha4D, umbral4D, 0);

      return {
        modo: modo,
        loteria: loteria,
        ultimoSorteo: sorteos[0],
        fechaInicioAnalisis: fechaInicioAnalisis,
        fechaUltimo: fechaUltimo,
        cantidadDias: cantidadDias,
        totalBD: totalBD,
        totalVentana: totalVentana,
        ordenarPor: ordenarPor,
        umbralAuto: umbralAuto,
        umbral2D: umbral2D,
        umbral3D: umbral3D,
        umbral4D: umbral4D,
        topsPosicion: topsPosicion,
        data2D: data2D,
        data3D: data3D,
        data4D: data4D
      };
    },

    /**
     * Suma modular dígito a dígito (Base 10): (numeroBase + db10Pred) mod 10.
     * Convierte una distancia Base 10 predicha en el número jugable de 4 cifras.
     */
    sumarDB10ANumero: function (numeroBase, db10Pred) {
      const b = pad(String(numeroBase || '0000').replace(/[^0-9]/g, ''), 4);
      const d = pad(String(db10Pred || '0000').replace(/[^0-9]/g, ''), 4);
      let out = '';
      for (let k = 0; k < 4; k++) {
        out += String((parseInt(b[k], 10) + parseInt(d[k], 10)) % 10);
      }
      return out;
    },

    /**
     * Suma modular para subcadenas de 2 o 3 cifras a partir de una posición (startPos: 0, 1 o 2).
     */
    sumarSliceDB10: function (numeroBase, dbSlice, startPos) {
      const b = pad(String(numeroBase || '0000').replace(/[^0-9]/g, ''), 4);
      const s = String(dbSlice || '').replace(/[^0-9]/g, '');
      const pos0 = typeof startPos === 'number' ? startPos : (4 - s.length);
      let out = '';
      for (let k = 0; k < s.length; k++) {
        const idx = pos0 + k;
        if (idx >= 0 && idx < 4) {
          out += String((parseInt(b[idx], 10) + parseInt(s[k], 10)) % 10);
        }
      }
      return out;
    },

    /**
     * Operación inversa: calcula la distancia Base 10 exacta entre numeroBase y numeroObjetivo.
     */
    restarNumeroADB10: function (numeroBase, numeroObjetivo) {
      const b = pad(String(numeroBase || '0000').replace(/[^0-9]/g, ''), 4);
      const t = pad(String(numeroObjetivo || '0000').replace(/[^0-9]/g, ''), 4);
      let out = '';
      for (let k = 0; k < 4; k++) {
        out += String((parseInt(t[k], 10) - parseInt(b[k], 10) + 10) % 10);
      }
      return out;
    },

    /**
     * Construye una serie histórica de Distancias Base 10 (db10) totalmente compatible
     * con todos los motores de predicción (Secuencial, Polinómico, Adaptativo, Pronósticos IA y Quant).
     * Mantiene alineación 1-a-1 de índices [0 .. N-2] con `sorteos` (descarta únicamente
     * el registro más antiguo sin antecesor real para no sesgar con '0000').
     */
    construirSerieBase10: function (sorteos) {
      if (!Array.isArray(sorteos) || sorteos.length === 0) return [];
      const limite = sorteos.length > 2 ? sorteos.length - 1 : sorteos.length;
      const base = new Array(limite);

      for (let i = 0; i < limite; i++) {
        const s = sorteos[i];
        let db10Str = (s.db10 && /^\d{4}$/.test(String(s.db10))) ? String(s.db10) : '';
        if (!db10Str && Array.isArray(s.c) && s.c.length === 4) {
          db10Str = s.c.join('');
        }
        if (!db10Str && i + 1 < sorteos.length) {
          db10Str = this.restarNumeroADB10(sorteos[i + 1].n, s.n);
        }
        if (!/^\d{4}$/.test(db10Str)) db10Str = '0000';
        const dArr = [
          parseInt(db10Str[0], 10),
          parseInt(db10Str[1], 10),
          parseInt(db10Str[2], 10),
          parseInt(db10Str[3], 10)
        ];
        base[i] = {
          f: s.f,
          n: db10Str,
          s: s.s,
          l: s.l,
          d: dArr,
          origN: pad(s.n || '0000', 4),
          origD: Array.isArray(s.d) && s.d.length === 4 ? s.d : pad(s.n || '0000', 4).split('').map(Number),
          c: [0, 0, 0, 0],
          dist: [0, 0, 0, 0],
          db10: '0000'
        };
      }

      // Calcular saltos de segundo orden sobre la serie Base 10 (para motores que leen c / dist / db10)
      for (let i = 0; i < limite; i++) {
        const ant = (i + 1 < limite) ? base[i + 1] : null;
        if (ant) {
          const d = base[i].d;
          const antD = ant.d;
          const calcs = [0, 0, 0, 0];
          const dists = [0, 0, 0, 0];
          for (let k = 0; k < 4; k++) {
            calcs[k] = (d[k] - antD[k] + 10) % 10;
            const diff = Math.abs(d[k] - antD[k]);
            dists[k] = Math.min(diff, 10 - diff);
          }
          base[i].c = calcs;
          base[i].dist = dists;
          base[i].db10 = calcs.join('');
        }
      }

      return base;
    },

    /**
     * ==============================================================================
     * FUSIÓN SECUENCIAL NORMAL × DISTANCIAS BASE 10 (8 RESULTADOS)
     * ==============================================================================
     * Combina el Motor Secuencial + Convergencia Entrópica sobre números reales
     * con el mismo motor operando sobre Distancias Base 10 (proyectadas al espacio
     * de números reales mediante (valorActual + db10) mod 10).
     * Sin fuga de datos: respeta estrictamente targetIdx para backtesting real.
     */
    computeFusionSecuencialNormalYBase10: function (sorteosReal, targetIdx) {
      if (!Array.isArray(sorteosReal) || sorteosReal.length < 15) return null;
      const tIdx = (typeof targetIdx === 'number' && targetIdx >= 0)
        ? Math.min(targetIdx, sorteosReal.length - 6)
        : 0;

      const serieB10 = this.construirSerieBase10(sorteosReal);
      if (serieB10.length < 12 || tIdx >= serieB10.length - 4) return null;

      const baseSorteo = sorteosReal[tIdx];
      const baseNum = pad(baseSorteo.n || '0000', 4);
      const baseDigs = [0, 1, 2, 3].map(k => parseInt(baseNum[k], 10));

      // 1. Ejecutar ambos motores sin fuga en targetIdx
      const sorteosSinFuga = tIdx > 0 ? sorteosReal.slice(tIdx) : sorteosReal;
      const serieB10SinFuga = tIdx > 0 ? serieB10.slice(tIdx) : serieB10;

      const secNorm = this.computePredictorSecuencial(sorteosReal, tIdx, 7);
      const secB10 = this.computePredictorSecuencial(serieB10, tIdx, 7);
      const top8Norm = this.computeConvergenciaEntropica(sorteosReal, tIdx) || [];
      const top8B10Raw = this.computeConvergenciaEntropica(serieB10, tIdx) || [];

      const matsNorm = this.computeMatrices(sorteosSinFuga) || {};
      const mat100Norm = (matsNorm[100] || matsNorm[sorteosSinFuga.length] || Object.values(matsNorm)[0] || {}).matriz || [];

      const matsB10 = this.computeMatrices(serieB10SinFuga) || {};
      const mat100B10 = (matsB10[100] || matsB10[serieB10SinFuga.length] || Object.values(matsB10)[0] || {}).matriz || [];

      const distNorm = this.computeDistancias(sorteosSinFuga);
      const topDistsNorm = (distNorm && distNorm.mayorProb ? distNorm.mayorProb : [])
        .slice().sort((a, b) => b.promedio - a.promedio).map(x => x.distancia).slice(0, 2);

      // 2. Distribuciones posicionales en espacio real (pNorm) y desde Base 10 proyectado (pB10Real)
      const pNorm = [];
      const pB10Real = [];
      const pFusion = [];
      const topDigsPorPos = [];

      for (let p = 0; p < 4; p++) {
        const colPct = 'pct' + (p + 1);
        const posSecN = secNorm && secNorm.posiciones ? secNorm.posiciones[p] : null;
        const posSecB = secB10 && secB10.posiciones ? secB10.posiciones[p] : null;

        const rawN = new Array(10).fill(0);
        const rawBReal = new Array(10).fill(0);
        let sumN = 0;
        let sumB = 0;

        for (let d = 0; d < 10; d++) {
          const itemN = posSecN ? (posSecN.ranking.find(x => x.digit === d) || { pct: 10 }) : { pct: 10 };
          const mN = (mat100Norm[d] && mat100Norm[d][colPct]) ? mat100Norm[d][colPct] : 10;
          const distR = Math.min((d - baseDigs[p] + 10) % 10, (baseDigs[p] - d + 10) % 10);
          const dBonus = topDistsNorm.includes(distR) ? 12 : 0;
          rawN[d] = Math.max(1, itemN.pct * 0.60 + mN * 0.28 + dBonus);
          sumN += rawN[d];

          // Para el dígito real `d`, el salto Base 10 necesario desde `baseDigs[p]` es `delta`
          const delta = (d - baseDigs[p] + 10) % 10;
          const itemB = posSecB ? (posSecB.ranking.find(x => x.digit === delta) || { pct: 10 }) : { pct: 10 };
          const mB = (mat100B10[delta] && mat100B10[delta][colPct]) ? mat100B10[delta][colPct] : 10;
          rawBReal[d] = Math.max(1, itemB.pct * 0.65 + mB * 0.35);
          sumB += rawBReal[d];
        }

        const probN = rawN.map(v => v / (sumN || 1));
        const probB = rawBReal.map(v => v / (sumB || 1));
        pNorm.push(probN);
        pB10Real.push(probB);

        // Producto de expertos (52% Secuencial Normal × 48% Secuencial Base 10)
        const pf = new Array(10).fill(0);
        let sumF = 0;
        for (let d = 0; d < 10; d++) {
          pf[d] = Math.pow(probN[d], 0.52) * Math.pow(probB[d], 0.48);
          sumF += pf[d];
        }
        for (let d = 0; d < 10; d++) pf[d] = pf[d] / (sumF || 1);
        pFusion.push(pf);

        const top4 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort((a, b) => pf[b] - pf[a]).slice(0, 4);
        topDigsPorPos.push(top4);
      }

      // 3. Matrices de co-ocurrencia (espacio normal y espacio Base 10, estrictamente > tIdx)
      const c14N = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const c12N = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const c23N = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const c34N = Array.from({ length: 10 }, () => new Array(10).fill(0));
      let countN = 0;
      for (let i = tIdx + 1; i < sorteosReal.length; i++) {
        const nStr = pad(sorteosReal[i].n || '0000', 4);
        const d0 = +nStr[0], d1 = +nStr[1], d2 = +nStr[2], d3 = +nStr[3];
        c14N[d0][d3]++; c12N[d0][d1]++; c23N[d1][d2]++; c34N[d2][d3]++;
        countN++;
      }
      const expN = Math.max(1, countN / 100);

      const c14B = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const c12B = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const c23B = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const c34B = Array.from({ length: 10 }, () => new Array(10).fill(0));
      let countB = 0;
      for (let i = tIdx + 1; i < serieB10.length; i++) {
        const bStr = pad(serieB10[i].n || '0000', 4);
        const b0 = +bStr[0], b1 = +bStr[1], b2 = +bStr[2], b3 = +bStr[3];
        c14B[b0][b3]++; c12B[b0][b1]++; c23B[b1][b2]++; c34B[b2][b3]++;
        countB++;
      }
      const expB = Math.max(1, countB / 100);

      // Mapas de consenso Top 8 Normal y Top 8 Base 10 (proyectados a número real)
      const mapNorm = new Map();
      top8Norm.forEach(item => mapNorm.set(item.numero, item));

      const mapB10 = new Map();
      top8B10Raw.forEach(item => {
        const resNum = this.sumarDB10ANumero(baseNum, item.numero);
        if (!mapB10.has(resNum)) {
          mapB10.set(resNum, { ...item, db10: item.numero, resNum });
        }
      });

      // Signos más maduros (JEV)
      const topSignos = (typeof this.computePronosticosJEVSignos === 'function')
        ? this.computePronosticosJEVSignos(sorteosSinFuga).slice(0, 4)
        : [];
      const signosLista = topSignos.length ? topSignos.map(x => x.signo) : ['Aries', 'Leo', 'Escorpion', 'Libra'];

      // 4. Evaluar pool: Top 4^4 fusionados (256) + Top 8 Normal + Top 8 Base 10 proyectados
      const poolMap = new Map();
      const evaluarCand = (numStr) => {
        if (!/^\d{4}$/.test(numStr) || poolMap.has(numStr)) return;
        const d0 = +numStr[0], d1 = +numStr[1], d2 = +numStr[2], d3 = +numStr[3];
        const db10Str = this.restarNumeroADB10(baseNum, numStr);
        const b0 = +db10Str[0], b1 = +db10Str[1], b2 = +db10Str[2], b3 = +db10Str[3];

        const p4F = pFusion[0][d0] * pFusion[1][d1] * pFusion[2][d2] * pFusion[3][d3];
        const p4N = pNorm[0][d0] * pNorm[1][d1] * pNorm[2][d2] * pNorm[3][d3];
        const p4B = pB10Real[0][d0] * pB10Real[1][d1] * pB10Real[2][d2] * pB10Real[3][d3];

        const r14N = c14N[d0][d3] / expN;
        const r12N = c12N[d0][d1] / expN;
        const r23N = c23N[d1][d2] / expN;
        const r34N = c34N[d2][d3] / expN;
        const cohNorm = (r14N * 1.5 + r12N * 1.2 + r34N * 1.3 + r23N * 0.8) / 4.8;

        const r14B = c14B[b0][b3] / expB;
        const r12B = c12B[b0][b1] / expB;
        const r23B = c23B[b1][b2] / expB;
        const r34B = c34B[b2][b3] / expB;
        const cohB10 = (r14B * 1.5 + r12B * 1.2 + r34B * 1.3 + r23B * 0.8) / 4.8;

        const enNorm = mapNorm.has(numStr);
        const enB10 = mapB10.has(numStr);
        const consensoBonus = (enNorm && enB10) ? 1.24 : (enNorm ? 1.10 : (enB10 ? 1.10 : 1.0));

        const liftF = p4F / 0.0001;
        const liftAvg = (0.52 * (p4N / 0.0001) + 0.48 * (p4B / 0.0001));
        const cohComb = (cohNorm * 0.55 + cohB10 * 0.45);
        const rawScore = (0.60 * liftF + 0.40 * liftAvg) * Math.pow(Math.max(0.5, cohComb), 0.70) * consensoBonus;

        const origenTag = (enNorm && enB10)
          ? '👑 Doble Consenso (Normal + Base 10)'
          : (enNorm
            ? '🌟 Base Top 8 Normal + Refuerzo DB10'
            : (enB10 ? '📐 Base Top 8 DB10 + Refuerzo Normal' : '⚡ Fusión N-Grama Normal × Base 10'));

        poolMap.set(numStr, {
          numero: numStr,
          db10: db10Str,
          baseNum: baseNum,
          t2: numStr.slice(2, 4),
          t3: numStr.slice(1, 4),
          cohesionNorm: Number(cohNorm.toFixed(2)),
          cohesionB10: Number(cohB10.toFixed(2)),
          cohesionComb: Number(cohComb.toFixed(2)),
          r14Norm: Math.round(r14N * 100),
          diff14Norm: Math.round((r14N - 1) * 100),
          r14B10: Math.round(r14B * 100),
          r34Norm: Math.round(r34N * 100),
          enNorm: enNorm,
          enB10: enB10,
          normRank: enNorm ? mapNorm.get(numStr).rank : null,
          b10Rank: enB10 ? mapB10.get(numStr).rank : null,
          origenTag: origenTag,
          rawScore: rawScore
        });
      };

      for (let a of topDigsPorPos[0])
        for (let b of topDigsPorPos[1])
          for (let c of topDigsPorPos[2])
            for (let d of topDigsPorPos[3]) {
              evaluarCand(`${a}${b}${c}${d}`);
            }
      top8Norm.forEach(x => evaluarCand(x.numero));
      mapB10.forEach((_, resNum) => evaluarCand(resNum));

      const candidatos = Array.from(poolMap.values()).sort((a, b) => b.rawScore - a.rawScore);
      const maxRaw = candidatos.length ? candidatos[0].rawScore : 1;

      // 5. Seleccionar 8 resultados evitando sobre-concentración de terminales 2C (máx 2 repeticiones por terminal)
      const elegidos = [];
      const usadosN = new Set();
      const count2C = {};
      for (let k = 0; k < 8; k++) {
        let best = null;
        let bestVal = -1;
        for (let i = 0; i < candidatos.length; i++) {
          const cand = candidatos[i];
          if (usadosN.has(cand.numero)) continue;
          const rep2 = count2C[cand.t2] || 0;
          const divMult = rep2 === 0 ? 1.12 : (rep2 === 1 ? 0.96 : 0.78);
          const val = cand.rawScore * divMult;
          if (val > bestVal) {
            bestVal = val;
            best = cand;
          }
        }
        if (!best) break;
        elegidos.push(best);
        usadosN.add(best.numero);
        count2C[best.t2] = (count2C[best.t2] || 0) + 1;
      }

      const items = elegidos.map((c, idx) => {
        const scorePct = Math.min(99.4, Math.max(58, Math.round((64 + (c.rawScore / (maxRaw || 1)) * 33.8) * 10) / 10));
        return {
          rank: idx + 1,
          numero: c.numero,
          db10: c.db10,
          baseNum: baseNum,
          signo: signosLista[idx % signosLista.length],
          score: scorePct,
          cohesionNorm: c.cohesionNorm,
          cohesionB10: c.cohesionB10,
          cohesionComb: c.cohesionComb,
          r14Norm: c.r14Norm,
          diff14Norm: c.diff14Norm,
          r14B10: c.r14B10,
          r34Norm: c.r34Norm,
          enNorm: c.enNorm,
          enB10: c.enB10,
          normRank: c.normRank,
          b10Rank: c.b10Rank,
          origenTag: c.origenTag
        };
      });

      const dobleConsensoCount = items.filter(x => x.enNorm && x.enB10).length;
      return {
        baseNum: baseNum,
        baseFecha: baseSorteo.f,
        baseSigno: baseSorteo.s || '',
        dobleConsensoCount: dobleConsensoCount,
        terminales2CUnicas: Object.keys(count2C).length,
        items: items
      };
    }
  };
})();

