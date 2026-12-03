/**
 * ==============================================================================
 * ASTRO SHARE CARD - GENERADOR DE FOTOS PNG HD DE BLOQUES DE PREDICCIÓN
 * ==============================================================================
 * Renderiza tarjetas infográficas en resolución 2× (Retina PNG) usando Canvas 2D
 * nativo (sin dependencias externas ni problemas de CORS o recortes CSS).
 * Compatible con Modo Oscuro y Modo Claro.
 */

window.AstroShareCard = (function () {
  'use strict';

  const ZODIAC_SYMBOL = {
    todos: '✦',
    aries: '♈',
    tauro: '♉',
    geminis: '♊',
    cancer: '♋',
    leo: '♌',
    virgo: '♍',
    libra: '♎',
    escorpion: '♏',
    escorpio: '♏',
    sagitario: '♐',
    capricornio: '♑',
    acuario: '♒',
    piscis: '♓'
  };

  function normSignKey(s) {
    return String(s || '')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function formatSignoLabel(signo) {
    if (!signo) return '';
    const key = normSignKey(signo);
    const sym = ZODIAC_SYMBOL[key] || '✦';
    return `${sym} ${String(signo).trim()}`;
  }

  function getPalette() {
    const isLight = typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) {
      return {
        isLight: true,
        bgTop: '#f8fafc',
        bgBottom: '#e2e8f0',
        cardBg: '#ffffff',
        cardBgSoft: '#f1f5f9',
        border: 'rgba(15, 23, 42, 0.12)',
        borderStrong: 'rgba(99, 102, 241, 0.35)',
        text: '#0f172a',
        textMuted: '#475569',
        textDim: '#64748b',
        pillBg: 'rgba(99, 102, 241, 0.1)',
        pillText: '#4338ca',
        ballBg: '#0f172a',
        ballText: '#f8fafc',
        accentCyan: '#0284c7',
        accentAmber: '#d97706',
        accentEmerald: '#059669',
        accentPurple: '#7c3aed',
        accentPink: '#db2777'
      };
    }
    return {
      isLight: false,
      bgTop: '#0b1020',
      bgBottom: '#111a33',
      cardBg: 'rgba(21, 30, 52, 0.96)',
      cardBgSoft: 'rgba(15, 23, 42, 0.78)',
      border: 'rgba(148, 163, 184, 0.18)',
      borderStrong: 'rgba(99, 102, 241, 0.45)',
      text: '#f8fafc',
      textMuted: '#94a3b8',
      textDim: '#64748b',
      pillBg: 'rgba(99, 102, 241, 0.18)',
      pillText: '#a5b4fc',
      ballBg: '#090e1c',
      ballText: '#f8fafc',
      accentCyan: '#38bdf8',
      accentAmber: '#f59e0b',
      accentEmerald: '#10b981',
      accentPurple: '#a855f7',
      accentPink: '#ec4899'
    };
  }

  function withHexAlpha(color, alphaHex, fallback) {
    const c = String(color || '').trim();
    if (/^#[0-9a-fA-F]{6}$/.test(c)) return `${c}${alphaHex}`;
    return fallback || 'rgba(56, 189, 248, 0.25)';
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawPill(ctx, text, x, y, bg, color, borderColor, fontSize = 14) {
    ctx.save();
    ctx.font = `700 ${fontSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    const tw = ctx.measureText(text).width;
    const padX = 12;
    const h = fontSize + 12;
    const w = tw + padX * 2;
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    if (borderColor) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + padX, y + h / 2 + 0.5);
    ctx.restore();
    return w;
  }

  function drawClippedText(ctx, text, x, y, maxW) {
    if (!text) return;
    let s = String(text);
    if (ctx.measureText(s).width <= maxW) {
      ctx.fillText(s, x, y);
      return;
    }
    while (s.length > 3 && ctx.measureText(s + '…').width > maxW) {
      s = s.slice(0, -1);
    }
    ctx.fillText(s + '…', x, y);
  }

  function sanitizeFilename(name) {
    return String(name || 'prediccion_astro')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase();
  }

  /**
   * Renderiza una foto PNG HD de un bloque de predicción completo.
   * @param {Object} payload
   *   - titulo: string
   *   - subtitulo: string
   *   - loteriaLabel: string (ej. 'Astro Luna')
   *   - badgeDerecho: string
   *   - baseInfo: string (ej. 'Sorteo Base: #7745 Piscis (2026-11-21) · Modo En Vivo')
   *   - kpis: Array<{ label, value, sub?, color? }> (opcional)
   *   - items: Array<{ rankLabel, numero, signo?, score?, meta?, sub?, color?, highlight? }>
   *   - extraSection?: { titulo, subtitulo?, items: Array<{ numero, signo?, valor?, tag? }> }
   *   - columns?: number (2 o 4; auto si se omite)
   *   - filename: string
   */
  function renderToCanvas(payload) {
    const pal = getPalette();
    const scale = 2; // 2x Retina HD
    const W = 1080;
    const pad = 42;
    const innerW = W - pad * 2;

    const kpis = Array.isArray(payload.kpis) ? payload.kpis : [];
    const items = Array.isArray(payload.items) ? payload.items : [];
    const extra = payload.extraSection && Array.isArray(payload.extraSection.items) && payload.extraSection.items.length
      ? payload.extraSection
      : null;

    // Decidir columnas: 2 para bloques detallados (4..8), 3 para 5..6 compactos o 2 para cronogramas largos
    const cols = payload.columns || (items.length <= 4 ? 2 : (items.length === 5 ? 2 : 2));
    const cardGap = 18;
    const cardW = (innerW - cardGap * (cols - 1)) / cols;
    const cardH = payload.cardHeight || (items.length > 10 ? 104 : 138);
    const rows = Math.max(1, Math.ceil(items.length / cols));

    // Calcular altura exacta del lienzo
    const headerH = 148;
    const kpiH = kpis.length ? 104 : 0;
    const gridH = rows * cardH + Math.max(0, rows - 1) * cardGap;
    const extraH = extra ? 148 : 0;
    const footerH = 62;
    const H = pad + headerH + (kpiH ? kpiH + 22 : 0) + gridH + (extraH ? extraH + 24 : 0) + footerH + 22;

    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);

    // 1. Fondo degradado
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(1, pal.bgBottom);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Brillo radial sutil en la esquina superior izquierda
    if (!pal.isLight) {
      const glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 460);
      glow.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
      glow.addColorStop(0.5, 'rgba(245, 158, 11, 0.06)');
      glow.addColorStop(1, 'rgba(11, 16, 32, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }

    // Marco exterior sutil
    roundRect(ctx, 16, 16, W - 32, H - 32, 22);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Barra superior de acento
    const barGrad = ctx.createLinearGradient(pad, 0, W - pad, 0);
    barGrad.addColorStop(0, '#6366f1');
    barGrad.addColorStop(0.5, '#38bdf8');
    barGrad.addColorStop(1, '#f59e0b');
    roundRect(ctx, pad, 24, innerW, 5, 3);
    ctx.fillStyle = barGrad;
    ctx.fill();

    // 2. Encabezado
    let cursorY = pad + 8;

    // Línea de marca + badges
    ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.accentCyan;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('✦ ASTRO ANALYTICS PRO', pad, cursorY + 5);

    const lotLabel = payload.loteriaLabel || 'Astro Luna';
    const lotBg = lotLabel.toLowerCase().includes('sol')
      ? 'rgba(245, 158, 11, 0.2)'
      : lotLabel.toLowerCase().includes('comb')
        ? 'rgba(168, 85, 247, 0.22)'
        : 'rgba(56, 189, 248, 0.2)';
    const lotColor = lotLabel.toLowerCase().includes('sol')
      ? pal.accentAmber
      : lotLabel.toLowerCase().includes('comb')
        ? pal.accentPurple
        : pal.accentCyan;
    const lotIcon = lotLabel.toLowerCase().includes('sol') ? '☀ ' : lotLabel.toLowerCase().includes('comb') ? '⚡ ' : '☾ ';
    const wLot = drawPill(ctx, `${lotIcon}${lotLabel.toUpperCase()}`, pad + 215, cursorY, lotBg, lotColor, withHexAlpha(lotColor, '55'), 13);

    if (payload.badgeDerecho) {
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      const bw = ctx.measureText(payload.badgeDerecho).width + 24;
      drawPill(ctx, payload.badgeDerecho, W - pad - bw, cursorY, pal.pillBg, pal.pillText, pal.borderStrong, 13);
    }

    // Título principal
    cursorY += 40;
    ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    drawClippedText(ctx, payload.titulo || 'Bloque de Predicción', pad, cursorY, innerW);

    // Subtítulo + Sorteo base
    cursorY += 42;
    ctx.font = '500 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.textMuted;
    drawClippedText(ctx, payload.subtitulo || '', pad, cursorY, innerW);

    cursorY += 24;
    ctx.font = '600 13.5px Consolas, "Courier New", monospace';
    ctx.fillStyle = pal.accentAmber;
    drawClippedText(ctx, payload.baseInfo || '', pad, cursorY, innerW);

    // Divisor
    cursorY = pad + headerH - 8;
    ctx.beginPath();
    ctx.moveTo(pad, cursorY);
    ctx.lineTo(W - pad, cursorY);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    cursorY += 18;

    // 3. Tira de KPIs opcional (ideal para Predictor Secuencial Consolidado)
    if (kpis.length) {
      const kGap = 14;
      const kW = (innerW - kGap * (kpis.length - 1)) / kpis.length;
      kpis.forEach((k, idx) => {
        const kx = pad + idx * (kW + kGap);
        roundRect(ctx, kx, cursorY, kW, kpiH - 8, 12);
        ctx.fillStyle = pal.cardBgSoft;
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = pal.textMuted;
        drawClippedText(ctx, String(k.label || '').toUpperCase(), kx + 14, cursorY + 12, kW - 28);

        ctx.font = '800 28px Consolas, "Courier New", monospace';
        ctx.fillStyle = k.color || pal.accentCyan;
        drawClippedText(ctx, String(k.value || '--'), kx + 14, cursorY + 34, kW - 28);

        if (k.sub) {
          ctx.font = '500 11.5px "Segoe UI", system-ui, sans-serif';
          ctx.fillStyle = pal.textDim;
          drawClippedText(ctx, k.sub, kx + 14, cursorY + 70, kW - 28);
        }
      });
      cursorY += kpiH + 14;
    }

    // 4. Cuadrícula de Tarjetas de Predicción
    items.forEach((it, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = pad + c * (cardW + cardGap);
      const y = cursorY + r * (cardH + cardGap);
      const accent = it.color || (idx === 0 ? pal.accentAmber : pal.accentCyan);

      // Fondo tarjeta
      roundRect(ctx, x, y, cardW, cardH, 14);
      ctx.fillStyle = pal.cardBg;
      ctx.fill();
      ctx.strokeStyle = it.highlight ? accent : pal.border;
      ctx.lineWidth = it.highlight ? 1.8 : 1;
      ctx.stroke();

      // Acento izquierdo
      roundRect(ctx, x, y + 12, 4.5, cardH - 24, 3);
      ctx.fillStyle = accent;
      ctx.fill();

      // Fila superior: Rank + Signo
      const innerX = x + 18;
      const innerCardW = cardW - 32;
      if (it.rankLabel) {
        drawPill(ctx, it.rankLabel, innerX, y + 12, withHexAlpha(accent, '24'), accent, withHexAlpha(accent, '55'), 12);
      }
      if (it.signo) {
        const sLbl = formatSignoLabel(it.signo);
        ctx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
        const sw = ctx.measureText(sLbl).width + 24;
        drawPill(ctx, sLbl, x + cardW - 14 - sw, y + 12, pal.cardBgSoft, pal.text, pal.border, 12.5);
      }

      // Número en 4 balotas o display grande
      const numStr = String(it.numero || '0000').padStart(4, '0');
      const compact = cardH < 120;
      const ballY = y + (compact ? 44 : 50);
      const ballSize = compact ? 36 : 44;
      const ballGap = 8;

      for (let d = 0; d < 4; d++) {
        const bx = innerX + d * (ballSize + ballGap);
        roundRect(ctx, bx, ballY, ballSize, ballSize, 10);
        ctx.fillStyle = pal.ballBg;
        ctx.fill();
        ctx.strokeStyle = withHexAlpha(accent, '88', accent);
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.font = `900 ${compact ? 22 : 26}px Consolas, "Courier New", monospace`;
        ctx.fillStyle = pal.ballText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(numStr[d], bx + ballSize / 2, ballY + ballSize / 2 + 1);
      }

      // Score / Métrica principal a la derecha de las balotas
      const rightStartX = innerX + 4 * (ballSize + ballGap) + 10;
      const rightW = Math.max(40, (x + cardW - 14) - rightStartX);
      if (it.score) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.font = `800 ${compact ? 17 : 20}px Consolas, "Courier New", monospace`;
        ctx.fillStyle = accent;
        drawClippedText(ctx, it.score, x + cardW - 16, ballY + 2, rightW);
      }
      if (it.meta) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = pal.textMuted;
        drawClippedText(ctx, it.meta, x + cardW - 16, ballY + (compact ? 23 : 27), rightW);
      }

      // Pie descriptivo de la tarjeta
      if (it.sub && !compact) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = pal.textMuted;
        drawClippedText(ctx, it.sub, innerX, y + cardH - 28, innerCardW);
      }
    });

    cursorY += gridH + 24;

    // 5. Sección Extra (ej. Bloque Comodín C2-C3 acompañando a Los 8 Números de Oro)
    if (extra) {
      roundRect(ctx, pad, cursorY, innerW, extraH, 14);
      ctx.fillStyle = pal.cardBgSoft;
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = pal.accentAmber;
      drawClippedText(ctx, extra.titulo || 'Bloque Comodín (Re-sorteo C2 y C3)', pad + 18, cursorY + 14, innerW - 36);

      if (extra.subtitulo) {
        ctx.font = '500 12.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = pal.textMuted;
        drawClippedText(ctx, extra.subtitulo, pad + 18, cursorY + 37, innerW - 36);
      }

      const exGap = 14;
      const exW = (innerW - 36 - exGap * (extra.items.length - 1)) / extra.items.length;
      extra.items.forEach((ex, idx) => {
        const exX = pad + 18 + idx * (exW + exGap);
        const exY = cursorY + 64;
        roundRect(ctx, exX, exY, exW, 68, 10);
        ctx.fillStyle = pal.cardBg;
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '900 24px Consolas, "Courier New", monospace';
        ctx.fillStyle = pal.accentAmber;
        ctx.fillText(String(ex.numero).padStart(4, '0'), exX + exW / 2, exY + 10);

        ctx.font = '700 12.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = pal.text;
        const lbl = `${formatSignoLabel(ex.signo || 'TODOS')}${ex.valor ? ' · $' + ex.valor : ''}`;
        drawClippedText(ctx, lbl, exX + exW / 2, exY + 42, exW - 14);
      });

      cursorY += extraH + 20;
    }

    // 6. Pie de página
    const now = new Date();
    const fechaGen = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.font = '600 12.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pal.textDim;
    ctx.fillText(`Generado por Astro Analytics Pro · ${fechaGen}`, pad, H - 28);

    ctx.textAlign = 'right';
    ctx.fillText('Análisis estadístico y probabilístico · Uso informativo', W - pad, H - 28);

    return canvas;
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { a.remove(); } catch (e) {}
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 3000);
  }

  function dataUrlToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }

  function downloadBlockPhoto(payload) {
    const canvas = renderToCanvas(payload);
    const baseName = sanitizeFilename(payload.filename || payload.titulo || 'prediccion_astro');
    const finalName = baseName.endsWith('.png') ? baseName : `${baseName}.png`;

    // Descarga síncrona dentro del gesto de clic del usuario (evita bloqueos de descarga en Chrome/Edge)
    try {
      const dataUrl = canvas.toDataURL('image/png');
      if (dataUrl && dataUrl.startsWith('data:image/png;base64,')) {
        const blob = dataUrlToBlob(dataUrl);
        triggerBlobDownload(blob, finalName);
        return Promise.resolve(finalName);
      }
    } catch (syncErr) {
      // Continuar al fallback asíncrono con toBlob si toDataURL falla
    }

    return new Promise((resolve, reject) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('No se pudo generar la imagen PNG'));
            return;
          }
          triggerBlobDownload(blob, finalName);
          resolve(finalName);
        }, 'image/png', 1.0);
      } else {
        reject(new Error('Tu navegador no soporta exportación de imágenes Canvas PNG'));
      }
    });
  }

  return {
    renderToCanvas,
    downloadBlockPhoto,
    formatSignoLabel
  };
})();
