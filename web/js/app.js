/**
 * ==============================================================================
 * ASTRO DASHBOARD PRO - APPLICATION CONTROLLER (SPA)
 * Maneja el estado global, navegación de pestañas, renderizado reactivo y APIs
 * ==============================================================================
 */

(function () {
  'use strict';

  // Estado global de la aplicación
  const state = {
    loteria: 'luna', // 'luna', 'sol', 'combinados'
    tab: 'kpis',
    timeWindow: 'all', // '10', '30', '100', '1000', 'all'
    combinadoDistEnConjunto: true, // En modo Combinado, calcular distancias sorteo a sorteo en conjunto
    combinadosConjuntoCache: null,
    data: null,
    // Caché de cálculos por lotería
    calculos: {},
    // Paginación y filtros de tablas
    cifras4: { page: 1, pageSize: 50, search: '', sortCol: 'diasAtraso', sortAsc: false, filterNever: false, hideNever: false },
    cifras3: { page: 1, pageSize: 50, search: '', sortCol: 'diasFin', sortAsc: false },
    cifras2: { page: 1, pageSize: 50, search: '', sortCol: 'diasFin', sortAsc: false },
    cifras1: { sortCol: 'num', sortAsc: true },
    matrices: { ventana: 100 },
    distancias: { cifras: 4, posicion: 'final' },
    resultados: {
      modo: 'numeros', // 'numeros' | 'base10'
      cantidadDias: 3652, // 10 años por defecto como analisis_resultados.py
      ordenarPor: 'freq_dias', // 'freq_dias' | 'dias' | 'freq'
      umbralesCustom: { u2: '', u3: '', u4: '' },
      combosSearch: '',
      comboSort: {
        d2: { col: null, asc: false },
        d3: { col: null, asc: false },
        d4: { col: null, asc: false }
      },
      histFechaDesde: '2025-01-01',
      histSearch: '',
      histPage: 1,
      histPageSize: 100,
      histSortCol: 'fecha',
      histSortAsc: false
    },
    vecinos: { subTab: 'num', query: '', queryB10: '' },
    ultimos: { limit: 10 },
    evaluador: {
      lista: '0859, 0539, 8370, 3614, 5842, 4874, 0610, 7147, 5173, 9105, 0517, 1051, 9032, 8344, 3502, 8071, 1793, 8428, 0470, 4104, 8621, 9159, 9684, 0542, 6868, 6435, 8450, 8318, 8737, 0802, 0208, 5637, 9580, 8624, 8122, 0869, 5341, 5340, 8047, 8078, 8362, 8363, 8155, 2645',
      search: '',
      page: 1,
      pageSize: 25,
      sortCol: 'score',
      sortAsc: false
    },
    pronosticos: {
      modo: 'numeros', // 'numeros' | 'base10'
      targetIdx: 0
    },
    secuencial: {
      modo: 'numeros', // 'numeros' | 'base10'
      targetIdx: 0,
      maxDepth: 7,
      expandedPos: {},
      randomCifras: {
        d1: null,
        d2: null,
        d3: null,
        d4: null
      },
      randomBaseOverride: null,
      randomMask: {
        d1: false,
        d2: true,
        d3: true,
        d4: false
      },
      diamanteComodin: {
        cifras: { d1: null, d2: null, d3: null, d4: null },
        baseOverride: null,
        mask: { d1: true, d2: true, d3: false, d4: false },
        showPreview: false
      },
      platinoComodin: {
        cifras: { d1: null, d2: null, d3: null, d4: null },
        baseOverride: null,
        mask: { d1: true, d2: true, d3: false, d4: false },
        showPreview: false
      },
      rutaFichero: 'lista_numeros-3.txt',
      showPreview: false
    },
    polinomico: {
      modo: 'numeros', // 'numeros' | 'base10'
      windowSize: 5,
      targetIdx: 0,
      chartMode: 'both' // 'both', 'saltos', 'acumulada'
    },
    adaptativo: {
      modo: 'numeros', // 'numeros' | 'base10'
      targetIdx: 0,
      horizonte: 7,
      pesosPos: 0
    },
    mixto: {
      targetIdx: 0,
      signoModo: '8x_top' // '8x_top' | '2x4_estrella'
    },
    quant: {
      modo: 'numeros', // 'numeros' | 'base10'
      targetIdx: 0,
      evalWindow: 300,
      portfolioMode: 'diversificada', // 'diversificada' | 'max_prob'
      data: null,
      cacheKey: null,
      baseSorteoReal: null,
      realNext: null,
      loading: false
    },
    jugadas: {
      items: [],
      loaded: false,
      loading: false,
      selectedIds: new Set(),
      filtroDesde: '',
      filtroHasta: '',
      rangoRapido: 'hoy',
      mutationSeq: 0,
      filtroLoteria: 'todas',
      filtroSigno: 'todos',
      filtroValor: 'todos',
      filtroOrigen: 'todos',
      filtroPatron: '',
      filtroEstado: 'todos',
      filtroSearch: '',
      sortCol: 'fecha_sorteo',
      sortDir: 'desc',
      exportCollapsed: false,
      showPreview: false,
      modalOrigen: 'Manual',
      editingId: null,
      copyPending: null,
      valorLotePending: null,
      fechaLotePending: null,
      customResult: null,
      lotePending: null
    },
    permanentes: {
      subTab: 'registro', // 'registro' | 'permanentes'
      items: [],
      loaded: false,
      selectedIds: new Set(),
      editingId: null,
      modalSignos: [{ signo: 'TODOS', valor: 1000 }],
      modalValorDefecto: 1000,
      envioPending: []
    }
  };

  // Referencias DOM
  const dom = {};

  // ============================================================================
  // ICONOS VECTORIALES DE LOS 12 SIGNOS ZODIACALES
  // ============================================================================
  const ZODIAC_ICONS = {
    aries: {
      unicode: '♈',
      el: 'fuego',
      svg: '<path d="M12 20V9M12 9C12 5.5 9.5 4 7.5 4C5.3 4 4 5.7 4 7.5C4 8.8 4.7 9.8 5.6 10.3M12 9C12 5.5 14.5 4 16.5 4C18.7 4 20 5.7 20 7.5C20 8.8 19.3 9.8 18.4 10.3"/>'
    },
    tauro: {
      unicode: '♉',
      el: 'tierra',
      svg: '<circle cx="12" cy="14.5" r="5.5"/><path d="M6 4.5C6.8 7.5 9.1 9 12 9C14.9 9 17.2 7.5 18 4.5"/>'
    },
    geminis: {
      unicode: '♊',
      el: 'aire',
      svg: '<path d="M5 4.5C8.5 6.2 15.5 6.2 19 4.5M5 19.5C8.5 17.8 15.5 17.8 19 19.5M9 5.7V18.3M15 5.7V18.3"/>'
    },
    cancer: {
      unicode: '♋',
      el: 'agua',
      svg: '<circle cx="7.5" cy="9" r="3"/><path d="M7.5 6C12 5 16.5 6.8 19.5 10.5"/><circle cx="16.5" cy="15" r="3"/><path d="M16.5 18C12 19 7.5 17.2 4.5 13.5"/>'
    },
    leo: {
      unicode: '♌',
      el: 'fuego',
      svg: '<circle cx="7.5" cy="14.5" r="3"/><path d="M9.8 12.6C8.8 9 10.5 5 14 5C17 5 18.5 7.3 17.5 10.5L15.8 15.5C15.2 17.5 16.5 19.2 18.3 19C19.5 18.8 20.3 18 20.5 17"/>'
    },
    virgo: {
      unicode: '♍',
      el: 'tierra',
      svg: '<path d="M4.5 6V16.5M4.5 9C5.5 6.8 8.5 6.8 9 9.5V16.5M9 9C10 6.8 13 6.8 13.5 9.5V16.5C13.5 18 14.7 19.2 16.5 19.5M13.5 11C15.5 8.5 18.5 9.5 18 12.5C17.5 15.5 14 17.8 11.5 19.5"/>'
    },
    libra: {
      unicode: '♎',
      el: 'aire',
      svg: '<path d="M4 18.5H20M4 14.5H8.5C8 13.7 7.8 12.8 7.8 11.8C7.8 9.4 9.7 7.5 12 7.5C14.3 7.5 16.2 9.4 16.2 11.8C16.2 12.8 16 13.7 15.5 14.5H20"/>'
    },
    escorpion: {
      unicode: '♏',
      el: 'agua',
      svg: '<path d="M4 6V16.5M4 9C5 6.8 8 6.8 8.5 9.5V16.5M8.5 9C9.5 6.8 12.5 6.8 13 9.5V15.5C13 17.8 14.8 19 16.8 18.2L20 15M17.2 14.6L20 15L19.6 17.8"/>'
    },
    sagitario: {
      unicode: '♐',
      el: 'fuego',
      svg: '<path d="M5 19L19 5M12 5H19V12M7.5 11.5L12.5 16.5"/>'
    },
    capricornio: {
      unicode: '♑',
      el: 'tierra',
      svg: '<path d="M4.5 6.5L8.5 16.5L12.5 7.5C13.5 5.5 16.5 6 16.5 9V14.5M16.5 14.5C16.5 12.6 19.8 12.6 19.8 15.2C19.8 17.6 17 19.2 14.5 18.5C12.8 18 12 16.5 13 15.2C14 14 16.5 14.5 16.5 14.5Z"/>'
    },
    acuario: {
      unicode: '♒',
      el: 'aire',
      svg: '<path d="M4 9.5L7 6.5L10 9.5L13 6.5L16 9.5L19.5 6.5M4 16L7 13L10 16L13 13L16 16L19.5 13"/>'
    },
    piscis: {
      unicode: '♓',
      el: 'agua',
      svg: '<path d="M6 4.5C9.5 8 9.5 16 6 19.5M18 4.5C14.5 8 14.5 16 18 19.5M5 12H19"/>'
    }
  };

  function normalizarClaveSigno(signo) {
    if (!signo) return '';
    const key = String(signo).trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return key === 'escorpio' ? 'escorpion' : key;
  }

  function getSignoUnicode(signo) {
    const meta = ZODIAC_ICONS[normalizarClaveSigno(signo)];
    return meta ? meta.unicode : '✦';
  }

  function renderSignoIcon(signo, size = 15) {
    const key = normalizarClaveSigno(signo);
    const meta = ZODIAC_ICONS[key];
    if (!meta) return '';
    return `<svg class="zodiac-svg zodiac-el-${meta.el}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${meta.svg}</svg>`;
  }

  function renderSignoWithIcon(signo, size = 15) {
    if (!signo) return '';
    const icon = renderSignoIcon(signo, size);
    return icon
      ? `<span class="zodiac-inline">${icon}<span>${signo}</span></span>`
      : String(signo);
  }

  // Inicialización cuando el DOM esté listo
  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    try {
      cacheDom();
      initTheme();
      initSidebarCollapse();
      syncTopHeaderHeight();
      initCollapsibleFloatingBars();
      setupFlatSummaryStripEvents();
      bindEvents();
    } catch (err) {
      console.error('Error durante inicialización de UI:', err);
    }
    if (window.AstroAuth && typeof window.AstroAuth.ensureAuthenticated === 'function') {
      await window.AstroAuth.ensureAuthenticated();
    }
    await cargarDatos();
    syncTopHeaderHeight();
  }

  function apiFetch(url, options = {}) {
    if (window.AstroAuth && typeof window.AstroAuth.apiFetch === 'function') {
      return window.AstroAuth.apiFetch(url, options);
    }
    return fetch(url, options);
  }

  function cacheDom() {
    dom.btnLuna = document.getElementById('btnLuna');
    dom.btnSol = document.getElementById('btnSol');
    dom.btnComb = document.getElementById('btnComb');
    dom.timeSelect = document.getElementById('timeSelect');
    dom.btnSync = document.getElementById('btnSync');
    dom.btnExportExcel = document.getElementById('btnExportExcel');
    dom.btnThemeToggle = document.getElementById('btnThemeToggle');
    dom.themeToggleIcon = document.getElementById('themeToggleIcon');
    dom.themeToggleText = document.getElementById('themeToggleText');
    dom.statusDot = document.getElementById('statusDot');
    dom.statusText = document.getElementById('statusText');
    dom.lastUpdateText = document.getElementById('lastUpdateText');
    dom.totalDrawsText = document.getElementById('totalDrawsText');
    dom.toastContainer = document.getElementById('toastContainer');
    dom.pageTitle = document.getElementById('pageTitle');
    dom.pageSub = document.getElementById('pageSub');
  }

  function bindEvents() {
    // Selector de lotería
    dom.btnLuna.addEventListener('click', () => setLoteria('luna'));
    dom.btnSol.addEventListener('click', () => setLoteria('sol'));
    dom.btnComb.addEventListener('click', () => setLoteria('combinados'));

    // Selector de ventana temporal
    dom.timeSelect.addEventListener('change', (e) => {
      state.timeWindow = e.target.value;
      recalcularYRenderizar();
    });

    // Pestañas de navegación
    document.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tab = e.currentTarget.getAttribute('data-tab');
        setTab(tab);
        closeMobileSidebar();
      });
    });

    // Menú móvil responsivo (drawer) y menú lateral contraíble en escritorio
    const btnMobileMenu = document.getElementById('btnMobileMenu');
    const btnToggleSidebar = document.getElementById('btnToggleSidebar');
    const btnDesktopSidebarToggle = document.getElementById('btnDesktopSidebarToggle');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    if (btnMobileMenu) btnMobileMenu.addEventListener('click', toggleMobileSidebar);
    if (btnToggleSidebar) btnToggleSidebar.addEventListener('click', toggleDesktopSidebar);
    if (btnDesktopSidebarToggle) btnDesktopSidebarToggle.addEventListener('click', toggleDesktopSidebar);
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeMobileSidebar);

    const btnMobileHeaderToggle = document.getElementById('btnMobileHeaderToggle');
    const topHeaderEl = document.querySelector('header.top-header');
    if (btnMobileHeaderToggle && topHeaderEl) {
      btnMobileHeaderToggle.addEventListener('click', () => {
        const open = topHeaderEl.classList.toggle('mobile-controls-open');
        btnMobileHeaderToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        syncTopHeaderHeight();
      });
    }

    // Atajo de teclado Ctrl+B para contraer/expandir menú lateral + atajos globales (+/-/L/S/C)
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'b' || e.key === 'B')) {
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        e.preventDefault();
        toggleDesktopSidebar();
        return;
      }

      handleGlobalPredictorShortcuts(e);
    });

    // Botones +/- del selector flotante de sorteos en predictores
    document.querySelectorAll('[data-step-draw]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pred = btn.getAttribute('data-step-draw');
        const dir = btn.getAttribute('data-step-dir');
        if (pred && (dir === 'prev' || dir === 'next')) {
          stepSorteoPredictor(pred, dir === 'next' ? -1 : 1);
        }
      });
    });

    // Mantener altura exacta del header superior para las barras flotantes sticky
    window.addEventListener('resize', syncTopHeaderHeight);
    if (typeof ResizeObserver === 'function') {
      const hdr = document.querySelector('header.top-header');
      if (hdr) {
        const ro = new ResizeObserver(syncTopHeaderHeight);
        ro.observe(hdr);
      }
    }

    // Click-to-drilldown en cualquier número (.number-pill)
    setupNumberPillDrilldown();

    // Botones de acción superior
    if (dom.btnSync) {
      dom.btnSync.addEventListener('click', sincronizarResultados);
    }
    if (dom.btnExportExcel) {
      dom.btnExportExcel.addEventListener('click', exportarExcel);
    }
    if (dom.btnThemeToggle) {
      dom.btnThemeToggle.addEventListener('click', toggleTheme);
    }

    // Eventos específicos de vistas
    setupViewEvents();
  }

  // ============================================================================
  // GESTIÓN DE MODO CLARO / OSCURO (THEME SWITCHER)
  // ============================================================================

  function initTheme() {
    const savedTheme = localStorage.getItem('astro_theme');
    const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    applyTheme(initialTheme, false);

    if (!savedTheme && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        if (!localStorage.getItem('astro_theme')) {
          applyTheme(e.matches ? 'dark' : 'light', false);
        }
      });
    }
  }

  function applyTheme(theme, save = true) {
    document.documentElement.setAttribute('data-theme', theme);
    if (save) {
      try {
        localStorage.setItem('astro_theme', theme);
      } catch (err) {}
    }
    updateThemeUI(theme);

    // Si la pestaña activa es Matrices, actualizar los estilos de calor dinámicos
    if (state.tab === 'matrices' && state.calculos && state.calculos.matrices) {
      renderMatrices();
    }
    // Si la pestaña activa es Polinómico, redibujar los gráficos SVG con la nueva paleta
    if (state.tab === 'polinomico' && state.calculos && state.calculos.polinomico) {
      renderPolinomico();
    }
    // Si la pestaña activa es Adaptativo, redibujar los gráficos SVG con la nueva paleta
    if (state.tab === 'adaptativo' && state.calculos && state.calculos.adaptativo) {
      renderAdaptativo();
    }
    // Si la pestaña activa es Lab Cuantitativo, redibujar los gráficos SVG con la nueva paleta
    if (state.tab === 'quant' && state.quant && state.quant.data) {
      renderQuant();
    }
  }

  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const nextTheme = currentTheme === 'light' ? 'dark' : 'light';
    applyTheme(nextTheme, true);
    mostrarToast(`Modo ${nextTheme === 'light' ? 'Claro' : 'Oscuro'} activado`, 'info');
  }

  function initSidebarCollapse() {
    const sb = document.getElementById('appSidebar');
    if (!sb) return;
    // Asignar tooltips automáticos a cada botón del menú para cuando esté contraído
    sb.querySelectorAll('.nav-item[data-tab]').forEach(btn => {
      if (!btn.getAttribute('title')) {
        const spans = Array.from(btn.querySelectorAll('span')).filter(
          s => !s.classList.contains('icon') && !s.classList.contains('badge')
        );
        const label = spans.map(s => s.textContent.trim()).filter(Boolean).join(' ');
        if (label) btn.setAttribute('title', label);
      }
    });

    let collapsed = false;
    try {
      collapsed = localStorage.getItem('astro_sidebar_collapsed') === '1';
    } catch (e) {}
    applySidebarCollapsed(collapsed, false);
  }

  function applySidebarCollapsed(collapsed, save = true) {
    const sb = document.getElementById('appSidebar');
    const btnToggle = document.getElementById('btnToggleSidebar');
    const btnHeader = document.getElementById('btnDesktopSidebarToggle');
    if (!sb) return;

    sb.classList.toggle('collapsed', !!collapsed);
    if (btnToggle) {
      btnToggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btnToggle.setAttribute('title', collapsed ? 'Expandir menú lateral (Ctrl+B)' : 'Contraer menú lateral (Ctrl+B)');
    }
    if (btnHeader) {
      btnHeader.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btnHeader.setAttribute('title', collapsed ? 'Expandir menú lateral (Ctrl+B)' : 'Contraer menú lateral (Ctrl+B)');
    }
    if (save) {
      try {
        localStorage.setItem('astro_sidebar_collapsed', collapsed ? '1' : '0');
      } catch (e) {}
    }
  }

  function toggleDesktopSidebar() {
    const sb = document.getElementById('appSidebar');
    if (!sb) return;
    const next = !sb.classList.contains('collapsed');
    applySidebarCollapsed(next, true);
  }

  function syncTopHeaderHeight() {
    const hdr = document.querySelector('header.top-header');
    if (hdr && hdr.offsetHeight > 0) {
      document.documentElement.style.setProperty('--top-header-h', `${hdr.offsetHeight + 6}px`);
    }
  }

  function syncFloatingBarSummaries() {
    document.querySelectorAll('.predictor-floating-bar').forEach(bar => {
      const miniText = bar.querySelector('.mini-draw-text');
      const miniMode = bar.querySelector('.mini-mode-pill');
      const sel = bar.querySelector('select');
      if (miniText && sel) {
        const opt = sel.options[sel.selectedIndex];
        miniText.textContent = opt ? opt.textContent.trim() : 'En Vivo';
      }
      if (miniMode) {
        const activeModoBtn = bar.querySelector('[data-pred-modo].active');
        if (activeModoBtn) {
          const isB10 = activeModoBtn.getAttribute('data-modo-val') === 'base10';
          miniMode.textContent = isB10 ? '📐 Base 10' : '🔢 Números';
          miniMode.classList.toggle('is-b10', isB10);
          miniMode.style.display = 'inline-flex';
        } else {
          miniMode.textContent = '🏆 Mixto';
          miniMode.classList.remove('is-b10');
          miniMode.style.display = 'inline-flex';
        }
      }
    });
  }

  function applyFloatingBarsCollapsed(collapsed, save = true) {
    document.querySelectorAll('.predictor-floating-bar').forEach(bar => {
      bar.classList.toggle('is-collapsed', !!collapsed);
      const btnCol = bar.querySelector('[data-floating-toggle="collapse"]');
      const btnExp = bar.querySelector('[data-floating-toggle="expand"]');
      if (btnCol) btnCol.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      if (btnExp) btnExp.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
    if (save) {
      try {
        localStorage.setItem('astro_floating_bar_collapsed', collapsed ? '1' : '0');
      } catch (e) {}
    }
  }

  function initCollapsibleFloatingBars() {
    const bars = document.querySelectorAll('.predictor-floating-bar');
    if (!bars.length) return;

    bars.forEach(bar => {
      if (bar.dataset.collapsibleReady === '1') return;
      bar.dataset.collapsibleReady = '1';

      const right = bar.querySelector('.predictor-floating-right');
      const stepBtnSample = bar.querySelector('[data-step-draw]');
      const predKey = stepBtnSample ? stepBtnSample.getAttribute('data-step-draw') : '';

      if (right) {
        const btnUp = document.createElement('button');
        btnUp.type = 'button';
        btnUp.className = 'btn-action predictor-bar-collapse-btn';
        btnUp.setAttribute('data-floating-toggle', 'collapse');
        btnUp.setAttribute('title', 'Contraer barra selector hacia arriba');
        btnUp.setAttribute('aria-label', 'Contraer barra selector hacia arriba');
        btnUp.innerHTML = '▲';
        right.appendChild(btnUp);
      }

      const mini = document.createElement('div');
      mini.className = 'predictor-floating-mini';
      mini.innerHTML = `
        <div class="predictor-floating-mini-summary">
          <span class="mini-mode-pill">🔢 Números</span>
          <span class="mini-draw-text">🔴 En Vivo</span>
        </div>
        <div class="predictor-floating-mini-actions">
          ${predKey ? `
            <button type="button" class="btn-action draw-step-btn" data-step-draw="${predKey}" data-step-dir="prev" title="Sorteo anterior (Tecla -)">−</button>
            <button type="button" class="btn-action draw-step-btn" data-step-draw="${predKey}" data-step-dir="next" title="Siguiente sorteo hacia el actual (Tecla +)">+</button>
          ` : ''}
          <button type="button" class="btn-action predictor-bar-collapse-btn" data-floating-toggle="expand" title="Expandir selector de sorteos" aria-label="Expandir selector de sorteos">▼ Selector</button>
        </div>
      `;
      bar.insertBefore(mini, bar.firstChild);

      const sel = bar.querySelector('select');
      if (sel) {
        sel.addEventListener('change', syncFloatingBarSummaries);
        if (typeof MutationObserver !== 'undefined') {
          const obs = new MutationObserver(() => syncFloatingBarSummaries());
          obs.observe(sel, { childList: true, subtree: true });
        }
      }
      bar.addEventListener('click', (e) => {
        const tog = e.target.closest('[data-floating-toggle]');
        if (tog) {
          const next = !bar.classList.contains('is-collapsed');
          applyFloatingBarsCollapsed(next, true);
          syncFloatingBarSummaries();
          return;
        }
        if (e.target.closest('[data-pred-modo]') || e.target.closest('[data-step-draw]') || e.target.closest('[id^="btnResetSorteo"]')) {
          setTimeout(syncFloatingBarSummaries, 40);
        }
      });
    });

    let collapsed = false;
    try {
      const saved = localStorage.getItem('astro_floating_bar_collapsed');
      if (saved === '1') collapsed = true;
      else if (saved === null && window.innerWidth <= 640) collapsed = true;
    } catch (e) {}
    applyFloatingBarsCollapsed(collapsed, false);
    syncFloatingBarSummaries();
  }

  function renderFlatSummaryStrip(gridId, items, opts = {}) {
    const grid = document.getElementById(gridId);
    if (!grid || !grid.parentNode) return;

    const stripId = `${gridId}__flatStrip`;
    let strip = document.getElementById(stripId);
    if (!strip) {
      strip = document.createElement('div');
      strip.id = stripId;
      strip.className = 'flat-numbers-bar';
      grid.parentNode.insertBefore(strip, grid);
    }

    if (!Array.isArray(items) || !items.length) {
      strip.style.display = 'none';
      return;
    }

    const showSigno = Boolean(opts.showSigno);
    const label = opts.label || `Resumen rápido (${items.length}):`;
    const isCollapsed = grid.classList.contains('is-detail-collapsed');

    const copyText = items.map(it => (
      showSigno && it.signo ? `${it.numero} ${String(it.signo).toUpperCase()}` : it.numero
    )).join('  ');

    const pillsHtml = items.map((it, idx) => {
      const num = String(it.numero || '').padStart(4, '0').slice(0, 4);
      const signoAttr = it.signo ? `data-save-signo="${it.signo}"` : '';
      const fechaAttr = it.fecha ? `data-save-fecha="${it.fecha}"` : '';
      const origAttr = it.origen ? `data-save-origen="${String(it.origen).replace(/"/g, '&quot;')}"` : '';
      const motorCom = it.comodinMotor || opts.comodinMotor || '';
      const comodinAttr = motorCom ? `data-comodin-target-motor="${motorCom}"` : '';
      const subHtml = showSigno && it.signo
        ? `<span class="flat-num-sub is-signo">${it.signo}</span>`
        : (it.db10 ? `<span class="flat-num-sub">Δ${it.db10}</span>` : '');
      const cls = `flat-num-pill pred-save-trigger${idx === 0 ? ' is-first' : ''}${it.isHit ? ' is-hit' : ''}`;
      const tip = `Clic para guardar #${num}${it.signo ? ` (${it.signo})` : ''} en Mis Jugadas${motorCom ? ' o enviarlo como Comodín' : ''}`;
      return `
        <span class="${cls}" data-save-num="${num}" ${signoAttr} ${fechaAttr} ${origAttr} ${comodinAttr} title="${tip}">
          <span>${num}</span>
          ${subHtml}
        </span>
      `;
    }).join('');

    strip.style.display = 'flex';
    strip.dataset.copyPayload = copyText;
    strip.innerHTML = `
      <div class="flat-numbers-left">
        <span class="flat-numbers-label">${label}</span>
        <div class="flat-numbers-pills">${pillsHtml}</div>
      </div>
      <div class="flat-numbers-actions">
        <button type="button" class="btn-action" data-flat-copy="${stripId}" title="Copiar estos ${items.length} números al portapapeles">📋 Copiar</button>
        <button type="button" class="btn-action" data-flat-toggle-grid="${gridId}" title="${isCollapsed ? 'Mostrar tarjetas detalladas' : 'Ocultar tarjetas detalladas para ahorrar espacio'}">${isCollapsed ? '▼ Detalle' : '▲ Detalle'}</button>
      </div>
    `;
  }

  function setupFlatSummaryStripEvents() {
    document.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-flat-copy]');
      if (copyBtn) {
        const stripId = copyBtn.getAttribute('data-flat-copy');
        const strip = stripId ? document.getElementById(stripId) : null;
        const txt = strip ? strip.dataset.copyPayload : '';
        if (txt) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).catch(() => {});
          }
          mostrarToast(`Números copiados: ${txt}`, 'success');
        }
        return;
      }

      const toggleBtn = e.target.closest('[data-flat-toggle-grid]');
      if (toggleBtn) {
        const gridId = toggleBtn.getAttribute('data-flat-toggle-grid');
        const grid = gridId ? document.getElementById(gridId) : null;
        if (!grid) return;
        const nowCollapsed = grid.classList.toggle('is-detail-collapsed');
        toggleBtn.textContent = nowCollapsed ? '▼ Detalle' : '▲ Detalle';
        toggleBtn.title = nowCollapsed
          ? 'Mostrar tarjetas detalladas'
          : 'Ocultar tarjetas detalladas para ahorrar espacio';
      }
    });
  }

  function isModalOrInputFocused(e) {
    const t = e && e.target;
    if (t) {
      const tag = (t.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable) {
        return true;
      }
    }
    const overlays = [
      'authOverlay',
      'modalGuardarJugada',
      'modalGuardarLote',
      'modalCopiarJugadas',
      'modalCambiarValorLote',
      'modalCambiarFechaLote',
      'modalAvisoPost10PM',
      'modalEditarSorteoAdmin',
      'modalJugadaPermanente',
      'modalEnviarPermanentes',
      'modalImportarPermTxt'
    ];
    for (let i = 0; i < overlays.length; i++) {
      const el = document.getElementById(overlays[i]);
      if (el && el.style && el.style.display && el.style.display !== 'none') {
        return true;
      }
    }
    return false;
  }

  function stepSorteoPredictor(predKey, deltaIdx) {
    // deltaIdx: +1 retrocede al sorteo anterior (T-1, T-2...), -1 avanza hacia el actual (0 = En Vivo)
    const sorteos = predKey === 'quant' ? obtenerSorteosActivosBase() : obtenerSorteosFiltrados();
    if (!sorteos || sorteos.length < 2) return;

    let maxIdx = Math.min(99, sorteos.length - 5);
    let selectId = '';
    if (predKey === 'pronosticos') {
      selectId = 'selectSorteoPronosticos';
      maxIdx = Math.max(0, Math.min(99, sorteos.length - 20));
    } else if (predKey === 'secuencial') {
      selectId = 'selectSorteoSecuencial';
      maxIdx = Math.max(0, Math.min(99, sorteos.length - 6));
    } else if (predKey === 'polinomico') {
      selectId = 'selectSorteoPolinomico';
      maxIdx = Math.max(0, Math.min(99, sorteos.length - (state.polinomico.windowSize || 5) - 1));
    } else if (predKey === 'adaptativo') {
      selectId = 'selectSorteoAdaptativo';
      maxIdx = Math.max(0, Math.min(99, sorteos.length - 60));
    } else if (predKey === 'mixto') {
      selectId = 'selectSorteoMixto';
      maxIdx = Math.max(0, Math.min(99, sorteos.length - 30));
    } else if (predKey === 'quant') {
      selectId = 'selectSorteoQuant';
      maxIdx = Math.max(0, Math.min(99, sorteos.length - 62));
    } else {
      return;
    }

    const sel = document.getElementById(selectId);
    if (sel && sel.options && sel.options.length > 0) {
      maxIdx = Math.min(maxIdx, sel.options.length - 1);
    }

    const cur = state[predKey].targetIdx || 0;
    const next = Math.max(0, Math.min(maxIdx, cur + deltaIdx));
    if (next === cur) {
      if (cur === 0 && deltaIdx < 0) {
        mostrarToast('Ya estás en el sorteo más actual (En Vivo).', 'info');
      }
      return;
    }

    state[predKey].targetIdx = next;
    if (sel) sel.value = String(next);

    if (predKey === 'pronosticos') {
      delete state.calculos.pronosticos;
      delete state.calculos.pronosticosJEV;
      delete state.calculos.pronosticosJEVPrimeras;
      delete state.calculos.pronosticosJEVSignos;
      delete state.calculos.combinacionesTop5;
    } else if (predKey === 'secuencial') {
      delete state.calculos.secuencial;
      delete state.calculos.top8Convergencia;
      delete state.calculos.diamanteSecuencial;
      delete state.calculos.platinoSecuencial;
      delete state.calculos.secuencialFusionB10;
    } else if (predKey === 'polinomico') {
      delete state.calculos.polinomico;
    } else if (predKey === 'adaptativo') {
      delete state.calculos.adaptativo;
    } else if (predKey === 'mixto') {
      delete state.calculos.mixto;
    } else if (predKey === 'quant') {
      state.quant.cacheKey = null;
      state.quant.data = null;
      state.quant.fusion4 = null;
    }
    renderTabActual();
  }

  function handleGlobalPredictorShortcuts(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isModalOrInputFocused(e)) return;

    const key = e.key || '';
    const code = e.code || '';

    // Teclas + y - para avanzar/retroceder sorteos en predictores con selector de punto de análisis
    const tabsConSelector = ['pronosticos', 'secuencial', 'polinomico', 'adaptativo', 'mixto', 'quant'];
    if (key === '+' || code === 'NumpadAdd') {
      if (tabsConSelector.includes(state.tab)) {
        e.preventDefault();
        stepSorteoPredictor(state.tab, -1); // Avanzar hacia el resultado más actual (targetIdx -> 0)
      }
      return;
    }

    if (key === '-' || code === 'NumpadSubtract') {
      if (tabsConSelector.includes(state.tab)) {
        e.preventDefault();
        stepSorteoPredictor(state.tab, +1); // Retroceder 1 sorteo hacia atrás (T-1, T-2...)
      }
      return;
    }

    // Teclas L, S, C para cambiar de lotería desde cualquier vista
    const lower = key.toLowerCase();
    if (lower === 'l' || lower === 's' || lower === 'c') {
      const targetLot = lower === 'l' ? 'luna' : (lower === 's' ? 'sol' : 'combinados');
      if (state.loteria !== targetLot) {
        e.preventDefault();
        setLoteria(targetLot);
        const lbl = targetLot === 'luna' ? '🌙 Astro Luna' : (targetLot === 'sol' ? '☀️ Astro Sol' : '⚡ Combinado');
        mostrarToast(`Lotería cambiada a ${lbl}`, 'info');
      }
    }
  }

  function toggleMobileSidebar() {
    const sb = document.getElementById('appSidebar');
    const bd = document.getElementById('sidebarBackdrop');
    if (!sb) return;
    const isOpen = sb.classList.toggle('open');
    if (bd) bd.classList.toggle('visible', isOpen);
  }

  function closeMobileSidebar() {
    const sb = document.getElementById('appSidebar');
    const bd = document.getElementById('sidebarBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('visible');
  }

  function setupNumberPillDrilldown() {
    const pop = document.getElementById('numberActionPopover');
    if (!pop) return;

    document.addEventListener('click', (e) => {
      // Prioridad 1: Clic en cualquier número 4C predicho -> abrir Modal de Guardar Jugada
      const predTrigger = e.target.closest('.pred-save-trigger');
      if (predTrigger) {
        const rawNum = (predTrigger.getAttribute('data-save-num') || predTrigger.textContent || '').replace(/[^0-9]/g, '');
        if (rawNum.length === 4) {
          e.preventDefault();
          e.stopPropagation();
          pop.style.display = 'none';
          abrirModalGuardarJugada({
            numero: rawNum,
            signo: predTrigger.getAttribute('data-save-signo') || '',
            fecha: predTrigger.getAttribute('data-save-fecha') || '',
            origen: predTrigger.getAttribute('data-save-origen') || 'Predictor',
            loteria: predTrigger.getAttribute('data-save-loteria') || '',
            comodinMotor: predTrigger.getAttribute('data-comodin-target-motor') || ''
          });
          return;
        }
      }

      const pill = e.target.closest('.number-pill');
      if (pill) {
        const raw = (pill.textContent || '').replace(/[^0-9]/g, '');
        if (raw.length >= 2 && raw.length <= 4) {
          e.stopPropagation();
          const rect = pill.getBoundingClientRect();
          pop.innerHTML = `
            <div class="number-popover-head">
              <span>Número #${raw}</span>
              <span style="font-size:0.68rem;color:var(--text-muted);">${raw.length}C</span>
            </div>
            <button type="button" class="number-popover-btn" data-act="vecinos" data-num="${raw}">🔮 Ver Vecinos (Antes/Desp)</button>
            ${raw.length === 4 ? `<button type="button" class="number-popover-btn" data-act="evaluador" data-num="${raw}">📋 Añadir a Radiografía</button>` : ''}
            <button type="button" class="number-popover-btn" data-act="copiar" data-num="${raw}">📋 Copiar "${raw}"</button>
          `;
          pop.style.display = 'flex';
          const top = Math.min(window.innerHeight - 150, rect.bottom + 6);
          const left = Math.min(window.innerWidth - 215, Math.max(10, rect.left));
          pop.style.top = `${top}px`;
          pop.style.left = `${left}px`;
          return;
        }
      }

      const actBtn = e.target.closest('.number-popover-btn');
      if (actBtn) {
        const act = actBtn.getAttribute('data-act');
        const num = actBtn.getAttribute('data-num');
        pop.style.display = 'none';
        if (act === 'vecinos') {
          state.vecinos.query = num;
          state.vecinos.subTab = 'num';
          const inp = document.getElementById('inputVecinos');
          if (inp) inp.value = num;
          setTab('vecinos');
        } else if (act === 'evaluador') {
          const inp = document.getElementById('inputEvaluador');
          const curr = (state.evaluador.lista || '').trim();
          const tokens = curr ? curr.split(/[\s,;]+/).filter(Boolean) : [];
          if (!tokens.includes(num)) {
            tokens.unshift(num);
            state.evaluador.lista = tokens.join(', ');
            if (inp) inp.value = state.evaluador.lista;
            mostrarToast(`Número #${num} añadido a Radiografía de Apuestas`, 'success');
          } else {
            mostrarToast(`#${num} ya estaba en tu lista de Radiografía`, 'info');
          }
          setTab('evaluador');
        } else if (act === 'copiar') {
          if (navigator.clipboard) navigator.clipboard.writeText(num).catch(() => {});
          mostrarToast(`Copiado: ${num}`, 'info');
        }
        return;
      }

      if (!e.target.closest('#numberActionPopover')) {
        pop.style.display = 'none';
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') pop.style.display = 'none';
    });
  }

  function updateThemeUI(theme) {
    if (!dom.btnThemeToggle) return;
    const isLight = theme === 'light';
    if (dom.themeToggleIcon) {
      dom.themeToggleIcon.textContent = isLight ? '🌙' : '☀️';
    }
    if (dom.themeToggleText) {
      dom.themeToggleText.textContent = isLight ? 'Modo Oscuro' : 'Modo Claro';
    }
    dom.btnThemeToggle.setAttribute(
      'title',
      isLight ? 'Cambiar a Modo Oscuro' : 'Cambiar a Modo Claro'
    );
  }

  function setupViewEvents() {
    // Buscador y filtros 4C
    const search4C = document.getElementById('search4C');
    if (search4C) {
      search4C.addEventListener('input', (e) => {
        state.cifras4.search = e.target.value.trim();
        state.cifras4.page = 1;
        renderCifras4();
      });
    }

    const btnFilterNever4C = document.getElementById('btnFilterNever4C');
    const btnHideNever4C = document.getElementById('btnHideNever4C');
    if (btnFilterNever4C) {
      btnFilterNever4C.addEventListener('click', () => {
        state.cifras4.filterNever = !state.cifras4.filterNever;
        if (state.cifras4.filterNever) state.cifras4.hideNever = false;
        btnFilterNever4C.classList.toggle('active', state.cifras4.filterNever);
        if (btnHideNever4C) btnHideNever4C.classList.remove('active');
        state.cifras4.page = 1;
        renderCifras4();
      });
    }
    if (btnHideNever4C) {
      btnHideNever4C.addEventListener('click', () => {
        state.cifras4.hideNever = !state.cifras4.hideNever;
        if (state.cifras4.hideNever) state.cifras4.filterNever = false;
        btnHideNever4C.classList.toggle('active', state.cifras4.hideNever);
        if (btnFilterNever4C) btnFilterNever4C.classList.remove('active');
        state.cifras4.page = 1;
        renderCifras4();
      });
    }

    // Buscador 3C
    const search3C = document.getElementById('search3C');
    if (search3C) {
      search3C.addEventListener('input', (e) => {
        state.cifras3.search = e.target.value.trim();
        state.cifras3.page = 1;
        renderCifras3();
      });
    }

    // Buscador 2C
    const search2C = document.getElementById('search2C');
    if (search2C) {
      search2C.addEventListener('input', (e) => {
        state.cifras2.search = e.target.value.trim();
        state.cifras2.page = 1;
        renderCifras2();
      });
    }

    // Selector de cantidad de filas en tabla Desglose Analítico Completo (KPIs)
    const selectLimitUltimos = document.getElementById('selectLimitUltimos');
    if (selectLimitUltimos) {
      selectLimitUltimos.addEventListener('change', (e) => {
        state.ultimos.limit = parseInt(e.target.value, 10) || 10;
        renderKPIs();
      });
    }

    // Check parametrizable: Distancias en conjunto (sorteo a sorteo) en modo Combinado
    const checksDistConjunto = [
      document.getElementById('checkDistConjunto'),
      document.getElementById('checkDistConjuntoTabDist')
    ].filter(Boolean);

    checksDistConjunto.forEach(chk => {
      chk.checked = state.combinadoDistEnConjunto;
      chk.addEventListener('change', (e) => {
        setCombinadoDistEnConjunto(e.target.checked);
      });
    });

    // Recargar Dashboard Clásico (Legacy)
    const btnReloadDashboardViejo = document.getElementById('btnReloadDashboardViejo');
    const frameDashboardViejo = document.getElementById('frameDashboardViejo');
    if (btnReloadDashboardViejo && frameDashboardViejo) {
      btnReloadDashboardViejo.addEventListener('click', () => {
        const src = frameDashboardViejo.src;
        frameDashboardViejo.src = '';
        setTimeout(() => {
          frameDashboardViejo.src = src;
        }, 50);
        mostrarToast('Recargando Dashboard Clásico...', 'info');
      });
    }

    // Selector de ventana en Matrices
    const matrixWindowSelect = document.getElementById('matrixWindowSelect');
    if (matrixWindowSelect) {
      matrixWindowSelect.addEventListener('change', (e) => {
        state.matrices.ventana = parseInt(e.target.value, 10);
        renderMatrices();
      });
    }

    // ── Selector de cifras / posición en Ranking Base 10 ───────────────────
    const btnsCifrasDB10 = document.querySelectorAll('[data-cifras-db10]');
    btnsCifrasDB10.forEach(btn => {
      btn.addEventListener('click', () => {
        state.distancias = state.distancias || {};
        state.distancias.cifras = parseInt(btn.getAttribute('data-cifras-db10'), 10);
        btnsCifrasDB10.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderDistancias();
      });
    });

    const btnsPosicionDB10 = document.querySelectorAll('[data-posicion-db10]');
    btnsPosicionDB10.forEach(btn => {
      btn.addEventListener('click', () => {
        state.distancias = state.distancias || {};
        state.distancias.posicion = btn.getAttribute('data-posicion-db10');
        btnsPosicionDB10.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderDistancias();
      });
    });

    // ── Buscador DB10 por dígitos ──────────────────────────────────────────
    const inputBuscadorDB10 = document.getElementById('inputBuscadorDB10');
    const btnBuscarDB10     = document.getElementById('btnBuscarDB10');
    const btnLimpiarDB10    = document.getElementById('btnLimpiarDB10');

    function ejecutarBusquedaDB10() {
      const q = (inputBuscadorDB10 ? inputBuscadorDB10.value.trim().replace(/[^0-9*]/g, '') : '');
      renderBuscadorDB10(q);
    }

    if (btnBuscarDB10) btnBuscarDB10.addEventListener('click', ejecutarBusquedaDB10);
    if (inputBuscadorDB10) {
      inputBuscadorDB10.addEventListener('keydown', e => { if (e.key === 'Enter') ejecutarBusquedaDB10(); });
    }
    if (btnLimpiarDB10) {
      btnLimpiarDB10.addEventListener('click', () => {
        if (inputBuscadorDB10) inputBuscadorDB10.value = '';
        const tbody = document.getElementById('tbodyBuscadorDB10');
        if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-dim);padding:1rem;">Ingresa un patrón para buscar.</td></tr>';
      });
    }

    // Buscador de Vecinos y Distancias Base 10
    const btnSubVecinosNum = document.getElementById('btnSubVecinosNum');
    const btnSubVecinosB10 = document.getElementById('btnSubVecinosB10');
    const btnSubVecinosAmbos = document.getElementById('btnSubVecinosAmbos');
    const subBtnsVecinos = [btnSubVecinosNum, btnSubVecinosB10, btnSubVecinosAmbos];

    function setSubTabVecinos(mode) {
      state.vecinos.subTab = mode;
      subBtnsVecinos.forEach(b => {
        if (b) b.classList.toggle('active', b.getAttribute('data-subtab') === mode);
      });
      renderVecinos();
    }

    if (btnSubVecinosNum) btnSubVecinosNum.addEventListener('click', () => setSubTabVecinos('num'));
    if (btnSubVecinosB10) btnSubVecinosB10.addEventListener('click', () => setSubTabVecinos('b10'));
    if (btnSubVecinosAmbos) btnSubVecinosAmbos.addEventListener('click', () => setSubTabVecinos('ambos'));

    // Acciones Vecinos por Número
    const btnSearchVecinos = document.getElementById('btnSearchVecinos');
    const inputVecinos = document.getElementById('inputVecinos');
    const btnUltimoNumeroVecinos = document.getElementById('btnUltimoNumeroVecinos');

    if (btnSearchVecinos && inputVecinos) {
      btnSearchVecinos.addEventListener('click', () => {
        state.vecinos.query = inputVecinos.value.trim();
        renderVecinos();
      });
      inputVecinos.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          state.vecinos.query = inputVecinos.value.trim();
          renderVecinos();
        }
      });
    }

    if (btnUltimoNumeroVecinos) {
      btnUltimoNumeroVecinos.addEventListener('click', () => {
        const sorteos = obtenerSorteosFiltrados();
        if (sorteos && sorteos.length > 0) {
          state.vecinos.query = sorteos[0].n;
          if (inputVecinos) inputVecinos.value = state.vecinos.query;
          renderVecinos();
        }
      });
    }

    // Acciones Vecinos por Distancia Base 10
    const btnSearchVecinosB10 = document.getElementById('btnSearchVecinosB10');
    const inputVecinosB10 = document.getElementById('inputVecinosB10');
    const btnUltimaDB10Vecinos = document.getElementById('btnUltimaDB10Vecinos');

    if (btnSearchVecinosB10 && inputVecinosB10) {
      btnSearchVecinosB10.addEventListener('click', () => {
        state.vecinos.queryB10 = inputVecinosB10.value.trim();
        renderVecinos();
      });
      inputVecinosB10.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          state.vecinos.queryB10 = inputVecinosB10.value.trim();
          renderVecinos();
        }
      });
    }

    if (btnUltimaDB10Vecinos) {
      btnUltimaDB10Vecinos.addEventListener('click', () => {
        const sorteos = obtenerSorteosFiltrados();
        if (sorteos && sorteos.length > 0) {
          state.vecinos.queryB10 = sorteos[0].db10 || '';
          if (inputVecinosB10) inputVecinosB10.value = state.vecinos.queryB10;
          renderVecinos();
        }
      });
    }

    // Radiografía / Evaluador de Apuestas
    const btnRunEvaluador = document.getElementById('btnRunEvaluador');
    const inputEvaluador = document.getElementById('inputEvaluador');
    const btnCargarTxtEvaluador = document.getElementById('btnCargarTxtEvaluador');
    const fileTxtEvaluador = document.getElementById('fileTxtEvaluador');
    const btnLimpiarEvaluador = document.getElementById('btnLimpiarEvaluador');
    const searchEvaluador = document.getElementById('searchEvaluador');
    const btnClearSearchEvaluador = document.getElementById('btnClearSearchEvaluador');
    const evaluadorPageSizeSelect = document.getElementById('evaluadorPageSizeSelect');

    const btnRecargarDefaultEvaluador = document.getElementById('btnRecargarDefaultEvaluador');

    if (btnRunEvaluador && inputEvaluador) {
      btnRunEvaluador.addEventListener('click', () => {
        const raw = inputEvaluador.value;
        const tokens = raw.replace(/[\n\r,;]+/g, ' ').split(/\s+/).filter(Boolean);
        const unicos = [];
        const set = new Set();
        let repetidos = 0;

        tokens.forEach(tok => {
          const match = tok.match(/\d{4}/);
          if (match) {
            const num = match[0];
            if (!set.has(num)) {
              set.add(num);
              unicos.push(num);
            } else {
              repetidos++;
            }
          }
        });

        if (unicos.length > 0) {
          inputEvaluador.value = unicos.join(', ');
          state.evaluador.lista = unicos.join(', ');
        } else {
          state.evaluador.lista = raw;
        }

        if (repetidos > 0) {
          mostrarToast(`Se omitieron ${repetidos} número(s) repetido(s) en la lista`, 'info');
        }

        state.evaluador.page = 1;
        renderEvaluador();
      });
    }

    if (btnCargarTxtEvaluador && fileTxtEvaluador) {
      btnCargarTxtEvaluador.addEventListener('click', () => {
        fileTxtEvaluador.value = '';
        fileTxtEvaluador.click();
      });
      fileTxtEvaluador.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
          procesarArchivosTxtEvaluador(e.target.files);
        }
      });
    }

    if (btnRecargarDefaultEvaluador) {
      btnRecargarDefaultEvaluador.addEventListener('click', () => {
        cargarListaPredeterminadaEvaluador(true);
      });
    }

    if (inputEvaluador) {
      inputEvaluador.addEventListener('dragover', (e) => {
        e.preventDefault();
        inputEvaluador.classList.add('dragover');
      });
      inputEvaluador.addEventListener('dragleave', () => {
        inputEvaluador.classList.remove('dragover');
      });
      inputEvaluador.addEventListener('drop', (e) => {
        e.preventDefault();
        inputEvaluador.classList.remove('dragover');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          procesarArchivosTxtEvaluador(e.dataTransfer.files);
        }
      });
    }

    if (btnLimpiarEvaluador && inputEvaluador) {
      btnLimpiarEvaluador.addEventListener('click', () => {
        inputEvaluador.value = '';
        state.evaluador.lista = '';
        state.evaluador.search = '';
        state.evaluador.page = 1;
        if (searchEvaluador) searchEvaluador.value = '';
        if (btnClearSearchEvaluador) btnClearSearchEvaluador.style.display = 'none';
        const fileStatus = document.getElementById('evaluadorFileStatus');
        if (fileStatus) fileStatus.style.display = 'none';
        const searchFeedback = document.getElementById('evaluadorSearchFeedback');
        if (searchFeedback) searchFeedback.style.display = 'none';
        renderEvaluador();
        mostrarToast('Lista de apuestas vaciada', 'info');
      });
    }

    if (searchEvaluador) {
      searchEvaluador.addEventListener('input', () => {
        state.evaluador.search = searchEvaluador.value.trim();
        state.evaluador.page = 1;
        if (btnClearSearchEvaluador) {
          btnClearSearchEvaluador.style.display = state.evaluador.search ? 'block' : 'none';
        }
        renderEvaluador();
      });
    }

    if (btnClearSearchEvaluador && searchEvaluador) {
      btnClearSearchEvaluador.addEventListener('click', () => {
        searchEvaluador.value = '';
        state.evaluador.search = '';
        state.evaluador.page = 1;
        btnClearSearchEvaluador.style.display = 'none';
        renderEvaluador();
        searchEvaluador.focus();
      });
    }

    if (evaluadorPageSizeSelect) {
      evaluadorPageSizeSelect.addEventListener('change', () => {
        state.evaluador.pageSize = parseInt(evaluadorPageSizeSelect.value, 10) || 25;
        state.evaluador.page = 1;
        renderEvaluador();
      });
    }

    // Cabeceras ordenables de la tabla Radiografía
    const tableEvaluador = document.getElementById('tableEvaluador');
    if (tableEvaluador) {
      const sortableHeaders = tableEvaluador.querySelectorAll('th.sortable-th');
      sortableHeaders.forEach(th => {
        th.addEventListener('click', () => {
          const col = th.getAttribute('data-sort');
          if (!col) return;
          if (state.evaluador.sortCol === col) {
            state.evaluador.sortAsc = !state.evaluador.sortAsc;
          } else {
            state.evaluador.sortCol = col;
            state.evaluador.sortAsc = (col === 'rank' || col === 'numero');
          }
          renderEvaluador();
        });
      });
    }

    // Cabeceras ordenables para tablas de 4 Cifras, 3 Cifras, 2 Cifras y 1 Cifra
    bindSortableTable('tableCifras4', state.cifras4, renderCifras4, ['num']);
    bindSortableTable('tableCifras3', state.cifras3, renderCifras3, ['num']);
    bindSortableTable('tableCifras2', state.cifras2, renderCifras2, ['num']);
    bindSortableTable('tableCifras1', state.cifras1, renderCifras1, ['num']);

    // Eventos del Laboratorio Cuantitativo (ML)
    const selectSorteoQuant = document.getElementById('selectSorteoQuant');
    const btnResetSorteoQuant = document.getElementById('btnResetSorteoQuant');
    if (selectSorteoQuant) {
      selectSorteoQuant.addEventListener('change', (e) => {
        state.quant.targetIdx = parseInt(e.target.value, 10) || 0;
        state.quant.cacheKey = null;
        state.quant.data = null;
        state.quant.fusion4 = null;
        cargarYRenderizarQuant(true);
      });
    }
    if (btnResetSorteoQuant) {
      btnResetSorteoQuant.addEventListener('click', () => {
        state.quant.targetIdx = 0;
        if (selectSorteoQuant) selectSorteoQuant.value = '0';
        state.quant.cacheKey = null;
        state.quant.data = null;
        state.quant.fusion4 = null;
        cargarYRenderizarQuant(true);
        mostrarToast('Regresando al sorteo actual en vivo (Lab Cuantitativo)', 'info');
      });
    }

    const selectSorteoPronosticos = document.getElementById('selectSorteoPronosticos');
    const btnResetSorteoPronosticos = document.getElementById('btnResetSorteoPronosticos');
    if (selectSorteoPronosticos) {
      selectSorteoPronosticos.addEventListener('change', (e) => {
        state.pronosticos.targetIdx = parseInt(e.target.value, 10) || 0;
        delete state.calculos.pronosticos;
        delete state.calculos.pronosticosJEV;
        delete state.calculos.pronosticosJEVPrimeras;
        delete state.calculos.pronosticosJEVSignos;
        delete state.calculos.combinacionesTop5;
        renderTabActual();
      });
    }
    if (btnResetSorteoPronosticos) {
      btnResetSorteoPronosticos.addEventListener('click', () => {
        state.pronosticos.targetIdx = 0;
        if (selectSorteoPronosticos) selectSorteoPronosticos.value = '0';
        delete state.calculos.pronosticos;
        delete state.calculos.pronosticosJEV;
        delete state.calculos.pronosticosJEVPrimeras;
        delete state.calculos.pronosticosJEVSignos;
        delete state.calculos.combinacionesTop5;
        renderTabActual();
        mostrarToast('Regresando al sorteo actual en vivo (Pronósticos IA)', 'info');
      });
    }

    const selectQuantWindow = document.getElementById('selectQuantWindow');
    if (selectQuantWindow) {
      selectQuantWindow.addEventListener('change', (e) => {
        state.quant.evalWindow = parseInt(e.target.value, 10) || 300;
        state.quant.cacheKey = null;
        cargarYRenderizarQuant(true);
      });
    }

    const btnRunQuant = document.getElementById('btnRunQuant');
    if (btnRunQuant) {
      btnRunQuant.addEventListener('click', () => {
        state.quant.cacheKey = null;
        cargarYRenderizarQuant(true);
      });
    }

    const btnsQPort = document.querySelectorAll('[data-qport]');
    btnsQPort.forEach(btn => {
      btn.addEventListener('click', () => {
        state.quant.portfolioMode = btn.getAttribute('data-qport') || 'diversificada';
        btnsQPort.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderQuant();
      });
    });

    const btnExportQuantPw = document.getElementById('btnExportQuantPlaywright');
    if (btnExportQuantPw) {
      btnExportQuantPw.addEventListener('click', ejecutarExportacionQuantPlaywright);
    }

    const btnExportQuantF4 = document.getElementById('btnExportQuantFusion4Txt');
    if (btnExportQuantF4) {
      btnExportQuantF4.addEventListener('click', exportarFusion4QuantTxt);
    }

    const btnExportSecFusB10 = document.getElementById('btnExportSecFusionB10Txt');
    if (btnExportSecFusB10) {
      btnExportSecFusB10.addEventListener('click', exportarSecFusionB10Txt);
    }

    const btnExportSecDiamante = document.getElementById('btnExportSecDiamanteTxt');
    if (btnExportSecDiamante) {
      btnExportSecDiamante.addEventListener('click', exportarDiamanteSecuencialTxt);
    }

    const btnExportSecPlatino = document.getElementById('btnExportSecPlatinoTxt');
    if (btnExportSecPlatino) {
      btnExportSecPlatino.addEventListener('click', exportarPlatinoSecuencialTxt);
    }

    // Selector universal de modo (Números vs Distancias Base 10) para los 5 predictores
    document.querySelectorAll('[data-pred-modo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const predKey = btn.getAttribute('data-pred-modo');
        const modoVal = btn.getAttribute('data-modo-val') === 'base10' ? 'base10' : 'numeros';
        if (!predKey || !state[predKey] || state[predKey].modo === modoVal) return;

        state[predKey].modo = modoVal;
        const grp = document.querySelector(`[data-pred-modo-group="${predKey}"]`);
        if (grp) {
          grp.querySelectorAll('[data-pred-modo]').forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-modo-val') === modoVal);
          });
        }

        if (predKey === 'pronosticos') {
          delete state.calculos.pronosticos;
          delete state.calculos.pronosticosJEV;
          delete state.calculos.pronosticosJEVPrimeras;
          delete state.calculos.pronosticosJEVSignos;
          delete state.calculos.combinacionesTop5;
        } else if (predKey === 'secuencial') {
          delete state.calculos.secuencial;
          delete state.calculos.top8Convergencia;
          delete state.calculos.diamanteSecuencial;
          delete state.calculos.platinoSecuencial;
          delete state.calculos.secuencialFusionB10;
        } else if (predKey === 'polinomico') {
          delete state.calculos.polinomico;
        } else if (predKey === 'adaptativo') {
          delete state.calculos.adaptativo;
        } else if (predKey === 'quant') {
          state.quant.cacheKey = null;
          state.quant.data = null;
          state.quant.fusion4 = null;
        }

        renderTabActual();
      });
    });

    // Predictor Secuencial (Punto de análisis / Simulación)
    const selectSorteoSecuencial = document.getElementById('selectSorteoSecuencial');
    const btnResetSorteoSecuencial = document.getElementById('btnResetSorteoSecuencial');

    if (selectSorteoSecuencial) {
      selectSorteoSecuencial.addEventListener('change', (e) => {
        state.secuencial.targetIdx = parseInt(e.target.value, 10) || 0;
        delete state.calculos.secuencial;
        delete state.calculos.top8Convergencia;
        delete state.calculos.diamanteSecuencial;
        delete state.calculos.platinoSecuencial;
        delete state.calculos.secuencialFusionB10;
        renderTabActual();
      });
    }

    if (btnResetSorteoSecuencial) {
      btnResetSorteoSecuencial.addEventListener('click', () => {
        state.secuencial.targetIdx = 0;
        if (selectSorteoSecuencial) selectSorteoSecuencial.value = '0';
        delete state.calculos.secuencial;
        delete state.calculos.top8Convergencia;
        delete state.calculos.diamanteSecuencial;
        delete state.calculos.platinoSecuencial;
        delete state.calculos.secuencialFusionB10;
        renderTabActual();
        mostrarToast('Regresando al sorteo actual en vivo', 'info');
      });
    }

    // Exportación de Fichero de Boletos (.txt / Portapapeles)
    const inputRutaExportFichero = document.getElementById('inputRutaExportFichero');
    if (inputRutaExportFichero) {
      inputRutaExportFichero.addEventListener('input', (e) => {
        state.secuencial.rutaFichero = e.target.value.trim() || 'lista_numeros-3.txt';
      });
    }

    const btnCopiarFicheroPw = document.getElementById('btnCopiarFicheroPlaywright');
    if (btnCopiarFicheroPw) {
      btnCopiarFicheroPw.addEventListener('click', copiarFicheroApuestasAlPortapapeles);
    }

    const btnGuardarListaNube = document.getElementById('btnGuardarListaNube');
    if (btnGuardarListaNube) {
      btnGuardarListaNube.addEventListener('click', guardarListaUsuarioEnNube);
    }

    const actualizarLabelBtnComodin = () => {
      const txtEl = document.getElementById('txtBtnResorteoComodin');
      if (!txtEl) return;
      const mask = state.secuencial.randomMask || { d1: false, d2: true, d3: true, d4: false };
      const activos = [];
      if (mask.d1) activos.push('C1');
      if (mask.d2) activos.push('C2');
      if (mask.d3) activos.push('C3');
      if (mask.d4) activos.push('C4');
      if (activos.length === 4) {
        txtEl.textContent = '🎲 Re-sortear Todos (C1–C4)';
      } else if (activos.length > 0) {
        txtEl.textContent = `🎲 Re-sortear ${activos.join(', ')}`;
      } else {
        txtEl.textContent = '🎲 Re-sortear (elige C1–C4)';
      }
    };

    document.querySelectorAll('[data-comodin-pos]:not([data-comodin-motor])').forEach(chk => {
      const pos = chk.getAttribute('data-comodin-pos');
      if (pos && state.secuencial.randomMask && pos in state.secuencial.randomMask) {
        chk.checked = !!state.secuencial.randomMask[pos];
      }
      chk.addEventListener('change', () => {
        if (!pos) return;
        state.secuencial.randomMask[pos] = !!chk.checked;
        if (!chk.checked && state.secuencial.randomCifras) {
          state.secuencial.randomCifras[pos] = null;
        }
        actualizarLabelBtnComodin();
        actualizarPreviewFichero();
      });
    });
    actualizarLabelBtnComodin();

    // Eventos Comodín para Motor Diamante y Motor Platino (C1 y C2 por defecto, cualquiera de los 4)
    ['diamante', 'platino'].forEach(motorKey => {
      const cap = motorKey === 'diamante' ? 'Diamante' : 'Platino';
      const stKey = motorKey === 'diamante' ? 'diamanteComodin' : 'platinoComodin';
      const actualizarLabelMotor = () => {
        const txtEl = document.getElementById(`txtBtnResorteo${cap}`);
        if (!txtEl) return;
        const mask = (state.secuencial[stKey] && state.secuencial[stKey].mask) || { d1: true, d2: true, d3: false, d4: false };
        const activos = [];
        if (mask.d1) activos.push('C1');
        if (mask.d2) activos.push('C2');
        if (mask.d3) activos.push('C3');
        if (mask.d4) activos.push('C4');
        if (activos.length === 4) txtEl.textContent = '🎲 Re-sortear Todos (C1–C4)';
        else if (activos.length > 0) txtEl.textContent = `🎲 Re-sortear ${activos.join(', ')}`;
        else txtEl.textContent = '🎲 Re-sortear (elige C1–C4)';
      };

      document.querySelectorAll(`[data-comodin-motor="${motorKey}"][data-comodin-pos]`).forEach(chk => {
        const pos = chk.getAttribute('data-comodin-pos');
        if (pos && state.secuencial[stKey] && state.secuencial[stKey].mask && pos in state.secuencial[stKey].mask) {
          chk.checked = !!state.secuencial[stKey].mask[pos];
        }
        chk.addEventListener('change', () => {
          if (!pos || !state.secuencial[stKey]) return;
          state.secuencial[stKey].mask[pos] = !!chk.checked;
          if (!chk.checked) {
            state.secuencial[stKey].cifras[pos] = null;
          }
          actualizarLabelMotor();
          actualizarPreviewComodinMotor(motorKey);
        });
      });
      actualizarLabelMotor();

      const btnResorteo = document.getElementById(`btnResorteo${cap}`);
      if (btnResorteo) {
        btnResorteo.addEventListener('click', () => {
          const st = state.secuencial[stKey];
          if (!st) return;
          const posiciones = ['d1', 'd2', 'd3', 'd4'].filter(p => st.mask[p]);
          if (!posiciones.length) {
            mostrarToast(`Marca al menos un dígito (C1–C4) para re-sortear el comodín ${cap}.`, 'info');
            return;
          }
          const genPrev = generarComodinParaMotor(motorKey);
          const prevMap = genPrev
            ? { d1: parseInt(genPrev.firstDigit, 10), d2: parseInt(genPrev.d2, 10), d3: parseInt(genPrev.d3, 10), d4: parseInt(genPrev.lastDigit, 10) }
            : st.cifras;
          const cambiosTxt = [];
          posiciones.forEach(pos => {
            const prevVal = prevMap[pos];
            let nextVal = Math.floor(Math.random() * 10);
            if (typeof prevVal === 'number' && !isNaN(prevVal) && nextVal === prevVal) {
              nextVal = (nextVal + 1 + Math.floor(Math.random() * 9)) % 10;
            }
            st.cifras[pos] = nextVal;
            cambiosTxt.push(`${pos.toUpperCase().replace('D', 'C')}=${nextVal}`);
          });
          actualizarPreviewComodinMotor(motorKey);
          const gen = generarComodinParaMotor(motorKey);
          mostrarToast(`Comodín ${cap} (${cambiosTxt.join(', ')}) → #${gen ? gen.numEspecial : '----'}`, 'info');
        });
      }

      const btnTogglePrev = document.getElementById(`btnTogglePreview${cap}`);
      if (btnTogglePrev) {
        btnTogglePrev.addEventListener('click', () => {
          if (!state.secuencial[stKey]) return;
          state.secuencial[stKey].showPreview = !state.secuencial[stKey].showPreview;
          actualizarPreviewComodinMotor(motorKey);
        });
      }
    });

    const btnGenerarRandomCifras = document.getElementById('btnGenerarRandomCifras');
    if (btnGenerarRandomCifras) {
      btnGenerarRandomCifras.addEventListener('click', () => {
        const mask = state.secuencial.randomMask || { d1: false, d2: true, d3: true, d4: false };
        const posiciones = ['d1', 'd2', 'd3', 'd4'].filter(p => mask[p]);
        if (!posiciones.length) {
          mostrarToast('Marca al menos un dígito (C1, C2, C3 o C4) para re-sortear.', 'info');
          return;
        }
        const genPrev = generarContenidoFicheroApuestas();
        const prevMap = genPrev
          ? { d1: parseInt(genPrev.firstDigit, 10), d2: parseInt(genPrev.d2, 10), d3: parseInt(genPrev.d3, 10), d4: parseInt(genPrev.lastDigit, 10) }
          : state.secuencial.randomCifras;

        const cambiosTxt = [];
        posiciones.forEach(pos => {
          const prevVal = prevMap[pos];
          let nextVal = Math.floor(Math.random() * 10);
          if (typeof prevVal === 'number' && !isNaN(prevVal) && nextVal === prevVal) {
            nextVal = (nextVal + 1 + Math.floor(Math.random() * 9)) % 10;
          }
          state.secuencial.randomCifras[pos] = nextVal;
          cambiosTxt.push(`${pos.toUpperCase().replace('D', 'C')}=${nextVal}`);
        });

        actualizarPreviewFichero();
        const gen = generarContenidoFicheroApuestas();
        mostrarToast(`Re-sorteo (${cambiosTxt.join(', ')}) · Comodín: #${gen ? gen.numEspecial : '----'}`, 'info');
      });
    }

    const btnTogglePreviewFichero = document.getElementById('btnTogglePreviewFichero');
    if (btnTogglePreviewFichero) {
      btnTogglePreviewFichero.addEventListener('click', () => {
        state.secuencial.showPreview = !state.secuencial.showPreview;
        actualizarPreviewFichero();
      });
    }

    const btnExportarFicheroPlaywright = document.getElementById('btnExportarFicheroPlaywright');
    if (btnExportarFicheroPlaywright) {
      btnExportarFicheroPlaywright.addEventListener('click', ejecutarExportacionFicheroPlaywright);
    }

    // Predictor Polinómico (Ventana, Modo de Gráficos y Simulación Histórica)
    const btnsPolyWin = document.querySelectorAll('[data-poly-win]');
    btnsPolyWin.forEach(btn => {
      btn.addEventListener('click', () => {
        state.polinomico.windowSize = parseInt(btn.getAttribute('data-poly-win'), 10) || 5;
        btnsPolyWin.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        delete state.calculos.polinomico;
        renderTabActual();
      });
    });

    const btnsPolyChart = document.querySelectorAll('[data-poly-chart]');
    btnsPolyChart.forEach(btn => {
      btn.addEventListener('click', () => {
        state.polinomico.chartMode = btn.getAttribute('data-poly-chart') || 'both';
        btnsPolyChart.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderPolinomico();
      });
    });

    const selectSorteoPolinomico = document.getElementById('selectSorteoPolinomico');
    if (selectSorteoPolinomico) {
      selectSorteoPolinomico.addEventListener('change', (e) => {
        state.polinomico.targetIdx = parseInt(e.target.value, 10) || 0;
        delete state.calculos.polinomico;
        renderTabActual();
      });
    }

    const btnResetSorteoPolinomico = document.getElementById('btnResetSorteoPolinomico');
    if (btnResetSorteoPolinomico) {
      btnResetSorteoPolinomico.addEventListener('click', () => {
        state.polinomico.targetIdx = 0;
        if (selectSorteoPolinomico) selectSorteoPolinomico.value = '0';
        delete state.calculos.polinomico;
        renderTabActual();
        mostrarToast('Regresando al sorteo actual en vivo (Polinómico)', 'info');
      });
    }

    // Predictor Adaptativo & Módulo Semanal / Rango de Días
    const btnsAdpH = document.querySelectorAll('[data-adp-h]');
    btnsAdpH.forEach(btn => {
      btn.addEventListener('click', () => {
        state.adaptativo.horizonte = parseInt(btn.getAttribute('data-adp-h'), 10) || 7;
        btnsAdpH.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        delete state.calculos.adaptativo;
        renderTabActual();
      });
    });

    const btnsAdpPos = document.querySelectorAll('[data-adp-pos]');
    btnsAdpPos.forEach(btn => {
      btn.addEventListener('click', () => {
        state.adaptativo.pesosPos = parseInt(btn.getAttribute('data-adp-pos'), 10) || 0;
        btnsAdpPos.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderAdaptativo();
      });
    });

    const selectSorteoAdaptativo = document.getElementById('selectSorteoAdaptativo');
    if (selectSorteoAdaptativo) {
      selectSorteoAdaptativo.addEventListener('change', (e) => {
        state.adaptativo.targetIdx = parseInt(e.target.value, 10) || 0;
        delete state.calculos.adaptativo;
        renderTabActual();
      });
    }

    const btnResetSorteoAdaptativo = document.getElementById('btnResetSorteoAdaptativo');
    if (btnResetSorteoAdaptativo) {
      btnResetSorteoAdaptativo.addEventListener('click', () => {
        state.adaptativo.targetIdx = 0;
        if (selectSorteoAdaptativo) selectSorteoAdaptativo.value = '0';
        delete state.calculos.adaptativo;
        renderTabActual();
        mostrarToast('Regresando al sorteo actual en vivo (Adaptativo)', 'info');
      });
    }

    // Predictor Mixto de Alta Probabilidad
    const selectSorteoMixto = document.getElementById('selectSorteoMixto');
    if (selectSorteoMixto) {
      selectSorteoMixto.addEventListener('change', (e) => {
        state.mixto.targetIdx = parseInt(e.target.value, 10) || 0;
        delete state.calculos.mixto;
        renderTabActual();
      });
    }

    const btnResetSorteoMixto = document.getElementById('btnResetSorteoMixto');
    if (btnResetSorteoMixto) {
      btnResetSorteoMixto.addEventListener('click', () => {
        state.mixto.targetIdx = 0;
        if (selectSorteoMixto) selectSorteoMixto.value = '0';
        delete state.calculos.mixto;
        renderTabActual();
        mostrarToast('Regresando al sorteo actual en vivo (Predictor Mixto)', 'info');
      });
    }

    document.querySelectorAll('[data-mixto-sigmodo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-mixto-sigmodo') === '2x4_estrella' ? '2x4_estrella' : '8x_top';
        state.mixto.signoModo = val;
        document.querySelectorAll('[data-mixto-sigmodo]').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-mixto-sigmodo') === val);
        });
        if (state.calculos.mixto) {
          state.calculos.mixto.signoModo = val;
          state.calculos.mixto.bloque3 = val === '2x4_estrella'
            ? state.calculos.mixto.bloque3_2x4
            : state.calculos.mixto.bloque3_8x;
          // Recalcular backtest del bloque 3 si está en simulación
          if (state.calculos.mixto.targetIdx > 0) {
            delete state.calculos.mixto;
            renderTabActual();
            return;
          }
        }
        renderMixto();
      });
    });

    const btnExpMixB1 = document.getElementById('btnExportMixtoB1Txt');
    if (btnExpMixB1) btnExpMixB1.addEventListener('click', () => exportarMixtoTxt('b1'));
    const btnExpMixB2 = document.getElementById('btnExportMixtoB2Txt');
    if (btnExpMixB2) btnExpMixB2.addEventListener('click', () => exportarMixtoTxt('b2'));
    const btnExpMixB3 = document.getElementById('btnExportMixtoB3Txt');
    if (btnExpMixB3) btnExpMixB3.addEventListener('click', () => exportarMixtoTxt('b3'));
    const btnExpMixAll = document.getElementById('btnExportMixtoAllTxt');
    if (btnExpMixAll) btnExpMixAll.addEventListener('click', () => exportarMixtoTxt('b12'));

    // Análisis de Resultados & Umbrales (Números y Distancias Base 10)
    const btnsResModo = document.querySelectorAll('[data-res-modo]');
    btnsResModo.forEach(btn => {
      btn.addEventListener('click', () => {
        state.resultados.modo = btn.getAttribute('data-res-modo') || 'numeros';
        btnsResModo.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.resultados.comboSort = {
          d2: { col: null, asc: false },
          d3: { col: null, asc: false },
          d4: { col: null, asc: false }
        };
        delete state.calculos.resultados;
        renderTabActual();
      });
    });

    const btnsResDias = document.querySelectorAll('[data-res-dias]');
    btnsResDias.forEach(btn => {
      btn.addEventListener('click', () => {
        state.resultados.cantidadDias = parseInt(btn.getAttribute('data-res-dias'), 10);
        if (isNaN(state.resultados.cantidadDias)) state.resultados.cantidadDias = 3652;
        btnsResDias.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        delete state.calculos.resultados;
        renderTabActual();
      });
    });

    const resOrdenSelect = document.getElementById('resOrdenSelect');
    if (resOrdenSelect) {
      resOrdenSelect.addEventListener('change', (e) => {
        state.resultados.ordenarPor = e.target.value || 'freq_dias';
        state.resultados.comboSort = {
          d2: { col: null, asc: false },
          d3: { col: null, asc: false },
          d4: { col: null, asc: false }
        };
        delete state.calculos.resultados;
        renderTabActual();
      });
    }

    const bindUmbralInput = (elId, key) => {
      const inp = document.getElementById(elId);
      if (!inp) return;
      inp.addEventListener('input', () => {
        state.resultados.umbralesCustom[key] = inp.value.trim();
        delete state.calculos.resultados;
        renderTabActual();
      });
    };
    bindUmbralInput('resUmbral2Input', 'u2');
    bindUmbralInput('resUmbral3Input', 'u3');
    bindUmbralInput('resUmbral4Input', 'u4');

    const btnResResetUmbrales = document.getElementById('btnResResetUmbrales');
    if (btnResResetUmbrales) {
      btnResResetUmbrales.addEventListener('click', () => {
        state.resultados.umbralesCustom = { u2: '', u3: '', u4: '' };
        ['resUmbral2Input', 'resUmbral3Input', 'resUmbral4Input'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.value = '';
        });
        delete state.calculos.resultados;
        renderTabActual();
        mostrarToast('Umbrales automáticos restaurados', 'info');
      });
    }

    const resCombosSearch = document.getElementById('resCombosSearch');
    if (resCombosSearch) {
      resCombosSearch.addEventListener('input', (e) => {
        state.resultados.combosSearch = e.target.value.trim().toLowerCase();
        renderResultadosCombos();
      });
    }

    const resCombosGrid = document.getElementById('resCombosGrid');
    if (resCombosGrid) {
      resCombosGrid.addEventListener('click', (e) => {
        const th = e.target.closest('th[data-res-csort]');
        if (th) {
          const tbl = th.getAttribute('data-res-ctbl');
          const col = th.getAttribute('data-res-csort');
          if (tbl && col && state.resultados.comboSort[tbl]) {
            const cur = state.resultados.comboSort[tbl];
            if (cur.col === col) cur.asc = !cur.asc;
            else { cur.col = col; cur.asc = (col === 'codigo'); }
            renderResultadosCombos();
          }
          return;
        }
        const b10Link = e.target.closest('[data-goto-b10]');
        if (b10Link) {
          const code = b10Link.getAttribute('data-goto-b10');
          if (code && code.length === 4) {
            state.vecinos.subTab = 'b10';
            state.vecinos.queryB10 = code;
            const inpB10 = document.getElementById('inputVecinosB10');
            if (inpB10) inpB10.value = code;
            document.querySelectorAll('[data-subtab]').forEach(b => {
              b.classList.toggle('active', b.getAttribute('data-subtab') === 'b10');
            });
            setTab('vecinos');
          }
        }
      });
    }

    const resHistFechaDesde = document.getElementById('resHistFechaDesde');
    if (resHistFechaDesde) {
      resHistFechaDesde.addEventListener('change', (e) => {
        state.resultados.histFechaDesde = e.target.value || '2008-01-01';
        state.resultados.histPage = 1;
        renderResultadosHistorial();
      });
    }

    const resHistSearch = document.getElementById('resHistSearch');
    if (resHistSearch) {
      resHistSearch.addEventListener('input', (e) => {
        state.resultados.histSearch = e.target.value.trim().toLowerCase();
        state.resultados.histPage = 1;
        renderResultadosHistorial();
      });
    }

    const resHistPageSize = document.getElementById('resHistPageSize');
    if (resHistPageSize) {
      resHistPageSize.addEventListener('change', (e) => {
        const v = e.target.value;
        state.resultados.histPageSize = v === 'all' ? 'all' : (parseInt(v, 10) || 100);
        state.resultados.histPage = 1;
        renderResultadosHistorial();
      });
    }

    document.querySelectorAll('#tableResHist th[data-res-hsort]').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-res-hsort');
        if (state.resultados.histSortCol === col) {
          state.resultados.histSortAsc = !state.resultados.histSortAsc;
        } else {
          state.resultados.histSortCol = col;
          state.resultados.histSortAsc = (col === 'idx');
        }
        state.resultados.histPage = 1;
        renderResultadosHistorial();
      });
    });

    const tbodyResHist = document.getElementById('tbodyResHist');
    if (tbodyResHist) {
      tbodyResHist.addEventListener('click', (e) => {
        const b10Link = e.target.closest('[data-goto-b10]');
        if (b10Link) {
          const code = b10Link.getAttribute('data-goto-b10');
          if (code && code.length === 4) {
            state.vecinos.subTab = 'b10';
            state.vecinos.queryB10 = code;
            const inpB10 = document.getElementById('inputVecinosB10');
            if (inpB10) inpB10.value = code;
            document.querySelectorAll('[data-subtab]').forEach(b => {
              b.classList.toggle('active', b.getAttribute('data-subtab') === 'b10');
            });
            setTab('vecinos');
          }
        }
      });
    }

    // Modal Guardar Jugada & Pestaña Mis Jugadas
    setupJugadasEvents();
    setupPermanentesEvents();
    setupAdminSorteosEvents();
  }

  function esUsuarioAdmin() {
    return Boolean(window.AstroAuth && typeof window.AstroAuth.isAdmin === 'function' && window.AstroAuth.isAdmin());
  }

  let adminSorteoEditing = null;

  function abrirModalEditarSorteoAdmin(info) {
    if (!esUsuarioAdmin() || !info || !info.loteria || !info.fecha) return;
    const backdrop = document.getElementById('modalEditarSorteoAdmin');
    if (!backdrop) return;

    const lotBadge = document.getElementById('modalSorteoAdminLoteriaBadge');
    const fecEl = document.getElementById('modalSorteoAdminFecha');
    const numEl = document.getElementById('modalSorteoAdminNumero');
    const sigEl = document.getElementById('modalSorteoAdminSigno');
    const titEl = document.getElementById('modalSorteoAdminTitle');

    adminSorteoEditing = {
      loteria: info.loteria === 'sol' ? 'sol' : 'luna',
      fechaOriginal: info.fecha
    };

    const lotTxt = adminSorteoEditing.loteria === 'sol' ? '☀️ Astro Sol' : '🌙 Astro Luna';
    if (titEl) titEl.textContent = `🛠️ Editar ${lotTxt} (${info.fecha})`;
    if (lotBadge) lotBadge.textContent = lotTxt;
    if (fecEl) fecEl.value = info.fecha;
    if (numEl) numEl.value = String(info.numero || '').replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
    if (sigEl) {
      const sigNorm = normalizarSignoParaCombo(info.signo || '');
      sigEl.value = (sigNorm && sigNorm !== 'TODOS') ? sigNorm : 'Aries';
    }

    backdrop.style.display = 'flex';
    if (numEl) setTimeout(() => { numEl.focus(); numEl.select(); }, 30);
  }

  function cerrarModalEditarSorteoAdmin() {
    const backdrop = document.getElementById('modalEditarSorteoAdmin');
    if (backdrop) backdrop.style.display = 'none';
    adminSorteoEditing = null;
  }

  async function guardarEdicionSorteoAdmin(e) {
    e.preventDefault();
    if (!esUsuarioAdmin() || !adminSorteoEditing) return;

    const fecEl = document.getElementById('modalSorteoAdminFecha');
    const numEl = document.getElementById('modalSorteoAdminNumero');
    const sigEl = document.getElementById('modalSorteoAdminSigno');
    const btn = document.getElementById('btnConfirmarSorteoAdmin');

    const numero = ((numEl && numEl.value) || '').replace(/[^0-9]/g, '');
    if (numero.length !== 4) {
      mostrarToast('El número debe tener exactamente 4 dígitos.', 'error');
      return;
    }
    const nuevaFecha = (fecEl && fecEl.value) || adminSorteoEditing.fechaOriginal;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nuevaFecha)) {
      mostrarToast('La fecha del sorteo no es válida.', 'error');
      return;
    }
    const signo = (sigEl && sigEl.value) || '';
    if (!signo) {
      mostrarToast('Selecciona un signo zodiacal válido.', 'error');
      return;
    }

    const { loteria, fechaOriginal } = adminSorteoEditing;
    if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
    try {
      const res = await apiFetch(
        `/api/admin/sorteos/${encodeURIComponent(loteria)}/${encodeURIComponent(fechaOriginal)}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            numero,
            signo,
            nueva_fecha: nuevaFecha !== fechaOriginal ? nuevaFecha : null
          })
        }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.detail || data.error || 'No se pudo actualizar el resultado');
      }
      cerrarModalEditarSorteoAdmin();
      state.quant.cacheKey = null;
      state.quant.data = null;
      state.quant.fusion4 = null;
      const lotTxt = loteria === 'sol' ? 'Astro Sol' : 'Astro Luna';
      mostrarToast(`Resultado corregido: ${lotTxt} ${nuevaFecha} → #${numero} (${signo})`, 'success');
      await cargarDatos({ forzarPanelAciertos: true });
    } catch (err) {
      mostrarToast(`Error corrigiendo resultado: ${err.message}`, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '💾 Guardar Corrección'; }
    }
  }

  async function eliminarSorteoAdmin(info) {
    if (!esUsuarioAdmin() || !info || !info.loteria || !info.fecha) return;
    const lot = info.loteria === 'sol' ? 'sol' : 'luna';
    const lotTxt = lot === 'sol' ? 'Astro Sol' : 'Astro Luna';
    const ok = window.confirm(
      `¿Eliminar definitivamente el resultado de ${lotTxt} del ${info.fecha} (#${info.numero} ${info.signo || ''}) de la base de datos?\n\nEsta acción recalculará todas las métricas y predictores.`
    );
    if (!ok) return;

    try {
      const res = await apiFetch(
        `/api/admin/sorteos/${encodeURIComponent(lot)}/${encodeURIComponent(info.fecha)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.detail || data.error || 'No se pudo eliminar el resultado');
      }
      state.quant.cacheKey = null;
      state.quant.data = null;
      state.quant.fusion4 = null;
      mostrarToast(`Resultado eliminado: ${lotTxt} ${info.fecha} (#${info.numero})`, 'success');
      await cargarDatos({ forzarPanelAciertos: true });
    } catch (err) {
      mostrarToast(`Error eliminando resultado: ${err.message}`, 'error');
    }
  }

  function setupAdminSorteosEvents() {
    const backdrop = document.getElementById('modalEditarSorteoAdmin');
    const btnCerrar = document.getElementById('btnCerrarModalSorteoAdmin');
    const btnCancelar = document.getElementById('btnCancelarModalSorteoAdmin');
    const form = document.getElementById('formEditarSorteoAdmin');
    if (btnCerrar) btnCerrar.addEventListener('click', cerrarModalEditarSorteoAdmin);
    if (btnCancelar) btnCancelar.addEventListener('click', cerrarModalEditarSorteoAdmin);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cerrarModalEditarSorteoAdmin();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop && backdrop.style.display !== 'none') {
        cerrarModalEditarSorteoAdmin();
      }
    });
    if (form) form.addEventListener('submit', guardarEdicionSorteoAdmin);

    document.addEventListener('click', (e) => {
      const editBtn = e.target.closest('[data-admin-edit-sorteo]');
      if (editBtn) {
        if (!esUsuarioAdmin()) return;
        e.preventDefault();
        e.stopPropagation();
        abrirModalEditarSorteoAdmin({
          loteria: editBtn.getAttribute('data-sorteo-lot'),
          fecha: editBtn.getAttribute('data-sorteo-fecha'),
          numero: editBtn.getAttribute('data-sorteo-num'),
          signo: editBtn.getAttribute('data-sorteo-signo')
        });
        return;
      }

      const delBtn = e.target.closest('[data-admin-del-sorteo]');
      if (delBtn) {
        if (!esUsuarioAdmin()) return;
        e.preventDefault();
        e.stopPropagation();
        eliminarSorteoAdmin({
          loteria: delBtn.getAttribute('data-sorteo-lot'),
          fecha: delBtn.getAttribute('data-sorteo-fecha'),
          numero: delBtn.getAttribute('data-sorteo-num'),
          signo: delBtn.getAttribute('data-sorteo-signo')
        });
      }
    });
  }

  // ============================================================================
  // CARGA DE DATOS
  // ============================================================================

  function cargarScriptOfflineDatos() {
    return new Promise((resolve) => {
      if (window.LOTERIA_DATA) {
        resolve(window.LOTERIA_DATA);
        return;
      }
      const script = document.createElement('script');
      script.src = 'data/loteria_data.js';
      script.onload = () => resolve(window.LOTERIA_DATA || null);
      script.onerror = () => resolve(null);
      document.body.appendChild(script);
    });
  }

  function construirCombinadosDesdeBase(dataObj) {
    if (!dataObj) return [];
    if (Array.isArray(dataObj.combinados) && dataObj.combinados.length > 0) {
      return dataObj.combinados;
    }
    const luna = dataObj.luna || [];
    const sol = dataObj.sol || [];
    const merged = luna.concat(sol);
    merged.sort((a, b) => {
      if (a.f !== b.f) return a.f < b.f ? 1 : -1;
      const wa = a.l === 'luna' ? 2 : 1;
      const wb = b.l === 'luna' ? 2 : 1;
      return wb - wa;
    });
    dataObj.combinados = merged;
    return merged;
  }

  async function cargarDatos(opts = {}) {
    mostrarToast('Cargando registros históricos desde Supabase...', 'info');
    try {
      const res = await apiFetch(`/api/datos?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        state.data = await res.json();
        setOnlineStatus(true, 'Conectado a Supabase');
      } else if (res.status === 401 || res.status === 403) {
        setOnlineStatus(false, 'Sesión requerida');
        return;
      } else {
        throw new Error(`HTTP ${res.status}`);
      }
    } catch (err) {
      setOnlineStatus(false, 'Error de conexión');
      mostrarToast(`No se pudieron cargar los datos: ${err.message}`, 'error');
      return;
    }

    // Construir combinados en memoria (<5ms) si el payload compacto no los duplica
    construirCombinadosDesdeBase(state.data);

    // Invalidar cachés al recargar datos
    state.combinadosConjuntoCache = null;
    state.quant.cacheKey = null;

    actualizarVisibilidadCheckCombinado();
    actualizarMetadataHeader();
    
    // Inicializar por default con el último sorteo de la lotería activa
    const sorteosInit = obtenerSorteosFiltrados();
    if (sorteosInit && sorteosInit.length > 0) {
      if (!state.vecinos.query) {
        state.vecinos.query = sorteosInit[0].n;
        const inputVecinos = document.getElementById('inputVecinos');
        if (inputVecinos) inputVecinos.value = state.vecinos.query;
      }
      if (!state.vecinos.queryB10) {
        state.vecinos.queryB10 = sorteosInit[0].db10 || '';
        const inputVecinosB10 = document.getElementById('inputVecinosB10');
        if (inputVecinosB10) inputVecinosB10.value = state.vecinos.queryB10;
      }
    }

    recalcularYRenderizar();
    setTimeout(() => {
      evaluarYMostrarAciertosUltimos(Boolean(opts && opts.forzarPanelAciertos));
    }, 90);
    await cargarListaPredeterminadaEvaluador(false);
    cargarJugadasUsuario(true);
    cargarJugadasPermanentes(true);
    mostrarToast('Datos cargados exitosamente', 'success');
  }

  function setOnlineStatus(online, mensaje) {
    if (dom.statusDot) {
      dom.statusDot.classList.toggle('offline', !online);
    }
    if (dom.statusText) {
      dom.statusText.textContent = mensaje;
    }
  }

  function actualizarMetadataHeader() {
    if (!state.data || !state.data.metadata) return;
    const m = state.data.metadata;
    if (dom.lastUpdateText) {
      dom.lastUpdateText.textContent = m.generado_el || 'Reciente';
    }
    if (dom.totalDrawsText) {
      const tot = (state.loteria === 'luna') ? m.total_luna :
                  (state.loteria === 'sol') ? m.total_sol : m.total_combinados;
      dom.totalDrawsText.textContent = (tot || 0).toLocaleString();
    }

    const ultObj = (state.loteria === 'luna') ? m.ultimo_luna :
                   (state.loteria === 'sol') ? m.ultimo_sol : obtenerSorteosActivosBase()[0];
    if (ultObj) {
      const bNum = document.getElementById('badgeUltimoSorteoRef');
      if (bNum) bNum.textContent = `${ultObj.n} (${ultObj.s || ''})`;
      const bB10 = document.getElementById('badgeUltimaDB10Ref');
      if (bB10) bB10.textContent = `DB10: ${ultObj.db10 || '-'}`;
    }
  }

  // ============================================================================
  // GESTIÓN DE ESTADO Y FILTRADO
  // ============================================================================

  function setLoteria(tipo) {
    state.loteria = tipo;
    [dom.btnLuna, dom.btnSol, dom.btnComb].forEach(b => b.classList.remove('active'));
    if (tipo === 'luna') dom.btnLuna.classList.add('active');
    else if (tipo === 'sol') dom.btnSol.classList.add('active');
    else dom.btnComb.classList.add('active');
    const mobileLotBadge = document.getElementById('mobileHeaderLotBadge');
    if (mobileLotBadge) {
      mobileLotBadge.textContent = tipo === 'luna' ? '🌙' : (tipo === 'sol' ? '☀️' : '⚡');
    }

    // Cambiar sugeridos en vecinos al último sorteo de la nueva lotería seleccionada
    const sorteos = obtenerSorteosFiltrados();
    if (sorteos && sorteos.length > 0) {
      state.vecinos.query = sorteos[0].n;
      state.vecinos.queryB10 = sorteos[0].db10 || '';
      const inputVecinos = document.getElementById('inputVecinos');
      if (inputVecinos) inputVecinos.value = state.vecinos.query;
      const inputVecinosB10 = document.getElementById('inputVecinosB10');
      if (inputVecinosB10) inputVecinosB10.value = state.vecinos.queryB10;
    }

    actualizarVisibilidadCheckCombinado();
    actualizarMetadataHeader();
    recalcularYRenderizar();
  }

  function actualizarVisibilidadCheckCombinado() {
    const esCombinado = state.loteria === 'combinados';
    const wraps = [
      document.getElementById('wrapCheckDistConjunto'),
      document.getElementById('wrapCheckDistConjuntoTabDist')
    ];
    wraps.forEach(el => {
      if (el) el.style.display = esCombinado ? 'inline-flex' : 'none';
    });
    const checks = [
      document.getElementById('checkDistConjunto'),
      document.getElementById('checkDistConjuntoTabDist')
    ];
    checks.forEach(chk => {
      if (chk) chk.checked = state.combinadoDistEnConjunto;
    });
  }

  function setCombinadoDistEnConjunto(enConjunto) {
    state.combinadoDistEnConjunto = Boolean(enConjunto);
    actualizarVisibilidadCheckCombinado();

    if (state.loteria === 'combinados') {
      const sorteos = obtenerSorteosFiltrados();
      if (sorteos && sorteos.length > 0) {
        state.vecinos.queryB10 = sorteos[0].db10 || '';
        const inputVecinosB10 = document.getElementById('inputVecinosB10');
        if (inputVecinosB10) inputVecinosB10.value = state.vecinos.queryB10;
      }
      actualizarMetadataHeader();
      recalcularYRenderizar();
      mostrarToast(
        state.combinadoDistEnConjunto
          ? 'Distancias calculadas en conjunto (sorteo a sorteo)'
          : 'Distancias calculadas por lotería individual (Luna vs Luna, Sol vs Sol)',
        'info'
      );
    }
  }

  function setTab(tabId) {
    state.tab = tabId;
    document.querySelectorAll('.nav-item[data-tab]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
    });
    document.querySelectorAll('.tab-pane').forEach(p => {
      p.classList.toggle('active', p.id === 'tab-' + tabId);
    });

    // Actualizar títulos de header
    const titulos = {
      kpis: ['Visión General & KPIs', 'Resumen ejecutivo de métricas clave y últimos sorteos'],
      cifras4: ['Análisis 4 Cifras (0000-9999)', 'Radiografía completa de números de 4 dígitos, atrasos y frecuencias (Hoja 4C)'],
      cifras3: ['Análisis 3 Cifras (000-999)', 'Comportamiento de los 3 Primeros y 3 Últimos dígitos (Hoja 3C)'],
      cifras2: ['Análisis 2 Cifras (00-99)', 'Comportamiento de los 2 Primeros, Centro y 2 Últimos (Hoja 2C)'],
      cifras1: ['Análisis 1 Cifra (0-9)', 'Frecuencia y atrasos posicionales con Score Ponderado (Hoja 1C)'],
      matrices: ['Matrices de Posición y Calor', 'Distribución porcentual por dígitos y ventanas de 10, 100, 1000 días (Hoja Matrices)'],
      distancias: ['Distancias & Base 10', 'Saltos modulares, tuplas repetidas y patrones en Base 10 (Hojas Distancias)'],
      resultados: ['Análisis de Resultados & Umbrales', 'Top 10 por posición, combinaciones 2D/3D/4D sobre umbral y días s/s (Números y Distancias Base 10)'],
      vecinos: ['Buscador de Vecinos (Números y Distancias Base 10)', 'Historial de transiciones con sorteo anterior, posterior e intervalos (Hoja anterior_proximo y Base 10)'],
      evaluador: ['Radiografía de Apuestas', 'Evaluador rápido de listas de números con score estadístico (tabla_analisis_numeros.py)'],
      pronosticos: ['Pronósticos & Proyecciones', 'Modelado algorítmico combinando calor reciente, distancias y atrasos óptimos'],
      secuencial: ['Predictor Secuencial', 'Análisis de patrones hacia atrás (N-gramas) y predicción según repeticiones históricas'],
      polinomico: ['Predictor Polinómico + Híbrido Secuencial', 'Modelado de dígitos en aumento modular (Base 10) con 4 fórmulas polinómicas + F5 Híbrida Secuencial'],
      adaptativo: ['Predictor Adaptativo & Módulo Semanal', 'Ensamble bayesiano día a día (10 expertos + contexto Sol↔Luna) y proyecciones por rango de días'],
      mixto: ['Predictor Mixto de Alta Probabilidad', 'Fusión multi-motor (Normal × Base 10) basada en auditoría completa: 2 bloques sin signo (16/16 cobertura) + 1 bloque con signo'],
      quant: ['Laboratorio Cuantitativo & ML', 'Auditoría forense (χ², FDR, CUSUM), Arena Walk-Forward de 6 modelos y Cartera Óptima 2C/3C'],
      jugadas: ['Mis Jugadas & Comparador de Aciertos', 'Registros guardados por usuario, verificación contra resultados reales y exportación TXT en bloques de 4 (máx. 5 bloques/archivo)']
    };

    if (titulos[tabId]) {
      dom.pageTitle.textContent = titulos[tabId][0];
      dom.pageSub.textContent = titulos[tabId][1];
    }

    renderTabActual();
  }

  function obtenerSorteosActivosBase() {
    if (!state.data) return [];
    if (state.loteria === 'combinados' && state.combinadoDistEnConjunto) {
      if (!state.combinadosConjuntoCache) {
        const rawComb = state.data.combinados || [];
        state.combinadosConjuntoCache = (typeof AstroEngine.recalcularMetricasEnConjunto === 'function')
          ? AstroEngine.recalcularMetricasEnConjunto(rawComb)
          : rawComb;
      }
      return state.combinadosConjuntoCache;
    }
    return state.data[state.loteria] || [];
  }

  function obtenerSorteosFiltrados() {
    let list = obtenerSorteosActivosBase();
    if (state.timeWindow !== 'all') {
      const dias = parseInt(state.timeWindow, 10);
      list = list.slice(0, dias);
    }
    return list;
  }

  // Helpers universales de Distancias Base 10 para los 5 predictores
  function obtenerSerieParaPredictor(sorteosReal, modo) {
    if (modo === 'base10' && AstroEngine && typeof AstroEngine.construirSerieBase10 === 'function') {
      return AstroEngine.construirSerieBase10(sorteosReal);
    }
    return sorteosReal;
  }

  function proyectarNumSiBase10(predStr, baseNum, modo) {
    const clean = String(predStr || '0000').replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
    if (modo === 'base10' && AstroEngine && typeof AstroEngine.sumarDB10ANumero === 'function') {
      return {
        numero: AstroEngine.sumarDB10ANumero(baseNum, clean),
        db10: clean
      };
    }
    return { numero: clean, db10: null };
  }

  function proyectarSliceSiBase10(sliceStr, baseNum, startPos, modo) {
    const clean = String(sliceStr || '').replace(/[^0-9]/g, '');
    if (modo === 'base10' && AstroEngine && typeof AstroEngine.sumarSliceDB10 === 'function') {
      return {
        valor: AstroEngine.sumarSliceDB10(baseNum, clean, startPos),
        db10: clean
      };
    }
    return { valor: clean, db10: null };
  }

  function renderDB10Sub(db10, baseNum, resNum, inline = false) {
    if (!db10) return '';
    const tip = baseNum && resNum
      ? `title="Valor actual #${baseNum} + Distancia Base 10 (${db10}) = #${resNum} (mod 10)"`
      : 'title="Distancia Base 10 predicha"';
    if (inline) {
      return `<span class="db10-pred-sub-inline" ${tip}>DB10: ${db10}</span>`;
    }
    return `<div class="db10-pred-sub" ${tip}><span>📐</span><span>DB10: ${db10}</span></div>`;
  }

  function renderBannerBase10(elId, activo, baseSorteo, extraTxt = '') {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!activo || !baseSorteo) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'flex';
    const bNum = baseSorteo.n || '----';
    const bDb10 = baseSorteo.db10 || '----';
    const bFecha = baseSorteo.f ? formatearFechaHumana(baseSorteo.f) : '';
    el.innerHTML = `
      <div>
        <strong>📐 Modo Distancias Base 10 activo</strong> &bull;
        Valor actual base: <code>#${bNum}</code>
        <span style="color:var(--text-muted);">(${bFecha} · DB10 actual: ${bDb10})</span>
        ${extraTxt ? `<span style="margin-left:0.4rem;color:var(--accent-cyan);">${extraTxt}</span>` : ''}
      </div>
      <div style="font-size:0.75rem;color:var(--text-muted);">
        Principal = <code>(#${bNum} + DB10) mod 10</code> &bull; Debajo: distancia DB10 predicha
      </div>
    `;
  }

  function recalcularYRenderizar() {
    // Invalidar caché perezosa: cada pestaña calcula solo lo que necesita al renderizarse
    state.calculos = {};
    state.quant.cacheKey = null;
    renderTabActual();
  }

  function ensureCalculosParaTab(tabId) {
    const sorteos = obtenerSorteosFiltrados();
    if (!sorteos.length) return;

    if ((tabId === 'kpis' || tabId === 'cifras4') && !state.calculos.cifras4) {
      state.calculos.cifras4 = AstroEngine.computeCifras4(sorteos);
    }
    if (tabId === 'cifras3' && !state.calculos.cifras3) {
      state.calculos.cifras3 = AstroEngine.computeCifras3(sorteos);
    }
    if (tabId === 'cifras2' && !state.calculos.cifras2) {
      state.calculos.cifras2 = AstroEngine.computeCifras2(sorteos);
    }
    if (tabId === 'cifras1' && !state.calculos.cifras1) {
      state.calculos.cifras1 = AstroEngine.computeCifras1(sorteos);
    }
    if (tabId === 'matrices' && !state.calculos.matrices) {
      state.calculos.matrices = AstroEngine.computeMatrices(sorteos);
    }
    if (tabId === 'distancias' && !state.calculos.distancias) {
      state.calculos.distancias = AstroEngine.computeDistancias(sorteos);
    }
    if (tabId === 'resultados' && !state.calculos.resultados) {
      if (typeof AstroEngine.computeAnalisisResultados === 'function') {
        state.calculos.resultados = AstroEngine.computeAnalisisResultados(sorteos, {
          modo: state.resultados.modo,
          loteria: state.loteria,
          cantidadDias: state.resultados.cantidadDias,
          ordenarPor: state.resultados.ordenarPor,
          umbralesCustom: state.resultados.umbralesCustom
        });
      }
    }
    if (tabId === 'pronosticos' && !state.calculos.pronosticos) {
      const modoP = state.pronosticos.modo || 'numeros';
      const maxIdxP = Math.max(0, Math.min(99, sorteos.length - 20));
      const tIdxP = Math.max(0, Math.min(state.pronosticos.targetIdx || 0, maxIdxP));
      state.pronosticos.targetIdx = tIdxP;
      const sorteosP = tIdxP > 0 ? sorteos.slice(tIdxP) : sorteos;
      const serieP = obtenerSerieParaPredictor(sorteosP, modoP);
      state.calculos.pronosticosModo = modoP;
      state.calculos.pronosticosBaseSorteo = sorteosP[0] || sorteos[0] || null;
      state.calculos.pronosticosRealNext = tIdxP > 0 ? (sorteos[tIdxP - 1] || null) : null;
      state.calculos.pronosticos = AstroEngine.computePronosticos(serieP);
      if (typeof AstroEngine.computePronosticosJEV === 'function') {
        state.calculos.pronosticosJEV = AstroEngine.computePronosticosJEV(serieP);
      }
      if (typeof AstroEngine.computePronosticosJEVPrimeras === 'function') {
        state.calculos.pronosticosJEVPrimeras = AstroEngine.computePronosticosJEVPrimeras(serieP);
      }
      if (typeof AstroEngine.computePronosticosJEVSignos === 'function') {
        state.calculos.pronosticosJEVSignos = AstroEngine.computePronosticosJEVSignos(sorteosP);
      }
      if (typeof AstroEngine.computeCombinacionesTop5 === 'function') {
        state.calculos.combinacionesTop5 = AstroEngine.computeCombinacionesTop5(
          serieP,
          state.calculos.pronosticosJEVPrimeras,
          state.calculos.pronosticosJEV,
          state.calculos.pronosticosJEVSignos
        );
      }
    }
    if (tabId === 'secuencial') {
      const modoS = state.secuencial.modo || 'numeros';
      const serieS = obtenerSerieParaPredictor(sorteos, modoS);
      const tIdx = Math.min(state.secuencial.targetIdx || 0, Math.max(0, serieS.length - 4));
      state.calculos.secuencialModo = modoS;
      state.calculos.secuencialBaseSorteo = sorteos[tIdx] || sorteos[0] || null;
      state.calculos.secuencialRealNext = tIdx > 0 ? sorteos[tIdx - 1] : null;
      if (!state.calculos.secuencial && typeof AstroEngine.computePredictorSecuencial === 'function') {
        state.calculos.secuencial = AstroEngine.computePredictorSecuencial(
          serieS,
          tIdx,
          state.secuencial.maxDepth
        );
      }
      if (!state.calculos.top8Convergencia && typeof AstroEngine.computeConvergenciaEntropica === 'function') {
        state.calculos.top8Convergencia = AstroEngine.computeConvergenciaEntropica(
          serieS,
          tIdx
        );
      }
      if (!state.calculos.diamanteSecuencial && typeof AstroEngine.computeDiamanteEntropico === 'function') {
        state.calculos.diamanteSecuencial = AstroEngine.computeDiamanteEntropico(
          serieS,
          tIdx,
          { isBase10Series: modoS === 'base10' }
        );
      }
      if (!state.calculos.platinoSecuencial && typeof AstroEngine.computePlatinoAutocalibrado === 'function') {
        state.calculos.platinoSecuencial = AstroEngine.computePlatinoAutocalibrado(
          sorteos,
          tIdx,
          { modo: modoS }
        );
      }
      if (modoS === 'base10' && !state.calculos.secuencialFusionB10 && typeof AstroEngine.computeFusionSecuencialNormalYBase10 === 'function') {
        state.calculos.secuencialFusionB10 = AstroEngine.computeFusionSecuencialNormalYBase10(sorteos, tIdx);
      }
    }
    if (tabId === 'polinomico' && !state.calculos.polinomico) {
      if (window.AstroPolynomial && typeof window.AstroPolynomial.computePredictorPolinomico === 'function') {
        const modoPoly = state.polinomico.modo || 'numeros';
        const seriePoly = obtenerSerieParaPredictor(sorteos, modoPoly);
        const tIdx = Math.min(state.polinomico.targetIdx || 0, Math.max(0, seriePoly.length - (state.polinomico.windowSize || 5) - 1));
        state.calculos.polinomicoModo = modoPoly;
        state.calculos.polinomicoBaseSorteo = sorteos[tIdx] || sorteos[0] || null;
        state.calculos.polinomicoRealNext = tIdx > 0 ? sorteos[tIdx - 1] : null;
        state.calculos.polinomico = window.AstroPolynomial.computePredictorPolinomico(
          seriePoly,
          tIdx,
          state.polinomico.windowSize
        );
      }
    }
    if (tabId === 'adaptativo' && !state.calculos.adaptativo) {
      if (window.AstroAdaptive && typeof window.AstroAdaptive.compute === 'function') {
        const modoAdp = state.adaptativo.modo || 'numeros';
        const serieAdp = obtenerSerieParaPredictor(sorteos, modoAdp);
        const otraRaw = state.data
          ? (state.loteria === 'luna' ? state.data.sol : (state.loteria === 'sol' ? state.data.luna : null))
          : null;
        const otra = (otraRaw && modoAdp === 'base10') ? obtenerSerieParaPredictor(otraRaw, 'base10') : otraRaw;
        const tIdx = Math.min(state.adaptativo.targetIdx || 0, Math.max(0, serieAdp.length - 60));
        state.calculos.adaptativoModo = modoAdp;
        state.calculos.adaptativoBaseSorteo = sorteos[tIdx] || sorteos[0] || null;
        state.calculos.adaptativoRealNext = tIdx > 0 ? sorteos[tIdx - 1] : null;
        state.calculos.adaptativo = window.AstroAdaptive.compute(serieAdp, {
          targetIdx: tIdx,
          loteria: state.loteria,
          otra: otra,
          horizonte: state.adaptativo.horizonte
        });
      }
    }
    if (tabId === 'mixto' && !state.calculos.mixto) {
      if (window.AstroMixto && typeof window.AstroMixto.compute === 'function') {
        const otra = state.data
          ? (state.loteria === 'luna' ? state.data.sol : (state.loteria === 'sol' ? state.data.luna : null))
          : null;
        state.calculos.mixto = window.AstroMixto.compute(sorteos, {
          targetIdx: state.mixto.targetIdx || 0,
          loteria: state.loteria,
          otra: otra,
          signoModo: state.mixto.signoModo || '8x_top'
        });
      }
    }
  }

  function renderTabActual() {
    ensureCalculosParaTab(state.tab);
    switch (state.tab) {
      case 'kpis': renderKPIs(); break;
      case 'cifras4': renderCifras4(); break;
      case 'cifras3': renderCifras3(); break;
      case 'cifras2': renderCifras2(); break;
      case 'cifras1': renderCifras1(); break;
      case 'matrices': renderMatrices(); break;
      case 'distancias': renderDistancias(); break;
      case 'resultados': renderResultados(); break;
      case 'vecinos': renderVecinos(); break;
      case 'evaluador': renderEvaluador(); break;
      case 'pronosticos': renderPronosticos(); break;
      case 'secuencial': renderSecuencial(); break;
      case 'polinomico': renderPolinomico(); break;
      case 'adaptativo': renderAdaptativo(); break;
      case 'mixto': renderMixto(); break;
      case 'quant': cargarYRenderizarQuant(false); break;
      case 'jugadas': cargarYRenderizarJugadas(); break;
    }
  }

  // ============================================================================
  // RENDERS DE VISTAS INDIVIDUALES
  // ============================================================================

  // 1. KPIs & Visión General
  function renderKPIs() {
    const sorteos = obtenerSorteosFiltrados();
    if (!sorteos.length) return;
    const ultimo = sorteos[0];
    const anterior = sorteos[1];

    // Banner de Último Sorteo
    const banner = document.getElementById('lastDrawBanner');
    if (banner) {
      banner.innerHTML = `
        <div class="draw-info">
          <h3>ÚLTIMO RESULTADO REGISTRADO</h3>
          <div class="draw-date">${formatearFechaHumana(ultimo.f)} &bull; ${ultimo.l.toUpperCase()}</div>
        </div>
        <div class="draw-balls">
          <div class="ball">${ultimo.d[0]}</div>
          <div class="ball">${ultimo.d[1]}</div>
          <div class="ball">${ultimo.d[2]}</div>
          <div class="ball">${ultimo.d[3]}</div>
          <div class="sign-badge">${renderSignoWithIcon(ultimo.s, 18)}</div>
        </div>
        <div class="draw-calcs">
          ${state.loteria === 'combinados'
            ? `<div class="draw-calcs-mode">${state.combinadoDistEnConjunto ? '⚡ En conjunto (sorteo a sorteo)' : '🔀 Por lotería individual'}</div>`
            : ''}
          <div>Calc_Diferencias: <code>${ultimo.c.join('-')}</code></div>
          <div>Distancias (0-5): <code>${ultimo.dist.join('-')}</code></div>
          <div>Distancia Base10: <code>${ultimo.db10}</code></div>
        </div>
      `;
    }

    // Tarjetas KPI
    const c4 = state.calculos.cifras4 || [];
    const nuncaSalieron = c4.filter(x => x.freq === 0).length;
    const salieronAlgunaVez = 10000 - nuncaSalieron;

    // Número más caliente en 4C
    const masCaliente4C = c4.slice().sort((a, b) => b.freq - a.freq)[0];
    // Número más atrasado en 4C (de los que han salido)
    const salidos = c4.filter(x => x.freq > 0);
    const masAtrasado4C = salidos.slice().sort((a, b) => b.sorteosAtraso - a.sorteosAtraso)[0];

    document.getElementById('kpiTotalSorteos').textContent = sorteos.length.toLocaleString();
    document.getElementById('kpiNumerosSinSalir').textContent = nuncaSalieron.toLocaleString();
    document.getElementById('kpiPctCobertura').textContent = ((salieronAlgunaVez / 10000) * 100).toFixed(1) + '%';
    
    if (masCaliente4C) {
      document.getElementById('kpiMasCaliente').textContent = masCaliente4C.num;
      document.getElementById('kpiMasCalienteSub').textContent = `${masCaliente4C.freq} veces`;
    }
    if (masAtrasado4C) {
      document.getElementById('kpiMasAtrasado').textContent = masAtrasado4C.num;
      document.getElementById('kpiMasAtrasadoSub').textContent = `Hace ${masAtrasado4C.sorteosAtraso} sorteos (${masAtrasado4C.diasAtraso} días)`;
    }

    // Tabla de Últimos Sorteos (Desglose Analítico Completo)
    const tbodyUltimos = document.getElementById('tbodyUltimos10');
    if (tbodyUltimos) {
      const limit = (state.ultimos && state.ultimos.limit) ? state.ultimos.limit : 10;
      const items = sorteos.slice(0, limit);

      // Actualizar título y contador
      const titleEl = document.getElementById('titleUltimosSorteos');
      if (titleEl) {
        titleEl.textContent = limit >= sorteos.length
          ? `Todos los Sorteos (${sorteos.length.toLocaleString()}) — Desglose Analítico Completo`
          : `Últimos ${items.length} Sorteos (Desglose Analítico Completo)`;
      }
      const countEl = document.getElementById('countUltimosSorteos');
      if (countEl) {
        countEl.textContent = `Mostrando ${items.length.toLocaleString()} de ${sorteos.length.toLocaleString()}`;
      }

      const isAdmin = esUsuarioAdmin();
      const thAdminUlt = document.getElementById('thUltimosAdminAccion');
      if (thAdminUlt) thAdminUlt.style.display = isAdmin ? '' : 'none';

      tbodyUltimos.innerHTML = items.map((s, idx) => {
        const lotItem = (s.l === 'sol' || s.l === 'luna') ? s.l : (state.loteria === 'sol' ? 'sol' : 'luna');
        const sigSafe = String(s.s || '').replace(/"/g, '&quot;');
        const adminCell = isAdmin
          ? `<td style="text-align:center;white-space:nowrap;">
              <div style="display:inline-flex;gap:0.25rem;align-items:center;">
                <button type="button" class="btn-action" data-admin-edit-sorteo="1" data-sorteo-lot="${lotItem}" data-sorteo-fecha="${s.f}" data-sorteo-num="${s.n}" data-sorteo-signo="${sigSafe}" style="padding:0.18rem 0.45rem;font-size:0.74rem;color:var(--accent-cyan);" title="Editar este resultado (Admin)">✏️</button>
                <button type="button" class="btn-action" data-admin-del-sorteo="1" data-sorteo-lot="${lotItem}" data-sorteo-fecha="${s.f}" data-sorteo-num="${s.n}" data-sorteo-signo="${sigSafe}" style="padding:0.18rem 0.45rem;font-size:0.74rem;color:var(--accent-rose);" title="Eliminar este resultado (Admin)">🗑️</button>
              </div>
            </td>`
          : '';
        return `
        <tr>
          <td><span class="col-mono">${s.f}</span></td>
          <td><span class="badge ${lotItem === 'luna' ? 'badge-info' : 'badge-warning'}">${lotItem.toUpperCase()}</span></td>
          <td><span class="number-pill">${s.n}</span></td>
          <td><span class="sign-badge" style="padding:0.2rem 0.5rem;font-size:0.75rem;">${renderSignoWithIcon(s.s, 14)}</span></td>
          <td class="col-mono">${s.d[0]} | ${s.d[1]} | ${s.d[2]} | ${s.d[3]}</td>
          <td class="col-mono">${s.c.join('-')}</td>
          <td class="col-mono">${s.dist.join('-')}</td>
          <td class="col-mono">${s.db10}</td>
          ${adminCell}
        </tr>
      `;
      }).join('');
    }
  }

  // 2. Análisis 4 Cifras (Hoja 4C)
  function renderCifras4() {
    let data = state.calculos.cifras4 || [];
    const cfg = state.cifras4;

    // Filtros
    if (cfg.search) {
      data = data.filter(x => x.num.includes(cfg.search));
    }
    if (cfg.filterNever) {
      data = data.filter(x => x.freq === 0);
    } else if (cfg.hideNever) {
      data = data.filter(x => x.freq > 0);
    }

    // Ordenamiento
    data = data.slice().sort((a, b) => {
      let va = a[cfg.sortCol], vb = b[cfg.sortCol];
      if (va === null || va === undefined) va = '';
      if (vb === null || vb === undefined) vb = '';
      if (typeof va === 'string') return cfg.sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return cfg.sortAsc ? va - vb : vb - va;
    });

    updateSortHeaderIcons('tableCifras4', cfg);

    // Paginación
    const total = data.length;
    const totalPages = Math.ceil(total / cfg.pageSize) || 1;
    cfg.page = Math.min(cfg.page, totalPages);
    const start = (cfg.page - 1) * cfg.pageSize;
    const pageItems = data.slice(start, start + cfg.pageSize);

    // Contadores
    const countInfo = document.getElementById('countCifras4');
    if (countInfo) countInfo.textContent = `Mostrando ${start + 1}-${Math.min(start + cfg.pageSize, total)} de ${total} registros`;

    const tbody = document.getElementById('tbodyCifras4');
    if (tbody) {
      tbody.innerHTML = pageItems.map(item => `
        <tr>
          <td><span class="number-pill">${item.num}</span></td>
          <td class="col-mono">${item.freq}</td>
          <td class="col-mono">${item.freq === 0 ? '<span class="badge badge-warning">NUNCA</span>' : item.diasAtraso + ' días'}</td>
          <td class="col-mono">${item.freq === 0 ? '-' : item.sorteosAtraso + ' sorteos'}</td>
          <td>${item.ultimaFecha || '<span style="color:var(--text-dim)">Sin registro</span>'}</td>
          <td class="col-mono">${item.freq10}</td>
          <td class="col-mono">${item.freq100}</td>
          <td class="col-mono">${item.freq1000}</td>
        </tr>
      `).join('');
    }

    renderPaginationControls('paginationCifras4', cfg, totalPages, renderCifras4);
  }

  // Helpers de ordenamiento de cabeceras de tablas
  function bindSortableTable(tableId, cfg, renderFn, ascDefaultCols = []) {
    const table = document.getElementById(tableId);
    if (!table) return;
    table.querySelectorAll('th.sortable-th').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-sort');
        if (!col) return;
        if (cfg.sortCol === col) {
          cfg.sortAsc = !cfg.sortAsc;
        } else {
          cfg.sortCol = col;
          cfg.sortAsc = ascDefaultCols.includes(col);
        }
        if (typeof cfg.page === 'number') cfg.page = 1;
        renderFn();
      });
    });
  }

  function updateSortHeaderIcons(tableId, cfg) {
    const table = document.getElementById(tableId);
    if (!table) return;
    table.querySelectorAll('th.sortable-th').forEach(th => {
      const col = th.getAttribute('data-sort');
      const icon = th.querySelector('.sort-icon');
      if (col === cfg.sortCol) {
        th.classList.add('active-sort');
        if (icon) icon.textContent = cfg.sortAsc ? '▲' : '▼';
      } else {
        th.classList.remove('active-sort');
        if (icon) icon.textContent = '↕';
      }
    });
  }

  // 3. Análisis 3 Cifras (Hoja 3C)
  function renderCifras3() {
    let data = state.calculos.cifras3 || [];
    const cfg = state.cifras3;

    if (cfg.search) {
      data = data.filter(x => x.num.includes(cfg.search));
    }

    data = data.slice().sort((a, b) => {
      let va = a[cfg.sortCol], vb = b[cfg.sortCol];
      if (typeof va === 'string') return cfg.sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return cfg.sortAsc ? va - vb : vb - va;
    });

    updateSortHeaderIcons('tableCifras3', cfg);

    const total = data.length;
    const totalPages = Math.ceil(total / cfg.pageSize) || 1;
    cfg.page = Math.min(cfg.page, totalPages);
    const start = (cfg.page - 1) * cfg.pageSize;
    const pageItems = data.slice(start, start + cfg.pageSize);

    const tbody = document.getElementById('tbodyCifras3');
    if (tbody) {
      tbody.innerHTML = pageItems.map(item => `
        <tr>
          <td><span class="number-pill">${item.num}</span></td>
          <td class="col-mono">${item.freqIni}</td>
          <td class="col-mono">${item.diasIni} días (${item.atrasoIni} sort.)</td>
          <td class="col-mono" style="border-left:1px solid var(--border-subtle);">${item.freqFin}</td>
          <td class="col-mono">${item.diasFin} días (${item.atrasoFin} sort.)</td>
        </tr>
      `).join('');
    }

    renderPaginationControls('paginationCifras3', cfg, totalPages, renderCifras3);
  }

  // 4. Análisis 2 Cifras (Hoja 2C)
  function renderCifras2() {
    let data = state.calculos.cifras2 || [];
    const cfg = state.cifras2;

    if (cfg.search) {
      data = data.filter(x => x.num.includes(cfg.search));
    }

    data = data.slice().sort((a, b) => {
      let va = a[cfg.sortCol], vb = b[cfg.sortCol];
      if (typeof va === 'string') return cfg.sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      return cfg.sortAsc ? va - vb : vb - va;
    });

    updateSortHeaderIcons('tableCifras2', cfg);

    const total = data.length;
    const totalPages = Math.ceil(total / cfg.pageSize) || 1;
    cfg.page = Math.min(cfg.page, totalPages);
    const start = (cfg.page - 1) * cfg.pageSize;
    const pageItems = data.slice(start, start + cfg.pageSize);

    const tbody = document.getElementById('tbodyCifras2');
    if (tbody) {
      tbody.innerHTML = pageItems.map(item => `
        <tr>
          <td><span class="number-pill">${item.num}</span></td>
          <td class="col-mono">${item.freqIni}</td>
          <td class="col-mono">${item.diasIni}d <span style="font-size:0.7rem;color:var(--text-dim)">(${item.atrasoIni}s)</span></td>
          <td class="col-mono" style="border-left:1px solid var(--border-subtle);">${item.freqMid}</td>
          <td class="col-mono">${item.diasMid}d <span style="font-size:0.7rem;color:var(--text-dim)">(${item.atrasoMid}s)</span></td>
          <td class="col-mono" style="border-left:1px solid var(--border-subtle);">${item.freqFin}</td>
          <td class="col-mono">${item.diasFin}d <span style="font-size:0.7rem;color:var(--text-dim)">(${item.atrasoFin}s)</span></td>
          <td class="col-mono" style="border-left:1px solid var(--border-subtle);font-weight:700;color:var(--accent-cyan)">${item.totalFreq}</td>
        </tr>
      `).join('');
    }

    renderPaginationControls('paginationCifras2', cfg, totalPages, renderCifras2);
  }

  // Helper de badge de atraso para 1 Cifra (verde si muy reciente, rojo si muy atrasado)
  function renderAtraso1CBadge(posData) {
    const atraso = posData.atraso;
    const dias = posData.dias;
    if (atraso <= 2) {
      const title = atraso === 0 ? 'Salió en el último sorteo' : `Muy reciente (${atraso} sorteos)`;
      return `<span class="delay-badge delay-recent" title="${title}"><span class="delay-dot"></span>${dias}d <span class="delay-sub">(${atraso}s)</span></span>`;
    }
    if (atraso >= 15) {
      return `<span class="delay-badge delay-overdue" title="Muy atrasado (${atraso} sorteos)"><span class="delay-dot"></span>${dias}d <span class="delay-sub">(${atraso}s)</span></span>`;
    }
    return `${dias}d <span style="font-size:0.7rem;color:var(--text-dim)">(${atraso}s)</span>`;
  }

  function getSortVal1C(item, col) {
    if (col === 'num') return parseInt(item.num, 10);
    const m = col.match(/^p([0-3])_(freq|atraso|score|dias)$/);
    if (m) {
      const posIdx = parseInt(m[1], 10);
      const metric = m[2];
      return item.pos[posIdx][metric] ?? 0;
    }
    return 0;
  }

  // 5. Análisis 1 Cifra (Hoja 1C)
  function renderCifras1() {
    let data = state.calculos.cifras1 || [];
    const cfg = state.cifras1;

    data = data.slice().sort((a, b) => {
      const va = getSortVal1C(a, cfg.sortCol);
      const vb = getSortVal1C(b, cfg.sortCol);
      return cfg.sortAsc ? va - vb : vb - va;
    });

    updateSortHeaderIcons('tableCifras1', cfg);

    const tbody = document.getElementById('tbodyCifras1');
    if (!tbody) return;

    tbody.innerHTML = data.map(item => `
      <tr>
        <td><div class="ball" style="width:36px;height:36px;font-size:1.1rem;margin:auto;">${item.num}</div></td>
        <!-- Posición 1 -->
        <td class="col-mono">${item.pos[0].freq}</td>
        <td class="col-mono">${renderAtraso1CBadge(item.pos[0])}</td>
        <td class="col-mono"><span class="kpi-badge badge-primary">${item.pos[0].score.toFixed(1)}%</span></td>
        <!-- Posición 2 -->
        <td class="col-mono" style="border-left:1px solid var(--border-subtle);">${item.pos[1].freq}</td>
        <td class="col-mono">${renderAtraso1CBadge(item.pos[1])}</td>
        <td class="col-mono"><span class="kpi-badge badge-primary">${item.pos[1].score.toFixed(1)}%</span></td>
        <!-- Posición 3 -->
        <td class="col-mono" style="border-left:1px solid var(--border-subtle);">${item.pos[2].freq}</td>
        <td class="col-mono">${renderAtraso1CBadge(item.pos[2])}</td>
        <td class="col-mono"><span class="kpi-badge badge-primary">${item.pos[2].score.toFixed(1)}%</span></td>
        <!-- Posición 4 -->
        <td class="col-mono" style="border-left:1px solid var(--border-subtle);">${item.pos[3].freq}</td>
        <td class="col-mono">${renderAtraso1CBadge(item.pos[3])}</td>
        <td class="col-mono"><span class="kpi-badge badge-primary">${item.pos[3].score.toFixed(1)}%</span></td>
      </tr>
    `).join('');
  }

  // 6. Matrices de Posición y Calor
  function renderMatrices() {
    const matricesObj = state.calculos.matrices;
    if (!matricesObj) return;
    const v = state.matrices.ventana;
    const info = matricesObj[v] || matricesObj[100];
    if (!info) return;

    // Renderizar tabla Heatmap
    const tbody = document.getElementById('tbodyMatrices');
    if (tbody) {
      tbody.innerHTML = info.matriz.map(row => `
        <tr>
          <td style="text-align:center;"><span class="ball" style="width:32px;height:32px;font-size:1rem;margin:auto;">${row.digito}</span></td>
          <td><div class="heatmap-cell" style="${getHeatCellStyle(row.pct1)}">${row.pos1} <span class="cell-subtext">${row.pct1.toFixed(1)}%</span></div></td>
          <td><div class="heatmap-cell" style="${getHeatCellStyle(row.pct2)}">${row.pos2} <span class="cell-subtext">${row.pct2.toFixed(1)}%</span></div></td>
          <td><div class="heatmap-cell" style="${getHeatCellStyle(row.pct3)}">${row.pos3} <span class="cell-subtext">${row.pct3.toFixed(1)}%</span></div></td>
          <td><div class="heatmap-cell" style="${getHeatCellStyle(row.pct4)}">${row.pos4} <span class="cell-subtext">${row.pct4.toFixed(1)}%</span></div></td>
        </tr>
      `).join('');
    }

    // Renderizar Ranking de Pares (Pos 3 y 4)
    const tbodyPares = document.getElementById('tbodyParesRanking');
    if (tbodyPares && info.paresRanking) {
      tbodyPares.innerHTML = info.paresRanking.slice(0, 15).map((p, idx) => `
        <tr>
          <td><span class="badge ${idx < 3 ? 'badge-warning' : 'badge-primary'}">#${idx + 1}</span></td>
          <td><span class="number-pill">${p.par}</span></td>
          <td class="col-mono">${p.count}</td>
          <td class="col-mono">${p.pct.toFixed(2)}%</td>
        </tr>
      `).join('');
    }
  }

  function getHeatCellStyle(pct) {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    let bg, color;
    if (pct < 6) {
      bg = isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.7)';
      color = isLight ? '#475569' : '#64748b';
    } else if (pct < 8) {
      bg = isLight ? '#e0e7ff' : 'rgba(30, 27, 75, 0.8)';
      color = isLight ? '#3730a3' : '#a5b4fc';
    } else if (pct < 10) {
      bg = 'rgba(67, 56, 202, 0.8)';
      color = '#ffffff';
    } else if (pct < 12) {
      bg = 'rgba(79, 70, 229, 0.85)';
      color = '#ffffff';
    } else if (pct < 14) {
      bg = 'rgba(14, 165, 233, 0.85)';
      color = '#ffffff';
    } else if (pct < 16) {
      bg = 'rgba(16, 185, 129, 0.85)';
      color = '#ffffff';
    } else if (pct < 18) {
      bg = 'rgba(245, 158, 11, 0.85)';
      color = '#ffffff';
    } else {
      bg = 'rgba(239, 68, 68, 0.9)';
      color = '#ffffff';
    }
    return `background:${bg};color:${color};`;
  }

  function getColorHeat(pct) {
    return getHeatCellStyle(pct);
  }

  // ── Helper: proyectar un patrón Base10 sobre un número del último sorteo ──
  // db10pattern: string de N dígitos (1-4), ultimoNum: string de 4 dígitos
  // Suma dígito a dígito (módulo 10). Si el patrón tiene <4 dígitos y posición
  // es 'final', aplica sobre los últimos N dígitos; si es 'inicio', sobre los primeros N.
  function proyectarDB10(ultimoNum, db10pattern, posicion) {
    if (!ultimoNum || !db10pattern) return '—';
    const num = (ultimoNum + '').padStart(4, '0');
    const pat = (db10pattern + '');
    const n = pat.length;
    const digits = num.split('').map(Number);
    const patDigits = pat.split('').map(Number);

    if (n === 4) {
      // Suma dígito a dígito mod 10
      const result = digits.map((d, i) => (d + patDigits[i]) % 10).join('');
      return result;
    } else {
      // Aplicar solo sobre N dígitos según posición
      const result = [...digits];
      if (posicion === 'final') {
        const start = 4 - n;
        for (let i = 0; i < n; i++) result[start + i] = (result[start + i] + patDigits[i]) % 10;
      } else {
        for (let i = 0; i < n; i++) result[i] = (result[i] + patDigits[i]) % 10;
      }
      return result.join('');
    }
  }

  // 7. Distancias & Distancias Base 10
  function renderDistancias() {
    const distObj = state.calculos.distancias;
    if (!distObj) return;

    const sorteos = obtenerSorteosFiltrados();
    const totalSorteos = (sorteos && sorteos.length) || 1;

    // ── Tabla Mayor Probabilidad ──────────────────────────────────────────
    const tbodyMayorProb = document.getElementById('tbodyMayorProb');
    if (tbodyMayorProb) {
      tbodyMayorProb.innerHTML = distObj.mayorProb.map(d => `
        <tr>
          <td><span class="number-pill">Distancia ${d.distancia}</span></td>
          <td class="col-mono">${d.pos1.toFixed(1)}%</td>
          <td class="col-mono">${d.pos2.toFixed(1)}%</td>
          <td class="col-mono">${d.pos3.toFixed(1)}%</td>
          <td class="col-mono">${d.pos4.toFixed(1)}%</td>
          <td class="col-mono" style="font-weight:700;color:var(--accent-emerald)">${d.promedio.toFixed(1)}%</td>
        </tr>
      `).join('');
    }

    // ── Tabla Tuplas ──────────────────────────────────────────────────────
    const tbodyTuplas = document.getElementById('tbodyTuplas');
    if (tbodyTuplas) {
      tbodyTuplas.innerHTML = distObj.tuplasRanking.slice(0, 15).map((t, idx) => `
        <tr>
          <td><span class="badge badge-info">#${idx + 1}</span></td>
          <td><code style="font-size:0.9rem;padding:0.2rem 0.5rem;background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:4px;color:var(--text-main);">${t.tupla}</code></td>
          <td class="col-mono">${t.count}</td>
          <td class="col-mono">${t.pct.toFixed(2)}%</td>
        </tr>
      `).join('');
    }

    // ── Tabla Base10 con selector de cifras / posición ───────────────────
    const cifras   = (state.distancias && state.distancias.cifras)   || 4;
    const posicion = (state.distancias && state.distancias.posicion) || 'final';

    // Marcar botones activos
    document.querySelectorAll('[data-cifras-db10]').forEach(b => {
      b.classList.toggle('active', parseInt(b.getAttribute('data-cifras-db10'), 10) === cifras);
    });
    document.querySelectorAll('[data-posicion-db10]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-posicion-db10') === posicion);
    });

    const db10Full = distObj.db10RankingAll || distObj.db10Ranking || [];
    let rankingFiltrado;
    if (cifras === 4) {
      rankingFiltrado = db10Full.slice(0, 20).map(b => ({
        clave: b.clave, freq: b.freq, atraso: b.atraso,
        pct: (b.freq / totalSorteos) * 100
      }));
    } else {
      const grupos = {};
      db10Full.forEach(b => {
        const clave4 = (b.clave + '').padStart(4, '0');
        const key = posicion === 'inicio'
          ? clave4.substring(0, cifras)
          : clave4.substring(4 - cifras);
        if (!grupos[key]) grupos[key] = { clave: key, freq: 0, atraso: Infinity };
        grupos[key].freq += b.freq;
        if (b.atraso < grupos[key].atraso) grupos[key].atraso = b.atraso;
      });
      rankingFiltrado = Object.values(grupos)
        .sort((a, b) => b.freq - a.freq)
        .slice(0, 20)
        .map(g => ({ ...g, pct: (g.freq / totalSorteos) * 100 }));
    }

    const tbodyBase10 = document.getElementById('tbodyBase10');
    if (tbodyBase10) {
      const ultimoNum = (sorteos && sorteos[0]) ? (sorteos[0].n + '') : '0000';
      tbodyBase10.innerHTML = rankingFiltrado.map(b => {
        const proyeccion = proyectarDB10(ultimoNum, b.clave, posicion);
        return `
          <tr>
            <td><span class="number-pill">${b.clave}</span></td>
            <td class="col-mono">${b.freq}</td>
            <td class="col-mono">${b.pct.toFixed(2)}%</td>
            <td class="col-mono">${b.atraso === Infinity ? 'N/A' : b.atraso + ' sorteos'}</td>
            <td class="col-mono" style="font-weight:700;color:var(--accent-cyan);"
                title="${ultimoNum} + ${b.clave} → ${proyeccion}">
              ${proyeccion}
            </td>
          </tr>`;
      }).join('');
    }

    // ── Estadísticas Avanzadas de Base 10 ────────────────────────────────
    _renderEstadisticasAvanzadasDB10(distObj, sorteos, totalSorteos);
  }

  // ── Buscador DB10 ────────────────────────────────────────────────────────
  // Busca en TODOS los sorteos (no solo top-50), con soporte de sufijo (*14),
  // prefijo (14*) o subcadena libre (14 → contiene "14")
  function renderBuscadorDB10(query) {
    const tbody = document.getElementById('tbodyBuscadorDB10');
    if (!tbody) return;
    if (!query) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-dim);padding:1rem;">Ingresa un patrón para buscar.</td></tr>';
      return;
    }

    const sorteos = obtenerSorteosFiltrados();
    if (!sorteos || !sorteos.length) return;

    const ultimoNum = sorteos[0] ? (sorteos[0].n + '') : '0000';

    // Limpiar query: solo dígitos + comodín *
    const rawQuery = query.trim();
    const q = rawQuery.replace(/[^0-9*]/g, '');
    if (!q) return;

    // Detectar modo: *XX (sufijo), XX* (prefijo), XXXX (exacto), XX (subcadena)
    let matchFn;
    if (q.startsWith('*') && !q.endsWith('*')) {
      // Modo sufijo: *14 → termina en "14"
      const suffix = q.slice(1);
      matchFn = (clave) => (clave + '').endsWith(suffix);
    } else if (q.endsWith('*') && !q.startsWith('*')) {
      // Modo prefijo: 14* → empieza en "14"
      const prefix = q.slice(0, -1);
      matchFn = (clave) => (clave + '').startsWith(prefix);
    } else {
      // Sin comodín: si es 4 dígitos → exacto; si <4 → sufijo primero, luego subcadena
      const digits = q.replace(/\*/g, '');
      if (digits.length === 4) {
        matchFn = (clave) => (clave + '') === digits;
      } else {
        // Busca como terminación (sufijo) por defecto, incluye también subcadena
        matchFn = (clave) => (clave + '').endsWith(digits) || (clave + '').includes(digits);
      }
    }

    // Construir mapa completo de TODOS los sorteos (no solo top-50)
    const db10MapCompleto = {};
    for (let i = 0; i < sorteos.length; i++) {
      const b10 = sorteos[i].db10 + '';
      if (!b10 || b10 === 'undefined') continue;
      if (!db10MapCompleto[b10]) db10MapCompleto[b10] = { clave: b10, freq: 0, atraso: i };
      db10MapCompleto[b10].freq++;
    }

    // Filtrar por coincidencia
    let resultados = Object.values(db10MapCompleto)
      .filter(b => matchFn(b.clave))
      .sort((a, b) => b.freq - a.freq);

    // Si no hay resultados: mostrar "nunca ha salido"
    if (resultados.length === 0) {
      const digits = q.replace(/\*/g, '');
      const proyeccion = proyectarDB10(ultimoNum, digits, 'final');
      tbody.innerHTML = `<tr>
        <td><span class="number-pill">${digits}</span></td>
        <td class="col-mono">0</td>
        <td class="col-mono">N/A</td>
        <td><span class="badge badge-warning">⚠️ Nunca ha salido</span></td>
        <td class="col-mono" style="font-weight:700;color:var(--accent-cyan);">${proyeccion}</td>
      </tr>`;
      return;
    }

    tbody.innerHTML = resultados.map(b => {
      const proyeccion = proyectarDB10(ultimoNum, b.clave, 'final');
      return `
        <tr>
          <td><span class="number-pill">${b.clave}</span></td>
          <td class="col-mono">${b.freq}</td>
          <td class="col-mono">${b.atraso} sorteos</td>
          <td><span class="badge" style="background:rgba(16,185,129,0.2);color:#34d399;">✅ Ha salido</span></td>
          <td class="col-mono" style="font-weight:700;color:var(--accent-cyan);"
              title="${ultimoNum} + ${b.clave} → ${proyeccion}">${proyeccion}</td>
        </tr>`;
    }).join('');
  }

  // ── Estadísticas Avanzadas (helper interno, sobre 100% del histórico) ────
  function _renderEstadisticasAvanzadasDB10(distObj, sorteos, totalSorteos) {
    const ranking = distObj.db10RankingAll || distObj.db10Ranking || [];
    if (!ranking.length) return;

    // ── a) Distribución por dígito inicial ──────────────────────────────
    const decilEl = document.getElementById('distDecilDB10');
    if (decilEl) {
      const conteo = {};
      for (let d = 0; d <= 9; d++) conteo[d] = 0;
      ranking.forEach(b => {
        const primer = (b.clave + '').charAt(0);
        const d = parseInt(primer, 10);
        if (!isNaN(d)) conteo[d] = (conteo[d] || 0) + b.freq;
      });
      const maxConteo = Math.max(...Object.values(conteo), 1);
      decilEl.innerHTML = Object.entries(conteo).map(([d, cnt]) => {
        const pct = ((cnt / maxConteo) * 100).toFixed(0);
        const freqPct = ((cnt / totalSorteos) * 100).toFixed(1);
        return `
          <div style="background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:8px;padding:0.6rem 0.75rem;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.3rem;">
              <span style="font-weight:700;font-size:1rem;color:var(--accent-cyan);">${d}xxx</span>
              <span style="font-size:0.75rem;color:var(--text-muted);">${freqPct}%</span>
            </div>
            <div style="height:6px;background:var(--border-subtle);border-radius:3px;overflow:hidden;">
              <div style="height:100%;width:${pct}%;background:var(--accent-cyan);border-radius:3px;transition:width 0.4s;"></div>
            </div>
            <div style="font-size:0.7rem;color:var(--text-dim);margin-top:0.2rem;">${cnt} sorteos</div>
          </div>
        `;
      }).join('');
    }

    // ── b) Coeficiente de concentración (Gini simplificado) ─────────────
    const giniEl = document.getElementById('giniDB10');
    if (giniEl) {
      const freqs = ranking.map(b => b.freq).sort((a, b) => a - b);
      const n = freqs.length;
      const totalFreq = freqs.reduce((s, f) => s + f, 0) || 1;
      let gini = 0;
      freqs.forEach((f, i) => { gini += (2 * (i + 1) - n - 1) * f; });
      gini = Math.abs(gini) / (n * totalFreq);

      // ¿El 20% de patrones concentra >80% de sorteos?
      const top20Pct = Math.ceil(n * 0.2);
      const topFreqs = [...freqs].sort((a, b) => b - a).slice(0, top20Pct);
      const topSum = topFreqs.reduce((s, f) => s + f, 0);
      const concentrado = (topSum / totalFreq) > 0.8;
      const nivelTexto = gini > 0.5 ? '🔴 Alta concentración' : gini > 0.3 ? '🟡 Concentración media' : '🟢 Distribución uniforme';
      const nivelColor = gini > 0.5 ? '#f87171' : gini > 0.3 ? '#fbbf24' : '#34d399';

      giniEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Índice Gini</span></div>
          <div class="kpi-value" style="color:${nivelColor};">${gini.toFixed(3)}</div>
          <div class="kpi-sub">${nivelTexto}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Top 20% de patrones</span></div>
          <div class="kpi-value">${((topSum / totalFreq) * 100).toFixed(1)}%</div>
          <div class="kpi-sub">de los sorteos históricos</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Interpretación</span></div>
          <div class="kpi-value" style="font-size:1rem;color:${nivelColor};">${concentrado ? 'Alta concentración' : 'Distribución uniforme'}</div>
          <div class="kpi-sub">${top20Pct} patrones acumulan ${((topSum / totalFreq) * 100).toFixed(1)}% de salidas</div>
        </div>
      `;
    }

    // ── c) Patrones en racha (últimos 10 sorteos vs. promedio histórico) ─
    const rachaEl = document.getElementById('rachaDB10');
    if (rachaEl && sorteos && sorteos.length) {
      const ultimos10 = sorteos.slice(0, 10);
      const conteoReciente = {};
      ultimos10.forEach(s => {
        const k = s.db10 || '';
        if (k) conteoReciente[k] = (conteoReciente[k] || 0) + 1;
      });
      // promedio histórico por patrón
      const promedioHistorico = {};
      ranking.forEach(b => { promedioHistorico[b.clave] = b.freq / totalSorteos; });

      const rachaItems = Object.entries(conteoReciente)
        .map(([clave, cntReciente]) => {
          const promHist = promedioHistorico[clave] || 0;
          const esperado10 = promHist * 10;
          const ratio = esperado10 > 0 ? cntReciente / esperado10 : (cntReciente > 0 ? 99 : 0);
          return { clave, cntReciente, ratio };
        })
        .sort((a, b) => b.ratio - a.ratio)
        .slice(0, 3);

      if (rachaItems.length === 0) {
        rachaEl.innerHTML = '<div style="color:var(--text-dim);padding:0.75rem;">Sin datos recientes suficientes.</div>';
      } else {
        rachaEl.innerHTML = rachaItems.map(item => {
          const enRacha = item.ratio >= 2;
          const color = enRacha ? '#f97316' : 'var(--accent-cyan)';
          return `
            <div class="kpi-card">
              <div class="kpi-header"><span class="kpi-title">Patrón ${item.clave}</span></div>
              <div class="kpi-value" style="color:${color};">${item.cntReciente}/${10}</div>
              <div class="kpi-sub">${enRacha ? '🔥 En racha' : '📈 Por encima del promedio'} · ratio ×${item.ratio.toFixed(1)}</div>
            </div>
          `;
        }).join('');
      }
    }

    // ── d) Top 10 patrones con mayor atraso (≥2 apariciones) ────────────
    const tbodyAtraso = document.getElementById('tbodyAtrasoMaxDB10');
    if (tbodyAtraso) {
      const top10Atraso = ranking
        .filter(b => b.freq >= 2)
        .sort((a, b) => b.atraso - a.atraso)
        .slice(0, 10);

      if (!top10Atraso.length) {
        tbodyAtraso.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-dim);padding:1rem;">Sin datos disponibles.</td></tr>';
      } else {
        tbodyAtraso.innerHTML = top10Atraso.map(b => {
          const pct = ((b.freq / totalSorteos) * 100).toFixed(2);
          return `
            <tr>
              <td><span class="number-pill">${b.clave}</span></td>
              <td class="col-mono">${b.freq}</td>
              <td class="col-mono" style="color:#f87171;font-weight:700;">${b.atraso} sorteos</td>
              <td class="col-mono">${pct}%</td>
            </tr>
          `;
        }).join('');
      }
    }
  }

  // 7B. Análisis de Resultados & Umbrales (Números y Distancias Base 10)
  function renderResultados() {
    const res = state.calculos.resultados;
    if (!res) return;

    const esB10 = res.modo === 'base10';
    const lotNombre = state.loteria === 'luna' ? 'Astro Luna' : (state.loteria === 'sol' ? 'Astro Sol' : 'Combinados');

    // Títulos dinámicos según modo
    const tit = document.getElementById('resTituloPrincipal');
    if (tit) {
      tit.textContent = esB10
        ? `Análisis de Distancias Base 10 & Umbrales — ${lotNombre}`
        : `Análisis de Resultados & Umbrales — ${lotNombre}`;
    }
    const sub = document.getElementById('resSubtituloPrincipal');
    if (sub) {
      sub.textContent = esB10
        ? `Mismo ejercicio de frecuencias y umbrales aplicado a los saltos modulares Base 10 (db10), proyectando el número equivalente sobre el último sorteo (#${res.ultimoSorteo.n}).`
        : 'Cuadro de frecuencias Top 10 por posición, combinaciones 2D/3D/4D que superan el umbral estadístico con días sin salir, e historial paginado.';
    }

    // Placeholders de umbrales con el valor automático
    const u2In = document.getElementById('resUmbral2Input');
    const u3In = document.getElementById('resUmbral3Input');
    const u4In = document.getElementById('resUmbral4Input');
    if (u2In) u2In.placeholder = `>${res.umbralAuto.u2}`;
    if (u3In) u3In.placeholder = `>${res.umbralAuto.u3}`;
    if (u4In) u4In.placeholder = `>${res.umbralAuto.u4}`;

    // 1. 6 KPIs superiores
    const kpiGrid = document.getElementById('resKpiGrid');
    if (kpiGrid) {
      kpiGrid.innerHTML = `
        <div class="res-kpi-card">
          <span class="res-kpi-label">Modo Activo</span>
          <span class="res-kpi-value" style="color:${esB10 ? 'var(--accent-amber)' : 'var(--accent-cyan)'};">${esB10 ? 'Distancias Base 10' : 'Números (4C)'}</span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Inicio del Análisis</span>
          <span class="res-kpi-value">${res.fechaInicioAnalisis}</span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Sorteos en Ventana</span>
          <span class="res-kpi-value">${res.totalVentana.toLocaleString()} <small style="font-size:0.72rem;color:var(--text-muted);">/ ${res.totalBD.toLocaleString()}</small></span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Umbral 2 ${esB10 ? 'Saltos' : 'Dígitos'}</span>
          <span class="res-kpi-value">&gt; ${res.umbral2D} <small style="font-size:0.76rem;color:var(--accent-cyan);">(${res.data2D.length})</small></span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Umbral 3 ${esB10 ? 'Saltos' : 'Dígitos'}</span>
          <span class="res-kpi-value">&gt; ${res.umbral3D} <small style="font-size:0.76rem;color:var(--accent-purple);">(${res.data3D.length})</small></span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Umbral 4 ${esB10 ? 'Saltos' : 'Dígitos'}</span>
          <span class="res-kpi-value">&gt; ${res.umbral4D} <small style="font-size:0.76rem;color:var(--accent-emerald);">(${res.data4D.length})</small></span>
        </div>
      `;
    }

    // 2. Top 10 por posición
    const top10Tit = document.getElementById('resTop10Titulo');
    if (top10Tit) {
      top10Tit.textContent = esB10
        ? 'Top 10 Saltos Base 10 (0–9) Más Frecuentes por Posición (1º a 10º)'
        : 'Top 10 Dígitos Más Frecuentes por Posición (1º a 10º)';
    }
    const top10Badge = document.getElementById('resTop10Badge');
    if (top10Badge) {
      top10Badge.textContent = `${res.fechaInicioAnalisis} ➔ ${res.fechaUltimo} (${res.totalVentana.toLocaleString()} sorteos)`;
    }

    const tbodyTop10 = document.getElementById('tbodyResTop10');
    if (tbodyTop10) {
      tbodyTop10.innerHTML = res.topsPosicion.map(row => {
        const celdas = row.items.map((it, rank) => `
          <td title="${row.label} · ${esB10 ? 'Salto +' : 'Dígito '}${it.digit}: ${it.count} veces (${it.pct}%)">
            <span class="res-digit-pill ${rank < 3 ? 'is-top' : ''}">${esB10 ? '+' + it.digit : it.digit}</span>
            <span style="font-size:0.72rem;color:var(--text-muted);margin-left:0.2rem;">(${it.count})</span>
          </td>
        `).join('');
        return `<tr><td>${row.label}</td>${celdas}</tr>`;
      }).join('');
    }

    // 3. Combinaciones 2D, 3D, 4D que superan el umbral
    renderResultadosCombos();

    // 4. Historial paginado
    renderResultadosHistorial();
  }

  function renderResultadosCombos() {
    const res = state.calculos.resultados;
    const grid = document.getElementById('resCombosGrid');
    if (!res || !grid) return;

    const esB10 = res.modo === 'base10';
    const q = state.resultados.combosSearch || '';

    const cTit = document.getElementById('resCombosTitulo');
    if (cTit) {
      cTit.textContent = esB10
        ? 'Distancias Base 10 (2D / 3D / 4D) que Superan el Umbral Estadístico'
        : 'Combinaciones (2D / 3D / 4D) que Superan el Umbral Estadístico';
    }
    const cSub = document.getElementById('resCombosSub');
    if (cSub) {
      cSub.textContent = esB10
        ? `Columna "Equiv. Hoy" aplica el salto Base 10 al último sorteo (#${res.ultimoSorteo.n}). Clic en un código Base 10 de 4 cifras para abrir sus vecinos Base 10.`
        : 'Haz clic en los encabezados de cada tabla para reordenar o en un número de 4 cifras para analizar sus vecinos.';
    }

    const configs = [
      { key: 'd2', label: esB10 ? '2 Saltos Fin (Δ3–Δ4)' : '2 Dígitos (Fin)', umbral: res.umbral2D, data: res.data2D, color: 'var(--accent-cyan)', is4D: false },
      { key: 'd3', label: esB10 ? '3 Saltos Fin (Δ2–Δ4)' : '3 Dígitos (Fin)', umbral: res.umbral3D, data: res.data3D, color: 'var(--accent-purple)', is4D: false },
      { key: 'd4', label: esB10 ? '4 Saltos Completos (db10)' : '4 Dígitos (Completo)', umbral: res.umbral4D, data: res.data4D, color: 'var(--accent-emerald)', is4D: true }
    ];

    grid.innerHTML = configs.map(cfg => {
      let lista = cfg.data;
      if (q) {
        lista = lista.filter(x =>
          x.codigo.includes(q) || (x.equivHoy && x.equivHoy.includes(q))
        );
      }

      const sortCfg = state.resultados.comboSort[cfg.key];
      if (sortCfg && sortCfg.col) {
        lista = lista.slice().sort((a, b) => {
          let cmp = 0;
          if (sortCfg.col === 'codigo') cmp = a.codigo.localeCompare(b.codigo);
          else if (sortCfg.col === 'freq') cmp = a.freq - b.freq;
          else if (sortCfg.col === 'dias') cmp = a.dias - b.dias;
          else if (sortCfg.col === 'equivHoy') cmp = (a.equivHoy || '').localeCompare(b.equivHoy || '');
          return sortCfg.asc ? cmp : -cmp;
        });
      }

      const arrow = (col) => {
        if (!sortCfg || sortCfg.col !== col) return '<span style="opacity:0.35;margin-left:2px;">↕</span>';
        return sortCfg.asc ? ' ▲' : ' ▼';
      };

      const rowsHtml = lista.length === 0
        ? `<tr><td colspan="${esB10 ? 4 : 3}" style="padding:1.25rem;color:var(--text-muted);font-size:0.78rem;">Sin combinaciones &gt; ${cfg.umbral}${q ? ` para "${q}"` : ''}. Puedes bajar el umbral arriba.</td></tr>`
        : lista.map(item => {
            const codeCell = (!esB10 && cfg.is4D)
              ? `<span class="number-pill" data-num="${item.codigo}">${item.codigo}</span>`
              : (esB10 && cfg.is4D)
                ? `<button type="button" class="badge badge-warning" data-goto-b10="${item.codigo}" style="cursor:pointer;border:1px solid rgba(245,158,11,0.45);font-family:var(--font-mono);" title="Ver vecinos Base 10 de ${item.codigo}">${item.codigo}</button>`
                : `<strong class="col-mono" style="color:${cfg.color};letter-spacing:0.06em;">${item.codigo}</strong>`;

            const equivCell = esB10
              ? (cfg.is4D
                  ? `<td><span class="number-pill" data-num="${item.equivHoy}" title="Último #${res.ultimoSorteo.n} + B10 ${item.codigo}">${item.equivHoy}</span></td>`
                  : `<td class="col-mono" style="font-weight:700;color:var(--accent-cyan);">${item.equivHoy}</td>`)
              : '';

            return `
              <tr title="Última vez: ${item.ultimaFecha || 'N/A'}">
                <td>${codeCell}</td>
                <td><span class="badge badge-info" style="font-family:var(--font-mono);">${item.freq}</span></td>
                <td><span class="badge badge-warning" style="font-family:var(--font-mono);">${item.dias} s</span></td>
                ${equivCell}
              </tr>
            `;
          }).join('');

      return `
        <div class="res-combo-card" style="border-top:3px solid ${cfg.color};">
          <div class="res-combo-header">
            <h4>${cfg.label} &gt; ${cfg.umbral}</h4>
            <span class="badge badge-primary" style="font-size:0.72rem;">${lista.length} comb.</span>
          </div>
          <div class="res-combo-scroll">
            <table>
              <thead>
                <tr>
                  <th data-res-ctbl="${cfg.key}" data-res-csort="codigo">${esB10 ? 'Base 10' : 'Número'}${arrow('codigo')}</th>
                  <th data-res-ctbl="${cfg.key}" data-res-csort="freq">Freq${arrow('freq')}</th>
                  <th data-res-ctbl="${cfg.key}" data-res-csort="dias">Días s/s${arrow('dias')}</th>
                  ${esB10 ? `<th data-res-ctbl="${cfg.key}" data-res-csort="equivHoy">Equiv. Hoy${arrow('equivHoy')}</th>` : ''}
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderResultadosHistorial() {
    const sorteos = obtenerSorteosFiltrados();
    const tbody = document.getElementById('tbodyResHist');
    const counterBadge = document.getElementById('resHistCounterBadge');
    const pagEl = document.getElementById('resHistPagination');
    if (!tbody || !sorteos.length) return;

    const cfg = state.resultados;
    const fechaDesde = cfg.histFechaDesde || '2025-01-01';
    const q = cfg.histSearch || '';

    // Sincronizar valor del input fecha si es la primera vez
    const inpFecha = document.getElementById('resHistFechaDesde');
    if (inpFecha && inpFecha.value !== fechaDesde) inpFecha.value = fechaDesde;

    // Filtrar desde fechaDesde (orden cronológico descendente por defecto, índice #1..N)
    const filtradosBase = [];
    for (let i = 0; i < sorteos.length; i++) {
      const s = sorteos[i];
      if (s.f >= fechaDesde) {
        filtradosBase.push({
          idx: i + 1,
          fecha: s.f,
          loteria: (s.l === 'sol' || s.l === 'luna') ? s.l : (state.loteria === 'sol' ? 'sol' : 'luna'),
          numero: s.n,
          db10: s.db10 || (Array.isArray(s.c) ? s.c.join('') : '0000'),
          signo: s.s || ''
        });
      }
    }

    let lista = q
      ? filtradosBase.filter(r =>
          r.fecha.toLowerCase().includes(q) ||
          r.numero.includes(q) ||
          r.db10.includes(q) ||
          r.signo.toLowerCase().includes(q)
        )
      : filtradosBase;

    // Ordenamiento
    const col = cfg.histSortCol || 'fecha';
    const asc = !!cfg.histSortAsc;
    lista = lista.slice().sort((a, b) => {
      let cmp = 0;
      if (col === 'idx') cmp = a.idx - b.idx;
      else if (col === 'fecha') cmp = a.fecha.localeCompare(b.fecha);
      else if (col === 'numero') cmp = a.numero.localeCompare(b.numero);
      else if (col === 'db10') cmp = a.db10.localeCompare(b.db10);
      else if (col === 'signo') cmp = a.signo.localeCompare(b.signo);
      return asc ? cmp : -cmp;
    });

    const total = lista.length;
    const pageSize = cfg.histPageSize === 'all' ? Math.max(1, total) : (cfg.histPageSize || 100);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (cfg.histPage > totalPages) cfg.histPage = totalPages;
    if (cfg.histPage < 1) cfg.histPage = 1;

    const start = cfg.histPageSize === 'all' ? 0 : (cfg.histPage - 1) * pageSize;
    const end = cfg.histPageSize === 'all' ? total : Math.min(start + pageSize, total);
    const slice = lista.slice(start, end);

    if (counterBadge) {
      counterBadge.textContent = total > 0
        ? `Mostrando ${start + 1}–${end} de ${total.toLocaleString()} registros`
        : '0 registros';
    }

    const isAdminHist = esUsuarioAdmin();
    const thAdminHist = document.getElementById('thResHistAdminAccion');
    if (thAdminHist) thAdminHist.style.display = isAdminHist ? '' : 'none';

    if (slice.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${isAdminHist ? 6 : 5}" style="text-align:center;padding:1.25rem;color:var(--text-muted);">No hay sorteos que coincidan con el filtro seleccionado.</td></tr>`;
    } else {
      tbody.innerHTML = slice.map(r => {
        const sigSafe = String(r.signo || '').replace(/"/g, '&quot;');
        const adminCell = isAdminHist
          ? `<td style="text-align:center;white-space:nowrap;">
              <div style="display:inline-flex;gap:0.25rem;align-items:center;">
                <button type="button" class="btn-action" data-admin-edit-sorteo="1" data-sorteo-lot="${r.loteria}" data-sorteo-fecha="${r.fecha}" data-sorteo-num="${r.numero}" data-sorteo-signo="${sigSafe}" style="padding:0.18rem 0.45rem;font-size:0.74rem;color:var(--accent-cyan);" title="Editar este resultado (Admin)">✏️</button>
                <button type="button" class="btn-action" data-admin-del-sorteo="1" data-sorteo-lot="${r.loteria}" data-sorteo-fecha="${r.fecha}" data-sorteo-num="${r.numero}" data-sorteo-signo="${sigSafe}" style="padding:0.18rem 0.45rem;font-size:0.74rem;color:var(--accent-rose);" title="Eliminar este resultado (Admin)">🗑️</button>
              </div>
            </td>`
          : '';
        return `
        <tr>
          <td class="col-mono" style="color:var(--text-muted);">${r.idx}</td>
          <td class="col-mono">${r.fecha}</td>
          <td><span class="number-pill" data-num="${r.numero}">${r.numero}</span></td>
          <td>
            <button type="button" class="badge badge-warning" data-goto-b10="${r.db10}" style="cursor:pointer;border:1px solid rgba(245,158,11,0.4);font-family:var(--font-mono);" title="Buscar vecinos Base 10 de ${r.db10}">${r.db10}</button>
          </td>
          <td>${renderSignoWithIcon(r.signo, 14)}</td>
          ${adminCell}
        </tr>
      `;
      }).join('');
    }

    // Controles de paginación
    if (pagEl) {
      pagEl.innerHTML = `
        <button type="button" class="btn-action" id="resHFirst" ${cfg.histPage <= 1 ? 'disabled' : ''} style="padding:0.25rem 0.5rem;font-size:0.74rem;">⏮</button>
        <button type="button" class="btn-action" id="resHPrev" ${cfg.histPage <= 1 ? 'disabled' : ''} style="padding:0.25rem 0.5rem;font-size:0.74rem;">◀</button>
        <span style="font-size:0.76rem;color:var(--text-muted);padding:0 0.35rem;font-family:var(--font-mono);">Pág. ${cfg.histPage}/${totalPages}</span>
        <button type="button" class="btn-action" id="resHNext" ${cfg.histPage >= totalPages ? 'disabled' : ''} style="padding:0.25rem 0.5rem;font-size:0.74rem;">▶</button>
        <button type="button" class="btn-action" id="resHLast" ${cfg.histPage >= totalPages ? 'disabled' : ''} style="padding:0.25rem 0.5rem;font-size:0.74rem;">⏭</button>
      `;
      const bFirst = document.getElementById('resHFirst');
      const bPrev = document.getElementById('resHPrev');
      const bNext = document.getElementById('resHNext');
      const bLast = document.getElementById('resHLast');
      if (bFirst) bFirst.onclick = () => { cfg.histPage = 1; renderResultadosHistorial(); };
      if (bPrev) bPrev.onclick = () => { if (cfg.histPage > 1) { cfg.histPage--; renderResultadosHistorial(); } };
      if (bNext) bNext.onclick = () => { if (cfg.histPage < totalPages) { cfg.histPage++; renderResultadosHistorial(); } };
      if (bLast) bLast.onclick = () => { cfg.histPage = totalPages; renderResultadosHistorial(); };
    }
  }

  // 8. Búsqueda de Vecinos y Distancias Base 10
  function renderVecinos() {
    const sorteos = obtenerSorteosFiltrados();
    if (!sorteos || !sorteos.length) return;

    const ultimoSorteo = sorteos[0];

    // Actualizar badges de referencia del último sorteo
    const badgeUltimo = document.getElementById('badgeUltimoSorteoRef');
    if (badgeUltimo) badgeUltimo.textContent = `${ultimoSorteo.n} (${ultimoSorteo.s || ''})`;
    const badgeUltimaDB10 = document.getElementById('badgeUltimaDB10Ref');
    if (badgeUltimaDB10) badgeUltimaDB10.textContent = `DB10: ${ultimoSorteo.db10 || '-'}`;

    // Valor default para número: último número salido
    if (!state.vecinos.query) {
      state.vecinos.query = ultimoSorteo.n;
    }
    const inputVecinos = document.getElementById('inputVecinos');
    if (inputVecinos && !inputVecinos.value) {
      inputVecinos.value = state.vecinos.query;
    }

    // Valor default para DB10: última distancia base 10 salida
    if (!state.vecinos.queryB10) {
      state.vecinos.queryB10 = ultimoSorteo.db10 || '';
    }
    const inputVecinosB10 = document.getElementById('inputVecinosB10');
    if (inputVecinosB10 && !inputVecinosB10.value) {
      inputVecinosB10.value = state.vecinos.queryB10;
    }

    // Alternar visibilidad de paneles según modo
    const cardNum = document.getElementById('cardVecinosNum');
    const cardB10 = document.getElementById('cardVecinosB10');
    const mode = state.vecinos.subTab || 'num';
    if (cardNum && cardB10) {
      if (mode === 'num') {
        cardNum.style.display = 'block';
        cardB10.style.display = 'none';
      } else if (mode === 'b10') {
        cardNum.style.display = 'none';
        cardB10.style.display = 'block';
      } else {
        cardNum.style.display = 'block';
        cardB10.style.display = 'block';
      }
    }

    // Renderizar ambas secciones
    renderVecinosNumeros(sorteos);
    renderVecinosBase10(sorteos);
  }

  function renderVecinosNumeros(sorteos) {
    const query = state.vecinos.query;
    const res = AstroEngine.computeVecinos(sorteos, query);
    if (!res) return;

    const elNum = document.getElementById('vecinosNumeroConsultado');
    if (elNum) elNum.textContent = res.numero;
    const elTot = document.getElementById('vecinosTotalSalidas');
    if (elTot) elTot.textContent = res.totalReps;
    const elProm = document.getElementById('vecinosPromedioIntervalo');
    if (elProm) elProm.textContent = res.promedioIntervalo + ' sorteos';
    const elAtraso = document.getElementById('vecinosSorteosDesdeUltimo');
    if (elAtraso) elAtraso.textContent = res.sorteosDesdeUltimo === 0 ? '¡Salió hoy!' : res.sorteosDesdeUltimo + ' sorteos';

    // Signos zodiacales
    const divSignos = document.getElementById('vecinosSignosRanking');
    if (divSignos) {
      divSignos.innerHTML = res.signosRanking.map(s => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:0.4rem 0.6rem;background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:6px;font-size:0.8rem;">
          <span style="font-weight:600;">${renderSignoWithIcon(s.signo, 15)}</span>
          <span class="col-mono">${s.count} veces (${s.pct.toFixed(1)}%)</span>
        </div>
      `).join('');
    }

    // Tabla Coincidencias con ANTES y DESPUÉS
    const tbody = document.getElementById('tbodyVecinos');
    if (tbody) {
      tbody.innerHTML = res.coincidencias.slice(0, 40).map(c => `
        <tr>
          <!-- ANTES -->
          <td style="background:var(--bg-card-hover);">
            ${c.anterior ? `
              <span class="col-mono" style="color:var(--text-dim);font-size:0.75rem;">${c.anterior.fecha}</span>
              <span class="number-pill">${c.anterior.numero}</span>
              <span style="font-size:0.75rem;color:#f59e0b;">${renderSignoWithIcon(c.anterior.signo, 13)}</span>
              <span class="badge" style="font-size:0.7rem;background:rgba(99,102,241,0.15);color:var(--accent-cyan);" title="Distancia Base 10">DB10: ${c.anterior.db10}</span>
            ` : '<span style="color:var(--text-dim)">-</span>'}
          </td>
          <!-- AHORA (Coincidencia) -->
          <td style="background:rgba(99,102,241,0.08);border-left:1px solid rgba(99,102,241,0.3);border-right:1px solid rgba(99,102,241,0.3);">
            <span class="col-mono" style="font-weight:700;">${c.fecha}</span>
            <span class="number-pill" style="border-color:var(--accent-cyan);font-weight:800;">${c.numero}</span>
            <span class="sign-badge" style="padding:0.15rem 0.45rem;font-size:0.72rem;display:inline-flex;">${renderSignoWithIcon(c.signo, 13)}</span>
            <span class="badge" style="font-size:0.72rem;background:rgba(16,185,129,0.2);color:#34d399;font-weight:700;" title="Distancia Base 10">DB10: ${c.db10}</span>
          </td>
          <!-- DESPUÉS -->
          <td style="background:var(--bg-card-hover);">
            ${c.posterior ? `
              <span class="col-mono" style="color:var(--text-dim);font-size:0.75rem;">${c.posterior.fecha}</span>
              <span class="number-pill">${c.posterior.numero}</span>
              <span style="font-size:0.75rem;color:#f59e0b;">${renderSignoWithIcon(c.posterior.signo, 13)}</span>
              <span class="badge" style="font-size:0.7rem;background:rgba(99,102,241,0.15);color:var(--accent-cyan);" title="Distancia Base 10">DB10: ${c.posterior.db10}</span>
            ` : '<span class="badge badge-warning">AL DÍA (ÚLTIMO)</span>'}
          </td>
          <!-- Intervalo -->
          <td class="col-mono" style="text-align:center;">${c.intervaloConSiguiente ? c.intervaloConSiguiente + ' sort.' : '-'}</td>
        </tr>
      `).join('');
    }
  }

  function renderVecinosBase10(sorteos) {
    const queryB10 = state.vecinos.queryB10;
    const res = AstroEngine.computeVecinosBase10(sorteos, queryB10);
    if (!res) return;

    const elB10 = document.getElementById('vecinosB10Consultado');
    if (elB10) elB10.textContent = res.db10;
    const elTot = document.getElementById('vecinosB10TotalSalidas');
    if (elTot) elTot.textContent = res.totalReps;
    const elProm = document.getElementById('vecinosB10PromedioIntervalo');
    if (elProm) elProm.textContent = res.promedioIntervalo + ' sorteos';
    const elAtraso = document.getElementById('vecinosB10SorteosDesdeUltimo');
    if (elAtraso) elAtraso.textContent = res.sorteosDesdeUltimo === 0 ? '¡Salió hoy!' : res.sorteosDesdeUltimo + ' sorteos';

    // Signos zodiacales
    const divSignos = document.getElementById('vecinosB10SignosRanking');
    if (divSignos) {
      divSignos.innerHTML = res.signosRanking.map(s => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:0.35rem 0.5rem;background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:6px;font-size:0.78rem;">
          <span style="font-weight:600;">${renderSignoWithIcon(s.signo, 15)}</span>
          <span class="col-mono">${s.count} (${s.pct.toFixed(1)}%)</span>
        </div>
      `).join('');
    }

    // Patrones DB10 posteriores más repetidos
    const divPosteriores = document.getElementById('vecinosB10PosterioresRanking');
    if (divPosteriores) {
      if (res.db10PosterioresRanking && res.db10PosterioresRanking.length > 0) {
        divPosteriores.innerHTML = res.db10PosterioresRanking.map(p => `
          <div style="display:inline-flex;align-items:center;gap:0.35rem;padding:0.3rem 0.55rem;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);border-radius:6px;font-size:0.78rem;">
            <code style="color:#34d399;font-weight:700;">${p.db10}</code>
            <span style="color:var(--text-muted);font-size:0.72rem;">${p.count}x (${p.pct.toFixed(1)}%)</span>
          </div>
        `).join('');
      } else {
        divPosteriores.innerHTML = '<span style="color:var(--text-dim);font-size:0.8rem;">Sin datos suficientes en sorteo posterior.</span>';
      }
    }

    // Terminaciones 2D posteriores
    const divTermPost = document.getElementById('vecinosB10TermPosteriores');
    if (divTermPost) {
      if (res.numPosterioresRanking && res.numPosterioresRanking.length > 0) {
        divTermPost.innerHTML = res.numPosterioresRanking.map(t => `
          <div style="display:inline-flex;align-items:center;gap:0.3rem;padding:0.25rem 0.45rem;background:var(--bg-input);border:1px solid var(--border-subtle);border-radius:4px;font-size:0.75rem;">
            <span class="number-pill" style="font-size:0.75rem;padding:0.1rem 0.35rem;">*${t.term2D}</span>
            <span style="color:var(--text-muted);">${t.count}x</span>
          </div>
        `).join('');
      } else {
        divTermPost.innerHTML = '';
      }
    }

    // Tabla de Transiciones DB10
    const tbody = document.getElementById('tbodyVecinosB10');
    if (tbody) {
      tbody.innerHTML = res.coincidencias.slice(0, 40).map(c => `
        <tr>
          <!-- ANTES -->
          <td style="background:var(--bg-card-hover);">
            ${c.anterior ? `
              <span class="col-mono" style="color:var(--text-dim);font-size:0.75rem;">${c.anterior.fecha}</span>
              <span class="number-pill">${c.anterior.numero}</span>
              <span style="font-size:0.75rem;color:#f59e0b;">${renderSignoWithIcon(c.anterior.signo, 13)}</span>
              <span class="badge" style="font-size:0.7rem;background:rgba(99,102,241,0.15);color:var(--accent-cyan);" title="DB10 Sorteo Previo">DB10: ${c.anterior.db10}</span>
            ` : '<span style="color:var(--text-dim)">-</span>'}
          </td>
          <!-- AHORA (Coincidencia DB10) -->
          <td style="background:rgba(16,185,129,0.07);border-left:1px solid rgba(16,185,129,0.3);border-right:1px solid rgba(16,185,129,0.3);">
            <span class="col-mono" style="font-weight:700;">${c.fecha}</span>
            <span class="number-pill" style="font-weight:700;">${c.numero}</span>
            <span class="sign-badge" style="padding:0.15rem 0.45rem;font-size:0.72rem;display:inline-flex;">${renderSignoWithIcon(c.signo, 13)}</span>
            <span class="badge" style="font-size:0.75rem;background:rgba(16,185,129,0.25);color:#34d399;font-weight:800;border:1px solid rgba(16,185,129,0.4);" title="Patrón DB10 Evaluado">DB10: ${c.db10}</span>
          </td>
          <!-- DESPUÉS (Transición) -->
          <td style="background:var(--bg-card-hover);">
            ${c.posterior ? `
              <span class="col-mono" style="color:var(--text-dim);font-size:0.75rem;">${c.posterior.fecha}</span>
              <span class="number-pill" style="border-color:#34d399;">${c.posterior.numero}</span>
              <span style="font-size:0.75rem;color:#f59e0b;">${renderSignoWithIcon(c.posterior.signo, 13)}</span>
              <span class="badge" style="font-size:0.75rem;background:rgba(99,102,241,0.2);color:var(--accent-cyan);font-weight:700;" title="DB10 Siguiente">DB10: ${c.posterior.db10}</span>
            ` : '<span class="badge badge-warning">AL DÍA (ÚLTIMO)</span>'}
          </td>
          <!-- Intervalo -->
          <td class="col-mono" style="text-align:center;">${c.intervaloConSiguiente ? c.intervaloConSiguiente + ' sort.' : '-'}</td>
        </tr>
      `).join('');
    }
  }

  // ============================================================================
  // 9. RADIOGRAFÍA / EVALUADOR DE APUESTAS & CARGA DE TXT
  // ============================================================================

  const LISTA_DEFAULT_FALLBACK = '0859, 0539, 8370, 3614, 5842, 4874, 0610, 7147, 5173, 9105, 0517, 1051, 9032, 8344, 3502, 8071, 1793, 8428, 0470, 4104, 8621, 9159, 9684, 0542, 6868, 6435, 8450, 8318, 8737, 0802, 0208, 5637, 9580, 8624, 8122, 0869, 5341, 5340, 8047, 8078, 8362, 8363, 8155, 2645';

  async function cargarListaPredeterminadaEvaluador(forzar = false) {
    let rawText = '';

    // 1. Consultar lista guardada del usuario en Supabase
    try {
      const res = await apiFetch(`/api/lista_usuario?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.numeros) && json.numeros.length > 0) {
          rawText = json.numeros.join('\n');
        }
      }
    } catch (e) {
      // Fallback silencioso
    }

    // 2. Fallback al metadata empaquetado en dataset
    if (!rawText && state.data && state.data.metadata && state.data.metadata.lista_default && state.data.metadata.lista_default.length > 0) {
      rawText = state.data.metadata.lista_default.join('\n');
    }

    // 3. Fallback a constante empaquetada
    if (!rawText) {
      rawText = LISTA_DEFAULT_FALLBACK;
    }

    // Extraer y deduplicar números de 4 dígitos
    const tokens = rawText.split(/\r?\n|[,;\s]+/);
    const unicos = [];
    const set = new Set();

    for (const tok of tokens) {
      const match = tok.match(/\d{4}/);
      if (match) {
        const num = match[0];
        if (!set.has(num)) {
          set.add(num);
          unicos.push(num);
        }
      }
    }

    const inputEvaluador = document.getElementById('inputEvaluador');
    if (inputEvaluador) {
      inputEvaluador.value = unicos.join(', ');
    }

    state.evaluador.lista = unicos.join(', ');
    state.evaluador.page = 1;
    state.evaluador.search = '';

    const searchInput = document.getElementById('searchEvaluador');
    if (searchInput) searchInput.value = '';

    const statusBadge = document.getElementById('evaluadorFileStatus');
    if (statusBadge) {
      statusBadge.style.display = 'inline-block';
      statusBadge.textContent = `📄 analisis_astro/lista_numeros.txt: ${unicos.length} números únicos 4D`;
    }

    renderEvaluador();
    if (forzar) {
      mostrarToast(`Lista predeterminada cargada (${unicos.length} números únicos)`, 'success');
    }
  }

  async function procesarArchivosTxtEvaluador(fileList) {
    if (!fileList || fileList.length === 0) return;

    const archivos = Array.from(fileList).filter(f => 
      f.name.toLowerCase().endsWith('.txt') || f.type === 'text/plain' || f.type === ''
    );

    if (archivos.length === 0) {
      mostrarToast('Por favor selecciona archivos de texto con extensión .txt', 'error');
      return;
    }

    mostrarToast(`Leyendo ${archivos.length} archivo(s)...`, 'info');

    // Leer los archivos seleccionados en paralelo
    const lecturas = await Promise.all(
      archivos.map(file => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve({ name: file.name, content: e.target.result || '', ok: true });
          reader.onerror = () => resolve({ name: file.name, content: '', ok: false });
          reader.readAsText(file, 'UTF-8');
        });
      })
    );

    const unicos = [];
    const set = new Set();
    let totalExtraidos = 0;
    let totalLineas = 0;
    const nombresExitosos = [];

    for (const item of lecturas) {
      if (!item.ok || !item.content.trim()) continue;
      nombresExitosos.push(item.name);
      const lines = item.content.split(/\r?\n/);
      totalLineas += lines.length;

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        // En cada línea extraer el primer número de 4 dígitos consecutivos
        const match = line.match(/\d{4}/);
        if (match) {
          totalExtraidos++;
          const num = match[0];
          // Si un número está repetido, no duplicar ese valor
          if (!set.has(num)) {
            set.add(num);
            unicos.push(num);
          }
        }
      }
    }

    if (!unicos.length) {
      mostrarToast(`No se encontraron números válidos de 4 dígitos en los archivos seleccionados.`, 'error');
      return;
    }

    const duplicados = totalExtraidos - unicos.length;

    // Actualizar textarea y estado
    const inputEvaluador = document.getElementById('inputEvaluador');
    if (inputEvaluador) {
      inputEvaluador.value = unicos.join(', ');
    }

    state.evaluador.lista = unicos.join(', ');
    state.evaluador.page = 1;
    state.evaluador.search = '';

    const searchInput = document.getElementById('searchEvaluador');
    if (searchInput) searchInput.value = '';

    const btnClear = document.getElementById('btnClearSearchEvaluador');
    if (btnClear) btnClear.style.display = 'none';

    // Badge descriptivo de los archivos procesados y duplicados omitidos
    const statusBadge = document.getElementById('evaluadorFileStatus');
    if (statusBadge) {
      statusBadge.style.display = 'inline-block';
      if (archivos.length === 1) {
        statusBadge.textContent = `📄 ${archivos[0].name}: ${unicos.length} números únicos 4D (${duplicados > 0 ? `${duplicados} repetidos omitidos de ` : ''}${totalExtraidos} extraídos de ${totalLineas} líneas)`;
      } else {
        const nombresTxt = nombresExitosos.length <= 3 ? nombresExitosos.join(', ') : `${nombresExitosos.slice(0, 2).join(', ')} y ${nombresExitosos.length - 2} más`;
        statusBadge.textContent = `📚 ${archivos.length} archivos (${nombresTxt}): ${unicos.length} números únicos 4D (${duplicados} repetidos omitidos de ${totalExtraidos} extraídos)`;
      }
    }

    renderEvaluador();
    const msgDups = duplicados > 0 ? ` (${duplicados} repetidos omitidos)` : '';
    mostrarToast(`Cargados ${unicos.length} números únicos de 4D desde ${archivos.length} archivo(s)${msgDups}`, 'success');
  }

  /**
   * Evalúa si un número de 4 cifras coincide con la búsqueda y sus combinaciones
   * Reglas:
   * - 3 cifras (ABC): evalúa todas las combinaciones 0-9 en primera cifra (_ABC) y 0-9 en última (ABC_).
   * - 2 cifras (AB): evalúa todas las combinaciones en inicio (AB__), centro (_AB_) y final (__AB).
   * - 1 cifra (A): evalúa el dígito en cualquiera de las 4 posiciones.
   * - 4 cifras (ABCD): coincidencia exacta.
   * - Comodines (? o * o _): regex evaluada dinámicamente.
   */
  function evaluarBusquedaCombinaciones(itemNumero, query) {
    if (!query) {
      return { isMatch: true, ranges: [] };
    }
    const q = query.trim();
    if (!q) {
      return { isMatch: true, ranges: [] };
    }

    // 1. Si contiene comodines (? o * o _)
    if (/[\?\*_]/.test(q)) {
      const pattern = '^' + q.replace(/\?/g, '\\d').replace(/_/g, '\\d').replace(/\*/g, '\\d*') + '$';
      try {
        const reg = new RegExp(pattern);
        const ok = reg.test(itemNumero);
        return { isMatch: ok, ranges: ok ? [[0, 4]] : [] };
      } catch (e) {
        // Fallback
      }
    }

    // 2. Si son exclusivamente dígitos
    if (/^\d+$/.test(q)) {
      // 4 dígitos: Coincidencia exacta
      if (q.length === 4) {
        const isExact = itemNumero === q;
        return { isMatch: isExact, ranges: isExact ? [[0, 4]] : [] };
      }

      // 3 dígitos:
      // Evalúa todas las combinaciones de 0-9 en la primera cifra (_ABC) y 0-9 en la última (ABC_)
      if (q.length === 3) {
        const ranges = [];
        // Coincide al inicio: ABC_ (última cifra 0-9)
        if (itemNumero.substring(0, 3) === q) {
          ranges.push([0, 3]);
        }
        // Coincide al final: _ABC (primera cifra 0-9)
        if (itemNumero.substring(1, 4) === q) {
          ranges.push([1, 4]);
        }
        return { isMatch: ranges.length > 0, ranges };
      }

      // 2 dígitos:
      // Combinaciones inicio (AB__), centro (_AB_), final (__AB)
      if (q.length === 2) {
        const ranges = [];
        if (itemNumero.substring(0, 2) === q) ranges.push([0, 2]);
        if (itemNumero.substring(1, 3) === q) ranges.push([1, 3]);
        if (itemNumero.substring(2, 4) === q) ranges.push([2, 4]);
        return { isMatch: ranges.length > 0, ranges };
      }

      // 1 dígito:
      // Dígito en cualquiera de las 4 posiciones
      if (q.length === 1) {
        const ranges = [];
        for (let i = 0; i < 4; i++) {
          if (itemNumero[i] === q) {
            ranges.push([i, i + 1]);
          }
        }
        return { isMatch: ranges.length > 0, ranges };
      }
    }

    // Búsqueda general fallback
    const idx = itemNumero.indexOf(q);
    if (idx !== -1) {
      return { isMatch: true, ranges: [[idx, idx + q.length]] };
    }
    return { isMatch: false, ranges: [] };
  }

  function generarFeedbackBusqueda(query, totalListado, totalFiltrados, itemsFiltrados) {
    if (!query || !query.trim()) return '';
    const q = query.trim();

    let desc = '';
    let ejemplosCombs = '';

    if (/^\d{3}$/.test(q)) {
      desc = `Buscando combinaciones de 3 cifras (<strong>${q}</strong>): Evaluando <strong>0${q}–9${q}</strong> (primera cifra 0-9) y <strong>${q}0–${q}9</strong> (última cifra 0-9).`;
      const numsPresentes = itemsFiltrados.slice(0, 8).map(x => `<span class="comb-tag">${x.numero}</span>`).join(' ');
      ejemplosCombs = `<div style="margin-top:0.35rem;">Coincidencias en tu lista: <strong>${totalFiltrados}</strong> apuestas ${numsPresentes}${totalFiltrados > 8 ? ' ...' : ''}</div>`;
    } else if (/^\d{2}$/.test(q)) {
      desc = `Buscando combinaciones de 2 cifras (<strong>${q}</strong>): Evaluando iniciales <strong>${q}__</strong> (00-99), centro <strong>_${q}_</strong> y terminales <strong>__${q}</strong> (00-99).`;
      const numsPresentes = itemsFiltrados.slice(0, 8).map(x => `<span class="comb-tag">${x.numero}</span>`).join(' ');
      ejemplosCombs = `<div style="margin-top:0.35rem;">Coincidencias en tu lista: <strong>${totalFiltrados}</strong> apuestas ${numsPresentes}${totalFiltrados > 8 ? ' ...' : ''}</div>`;
    } else if (/^\d{1}$/.test(q)) {
      desc = `Buscando combinaciones con el dígito <strong>'${q}'</strong> en cualquiera de las 4 posiciones.`;
      ejemplosCombs = `<div style="margin-top:0.35rem;">Coincidencias en tu lista: <strong>${totalFiltrados}</strong> de ${totalListado} apuestas.</div>`;
    } else if (/^\d{4}$/.test(q)) {
      desc = `Búsqueda exacta de 4 cifras (<strong>${q}</strong>).`;
      ejemplosCombs = totalFiltrados > 0
        ? `<div style="margin-top:0.35rem;color:var(--accent-emerald);">✓ Número encontrado en tu lista (Rank #${itemsFiltrados[0].originalRank}).</div>`
        : `<div style="margin-top:0.35rem;color:var(--accent-rose);">✕ El número ${q} no se encuentra en el listado analizado.</div>`;
    } else {
      desc = `Búsqueda por patrón o filtro: <strong>"${q}"</strong>.`;
      ejemplosCombs = `<div style="margin-top:0.35rem;">Coincidencias: <strong>${totalFiltrados}</strong> de ${totalListado}.</div>`;
    }

    return `<div>${desc}</div>${ejemplosCombs}`;
  }

  function renderNumeroResaltado(numStr, ranges) {
    if (!ranges || !ranges.length) {
      return `<span class="number-pill" style="font-size:0.95rem;">${numStr}</span>`;
    }
    const isHighlighted = new Array(numStr.length).fill(false);
    ranges.forEach(([start, end]) => {
      for (let i = start; i < end && i < numStr.length; i++) {
        isHighlighted[i] = true;
      }
    });

    let inner = '';
    let inside = false;
    for (let i = 0; i < numStr.length; i++) {
      if (isHighlighted[i] && !inside) {
        inner += '<mark class="num-match">';
        inside = true;
      } else if (!isHighlighted[i] && inside) {
        inner += '</mark>';
        inside = false;
      }
      inner += numStr[i];
    }
    if (inside) inner += '</mark>';

    return `<span class="number-pill" style="font-size:0.95rem;">${inner}</span>`;
  }

  function renderEvaluador() {
    const sorteos = obtenerSorteosFiltrados();
    const lista = state.evaluador.lista;
    const res = AstroEngine.computeEvaluadorLista(sorteos, lista);

    const tbody = document.getElementById('tbodyEvaluador');
    const feedbackBox = document.getElementById('evaluadorSearchFeedback');
    const countSummary = document.getElementById('evaluadorCountSummary');
    const paginationInfo = document.getElementById('evaluadorPaginationInfo');
    const paginationEl = document.getElementById('paginationEvaluador');
    const cfg = state.evaluador;

    if (!tbody) return;

    if (!res.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-dim);padding:2.5rem;">Ingresa números de 4 cifras o carga un archivo .txt arriba y presiona "Evaluar Lista"</td></tr>`;
      if (feedbackBox) feedbackBox.style.display = 'none';
      if (countSummary) countSummary.textContent = '0 números';
      if (paginationInfo) paginationInfo.textContent = 'Sin datos';
      if (paginationEl) paginationEl.innerHTML = '';
      return;
    }

    // 1. Asignar rank original a cada elemento
    const totalOriginal = res.length;
    res.forEach((r, idx) => {
      r.originalRank = idx + 1;
      r.rank = idx + 1;
    });

    // 2. Filtrado y evaluación de combinaciones con el buscador
    const query = (cfg.search || '').trim();
    let filtrados = [];

    for (let i = 0; i < res.length; i++) {
      const item = res[i];
      const evalRes = evaluarBusquedaCombinaciones(item.numero, query);
      if (evalRes.isMatch) {
        item.highlightRanges = evalRes.ranges;
        filtrados.push(item);
      }
    }

    // Feedback visual de búsqueda y combinaciones
    if (feedbackBox) {
      if (query) {
        feedbackBox.style.display = 'block';
        feedbackBox.innerHTML = generarFeedbackBusqueda(query, totalOriginal, filtrados.length, filtrados);
      } else {
        feedbackBox.style.display = 'none';
      }
    }

    // 3. Ordenamiento
    filtrados.sort((a, b) => {
      let va = a[cfg.sortCol];
      let vb = b[cfg.sortCol];
      if (typeof va === 'string') {
        return cfg.sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return cfg.sortAsc ? (va - vb) : (vb - va);
    });

    // Actualizar iconos de cabeceras de tabla
    const tableEvaluador = document.getElementById('tableEvaluador');
    if (tableEvaluador) {
      tableEvaluador.querySelectorAll('th.sortable-th').forEach(th => {
        const col = th.getAttribute('data-sort');
        const icon = th.querySelector('.sort-icon');
        if (col === cfg.sortCol) {
          th.classList.add('active-sort');
          if (icon) icon.textContent = cfg.sortAsc ? '▲' : '▼';
        } else {
          th.classList.remove('active-sort');
          if (icon) icon.textContent = '↕';
        }
      });
    }

    // 4. Paginación
    const total = filtrados.length;
    const totalPages = Math.ceil(total / cfg.pageSize) || 1;
    cfg.page = Math.min(cfg.page, totalPages);
    if (cfg.page < 1) cfg.page = 1;
    const start = (cfg.page - 1) * cfg.pageSize;
    const pageItems = filtrados.slice(start, start + cfg.pageSize);

    renderPaginationControls('paginationEvaluador', cfg, totalPages, renderEvaluador);

    // Contadores de estado
    if (countSummary) {
      countSummary.textContent = query
        ? `${total} de ${totalOriginal} coincidentes`
        : `${totalOriginal} números en total`;
    }

    if (paginationInfo) {
      if (!total) {
        paginationInfo.textContent = 'No se encontraron coincidencias para la búsqueda';
      } else {
        const fin = Math.min(start + cfg.pageSize, total);
        paginationInfo.textContent = `Mostrando ${start + 1}–${fin} de ${total} números evaluados`;
      }
    }

    // 5. Renderizar cuerpo de la tabla
    if (!pageItems.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;color:var(--text-dim);padding:2rem;">No hay números en tu lista que coincidan con las combinaciones de "${query}".</td></tr>`;
      return;
    }

    tbody.innerHTML = pageItems.map((r) => `
      <tr>
        <td><span class="badge ${r.originalRank <= 3 ? 'badge-success' : 'badge-primary'}">#${r.originalRank}</span></td>
        <td>${renderNumeroResaltado(r.numero, r.highlightRanges)}</td>
        <td class="col-mono" style="font-weight:700;color:var(--accent-emerald);font-size:1rem;">${r.score} pts</td>
        <td class="col-mono">${r.freq4} veces <span style="color:var(--text-dim);font-size:0.75rem;">(${r.atraso4} sort.)</span></td>
        <td class="col-mono">${r.p3Fin} <span style="color:var(--accent-cyan);font-weight:600;">(${r.freq3Fin}x)</span> <span style="color:var(--text-dim);font-size:0.75rem;">${r.atraso3Fin}s</span></td>
        <td class="col-mono">${r.p2Fin} <span style="color:var(--accent-amber);font-weight:600;">(${r.freq2Fin}x)</span> <span style="color:var(--text-dim);font-size:0.75rem;">${r.atraso2Fin}s</span></td>
        <td class="col-mono">${r.p3Ini} <span style="color:var(--text-dim);font-size:0.75rem;">${r.atraso3Ini}s</span></td>
        <td class="col-mono">${r.p2Ini} <span style="color:var(--text-dim);font-size:0.75rem;">${r.atraso2Ini}s</span></td>
        <td class="col-mono">${r.p2Mid} <span style="color:var(--text-dim);font-size:0.75rem;">${r.atraso2Mid}s</span></td>
      </tr>
    `).join('');
  }

  // 10. Pronósticos & Proyecciones Inteligentes (con selector En Vivo / Simulación y Módulos JEV)
  function renderPanelBacktestLista(panelId, tituloModelo, realNext, candidatos) {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    if (!realNext) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }

    const realNum = String(realNext.n || '').padStart(4, '0').slice(0, 4);
    const realSigNorm = normSignoAcierto(realNext.s);
    const aciertos = [];
    (candidatos || []).forEach(c => {
      const num = String(c.numero || '').padStart(4, '0').slice(0, 4);
      const es4C = num === realNum;
      const es3C = !es4C && num.slice(1, 4) === realNum.slice(1, 4);
      const es2C = !es4C && !es3C && num.slice(2, 4) === realNum.slice(2, 4);
      const sigNorm = normSignoAcierto(c.signo);
      const esSigno = Boolean(sigNorm && sigNorm !== 'TODOS' && realSigNorm && sigNorm === realSigNorm);
      if (es4C || es3C || es2C) {
        aciertos.push({ ...c, numero: num, es4C, es3C, es2C, esSigno });
      }
    });

    const resumenHtml = aciertos.length
      ? aciertos.map(a => {
          const bCls = a.es4C ? 'badge-warning' : (a.es3C ? 'badge-success' : 'badge-info');
          const lbl = a.es4C ? '🏆 4C EXACTAS' : (a.es3C ? '🎯 3C FIN' : '✨ 2C FIN');
          return `<span class="badge ${bCls}" style="font-size:0.74rem;padding:0.22rem 0.55rem;">${lbl} · <strong class="col-mono">#${a.numero}</strong> (${a.origen}${a.esSigno ? ` + ${a.signo} ✓` : ''})</span>`;
        }).join('')
      : '<span style="font-size:0.78rem;color:var(--text-muted);">Sin acierto de 2C/3C/4C finales en los bloques evaluados para este sorteo.</span>';

    panel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.65rem;">
        <div style="display:flex;align-items:center;gap:0.55rem;flex-wrap:wrap;">
          <span class="badge badge-warning" style="font-size:0.74rem;">🧪 Simulación ${tituloModelo}</span>
          <span style="font-size:0.82rem;color:var(--text-muted);">Resultado real siguiente (<strong class="col-mono">${formatearFechaHumana(realNext.f)}</strong>):</span>
          <strong class="col-mono" style="font-size:1.05rem;color:var(--accent-cyan);">#${realNum}</strong>
          <span>${realNext.s ? renderSignoWithIcon(realNext.s, 14) : ''}</span>
        </div>
        <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;">
          ${resumenHtml}
        </div>
      </div>
    `;
    panel.style.display = 'block';
  }

  function renderPronosticos() {
    const sorteos = obtenerSorteosFiltrados();
    const modoP = state.pronosticos.modo || 'numeros';
    const baseS = state.calculos.pronosticosBaseSorteo || sorteos[0] || null;
    const baseNum = (baseS && baseS.n) || '0000';
    renderBannerBase10('pronosticosBase10Banner', modoP === 'base10', baseS);

    // Selector de Sorteos (En Vivo / Simulación)
    const select = document.getElementById('selectSorteoPronosticos');
    if (select && sorteos.length) {
      const cantOpciones = Math.min(100, Math.max(1, sorteos.length - 19));
      const cacheKey = `${state.loteria}-${state.timeWindow}-${cantOpciones}-${sorteos[0].f}-${sorteos[0].n}`;
      if (select.dataset.cacheKey !== cacheKey) {
        select.innerHTML = '';
        for (let i = 0; i < cantOpciones; i++) {
          const s = sorteos[i];
          const opt = document.createElement('option');
          opt.value = i.toString();
          const signoTxt = s.s ? `${getSignoUnicode(s.s)} ${s.s}` : '';
          opt.textContent = (i === 0)
            ? `🔴 En Vivo: ${s.f} (#${s.n} ${signoTxt})`
            : `T-${i}: ${s.f} (#${s.n} ${signoTxt})`;
          select.appendChild(opt);
        }
        select.dataset.cacheKey = cacheKey;
      }
      select.value = String(state.pronosticos.targetIdx || 0);
      syncFloatingBarSummaries();
    }

    // Backtest visual cuando está en modo simulación (targetIdx > 0)
    const realNextP = state.calculos.pronosticosRealNext || null;
    const candsP = [];
    (state.calculos.combinacionesTop5 || []).slice(0, 5).forEach((c, i) => {
      const proj = proyectarNumSiBase10(c.numero, baseNum, modoP);
      candsP.push({ numero: proj.numero, signo: c.signo, origen: `Top 5 #${i + 1}` });
    });
    (state.calculos.pronosticos || []).slice(0, 8).forEach((p, i) => {
      const proj = proyectarNumSiBase10(p.num, baseNum, modoP);
      candsP.push({ numero: proj.numero, signo: '', origen: `Proy. 4C #${i + 1}` });
    });
    renderPanelBacktestLista('panelBacktestPronosticos', 'Pronósticos IA', realNextP, candsP);

    renderCombinacionesTop5();
    renderPronosticosJEVPrimeras();
    renderPronosticosJEV();
    renderPronosticosJEVSignos();
    renderPronosticos4C();

    // Bind del botón recalcular (idempotente)
    const btnRecalc = document.getElementById('btnRecalcularPronosticos');
    if (btnRecalc && !btnRecalc._bound) {
      btnRecalc._bound = true;
      btnRecalc.addEventListener('click', () => {
        btnRecalc.classList.add('loading');
        // Forzar recálculo completo de pronósticos respetando el modo y punto de análisis activos
        const sorteosAll = obtenerSorteosFiltrados();
        const mAct = state.pronosticos.modo || 'numeros';
        const maxIdxP = Math.max(0, Math.min(99, sorteosAll.length - 20));
        const tIdxP = Math.max(0, Math.min(state.pronosticos.targetIdx || 0, maxIdxP));
        const sorteosP = tIdxP > 0 ? sorteosAll.slice(tIdxP) : sorteosAll;
        const serieP = obtenerSerieParaPredictor(sorteosP, mAct);
        if (sorteosP.length) {
          state.calculos.pronosticosModo = mAct;
          state.calculos.pronosticosBaseSorteo = sorteosP[0] || null;
          state.calculos.pronosticosRealNext = tIdxP > 0 ? (sorteosAll[tIdxP - 1] || null) : null;
          state.calculos.pronosticos = AstroEngine.computePronosticos(serieP);
          if (typeof AstroEngine.computePronosticosJEV === 'function') {
            state.calculos.pronosticosJEV = AstroEngine.computePronosticosJEV(serieP);
          }
          if (typeof AstroEngine.computePronosticosJEVPrimeras === 'function') {
            state.calculos.pronosticosJEVPrimeras = AstroEngine.computePronosticosJEVPrimeras(serieP);
          }
          if (typeof AstroEngine.computePronosticosJEVSignos === 'function') {
            state.calculos.pronosticosJEVSignos = AstroEngine.computePronosticosJEVSignos(sorteosP);
          }
          if (typeof AstroEngine.computeCombinacionesTop5 === 'function') {
            state.calculos.combinacionesTop5 = AstroEngine.computeCombinacionesTop5(
              serieP,
              state.calculos.pronosticosJEVPrimeras,
              state.calculos.pronosticosJEV,
              state.calculos.pronosticosJEVSignos
            );
          }
        }
        renderPronosticos();

        // Actualizar timestamp
        const tsEl = document.getElementById('pronosticosTimestamp');
        if (tsEl) {
          const ahora = new Date();
          tsEl.textContent = `Último cálculo: ${ahora.toLocaleTimeString('es-CO')} — ${ahora.toLocaleDateString('es-CO')}`;
        }
        btnRecalc.classList.remove('loading');
        mostrarToast('Todos los pronósticos y combinaciones recalculados con éxito', 'success');
      });
    }
  }

  // 10.1 Super Combinaciones Top 5 (4 Cifras + Signo)
  function renderCombinacionesTop5() {
    const combs = state.calculos.combinacionesTop5 || [];
    const modoP = state.pronosticos.modo || 'numeros';
    const baseNum = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || '0000';
    const grid = document.getElementById('gridSuperCombinaciones');
    const tbody = document.getElementById('tbodyCombinacionesTop5');

    if (grid) {
      if (!combs.length) {
        renderFlatSummaryStrip('gridSuperCombinaciones', []);
        grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-dim);padding:2rem;">Presiona "Recalcular Todos los Pronósticos" para generar combinaciones.</div>`;
      } else {
        const top5 = combs.slice(0, 5);
        renderFlatSummaryStrip(
          'gridSuperCombinaciones',
          top5.map(c => {
            const proj = proyectarNumSiBase10(c.numero, baseNum, modoP);
            return {
              numero: proj.numero,
              db10: proj.db10,
              signo: c.signo,
              origen: modoP === 'base10' ? 'Pronósticos IA Base 10 (Top 5)' : 'Pronósticos IA (Top 5)'
            };
          }),
          { label: 'Top 5 Rápido:', showSigno: true }
        );
        grid.innerHTML = top5.map((c, idx) => {
          const proj = proyectarNumSiBase10(c.numero, baseNum, modoP);
          const pIni = proyectarSliceSiBase10(c.parIni, baseNum, 0, modoP);
          const pFin = proyectarSliceSiBase10(c.parFin, baseNum, 2, modoP);
          const digs = proj.numero.split('');
          const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
          const origenLbl = modoP === 'base10' ? 'Pronósticos IA Base 10 (Top 5)' : 'Pronósticos IA (Top 5)';
          return `
            <div class="kpi-card super-comb-card">
              <div style="position:absolute;top:0.6rem;right:0.75rem;font-size:1.2rem;">${medal}</div>
              <div style="font-size:0.72rem;color:var(--accent-cyan);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">
                Pick Top #${idx + 1}${modoP === 'base10' ? ' · Base 10' : ''}
              </div>
              
              <!-- Balotas del número (clic para guardar jugada) -->
              <div class="pred-save-trigger" data-save-num="${proj.numero}" data-save-signo="${c.signo || ''}" data-save-origen="${origenLbl}" title="Clic para guardar #${proj.numero} en Mis Jugadas" style="display:flex;align-items:center;gap:0.4rem;margin:0.65rem 0 0.25rem 0;border-radius:var(--radius-sm);padding:0.2rem;">
                <div class="ball" style="width:36px;height:36px;font-size:1.15rem;box-shadow:0 0 10px rgba(99,102,241,0.5);">${digs[0]}</div>
                <div class="ball" style="width:36px;height:36px;font-size:1.15rem;box-shadow:0 0 10px rgba(99,102,241,0.5);">${digs[1]}</div>
                <div class="ball" style="width:36px;height:36px;font-size:1.15rem;box-shadow:0 0 10px rgba(6,182,212,0.5);">${digs[2]}</div>
                <div class="ball" style="width:36px;height:36px;font-size:1.15rem;box-shadow:0 0 10px rgba(6,182,212,0.5);">${digs[3]}</div>
                <span class="sign-badge" style="margin-left:auto;padding:0.25rem 0.6rem;font-size:0.8rem;">
                  ${renderSignoWithIcon(c.signo, 15)}
                </span>
              </div>
              ${proj.db10 ? `<div style="margin-bottom:0.45rem;">${renderDB10Sub(proj.db10, baseNum, proj.numero)}</div>` : '<div style="margin-bottom:0.35rem;"></div>'}

              <!-- Desglose de Scores -->
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;font-size:0.78rem;">
                <span style="color:var(--text-muted);">Score Global:</span>
                <span class="col-mono" style="font-size:1.1rem;font-weight:800;color:var(--accent-emerald);">${c.scoreGlobal} pts</span>
              </div>

              <div style="display:flex;gap:0.5rem;font-size:0.72rem;margin-bottom:0.5rem;flex-wrap:wrap;">
                <span style="background:var(--bg-input);padding:0.2rem 0.45rem;border-radius:4px;border:1px solid var(--border-subtle);">
                  2C Ini: <strong>${pIni.valor}</strong>${pIni.db10 ? ` <span style="color:var(--accent-amber);">(Δ${pIni.db10})</span>` : ''} (${c.atrasoIni}s)
                </span>
                <span style="background:var(--bg-input);padding:0.2rem 0.45rem;border-radius:4px;border:1px solid var(--border-subtle);">
                  2C Fin: <strong>${pFin.valor}</strong>${pFin.db10 ? ` <span style="color:var(--accent-amber);">(Δ${pFin.db10})</span>` : ''} (${c.atrasoFin}s)
                </span>
              </div>

              <div style="font-size:0.72rem;color:${c.esInedito ? 'var(--accent-emerald)' : 'var(--text-muted)'};line-height:1.3;">
                ${c.esInedito ? '🟢 ' : '🔵 '} ${c.historia4C}
              </div>
            </div>
          `;
        }).join('');
      }
    }

    if (tbody) {
      if (!combs.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--text-dim);padding:2rem;">Presiona "Recalcular Todos los Pronósticos" para generar la matriz.</td></tr>`;
      } else {
        tbody.innerHTML = combs.map((c, idx) => {
          const proj = proyectarNumSiBase10(c.numero, baseNum, modoP);
          const pIni = proyectarSliceSiBase10(c.parIni, baseNum, 0, modoP);
          const pFin = proyectarSliceSiBase10(c.parFin, baseNum, 2, modoP);
          const origenLbl = modoP === 'base10' ? 'Pronósticos IA Base 10 (Top 25)' : 'Pronósticos IA (Top 20)';
          return `
          <tr>
            <td><span class="badge ${idx < 5 ? 'badge-warning' : idx < 10 ? 'badge-info' : 'badge-primary'}">#${c.rank}</span></td>
            <td>
              <span class="number-pill pred-save-trigger" data-save-num="${proj.numero}" data-save-signo="${c.signo || ''}" data-save-origen="${origenLbl}" title="Clic para guardar #${proj.numero} en Mis Jugadas" style="font-size:1.1rem;font-weight:800;letter-spacing:0.1em;">${proj.numero}</span>
              ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero, true) : ''}
            </td>
            <td><span class="number-pill" style="border-color:var(--primary);">${pIni.valor}</span> ${pIni.db10 ? `<span class="col-mono" style="font-size:0.68rem;color:var(--accent-amber);">Δ${pIni.db10}</span>` : ''} <span style="font-size:0.72rem;color:var(--text-dim);">(${c.atrasoIni}s)</span></td>
            <td><span class="number-pill" style="border-color:var(--accent-cyan);">${pFin.valor}</span> ${pFin.db10 ? `<span class="col-mono" style="font-size:0.68rem;color:var(--accent-amber);">Δ${pFin.db10}</span>` : ''} <span style="font-size:0.72rem;color:var(--text-dim);">(${c.atrasoFin}s)</span></td>
            <td><span class="sign-badge" style="padding:0.15rem 0.45rem;font-size:0.75rem;">${renderSignoWithIcon(c.signo, 14)}</span></td>
            <td class="col-mono" style="font-weight:800;color:var(--accent-emerald);font-size:1rem;">${c.scoreGlobal}</td>
            <td style="font-size:0.75rem;color:${c.esInedito ? 'var(--accent-emerald)' : 'var(--text-muted)'};">${c.historia4C}</td>
            <td style="font-size:0.74rem;max-width:320px;line-height:1.4;">${c.razon}</td>
          </tr>
        `;
        }).join('');
      }
    }
  }

  // 10.2 Predicciones JEV — Primeras 2 Cifras
  function renderPronosticosJEVPrimeras() {
    const jev = state.calculos.pronosticosJEVPrimeras || [];
    const tbody = document.getElementById('tbodyJEVIni');
    const kpiEsperada = document.getElementById('jevIniFrecEsperada');
    const kpiDeficit = document.getElementById('jevIniMayorDeficit');
    const kpiDeficitSub = document.getElementById('jevIniMayorDeficitSub');
    const kpiAtraso = document.getElementById('jevIniMayorAtraso');
    const kpiAtrasoSub = document.getElementById('jevIniMayorAtrasoSub');
    const kpiDobles = document.getElementById('jevIniDoblesSenal');

    if (!tbody) return;

    if (!jev.length) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:var(--text-dim);padding:2rem;">Presiona "Recalcular Todos los Pronósticos" para generar predicciones JEV iniciales.</td></tr>`;
      return;
    }

    // KPIs
    const modoP = state.pronosticos.modo || 'numeros';
    const baseNum = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || '0000';
    if (kpiEsperada && jev[0]) kpiEsperada.textContent = jev[0].esperada;
    if (kpiDeficit && jev[0]) {
      const p0 = proyectarSliceSiBase10(jev[0].par, baseNum, 0, modoP);
      kpiDeficit.textContent = p0.valor;
      if (kpiDeficitSub) kpiDeficitSub.textContent = p0.db10 ? `DB10: ${p0.db10} · Déficit: ${jev[0].deficit}` : `Déficit: ${jev[0].deficit} sorteos`;
    }
    const masAtrasado = jev.slice().sort((a, b) => b.atraso - a.atraso)[0];
    if (kpiAtraso && masAtrasado) {
      const pAtr = proyectarSliceSiBase10(masAtrasado.par, baseNum, 0, modoP);
      kpiAtraso.textContent = pAtr.valor;
      if (kpiAtrasoSub) kpiAtrasoSub.textContent = pAtr.db10 ? `DB10: ${pAtr.db10} · ${masAtrasado.atraso}s` : `${masAtrasado.atraso} sorteos sin salir`;
    }
    const dobles = jev.filter(j => j.tendencia === 'frío' && j.deficit > 0).length;
    if (kpiDobles) kpiDobles.textContent = dobles;

    // Tabla
    tbody.innerHTML = jev.map((j, idx) => {
      const pIni = proyectarSliceSiBase10(j.par, baseNum, 0, modoP);
      const tendenciaColor = j.tendencia === 'caliente' ? 'var(--accent-rose)' :
                             j.tendencia === 'frío' ? 'var(--accent-cyan)' : 'var(--text-muted)';
      const tendenciaIcon = j.tendencia === 'caliente' ? '🔥' :
                            j.tendencia === 'frío' ? '❄️' : '➖';
      const scoreBg = j.scoreJEV > 30 ? 'rgba(239, 68, 68, 0.15)' :
                      j.scoreJEV > 20 ? 'rgba(245, 158, 11, 0.15)' : 'transparent';
      return `
        <tr style="background:${scoreBg};">
          <td><span class="badge ${idx < 3 ? 'badge-warning' : idx < 10 ? 'badge-info' : 'badge-primary'}">#${idx + 1}</span></td>
          <td>
            <span class="number-pill" style="font-size:1.1rem;font-weight:800;border-color:var(--primary);">${pIni.valor}</span>
            ${pIni.db10 ? renderDB10Sub(pIni.db10, baseNum.slice(0, 2), pIni.valor, true) : ''}
          </td>
          <td class="col-mono" style="font-weight:700;color:var(--accent-emerald);font-size:1rem;">${j.scoreJEV}</td>
          <td class="col-mono">${j.frecuencia}</td>
          <td class="col-mono">${j.esperada}</td>
          <td class="col-mono" style="font-weight:600;color:${j.deficit > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)'};">${j.deficit > 0 ? '+' : ''}${j.deficit}</td>
          <td class="col-mono">${j.atraso}</td>
          <td class="col-mono">${j.atrasoRelativo}x</td>
          <td style="color:${tendenciaColor};font-weight:600;">${tendenciaIcon} ${j.tendencia.charAt(0).toUpperCase() + j.tendencia.slice(1)}</td>
          <td style="font-size:0.75rem;max-width:280px;line-height:1.4;">${j.razon}</td>
        </tr>
      `;
    }).join('');
  }

  // 10.3 Predicciones JEV — Últimas 2 Cifras
  function renderPronosticosJEV() {
    const jev = state.calculos.pronosticosJEV || [];
    const tbody = document.getElementById('tbodyJEV');
    const kpiEsperada = document.getElementById('jevFrecEsperada');
    const kpiDeficit = document.getElementById('jevMayorDeficit');
    const kpiDeficitSub = document.getElementById('jevMayorDeficitSub');
    const kpiAtraso = document.getElementById('jevMayorAtraso');
    const kpiAtrasoSub = document.getElementById('jevMayorAtrasoSub');
    const kpiDobles = document.getElementById('jevDoblesSenal');

    if (!tbody) return;

    if (!jev.length) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:var(--text-dim);padding:2rem;">Presiona "Recalcular Todos los Pronósticos" para generar predicciones JEV terminales.</td></tr>`;
      return;
    }

    // KPIs
    const modoP = state.pronosticos.modo || 'numeros';
    const baseNum = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || '0000';
    if (kpiEsperada && jev[0]) kpiEsperada.textContent = jev[0].esperada;
    if (kpiDeficit && jev[0]) {
      const p0 = proyectarSliceSiBase10(jev[0].par, baseNum, 2, modoP);
      kpiDeficit.textContent = p0.valor;
      if (kpiDeficitSub) kpiDeficitSub.textContent = p0.db10 ? `DB10: ${p0.db10} · Déficit: ${jev[0].deficit}` : `Déficit: ${jev[0].deficit} sorteos`;
    }
    const masAtrasado = jev.slice().sort((a, b) => b.atraso - a.atraso)[0];
    if (kpiAtraso && masAtrasado) {
      const pAtr = proyectarSliceSiBase10(masAtrasado.par, baseNum, 2, modoP);
      kpiAtraso.textContent = pAtr.valor;
      if (kpiAtrasoSub) kpiAtrasoSub.textContent = pAtr.db10 ? `DB10: ${pAtr.db10} · ${masAtrasado.atraso}s` : `${masAtrasado.atraso} sorteos sin salir`;
    }
    const dobles = jev.filter(j => j.tendencia === 'frío' && j.deficit > 0).length;
    if (kpiDobles) kpiDobles.textContent = dobles;

    // Tabla
    tbody.innerHTML = jev.map((j, idx) => {
      const pFin = proyectarSliceSiBase10(j.par, baseNum, 2, modoP);
      const tendenciaColor = j.tendencia === 'caliente' ? 'var(--accent-rose)' :
                             j.tendencia === 'frío' ? 'var(--accent-cyan)' : 'var(--text-muted)';
      const tendenciaIcon = j.tendencia === 'caliente' ? '🔥' :
                            j.tendencia === 'frío' ? '❄️' : '➖';
      const scoreBg = j.scoreJEV > 30 ? 'rgba(239, 68, 68, 0.15)' :
                      j.scoreJEV > 20 ? 'rgba(245, 158, 11, 0.15)' : 'transparent';
      return `
        <tr style="background:${scoreBg};">
          <td><span class="badge ${idx < 3 ? 'badge-warning' : idx < 10 ? 'badge-info' : 'badge-primary'}">#${idx + 1}</span></td>
          <td>
            <span class="number-pill" style="font-size:1.1rem;font-weight:800;border-color:var(--accent-cyan);">${pFin.valor}</span>
            ${pFin.db10 ? renderDB10Sub(pFin.db10, baseNum.slice(2, 4), pFin.valor, true) : ''}
          </td>
          <td class="col-mono" style="font-weight:700;color:var(--accent-emerald);font-size:1rem;">${j.scoreJEV}</td>
          <td class="col-mono">${j.frecuencia}</td>
          <td class="col-mono">${j.esperada}</td>
          <td class="col-mono" style="font-weight:600;color:${j.deficit > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)'};">${j.deficit > 0 ? '+' : ''}${j.deficit}</td>
          <td class="col-mono">${j.atraso}</td>
          <td class="col-mono">${j.atrasoRelativo}x</td>
          <td style="color:${tendenciaColor};font-weight:600;">${tendenciaIcon} ${j.tendencia.charAt(0).toUpperCase() + j.tendencia.slice(1)}</td>
          <td style="font-size:0.75rem;max-width:280px;line-height:1.4;">${j.razon}</td>
        </tr>
      `;
    }).join('');
  }

  // 10.4 Predicciones JEV — Signos Zodiacales (12 Signos)
  function renderPronosticosJEVSignos() {
    const signos = state.calculos.pronosticosJEVSignos || [];
    const tbody = document.getElementById('tbodyJEVSignos');
    const kpiEsperada = document.getElementById('jevSignoFrecEsperada');
    const kpiDeficit = document.getElementById('jevSignoMayorDeficit');
    const kpiDeficitSub = document.getElementById('jevSignoMayorDeficitSub');
    const kpiAtraso = document.getElementById('jevSignoMayorAtraso');
    const kpiAtrasoSub = document.getElementById('jevSignoMayorAtrasoSub');
    const kpiCaliente = document.getElementById('jevSignoMasCaliente');
    const kpiCalienteSub = document.getElementById('jevSignoMasCalienteSub');

    if (!tbody) return;

    if (!signos.length) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:var(--text-dim);padding:2rem;">Presiona "Recalcular Todos los Pronósticos" para evaluar los signos zodiacales.</td></tr>`;
      return;
    }

    // KPIs
    if (kpiEsperada && signos[0]) kpiEsperada.textContent = signos[0].esperada;
    if (kpiDeficit && signos[0]) {
      kpiDeficit.innerHTML = renderSignoWithIcon(signos[0].signo, 22);
      if (kpiDeficitSub) kpiDeficitSub.textContent = `Déficit: ${signos[0].deficit} sorteos`;
    }
    const masAtrasado = signos.slice().sort((a, b) => b.atraso - a.atraso)[0];
    if (kpiAtraso && masAtrasado) {
      kpiAtraso.innerHTML = renderSignoWithIcon(masAtrasado.signo, 22);
      if (kpiAtrasoSub) kpiAtrasoSub.textContent = `${masAtrasado.atraso} sorteos sin salir`;
    }
    const masCaliente = signos.slice().sort((a, b) => b.frecuencia - a.frecuencia)[0];
    if (kpiCaliente && masCaliente) {
      kpiCaliente.innerHTML = renderSignoWithIcon(masCaliente.signo, 22);
      if (kpiCalienteSub) kpiCalienteSub.textContent = `${masCaliente.frecuencia} salidas totales`;
    }

    // Tabla
    tbody.innerHTML = signos.map((s, idx) => {
      const tendenciaColor = s.tendencia === 'caliente' ? 'var(--accent-rose)' :
                             s.tendencia === 'frío' ? 'var(--accent-cyan)' : 'var(--text-muted)';
      const tendenciaIcon = s.tendencia === 'caliente' ? '🔥' :
                            s.tendencia === 'frío' ? '❄️' : '➖';
      const scoreBg = s.scoreJEV > 30 ? 'rgba(239, 68, 68, 0.15)' :
                      s.scoreJEV > 20 ? 'rgba(245, 158, 11, 0.15)' : 'transparent';
      return `
        <tr style="background:${scoreBg};">
          <td><span class="badge ${idx < 3 ? 'badge-warning' : idx < 6 ? 'badge-info' : 'badge-primary'}">#${idx + 1}</span></td>
          <td><span class="sign-badge" style="font-size:0.95rem;padding:0.25rem 0.65rem;font-weight:700;">${renderSignoWithIcon(s.signo, 17)}</span></td>
          <td class="col-mono" style="font-weight:700;color:var(--accent-emerald);font-size:1rem;">${s.scoreJEV}</td>
          <td class="col-mono">${s.frecuencia}</td>
          <td class="col-mono">${s.esperada}</td>
          <td class="col-mono" style="font-weight:600;color:${s.deficit > 0 ? 'var(--accent-rose)' : 'var(--accent-emerald)'};">${s.deficit > 0 ? '+' : ''}${s.deficit}</td>
          <td class="col-mono">${s.atraso}</td>
          <td class="col-mono">${s.atrasoRelativo}x</td>
          <td style="color:${tendenciaColor};font-weight:600;">${tendenciaIcon} ${s.tendencia.charAt(0).toUpperCase() + s.tendencia.slice(1)}</td>
          <td style="font-size:0.75rem;max-width:300px;line-height:1.4;">${s.razon}</td>
        </tr>
      `;
    }).join('');
  }

  // 10.5 Proyecciones 4 Cifras (Posicional)
  function renderPronosticos4C() {
    const proms = state.calculos.pronosticos || [];
    const modoP = state.pronosticos.modo || 'numeros';
    const baseNum = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || '0000';
    const container = document.getElementById('pronosticosList');
    if (!container) return;

    if (!proms.length) {
      renderFlatSummaryStrip('pronosticosList', []);
      container.innerHTML = `<p style="color:var(--text-muted)">Presiona "Recalcular Todos los Pronósticos" para generar candidatos.</p>`;
      return;
    }

    renderFlatSummaryStrip(
      'pronosticosList',
      proms.map(p => {
        const proj = proyectarNumSiBase10(p.num, baseNum, modoP);
        return {
          numero: proj.numero,
          db10: proj.db10,
          origen: modoP === 'base10' ? 'Pronósticos IA Base 10 (4C)' : 'Pronósticos IA (4C)'
        };
      }),
      { label: `Proyecciones (${proms.length}):` }
    );

    container.innerHTML = proms.map((p) => {
      const proj = proyectarNumSiBase10(p.num, baseNum, modoP);
      const origenLbl = modoP === 'base10' ? 'Pronósticos IA Base 10 (4C)' : 'Pronósticos IA (4C)';
      return `
      <div class="pred-item">
        <div class="pred-top">
          <div>
            <div class="pred-number pred-save-trigger" data-save-num="${proj.numero}" data-save-origen="${origenLbl}" title="Clic para guardar #${proj.numero} en Mis Jugadas">${proj.numero}</div>
            ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero) : ''}
          </div>
          <div class="pred-score">${p.score}% Prob.</div>
        </div>
        <div class="pred-reasons">
          <strong>Fundamentación estadística:</strong><br>
          ${p.razon}
        </div>
      </div>
    `;
    }).join('');
  }

  // ============================================================================
  // 11. PREDICTOR SECUENCIAL (N-GRAMAS / RETRO-PATRONES)
  // ============================================================================
  function renderSecuencial() {
    const sorteos = obtenerSorteosFiltrados();
    if (!sorteos.length) return;

    const dataSec = state.calculos.secuencial;
    if (!dataSec) return;

    const modoS = state.secuencial.modo || 'numeros';
    const esB10 = modoS === 'base10';
    const baseSorteoReal = state.calculos.secuencialBaseSorteo || sorteos[Math.min(state.secuencial.targetIdx || 0, sorteos.length - 1)] || sorteos[0];
    const realNextSorteo = state.calculos.secuencialRealNext || null;
    const baseNum = (baseSorteoReal && baseSorteoReal.n) ? baseSorteoReal.n : '0000';
    renderBannerBase10(
      'secuencialBase10Banner',
      esB10,
      baseSorteoReal,
      'Incluye cuadro adicional de Fusión Normal × Base 10 (8 resultados)'
    );

    // 1. Selector de Sorteos para simulación / backtesting (cacheado por lotería + ventana)
    const select = document.getElementById('selectSorteoSecuencial');
    if (select) {
      const cantOpciones = Math.min(100, Math.max(1, sorteos.length - 5));
      const cacheKey = `${state.loteria}-${state.timeWindow}-${cantOpciones}-${sorteos[0].f}-${sorteos[0].n}`;
      if (select.dataset.cacheKey !== cacheKey) {
        select.innerHTML = '';
        for (let i = 0; i < cantOpciones; i++) {
          const s = sorteos[i];
          const opt = document.createElement('option');
          opt.value = i.toString();
          const signoTxt = s.s ? `${getSignoUnicode(s.s)} ${s.s}` : '';
          opt.textContent = (i === 0)
            ? `🔴 En Vivo: ${s.f} (#${s.n} ${signoTxt})`
            : `T-${i}: ${s.f} (#${s.n} ${signoTxt})`;
          select.appendChild(opt);
        }
        select.dataset.cacheKey = cacheKey;
      }
      select.value = state.secuencial.targetIdx.toString();
      syncFloatingBarSummaries();
    }

    // 2. Badge de Modo
    const badgeModo = document.getElementById('secuencialBadgeModo');
    if (badgeModo) {
      const tagB10 = esB10 ? ' · Base 10' : '';
      if (dataSec.esBacktest) {
        badgeModo.className = 'badge badge-warning';
        badgeModo.textContent = `Modo: Simulación${tagB10} (Base ${baseSorteoReal.f} #${baseNum})`;
      } else {
        badgeModo.className = 'badge badge-info';
        badgeModo.textContent = `Modo: En Vivo${tagB10} (Predicción Próximo Sorteo)`;
      }
    }

    // 3. Cadena de sorteos visualizada
    const contCadena = document.getElementById('cadenaSorteosVisual');
    if (contCadena) {
      contCadena.innerHTML = dataSec.sorteosVisual.map((item, idx) => `
        <div class="secuencial-chain-node ${item.esActual ? 'is-base' : ''}">
          <span class="secuencial-node-label">${item.esActual ? (esB10 ? '★ Base (DB10)' : '★ Sorteo Base') : 'T-' + (dataSec.sorteosVisual.length - 1 - idx)}</span>
          <span class="secuencial-node-num">${item.numero}</span>
          <span class="secuencial-node-sub">${item.fecha} (${item.signo ? renderSignoWithIcon(item.signo, 12) : item.loteria})</span>
        </div>
        ${idx < dataSec.sorteosVisual.length - 1 ? '<span class="secuencial-chain-arrow">➔</span>' : ''}
      `).join('');
    }

    // 4. Panel de Evaluación Backtesting
    const panelBt = document.getElementById('panelBacktestSecuencial');
    if (panelBt) {
      if (dataSec.esBacktest && dataSec.backtestResult) {
        panelBt.style.display = 'block';
        const bt = dataSec.backtestResult;
        const realMostrar = (esB10 && realNextSorteo) ? realNextSorteo.n : bt.numReal;
        const realDb10Txt = (esB10 && realNextSorteo && realNextSorteo.db10) ? ` · DB10 real: ${realNextSorteo.db10}` : '';
        panelBt.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
            <div>
              <div style="font-size:0.75rem;font-weight:700;color:var(--primary);text-transform:uppercase;">
                🎯 Verificación de Predicción vs Realidad (Backtest${esB10 ? ' · Base 10' : ''})
              </div>
              <div style="font-size:0.95rem;font-weight:800;color:var(--text-main);margin-top:0.2rem;">
                Resultado Real Siguiente: <span style="font-family:var(--font-mono);color:#38bdf8;font-size:1.15rem;">${realMostrar}</span>
                <span style="font-size:0.85rem;color:var(--text-muted);font-weight:500;">(${bt.fechaReal}${bt.signoReal ? ' &bull; ' + renderSignoWithIcon(bt.signoReal, 14) : ''}${realDb10Txt})</span>
              </div>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <span class="badge ${bt.aciertoTotal ? 'badge-success' : 'badge-danger'}">
                4 Cifras: ${bt.aciertoTotal ? '¡PLENO ACERTADO!' : 'Sin acierto pleno'}
              </span>
              <span class="badge ${bt.acierto3C ? 'badge-success' : 'badge-info'}">
                3C Fin: ${bt.acierto3C ? '¡ACERTADO!' : 'No'}
              </span>
              <span class="badge ${bt.acierto2C ? 'badge-success' : 'badge-info'}">
                2C Fin: ${bt.acierto2C ? '¡ACERTADO!' : 'No'}
              </span>
              <span class="badge ${bt.totalDigitosAcertados >= 2 ? 'badge-success' : 'badge-warning'}">
                ${bt.totalDigitosAcertados} de 4 dígitos acertados
              </span>
            </div>
          </div>
        `;
      } else {
        panelBt.style.display = 'none';
      }
    }

    // 5. Hero Card
    const projEstrella = proyectarNumSiBase10(dataSec.consolidado.numeroEstrella, baseNum, modoS);
    const numEstrella = document.getElementById('secuencialNumeroEstrella');
    if (numEstrella) {
      numEstrella.textContent = projEstrella.numero;
      numEstrella.classList.add('pred-save-trigger');
      numEstrella.setAttribute('data-save-num', projEstrella.numero);
      numEstrella.setAttribute('data-save-origen', esB10 ? 'Predictor Secuencial Base 10 (Estrella)' : 'Predictor Secuencial (Estrella)');
      numEstrella.setAttribute('title', `Clic para guardar #${projEstrella.numero} en Mis Jugadas`);
    }
    const numEstrellaDB10 = document.getElementById('secuencialNumeroEstrellaDB10');
    if (numEstrellaDB10) {
      if (projEstrella.db10) {
        numEstrellaDB10.style.display = 'flex';
        numEstrellaDB10.style.justifyContent = 'flex-end';
        numEstrellaDB10.innerHTML = renderDB10Sub(projEstrella.db10, baseNum, projEstrella.numero);
      } else {
        numEstrellaDB10.style.display = 'none';
        numEstrellaDB10.innerHTML = '';
      }
    }

    const badgeFuerza = document.getElementById('badgeFuerzaSecuencia');
    if (badgeFuerza) {
      const prof = dataSec.consolidado.profundidadPromedio;
      badgeFuerza.className = prof >= 3 ? 'badge badge-warning' : 'badge badge-info';
      badgeFuerza.textContent = prof >= 3 ? 'Fuerza: Alta 🔥' : 'Fuerza: Moderada ⚡';
    }

    const elConf = document.getElementById('secuencialConfianza');
    if (elConf) elConf.textContent = `${dataSec.consolidado.confianzaPromedio}%`;

    const elProf = document.getElementById('secuencialProfundidad');
    if (elProf) elProf.textContent = `${dataSec.consolidado.profundidadPromedio} sorteos`;

    const elTop2C = document.getElementById('secuencialTop2C');
    const elTop2CSub = document.getElementById('secuencialTop2CSub');
    if (elTop2C && elTop2CSub) {
      if (dataSec.consolidado.top2CFinal) {
        const p2 = proyectarSliceSiBase10(dataSec.consolidado.top2CFinal.par, baseNum, 2, modoS);
        elTop2C.textContent = p2.valor;
        elTop2CSub.textContent = p2.db10
          ? `DB10: ${p2.db10} · ${dataSec.consolidado.top2CFinal.pct}% (${dataSec.consolidado.top2CFinal.freq}x)`
          : `${dataSec.consolidado.top2CFinal.pct}% (${dataSec.consolidado.top2CFinal.freq}x salidas)`;
      } else {
        elTop2C.textContent = '--';
        elTop2CSub.textContent = 'Sin histórico';
      }
    }

    const elTop3C = document.getElementById('secuencialTop3C');
    const elTop3CSub = document.getElementById('secuencialTop3CSub');
    if (elTop3C && elTop3CSub) {
      if (dataSec.consolidado.top3CFinal) {
        const p3 = proyectarSliceSiBase10(dataSec.consolidado.top3CFinal.trio, baseNum, 1, modoS);
        elTop3C.textContent = p3.valor;
        elTop3CSub.textContent = p3.db10
          ? `DB10: ${p3.db10} · ${dataSec.consolidado.top3CFinal.pct}% (${dataSec.consolidado.top3CFinal.freq}x)`
          : `${dataSec.consolidado.top3CFinal.pct}% (${dataSec.consolidado.top3CFinal.freq}x salidas)`;
      } else {
        elTop3C.textContent = '---';
        elTop3CSub.textContent = 'Sin histórico';
      }
    }

    const contAlt = document.getElementById('secuencialAlternativos');
    if (contAlt) {
      contAlt.innerHTML = dataSec.consolidado.alternativos.map(num => {
        const projAlt = proyectarNumSiBase10(num, baseNum, modoS);
        const origAlt = esB10 ? 'Predictor Secuencial Base 10 (Alternativo)' : 'Predictor Secuencial (Alternativo)';
        return `
        <span class="comb-tag pred-save-trigger" data-save-num="${projAlt.numero}" data-save-origen="${origAlt}" style="font-size:0.95rem;padding:0.3rem 0.75rem;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;line-height:1.15;" title="Clic para guardar #${projAlt.numero} en Mis Jugadas">
          <span>${projAlt.numero}</span>
          ${projAlt.db10 ? `<span style="font-size:0.62rem;color:var(--accent-amber);margin-top:0.1rem;">DB10: ${projAlt.db10}</span>` : ''}
        </span>
      `;
      }).join('');
    }

    // 5.5 Renderizar los 8 Números de Oro (Motor de Convergencia Entrópica)
    const inputRuta = document.getElementById('inputRutaExportFichero');
    if (inputRuta && state.secuencial.rutaFichero) {
      inputRuta.value = state.secuencial.rutaFichero;
    }
    actualizarPreviewFichero();

    const gridConvergencia = document.getElementById('gridConvergenciaEntropica');
    const panelBtConv = document.getElementById('panelBacktestConvergencia');
    const top8 = state.calculos.top8Convergencia || [];

    const normSignoBt = (s) => String(s || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const btConvActivo = Boolean(dataSec.esBacktest && dataSec.backtestResult && top8.length > 0);
    const btConv = btConvActivo ? dataSec.backtestResult : null;
    const numRealConv = btConv
      ? String((esB10 && realNextSorteo ? realNextSorteo.n : btConv.numReal) || '').padStart(4, '0')
      : '';
    const signoRealConvNorm = btConv ? normSignoBt(btConv.signoReal) : '';

    const evalsConv = btConvActivo
      ? top8.map((item) => {
          const proj = proyectarNumSiBase10(item.numero, baseNum, modoS);
          const numPred = proj.numero;
          let digitosAcertados = 0;
          for (let p = 0; p < 4; p++) {
            if (numPred[p] === numRealConv[p]) digitosAcertados++;
          }
          return {
            rank: item.rank,
            numero: numPred,
            acierto4C: numPred === numRealConv,
            acierto3C: numPred.slice(1, 4) === numRealConv.slice(1, 4),
            acierto2C: numPred.slice(2, 4) === numRealConv.slice(2, 4),
            digitosAcertados,
            aciertoSigno: Boolean(signoRealConvNorm && normSignoBt(item.signo) === signoRealConvNorm)
          };
        })
      : [];

    if (panelBtConv) {
      if (btConvActivo) {
        panelBtConv.style.display = 'block';
        const hits4C = evalsConv.filter(e => e.acierto4C);
        const hits3C = evalsConv.filter(e => e.acierto3C);
        const hits2C = evalsConv.filter(e => e.acierto2C);
        const hitsSigno = evalsConv.filter(e => e.aciertoSigno);
        const mejorItem = evalsConv.reduce((best, cur) => (cur.digitosAcertados > best.digitosAcertados ? cur : best), evalsConv[0]);

        panelBtConv.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
            <div>
              <div style="font-size:0.75rem;font-weight:700;color:var(--primary);text-transform:uppercase;">
                🎯 Verificación de Predicción vs Realidad (Backtest — Top 8 de Oro${esB10 ? ' · Base 10' : ''})
              </div>
              <div style="font-size:0.95rem;font-weight:800;color:var(--text-main);margin-top:0.2rem;">
                Resultado Real Siguiente: <span style="font-family:var(--font-mono);color:#38bdf8;font-size:1.15rem;">${numRealConv}</span>
                <span style="font-size:0.85rem;color:var(--text-muted);font-weight:500;">(${btConv.fechaReal}${btConv.signoReal ? ' &bull; ' + renderSignoWithIcon(btConv.signoReal, 14) : ''}${esB10 && realNextSorteo && realNextSorteo.db10 ? ' · DB10 real: ' + realNextSorteo.db10 : ''})</span>
              </div>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <span class="badge ${hits4C.length ? 'badge-success' : 'badge-danger'}">
                4 Cifras: ${hits4C.length ? `¡PLENO ACERTADO! (#${hits4C.map(h => h.rank).join(', #')})` : 'Sin acierto pleno'}
              </span>
              <span class="badge ${hits3C.length ? 'badge-success' : 'badge-info'}">
                3C Fin: ${hits3C.length ? `¡ACERTADO! (#${hits3C.map(h => h.rank).join(', #')})` : 'No'}
              </span>
              <span class="badge ${hits2C.length ? 'badge-success' : 'badge-info'}">
                2C Fin: ${hits2C.length ? `¡ACERTADO! (#${hits2C.map(h => h.rank).join(', #')})` : 'No'}
              </span>
              <span class="badge ${mejorItem.digitosAcertados >= 2 ? 'badge-success' : 'badge-warning'}">
                Mejor: ${mejorItem.digitosAcertados} de 4 dígitos (#${mejorItem.rank})
              </span>
              ${signoRealConvNorm ? `
                <span class="badge ${hitsSigno.length ? 'badge-success' : 'badge-info'}">
                  Signo: ${hitsSigno.length ? `¡ACERTADO! (${hitsSigno.length}/8)` : 'No'}
                </span>
              ` : ''}
            </div>
          </div>
        `;
      } else {
        panelBtConv.style.display = 'none';
      }
    }

    if (gridConvergencia) {
      if (!top8.length) {
        renderFlatSummaryStrip('gridConvergenciaEntropica', []);
        gridConvergencia.innerHTML = `<p style="color:var(--text-muted);font-size:0.85rem;">Calculando los 8 números de oro...</p>`;
      } else {
        renderFlatSummaryStrip(
          'gridConvergenciaEntropica',
          top8.map((item, idx) => {
            const proj = proyectarNumSiBase10(item.numero, baseNum, modoS);
            const ev = btConvActivo ? evalsConv[idx] : null;
            return {
              numero: proj.numero,
              db10: proj.db10,
              signo: item.signo || '',
              isHit: Boolean(ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C)),
              origen: esB10 ? `Convergencia Entrópica Base 10 (#${idx + 1})` : `Convergencia Entrópica (#${idx + 1})`
            };
          }),
          { label: 'Top 8 Oro:', comodinMotor: 'oro' }
        );
        gridConvergencia.innerHTML = top8.map((item, idx) => {
          const proj = proyectarNumSiBase10(item.numero, baseNum, modoS);
          const ev = btConvActivo ? evalsConv[idx] : null;
          const esAciertoClave = Boolean(ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C));
          const numeroHtml = ev
            ? ev.numero.split('').map((ch, p) => (
                ch === numRealConv[p]
                  ? `<span class="convergencia-digit-hit" title="Dígito acertado en posición D${p + 1}">${ch}</span>`
                  : ch
              )).join('')
            : proj.numero;

          const btStripHtml = ev ? `
            <div class="convergencia-bt-strip ${esAciertoClave ? 'is-hit' : ''}">
              <span>Real: <strong>${numRealConv}</strong></span>
              <div style="display:flex;gap:0.35rem;flex-wrap:wrap;align-items:center;">
                ${ev.acierto4C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">¡PLENO 4C!</span>' : ''}
                ${!ev.acierto4C && ev.acierto3C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">3C Fin ✓</span>' : ''}
                ${!ev.acierto4C && !ev.acierto3C && ev.acierto2C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">2C Fin ✓</span>' : ''}
                <span class="badge ${ev.digitosAcertados >= 2 ? 'badge-success' : 'badge-warning'}" style="font-size:0.68rem;padding:0.12rem 0.45rem;">${ev.digitosAcertados}/4 díg.</span>
                ${ev.aciertoSigno ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">Signo ✓</span>' : ''}
              </div>
            </div>
          ` : '';

          const origOro = esB10 ? `Predictor Secuencial Base 10 (Oro #${item.rank})` : `Predictor Secuencial (Oro #${item.rank})`;

          return `
          <div class="convergencia-card ${idx === 0 ? 'is-top1' : ''} ${esAciertoClave ? 'is-bt-hit' : ''}">
            <div class="convergencia-header">
              <span class="convergencia-rank-badge">#${item.rank} ${esB10 ? 'ORO BASE 10' : 'ELECCIÓN DE ORO'}</span>
              <span class="sign-badge" style="font-size:0.75rem;padding:0.15rem 0.55rem;font-weight:700;">
                ${renderSignoWithIcon(item.signo, 14)}
              </span>
            </div>

            <div class="convergencia-number-row">
              <div>
                <div class="convergencia-number pred-save-trigger" data-save-num="${proj.numero}" data-save-signo="${item.signo || ''}" data-save-origen="${origOro}" data-comodin-target-motor="oro" title="Clic para guardar #${proj.numero} en Mis Jugadas o enviarlo como Comodín">${numeroHtml}</div>
                ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero) : ''}
              </div>
              <div class="convergencia-score-tag" title="Score de Convergencia Multidimensional">${item.score}%</div>
            </div>

            ${btStripHtml}

            <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;color:var(--text-muted);">
              <span>${item.nivel}</span>
              <span>Cohesión: <strong style="color:var(--text-main);">${item.cohesionScore}x</strong></span>
            </div>

            <div class="convergencia-tags-row">
              <span class="convergencia-pill highlight" title="Probabilidad de que el 1er dígito acompañe al último">
                D1-D4: <strong>${item.r14}%</strong> (${item.diff14Pct >= 0 ? '+' : ''}${item.diff14Pct}%)
              </span>
              <span class="convergencia-pill" title="Afinidad pareja inicial">
                Par Ini: <strong>${item.r12}%</strong>
              </span>
              <span class="convergencia-pill" title="Afinidad pareja terminal">
                Par Fin: <strong>${item.r34}%</strong>
              </span>
              <span class="convergencia-pill" title="Fuerza en predictor secuencial">
                Secuencial: <strong>${item.secAvg}%</strong>
              </span>
            </div>

            <div class="convergencia-reason">
              ${item.fundamentacion}
            </div>
          </div>
        `;
        }).join('');
      }
    }

    // 5.55 Renderizar Los 8 Números de Diamante (Motor de Convergencia Diamante)
    const panelDiamante = document.getElementById('panelDiamanteEntropico');
    const gridDiamante = document.getElementById('gridDiamanteEntropico');
    const radarDiamante = document.getElementById('diamanteRadarMeta');
    const panelBtDiamante = document.getElementById('panelBacktestDiamante');
    const badgeDiamanteMeta = document.getElementById('badgeSecDiamanteMeta');
    const diaData = state.calculos.diamanteSecuencial;

    if (panelDiamante && gridDiamante) {
      if (!diaData || !Array.isArray(diaData.items) || !diaData.items.length) {
        panelDiamante.style.display = 'none';
      } else {
        panelDiamante.style.display = 'block';
        if (badgeDiamanteMeta) {
          badgeDiamanteMeta.textContent = `${diaData.terminales2CUnicas}/8 2C únicos · ${diaData.terminales3CUnicas}/8 3C únicos`;
        }

        if (radarDiamante && diaData.telemetria) {
          const tp = diaData.telemetria.parejas;
          const tt = diaData.telemetria.ternas;
          const fmtParList = (arrP, posStart) => arrP.map(p => {
            const pr = proyectarSliceSiBase10(p, baseNum, posStart, modoS);
            return `<strong class="col-mono" style="color:#38bdf8;">${pr.valor}</strong>`;
          }).join(' · ');
          const fmtPar14List = (arrP) => arrP.map(p => {
            if (!esB10) return `<strong class="col-mono" style="color:#38bdf8;">${p[0]}__${p[1]}</strong>`;
            const a = ((parseInt(baseNum[0], 10) || 0) + (parseInt(p[0], 10) || 0)) % 10;
            const b = ((parseInt(baseNum[3], 10) || 0) + (parseInt(p[1], 10) || 0)) % 10;
            return `<strong class="col-mono" style="color:#38bdf8;">${a}__${b}</strong>`;
          }).join(' · ');

          radarDiamante.innerHTML = `
            <div class="diamante-radar-pill">
              <div style="display:flex;justify-content:space-between;color:var(--text-muted);font-weight:700;">
                <span>Pareja P12 (Ini)</span>
                <span class="col-mono">${tp.p12.exactas}x${tp.p12.exactasL2 ? ` · L2:${tp.p12.exactasL2}` : ''}</span>
              </div>
              <div>Base <span class="col-mono">${tp.p12.actual}__</span> → ${fmtParList(tp.p12.top, 0)}</div>
            </div>
            <div class="diamante-radar-pill">
              <div style="display:flex;justify-content:space-between;color:var(--text-muted);font-weight:700;">
                <span>Pareja P23 (Centro)</span>
                <span class="col-mono">${tp.p23.exactas}x${tp.p23.exactasL2 ? ` · L2:${tp.p23.exactasL2}` : ''}</span>
              </div>
              <div>Base <span class="col-mono">_${tp.p23.actual}_</span> → ${fmtParList(tp.p23.top, 1)}</div>
            </div>
            <div class="diamante-radar-pill">
              <div style="display:flex;justify-content:space-between;color:var(--text-muted);font-weight:700;">
                <span>Pareja P34 (Final)</span>
                <span class="col-mono">${tp.p34.exactas}x${tp.p34.exactasL2 ? ` · L2:${tp.p34.exactasL2}` : ''}</span>
              </div>
              <div>Base <span class="col-mono">__${tp.p34.actual}</span> → ${fmtParList(tp.p34.top, 2)}</div>
            </div>
            <div class="diamante-radar-pill">
              <div style="display:flex;justify-content:space-between;color:var(--text-muted);font-weight:700;">
                <span>Extremos P14 (D1–D4)</span>
                <span class="col-mono">${tp.p14.exactas}x${tp.p14.exactasL2 ? ` · L2:${tp.p14.exactasL2}` : ''}</span>
              </div>
              <div>Base <span class="col-mono">${tp.p14.actual[0]}__${tp.p14.actual[1]}</span> → ${fmtPar14List(tp.p14.top)}</div>
            </div>
            <div class="diamante-radar-pill is-terna">
              <div style="display:flex;justify-content:space-between;color:#a5b4fc;font-weight:800;">
                <span>🌟 1ª Terna (D1–D3)</span>
                <span class="col-mono">${tt.t123.exactas}x + ${tt.t123.analogos} vec.</span>
              </div>
              <div>Base <span class="col-mono">${tt.t123.actual}_</span> → ${fmtParList(tt.t123.top, 0)}</div>
            </div>
            <div class="diamante-radar-pill is-terna">
              <div style="display:flex;justify-content:space-between;color:#a5b4fc;font-weight:800;">
                <span>🔥 2ª Terna (D2–D4)</span>
                <span class="col-mono">${tt.t234.exactas}x + ${tt.t234.analogos} vec.</span>
              </div>
              <div>Base <span class="col-mono">_${tt.t234.actual}</span> → ${fmtParList(tt.t234.top, 1)}</div>
            </div>
          `;
        }

        const evalsDia = btConvActivo
          ? diaData.items.map(it => {
              const proj = proyectarNumSiBase10(it.numero, baseNum, modoS);
              const numP = proj.numero;
              let digHits = 0;
              for (let p = 0; p < 4; p++) if (numP[p] === numRealConv[p]) digHits++;
              return {
                rank: it.rank,
                numero: numP,
                acierto4C: numP === numRealConv,
                acierto3C: numP.slice(1, 4) === numRealConv.slice(1, 4),
                acierto2C: numP.slice(2, 4) === numRealConv.slice(2, 4),
                digitosAcertados: digHits,
                aciertoSigno: Boolean(signoRealConvNorm && normSignoBt(it.signo) === signoRealConvNorm)
              };
            })
          : [];

        if (panelBtDiamante) {
          if (btConvActivo && evalsDia.length) {
            panelBtDiamante.style.display = 'block';
            const d4 = evalsDia.filter(e => e.acierto4C);
            const d3 = evalsDia.filter(e => e.acierto3C);
            const d2 = evalsDia.filter(e => e.acierto2C);
            const bestD = evalsDia.reduce((b, c) => c.digitosAcertados > b.digitosAcertados ? c : b, evalsDia[0]);
            panelBtDiamante.innerHTML = `
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
                <div>
                  <div style="font-size:0.75rem;font-weight:700;color:#38bdf8;text-transform:uppercase;">
                    💎 Backtest — Los 8 Números de Diamante${esB10 ? ' (Base 10)' : ''}
                  </div>
                  <div style="font-size:0.92rem;font-weight:800;margin-top:0.15rem;">
                    Real: <span class="col-mono" style="color:#38bdf8;">${numRealConv}</span>
                    ${btConv && btConv.signoReal ? `<span style="margin-left:0.35rem;">${renderSignoWithIcon(btConv.signoReal, 14)}</span>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
                  <span class="badge ${d4.length ? 'badge-success' : 'badge-danger'}">4C: ${d4.length ? `¡PLENO! (#${d4.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${d3.length ? 'badge-success' : 'badge-info'}">3C: ${d3.length ? `✓ (#${d3.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${d2.length ? 'badge-success' : 'badge-info'}">2C: ${d2.length ? `✓ (#${d2.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${bestD.digitosAcertados >= 2 ? 'badge-success' : 'badge-warning'}">Mejor: ${bestD.digitosAcertados}/4 (#${bestD.rank})</span>
                </div>
              </div>
            `;
          } else {
            panelBtDiamante.style.display = 'none';
          }
        }

        renderFlatSummaryStrip(
          'gridDiamanteEntropico',
          diaData.items.map((item, idx) => {
            const proj = proyectarNumSiBase10(item.numero, baseNum, modoS);
            const ev = btConvActivo ? evalsDia[idx] : null;
            return {
              numero: proj.numero,
              db10: proj.db10,
              signo: item.signo || '',
              origen: esB10 ? `Secuencial Diamante Base 10 (#${item.rank})` : `Secuencial Diamante (#${item.rank})`,
              isHit: Boolean(ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C))
            };
          }),
          { label: esB10 ? 'Diamante Base 10 (8):' : 'Diamante Rápido (8):', comodinMotor: 'diamante' }
        );

        gridDiamante.innerHTML = diaData.items.map((item, idx) => {
          const proj = proyectarNumSiBase10(item.numero, baseNum, modoS);
          const ev = btConvActivo ? evalsDia[idx] : null;
          const esAciertoClave = ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C);
          const numeroHtml = btConvActivo
            ? proj.numero.split('').map((ch, p) =>
                ch === numRealConv[p]
                  ? `<span class="convergencia-digit-hit" title="Dígito acertado en posición D${p + 1}">${ch}</span>`
                  : ch
              ).join('')
            : proj.numero;

          const btStripHtml = ev ? `
            <div class="convergencia-bt-strip ${esAciertoClave ? 'is-hit' : ''}">
              <span>Real: <strong>${numRealConv}</strong></span>
              <div style="display:flex;gap:0.35rem;flex-wrap:wrap;align-items:center;">
                ${ev.acierto4C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">🏆 ¡PLENO 4C!</span>' : ''}
                ${!ev.acierto4C && ev.acierto3C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">🎯 3C Fin ✓</span>' : ''}
                ${!ev.acierto4C && !ev.acierto3C && ev.acierto2C ? '<span class="badge badge-info" style="font-size:0.68rem;padding:0.12rem 0.45rem;">✨ 2C Fin ✓</span>' : ''}
                <span class="badge ${ev.digitosAcertados >= 2 ? 'badge-warning' : 'badge-secondary'}" style="font-size:0.68rem;padding:0.12rem 0.45rem;">${ev.digitosAcertados}/4 dig.${ev.aciertoSigno ? ' · Signo ✓' : ''}</span>
              </div>
            </div>
          ` : '';

          const origDia = esB10 ? `Secuencial Diamante Base 10 (#${item.rank})` : `Secuencial Diamante (#${item.rank})`;

          return `
            <div class="convergencia-card diamante-card ${idx === 0 ? 'is-top1' : ''} ${esAciertoClave ? 'is-bt-hit' : ''}">
              <div class="convergencia-header">
                <span class="convergencia-rank-badge">#${item.rank} ${esB10 ? 'DIAMANTE B10' : 'DIAMANTE'}</span>
                <span class="sign-badge" style="font-size:0.75rem;padding:0.15rem 0.55rem;font-weight:700;">
                  ${renderSignoWithIcon(item.signo, 14)}
                </span>
              </div>

              <div class="convergencia-number-row">
                <div>
                  <div class="convergencia-number pred-save-trigger" data-save-num="${proj.numero}" data-save-signo="${item.signo || ''}" data-save-origen="${origDia}" data-comodin-target-motor="diamante" title="Clic para guardar #${proj.numero} en Mis Jugadas o enviarlo como Comodín">${numeroHtml}</div>
                  ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero) : ''}
                </div>
                <div class="convergencia-score-tag" style="color:#38bdf8;" title="Score Diamante Multi-Nivel">${item.score}%</div>
              </div>

              ${btStripHtml}

              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;color:var(--text-muted);gap:0.35rem;">
                <span>${item.origenDominante}</span>
                <span>Coh: <strong style="color:var(--text-main);">${item.cohesionScore}x</strong></span>
              </div>

              <div class="convergencia-tags-row">
                <span class="convergencia-pill highlight" title="Fuerza secuencial de la 2ª Terna (D2–D4)">
                  2ª Terna: <strong>${item.liftT234}%</strong>
                </span>
                <span class="convergencia-pill" title="Fuerza secuencial de la 1ª Terna (D1–D3)">
                  1ª Terna: <strong>${item.liftT123}%</strong>
                </span>
                <span class="convergencia-pill" title="Fuerza secuencial de la pareja terminal P34">
                  P34: <strong>${item.liftP34}%</strong>
                </span>
                <span class="convergencia-pill" title="Fuerza secuencial de la pareja inicial P12">
                  P12: <strong>${item.liftP12}%</strong>
                </span>
              </div>

              <div class="convergencia-reason">
                ${item.fundamentacion}
              </div>
            </div>
          `;
        }).join('');
        actualizarPreviewComodinMotor('diamante');
      }
    }

    // 5.58 Renderizar Los 8 Números de Platino (Motor Neuronal Secuencial Autocalibrado)
    const panelPlatino = document.getElementById('panelPlatinoAutocalibrado');
    const gridPlatino = document.getElementById('gridPlatinoAutocalibrado');
    const diagPlatino = document.getElementById('platinoDiagnosticoWrap');
    const panelBtPlatino = document.getElementById('panelBacktestPlatino');
    const badgePlatinoMeta = document.getElementById('badgeSecPlatinoMeta');
    const plaData = state.calculos.platinoSecuencial;

    if (panelPlatino && gridPlatino) {
      if (!plaData || !Array.isArray(plaData.items) || !plaData.items.length) {
        panelPlatino.style.display = 'none';
      } else {
        panelPlatino.style.display = 'block';
        if (badgePlatinoMeta) {
          badgePlatinoMeta.textContent = `Entrenado en ${plaData.totalEntrenados.toLocaleString()} sorteos · ${plaData.terminales2CUnicas}/8 únicos`;
        }

        if (diagPlatino) {
          const ac = plaData.aciertos;
          const cal = plaData.calibracion;
          const ll2CColor = cal.deltaLL2CRec >= 0 ? '#34d399' : 'var(--accent-amber)';
          const posBarsHtml = (plaData.pesosPos || []).map(w => {
            const pctWidth = Math.min(100, Math.round((w.pesoPct / 22) * 100));
            const isLow = w.deltaVsInit < -1.0;
            const dTxt = `${w.deltaVsInit >= 0 ? '+' : ''}${w.deltaVsInit}%`;
            return `
              <div class="platino-weight-row" title="Por posición — D1:${w.porPos[0]}% · D2:${w.porPos[1]}% · D3:${w.porPos[2]}% · D4:${w.porPos[3]}%">
                <span style="font-weight:700;color:var(--text-main);white-space:nowrap;">${w.nombre}</span>
                <div class="platino-weight-bar-bg"><div class="platino-weight-bar-fill ${isLow ? 'is-low' : ''}" style="width:${pctWidth}%;"></div></div>
                <strong class="col-mono" style="text-align:right;color:${isLow ? 'var(--text-muted)' : '#34d399'};">${w.pesoPct}%</strong>
                <span class="col-mono" style="text-align:right;font-size:0.66rem;color:${w.deltaVsInit >= 0 ? '#34d399' : '#94a3b8'};">${dTxt}</span>
              </div>
            `;
          }).join('');

          const structBarsHtml = (plaData.pesos2C || []).map(w => {
            const pctWidth = Math.min(100, Math.round((w.pesoPct / 40) * 100));
            const isLow = w.deltaVsInit < -2.0;
            const dTxt = `${w.deltaVsInit >= 0 ? '+' : ''}${w.deltaVsInit}%`;
            return `
              <div class="platino-weight-row">
                <span style="font-weight:700;color:var(--text-main);white-space:nowrap;">${w.nombre}</span>
                <div class="platino-weight-bar-bg"><div class="platino-weight-bar-fill ${isLow ? 'is-low' : ''}" style="width:${pctWidth}%;"></div></div>
                <strong class="col-mono" style="text-align:right;color:${isLow ? 'var(--text-muted)' : '#38bdf8'};">${w.pesoPct}%</strong>
                <span class="col-mono" style="text-align:right;font-size:0.66rem;color:${w.deltaVsInit >= 0 ? '#38bdf8' : '#94a3b8'};">${dTxt}</span>
              </div>
            `;
          }).join('');

          diagPlatino.innerHTML = `
            <div class="platino-kpi-strip">
              <div class="platino-kpi-box">
                <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;font-weight:700;">2C Finales (Últ. ${ac.ventana})</div>
                <div class="col-mono" style="font-size:1.12rem;font-weight:900;color:#34d399;">${ac.pct2}% <span style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">(${ac.h2})</span></div>
                <div style="font-size:0.68rem;color:var(--text-dim);">Azar 8 boletos: 8.00%</div>
              </div>
              <div class="platino-kpi-box">
                <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;font-weight:700;">3C Finales (Últ. ${ac.ventana})</div>
                <div class="col-mono" style="font-size:1.12rem;font-weight:900;color:#38bdf8;">${ac.pct3}% <span style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">(${ac.h3})</span></div>
                <div style="font-size:0.68rem;color:var(--text-dim);">Azar 8 boletos: 0.80%</div>
              </div>
              <div class="platino-kpi-box">
                <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;font-weight:700;">4C Pleno / Casi 4C (3/4)</div>
                <div class="col-mono" style="font-size:1.12rem;font-weight:900;color:#fbbf24;">${ac.h4} <span style="font-size:0.74rem;color:var(--text-muted);font-weight:600;">· ${ac.pctCasi4C}% a 1 cifra</span></div>
                <div style="font-size:0.68rem;color:var(--text-dim);">Mejor dig. prom.: ${ac.mejorDigProm}/4</div>
              </div>
              <div class="platino-kpi-box">
                <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;font-weight:700;">Signo Top 4 Online</div>
                <div class="col-mono" style="font-size:1.12rem;font-weight:900;color:#c084fc;">${ac.sigTop4Pct}%</div>
                <div style="font-size:0.68rem;color:var(--text-dim);">Azar Top 4: 33.3%</div>
              </div>
              <div class="platino-kpi-box">
                <div style="font-size:0.68rem;color:var(--text-muted);text-transform:uppercase;font-weight:700;">Calibración ΔLL 2C</div>
                <div class="col-mono" style="font-size:1.12rem;font-weight:900;color:${ll2CColor};">${cal.deltaLL2CRec >= 0 ? '+' : ''}${cal.deltaLL2CRec} <span style="font-size:0.7rem;">mnat</span></div>
                <div style="font-size:0.68rem;color:var(--text-dim);">> 0 supera entropía azar</div>
              </div>
            </div>

            <div class="platino-weights-grid">
              <div class="platino-weights-box">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.74rem;font-weight:800;color:#34d399;margin-bottom:0.35rem;">
                  <span>🎛️ 9 Cabezas de Atención Posicional (Peso Aprendido)</span>
                  <span style="font-size:0.68rem;color:var(--text-muted);font-weight:600;">vs 11.1% inicial</span>
                </div>
                ${posBarsHtml}
              </div>
              <div class="platino-weights-box">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.74rem;font-weight:800;color:#38bdf8;margin-bottom:0.35rem;">
                  <span>🔗 5 Cabezas de Estructura 2C/Terna (Peso Aprendido)</span>
                  <span style="font-size:0.68rem;color:var(--text-muted);font-weight:600;">vs 20.0% inicial</span>
                </div>
                ${structBarsHtml}
                <div style="margin-top:0.65rem;padding-top:0.5rem;border-top:1px solid var(--border-subtle);font-size:0.72rem;color:var(--text-muted);line-height:1.4;">
                  <strong style="color:var(--text-main);">Diagnóstico online:</strong> ${plaData.diagnostico}
                </div>
              </div>
            </div>
          `;
        }

        const evalsPla = btConvActivo
          ? plaData.items.map(it => {
              const proj = proyectarNumSiBase10(it.numero, baseNum, modoS);
              const numP = proj.numero;
              let digHits = 0;
              for (let p = 0; p < 4; p++) if (numP[p] === numRealConv[p]) digHits++;
              return {
                rank: it.rank,
                numero: numP,
                acierto4C: numP === numRealConv,
                acierto3C: numP.slice(1, 4) === numRealConv.slice(1, 4),
                acierto2C: numP.slice(2, 4) === numRealConv.slice(2, 4),
                digitosAcertados: digHits,
                aciertoSigno: Boolean(signoRealConvNorm && normSignoBt(it.signo) === signoRealConvNorm)
              };
            })
          : [];

        if (panelBtPlatino) {
          if (btConvActivo && evalsPla.length) {
            panelBtPlatino.style.display = 'block';
            const p4 = evalsPla.filter(e => e.acierto4C);
            const p3 = evalsPla.filter(e => e.acierto3C);
            const p2 = evalsPla.filter(e => e.acierto2C);
            const bestP = evalsPla.reduce((b, c) => c.digitosAcertados > b.digitosAcertados ? c : b, evalsPla[0]);
            panelBtPlatino.innerHTML = `
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
                <div>
                  <div style="font-size:0.75rem;font-weight:700;color:#34d399;text-transform:uppercase;">
                    🧠 Backtest — Los 8 Números de Platino${esB10 ? ' (Base 10)' : ''}
                  </div>
                  <div style="font-size:0.92rem;font-weight:800;margin-top:0.15rem;">
                    Real: <span class="col-mono" style="color:#38bdf8;">${numRealConv}</span>
                    ${btConv && btConv.signoReal ? `<span style="margin-left:0.35rem;">${renderSignoWithIcon(btConv.signoReal, 14)}</span>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
                  <span class="badge ${p4.length ? 'badge-success' : 'badge-danger'}">4C: ${p4.length ? `¡PLENO! (#${p4.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${p3.length ? 'badge-success' : 'badge-info'}">3C: ${p3.length ? `✓ (#${p3.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${p2.length ? 'badge-success' : 'badge-info'}">2C: ${p2.length ? `✓ (#${p2.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${bestP.digitosAcertados >= 2 ? 'badge-success' : 'badge-warning'}">Mejor: ${bestP.digitosAcertados}/4 (#${bestP.rank})</span>
                </div>
              </div>
            `;
          } else {
            panelBtPlatino.style.display = 'none';
          }
        }

        renderFlatSummaryStrip(
          'gridPlatinoAutocalibrado',
          plaData.items.map((item, idx) => {
            const proj = proyectarNumSiBase10(item.numero, baseNum, modoS);
            const ev = btConvActivo ? evalsPla[idx] : null;
            return {
              numero: proj.numero,
              db10: proj.db10,
              signo: item.signo || '',
              origen: esB10 ? `Secuencial Platino Base 10 (#${item.rank})` : `Secuencial Platino (#${item.rank})`,
              isHit: Boolean(ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C))
            };
          }),
          { label: esB10 ? 'Platino Base 10 (8):' : 'Platino Rápido (8):', comodinMotor: 'platino' }
        );

        gridPlatino.innerHTML = plaData.items.map((item, idx) => {
          const proj = proyectarNumSiBase10(item.numero, baseNum, modoS);
          const ev = btConvActivo ? evalsPla[idx] : null;
          const esAciertoClave = ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C);
          const numeroHtml = btConvActivo
            ? proj.numero.split('').map((ch, p) =>
                ch === numRealConv[p]
                  ? `<span class="convergencia-digit-hit" title="Dígito acertado en posición D${p + 1}">${ch}</span>`
                  : ch
              ).join('')
            : proj.numero;

          const btStripHtml = ev ? `
            <div class="convergencia-bt-strip ${esAciertoClave ? 'is-hit' : ''}">
              <span>Real: <strong>${numRealConv}</strong></span>
              <div style="display:flex;gap:0.35rem;flex-wrap:wrap;align-items:center;">
                ${ev.acierto4C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">🏆 ¡PLENO 4C!</span>' : ''}
                ${!ev.acierto4C && ev.acierto3C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">🎯 3C Fin ✓</span>' : ''}
                ${!ev.acierto4C && !ev.acierto3C && ev.acierto2C ? '<span class="badge badge-info" style="font-size:0.68rem;padding:0.12rem 0.45rem;">✨ 2C Fin ✓</span>' : ''}
                <span class="badge ${ev.digitosAcertados >= 2 ? 'badge-warning' : 'badge-secondary'}" style="font-size:0.68rem;padding:0.12rem 0.45rem;">${ev.digitosAcertados}/4 dig.${ev.aciertoSigno ? ' · Signo ✓' : ''}</span>
              </div>
            </div>
          ` : '';

          const origPla = esB10 ? `Secuencial Platino Base 10 (#${item.rank})` : `Secuencial Platino (#${item.rank})`;

          return `
            <div class="convergencia-card platino-card ${idx === 0 ? 'is-top1' : ''} ${esAciertoClave ? 'is-bt-hit' : ''}">
              <div class="convergencia-header">
                <span class="convergencia-rank-badge">#${item.rank} ${esB10 ? 'PLATINO B10' : 'PLATINO'}</span>
                <span class="sign-badge" style="font-size:0.75rem;padding:0.15rem 0.55rem;font-weight:700;">
                  ${renderSignoWithIcon(item.signo, 14)}
                </span>
              </div>

              <div class="convergencia-number-row">
                <div>
                  <div class="convergencia-number pred-save-trigger" data-save-num="${proj.numero}" data-save-signo="${item.signo || ''}" data-save-origen="${origPla}" data-comodin-target-motor="platino" title="Clic para guardar #${proj.numero} en Mis Jugadas o enviarlo como Comodín">${numeroHtml}</div>
                  ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero) : ''}
                </div>
                <div class="convergencia-score-tag" style="color:#34d399;" title="Score Neuronal Autocalibrado">${item.score}%</div>
              </div>

              ${btStripHtml}

              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;color:var(--text-muted);gap:0.35rem;">
                <span>${item.motorDom}</span>
                <span>Pos: <strong style="color:var(--text-main);">${item.posRelPct}%</strong></span>
              </div>

              <div class="convergencia-tags-row">
                <span class="convergencia-pill highlight" title="Probabilidad calibrada del terminal 2C">
                  2C *${proj.numero.slice(2, 4)}: <strong>${item.prob2CPct}%</strong>
                </span>
                <span class="convergencia-pill" title="Lift relativo del terminal frente al azar (100%)">
                  Lift 2C: <strong>${item.lift2CRel}%</strong>
                </span>
                <span class="convergencia-pill" title="Probabilidad online del signo sugerido">
                  Signo: <strong>${item.signoProbPct}%</strong>
                </span>
              </div>

              <div class="convergencia-reason">
                ${item.fundamentacion}
              </div>
            </div>
          `;
        }).join('');
        actualizarPreviewComodinMotor('platino');
      }
    }

    // 5.6 Panel adicional en Modo Base 10: Fusión Secuencial Normal × Base 10 (8 Resultados)
    const panelFusionB10 = document.getElementById('panelSecuencialFusionB10');
    if (panelFusionB10) {
      const fusData = esB10 ? state.calculos.secuencialFusionB10 : null;
      if (esB10 && fusData && Array.isArray(fusData.items) && fusData.items.length) {
        panelFusionB10.style.display = 'block';
        const badgeMeta = document.getElementById('badgeSecFusionB10Meta');
        if (badgeMeta) {
          badgeMeta.textContent = `${fusData.terminales2CUnicas}/8 terminales 2C · ${fusData.dobleConsensoCount} doble consenso`;
        }

        const evalsFus = btConvActivo
          ? fusData.items.map(it => {
              let digHits = 0;
              for (let p = 0; p < 4; p++) if (it.numero[p] === numRealConv[p]) digHits++;
              return {
                rank: it.rank,
                numero: it.numero,
                acierto4C: it.numero === numRealConv,
                acierto3C: it.numero.slice(1, 4) === numRealConv.slice(1, 4),
                acierto2C: it.numero.slice(2, 4) === numRealConv.slice(2, 4),
                digitosAcertados: digHits,
                aciertoSigno: Boolean(signoRealConvNorm && normSignoBt(it.signo) === signoRealConvNorm)
              };
            })
          : [];

        const panelBtFus = document.getElementById('panelBacktestSecFusionB10');
        if (panelBtFus) {
          if (btConvActivo && evalsFus.length) {
            panelBtFus.style.display = 'block';
            const f4 = evalsFus.filter(e => e.acierto4C);
            const f3 = evalsFus.filter(e => e.acierto3C);
            const f2 = evalsFus.filter(e => e.acierto2C);
            const bestF = evalsFus.reduce((b, c) => c.digitosAcertados > b.digitosAcertados ? c : b, evalsFus[0]);
            panelBtFus.innerHTML = `
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
                <div>
                  <div style="font-size:0.75rem;font-weight:700;color:#c084fc;text-transform:uppercase;">
                    🎯 Backtest — Fusión Normal × Base 10 (8 Resultados)
                  </div>
                  <div style="font-size:0.92rem;font-weight:800;margin-top:0.15rem;">
                    Real: <span class="col-mono" style="color:#38bdf8;">${numRealConv}</span>
                    ${realNextSorteo && realNextSorteo.db10 ? `<span style="font-size:0.8rem;color:var(--text-muted);font-weight:500;">(DB10 real: ${realNextSorteo.db10})</span>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
                  <span class="badge ${f4.length ? 'badge-success' : 'badge-danger'}">4C: ${f4.length ? `¡PLENO! (#${f4.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${f3.length ? 'badge-success' : 'badge-info'}">3C: ${f3.length ? `✓ (#${f3.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${f2.length ? 'badge-success' : 'badge-info'}">2C: ${f2.length ? `✓ (#${f2.map(h => h.rank).join(', #')})` : 'No'}</span>
                  <span class="badge ${bestF.digitosAcertados >= 2 ? 'badge-success' : 'badge-warning'}">Mejor: ${bestF.digitosAcertados}/4 (#${bestF.rank})</span>
                </div>
              </div>
            `;
          } else {
            panelBtFus.style.display = 'none';
          }
        }

        const gridFus = document.getElementById('gridSecuencialFusionB10');
        if (gridFus) {
          renderFlatSummaryStrip(
            'gridSecuencialFusionB10',
            fusData.items.map((it, idx) => {
              const ev = btConvActivo ? evalsFus[idx] : null;
              return {
                numero: it.numero,
                db10: it.db10,
                signo: it.signo || '',
                isHit: Boolean(ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C)),
                origen: `Fusión Secuencial Normal×Base10 (#${it.rank})`
              };
            }),
            { label: 'Fusión (8):' }
          );
          gridFus.innerHTML = fusData.items.map((it, idx) => {
            const ev = btConvActivo ? evalsFus[idx] : null;
            const esHit = Boolean(ev && (ev.acierto4C || ev.acierto3C || ev.acierto2C));
            const numHtml = ev
              ? it.numero.split('').map((ch, p) => (
                  ch === numRealConv[p]
                    ? `<span class="convergencia-digit-hit" title="Dígito acertado D${p + 1}">${ch}</span>`
                    : ch
                )).join('')
              : it.numero;

            const btStrip = ev ? `
              <div class="convergencia-bt-strip ${esHit ? 'is-hit' : ''}">
                <span>Real: <strong>${numRealConv}</strong></span>
                <div style="display:flex;gap:0.35rem;flex-wrap:wrap;align-items:center;">
                  ${ev.acierto4C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">¡PLENO 4C!</span>' : ''}
                  ${!ev.acierto4C && ev.acierto3C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">3C Fin ✓</span>' : ''}
                  ${!ev.acierto4C && !ev.acierto3C && ev.acierto2C ? '<span class="badge badge-success" style="font-size:0.68rem;padding:0.12rem 0.45rem;">2C Fin ✓</span>' : ''}
                  <span class="badge ${ev.digitosAcertados >= 2 ? 'badge-success' : 'badge-warning'}" style="font-size:0.68rem;padding:0.12rem 0.45rem;">${ev.digitosAcertados}/4 díg.</span>
                </div>
              </div>
            ` : '';

            return `
              <div class="convergencia-card ${idx === 0 ? 'is-top1' : ''} ${esHit ? 'is-bt-hit' : ''}" style="border-color:${idx === 0 ? 'rgba(168, 85, 247, 0.7)' : 'rgba(168, 85, 247, 0.32)'};">
                <div class="convergencia-header">
                  <span class="convergencia-rank-badge" style="background:rgba(168, 85, 247, 0.22);color:#e9d5ff;">#${it.rank} FUSIÓN N×B10</span>
                  <span class="sign-badge" style="font-size:0.75rem;padding:0.15rem 0.55rem;font-weight:700;">
                    ${renderSignoWithIcon(it.signo, 14)}
                  </span>
                </div>

                <div class="convergencia-number-row">
                  <div>
                    <div class="convergencia-number pred-save-trigger" data-save-num="${it.numero}" data-save-signo="${it.signo || ''}" data-save-origen="Fusión Secuencial Normal×Base10 (#${it.rank})" title="Clic para guardar #${it.numero} en Mis Jugadas">${numHtml}</div>
                    ${renderDB10Sub(it.db10, it.baseNum, it.numero)}
                  </div>
                  <div class="convergencia-score-tag" style="color:#c084fc;" title="Score Fusión Normal × Base 10">${it.score}%</div>
                </div>

                ${btStrip}

                <div style="font-size:0.71rem;font-weight:700;color:var(--text-main);opacity:0.92;">
                  ${it.origenTag}${it.normRank ? ` (Norm #${it.normRank})` : ''}${it.b10Rank ? ` (DB10 #${it.b10Rank})` : ''}
                </div>

                <div class="convergencia-tags-row">
                  <span class="convergencia-pill highlight">D1-D4 Norm: <strong>${it.r14Norm}%</strong></span>
                  <span class="convergencia-pill">D1-D4 B10: <strong>${it.r14B10}%</strong></span>
                  <span class="convergencia-pill">Coh. Norm: <strong>${it.cohesionNorm}x</strong></span>
                  <span class="convergencia-pill">Coh. B10: <strong>${it.cohesionB10}x</strong></span>
                </div>

                <div class="convergencia-reason">
                  Actual <strong>#${it.baseNum}</strong> + DB10 <strong>${it.db10}</strong> = <strong>#${it.numero}</strong> (mod 10) · Cohesión combinada <strong>${it.cohesionComb}x</strong>.
                </div>
              </div>
            `;
          }).join('');
        }
      } else {
        panelFusionB10.style.display = 'none';
      }
    }

    // 6. Grid de las 4 Posiciones (D1, D2, D3, D4)
    const gridPos = document.getElementById('gridPosicionesSecuencial');
    if (gridPos) {
      gridPos.innerHTML = dataSec.posiciones.map(pos => {
        const isExp = state.secuencial.expandedPos[pos.pos];
        const matchesLmax = pos.matchesLmax || [];

        return `
          <div class="secuencial-pos-card">
            <div class="secuencial-pos-header">
              <div>
                <span class="secuencial-pos-tag">${pos.info.short} &bull; ${pos.info.label}</span>
                <div style="font-size:0.75rem;color:var(--text-muted);margin-top:0.15rem;">
                  Secuencia máxima: <strong>${pos.Lmax} sorteos</strong> (${matchesLmax.length} repeticiones)
                </div>
              </div>
              <span class="badge badge-primary">Top Pick: ${pos.topPick.digit}</span>
            </div>

            <!-- Ganador -->
            <div class="secuencial-pos-winner">
              <div class="secuencial-digit-circle">${pos.topPick.digit}</div>
              <div style="flex:1;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:0.8rem;font-weight:700;color:var(--text-main);">Dígito Predilecto</span>
                  <span style="font-size:1.15rem;font-weight:800;color:#10b981;font-family:var(--font-mono);">${pos.topPick.pct}%</span>
                </div>
                <div style="font-size:0.72rem;color:var(--text-muted);margin-top:0.2rem;">
                  2do: Dígito <strong>${pos.runnerUp.digit}</strong> (${pos.runnerUp.pct}%) &bull; 3ero: <strong>${pos.thirdPick.digit}</strong> (${pos.thirdPick.pct}%)
                </div>
              </div>
            </div>

            <!-- Cadena cronológica detectada -->
            <div style="background:rgba(0,0,0,0.15);padding:0.6rem 0.75rem;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);font-size:0.75rem;">
              <span style="color:var(--text-muted);">Patrón cronológico previo:</span>
              <div style="margin-top:0.35rem;font-family:var(--font-mono);font-weight:700;color:var(--text-main);display:flex;align-items:center;gap:0.3rem;flex-wrap:wrap;">
                ${pos.patronCronologico.map(d => `<span class="secuencial-chain-pill">${d}</span>`).join('<span style="opacity:0.4;">➔</span>')}
                <span style="color:#10b981;font-weight:800;">➔ [ ? = ${pos.topPick.digit} ]</span>
              </div>
            </div>

            <!-- Barras de probabilidad consolidada (0 al 9) -->
            <div>
              <div style="font-size:0.72rem;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:0.4rem;">
                Probabilidad Consolidada (0 al 9)
              </div>
              ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => {
                const item = pos.ranking.find(r => r.digit === d) || { digit: d, pct: 0 };
                const isWinner = (d === pos.topPick.digit);
                return `
                  <div class="secuencial-prob-row">
                    <span style="font-family:var(--font-mono);font-weight:${isWinner ? '800' : '600'};color:${isWinner ? '#10b981' : 'var(--text-main)'};">${d}</span>
                    <div class="secuencial-bar-track">
                      <div class="secuencial-bar-fill ${isWinner ? 'is-winner' : ''}" style="width:${Math.max(2, item.pct)}%;"></div>
                    </div>
                    <span style="font-family:var(--font-mono);font-size:0.72rem;text-align:right;color:${isWinner ? '#10b981' : 'var(--text-muted)'};font-weight:${isWinner ? '700' : '400'};">${item.pct}%</span>
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Botón para ver historial de repeticiones -->
            <button class="btn-action btn-toggle-pos-historial" data-pos="${pos.pos}" style="width:100%;justify-content:center;font-size:0.75rem;padding:0.4rem 0.6rem;">
              <span>${isExp ? '▲ Ocultar Historial' : '▼ Ver Repeticiones Históricas (' + matchesLmax.length + ')'}</span>
            </button>

            <!-- Tabla de coincidencias desplegable -->
            <div id="historialPos${pos.pos}" style="display:${isExp ? 'block' : 'none'};margin-top:0.5rem;max-height:220px;overflow-y:auto;border:1px solid var(--border-subtle);border-radius:var(--radius-sm);">
              <table class="data-table" style="font-size:0.72rem;">
                <thead>
                  <tr>
                    <th>Fecha Base</th>
                    <th>Sorteo</th>
                    <th>Sorteo Siguiente</th>
                    <th>Dígito</th>
                  </tr>
                </thead>
                <tbody>
                  ${matchesLmax.length === 0 ? '<tr><td colspan="4" style="text-align:center;">Sin repeticiones previas</td></tr>' : matchesLmax.slice(0, 20).map(m => `
                    <tr>
                      <td>${m.fecha}</td>
                      <td class="col-mono">#${m.num}</td>
                      <td class="col-mono">${m.fechaSig} (#${m.numSig})</td>
                      <td class="col-mono" style="font-weight:700;color:#10b981;">➔ ${m.nextDigit}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

          </div>
        `;
      }).join('');

      // Asociar eventos a los botones de desplegar historial
      gridPos.querySelectorAll('.btn-toggle-pos-historial').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const p = parseInt(e.currentTarget.getAttribute('data-pos'), 10);
          state.secuencial.expandedPos[p] = !state.secuencial.expandedPos[p];
          renderSecuencial();
        });
      });
    }

    // 7. Contenido 2 Cifras Finales
    const cont2C = document.getElementById('contenido2CSecuencial');
    const badge2C = document.getElementById('badgeLmax2C');
    if (cont2C && dataSec.dosCifras) {
      if (badge2C) badge2C.textContent = `Longitud ${dataSec.dosCifras.Lmax}`;
      const c2 = dataSec.dosCifras;
      cont2C.innerHTML = `
        <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:0.75rem;">
          Secuencia reciente terminal: <span style="font-family:var(--font-mono);font-weight:700;color:var(--text-main);">${c2.seqActual.slice().reverse().join(' ➔ ')}</span>
          <span style="font-size:0.75rem;">(${c2.matches.length} coincidencias en el histórico)</span>
        </div>
        <div class="table-responsive">
          <table class="data-table" style="font-size:0.78rem;">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Par Siguiente</th>
                <th>Salidas</th>
                <th>Probabilidad</th>
              </tr>
            </thead>
            <tbody>
              ${c2.top.length === 0 ? '<tr><td colspan="4" style="text-align:center;">Sin coincidencias</td></tr>' : c2.top.slice(0, 5).map((item, idx) => `
                <tr>
                  <td><span class="badge ${idx === 0 ? 'badge-warning' : 'badge-primary'}">#${idx + 1}</span></td>
                  <td class="col-mono" style="font-weight:800;font-size:1rem;color:#10b981;">${item.par}</td>
                  <td class="col-mono">${item.freq}x</td>
                  <td class="col-mono" style="font-weight:700;">${item.pct}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // 8. Contenido 3 Cifras Finales
    const cont3C = document.getElementById('contenido3CSecuencial');
    const badge3C = document.getElementById('badgeLmax3C');
    if (cont3C && dataSec.tresCifras) {
      if (badge3C) badge3C.textContent = `Longitud ${dataSec.tresCifras.Lmax}`;
      const c3 = dataSec.tresCifras;
      cont3C.innerHTML = `
        <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:0.75rem;">
          Trío terminal evaluado: <span style="font-family:var(--font-mono);font-weight:700;color:var(--text-main);">${c3.prev3C ? c3.prev3C + ' ➔ ' : ''}${c3.curr3C}</span>
          <span style="font-size:0.75rem;">(${c3.matches.length} salidas en el histórico)</span>
        </div>
        <div class="table-responsive">
          <table class="data-table" style="font-size:0.78rem;">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Trío Siguiente</th>
                <th>Salidas</th>
                <th>Probabilidad</th>
              </tr>
            </thead>
            <tbody>
              ${c3.top.length === 0 ? '<tr><td colspan="4" style="text-align:center;">Sin coincidencias</td></tr>' : c3.top.slice(0, 5).map((item, idx) => `
                <tr>
                  <td><span class="badge ${idx === 0 ? 'badge-warning' : 'badge-primary'}">#${idx + 1}</span></td>
                  <td class="col-mono" style="font-weight:800;font-size:1rem;color:#f59e0b;">${item.trio}</td>
                  <td class="col-mono">${item.freq}x</td>
                  <td class="col-mono" style="font-weight:700;">${item.pct}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // 9. Contenido 4 Cifras Completo
    const cont4C = document.getElementById('contenido4CSecuencial');
    if (cont4C && dataSec.cuatroCifras) {
      const c4 = dataSec.cuatroCifras;
      if (c4.matches.length === 0) {
        cont4C.innerHTML = `
          <div style="padding:1rem;background:rgba(255,255,255,0.02);border:1px dashed var(--border-subtle);border-radius:var(--radius-md);text-align:center;color:var(--text-muted);font-size:0.85rem;">
            El número exacto de 4 cifras <strong>#${c4.curr4C}</strong> no tiene salidas históricas repetidas con sorteo posterior registrado.
            Se priorizan las proyecciones posicionales y terminales.
          </div>
        `;
      } else {
        cont4C.innerHTML = `
          <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:0.75rem;">
            El número <strong>#${c4.curr4C}</strong> ha salido <strong>${c4.matches.length} veces</strong> en el histórico. En los sorteos inmediatamente posteriores salieron:
          </div>
          <div class="table-responsive">
            <table class="data-table" style="font-size:0.8rem;">
              <thead>
                <tr>
                  <th>Fecha Sorteo Base</th>
                  <th>Número Base</th>
                  <th>Signo Base</th>
                  <th>Fecha Siguiente</th>
                  <th>Número que Salió al Siguiente</th>
                  <th>Signo Siguiente</th>
                </tr>
              </thead>
              <tbody>
                ${c4.matches.map(m => `
                  <tr>
                    <td>${m.fecha}</td>
                    <td class="col-mono">#${m.num}</td>
                    <td>${renderSignoWithIcon(m.signo, 14)}</td>
                    <td>${m.fechaSig}</td>
                    <td class="col-mono" style="font-weight:800;font-size:1.05rem;color:#38bdf8;">#${m.numSig}</td>
                    <td>${renderSignoWithIcon(m.signoSig, 14)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }
  }

  // ============================================================================
  // 10B. PREDICTOR POLINÓMICO (4 FÓRMULAS & GRÁFICOS SVG)
  // ============================================================================
  function renderPolinomico() {
    const sorteos = obtenerSorteosFiltrados();
    const poly = state.calculos.polinomico;
    const PolyMod = window.AstroPolynomial;
    if (!poly || !PolyMod || !sorteos.length) return;

    const modoPoly = state.polinomico.modo || 'numeros';
    const esB10 = modoPoly === 'base10';
    const baseSorteoReal = state.calculos.polinomicoBaseSorteo || sorteos[poly.targetIdx] || sorteos[0];
    const realNextSorteo = state.calculos.polinomicoRealNext || null;
    const baseNum = (baseSorteoReal && baseSorteoReal.n) ? baseSorteoReal.n : '0000';
    renderBannerBase10('polinomicoBase10Banner', esB10, baseSorteoReal);

    // 1. Poblar selector de punto de análisis (últimos 50 sorteos)
    const selectSorteo = document.getElementById('selectSorteoPolinomico');
    if (selectSorteo) {
      const maxOpts = Math.min(100, Math.max(1, sorteos.length - poly.windowSize));
      const desiredKey = `${state.loteria}-${state.timeWindow}-${maxOpts}`;
      if (selectSorteo.dataset.cacheKey !== desiredKey) {
        let optsHtml = '';
        for (let i = 0; i < maxOpts; i++) {
          const s = sorteos[i];
          const label = i === 0
            ? `🔴 EN VIVO: #${s.n} (${formatearFechaHumana(s.f)})`
            : `Simular desde #${s.n} (${formatearFechaHumana(s.f)})`;
          optsHtml += `<option value="${i}">${label}</option>`;
        }
        selectSorteo.innerHTML = optsHtml;
        selectSorteo.dataset.cacheKey = desiredKey;
      }
      selectSorteo.value = String(poly.targetIdx);
      syncFloatingBarSummaries();
    }

    // 2. Badges de Modo y Consenso
    const badgeModo = document.getElementById('polyBadgeModo');
    if (badgeModo) {
      const tagB10 = esB10 ? ' · Base 10' : '';
      if (poly.targetIdx === 0) {
        badgeModo.textContent = `Modo: En Vivo${tagB10} (Próximo Sorteo)`;
        badgeModo.className = 'badge badge-info';
      } else {
        badgeModo.textContent = `Simulación${tagB10} (Base: #${baseNum})`;
        badgeModo.className = 'badge badge-warning';
      }
    }

    const projConsenso = proyectarNumSiBase10(poly.numeroConsenso, baseNum, modoPoly);
    const badgeConsenso = document.getElementById('polyBadgeConsenso');
    if (badgeConsenso) {
      badgeConsenso.textContent = projConsenso.db10
        ? `Consenso: #${projConsenso.numero} (DB10: ${projConsenso.db10})`
        : `Consenso: #${projConsenso.numero}`;
      badgeConsenso.classList.add('pred-save-trigger');
      badgeConsenso.setAttribute('data-save-num', projConsenso.numero);
      badgeConsenso.setAttribute('data-save-origen', esB10 ? 'Predictor Polinómico Base 10 (Consenso)' : 'Predictor Polinómico (Consenso)');
      badgeConsenso.setAttribute('title', `Clic para guardar #${projConsenso.numero} en Mis Jugadas`);
    }

    // 3. Cadena cronológica (Más Antiguo -> Más Actual)
    const cadenaEl = document.getElementById('polyCadenaCrono');
    if (cadenaEl) {
      cadenaEl.innerHTML = poly.crono.map((s, idx) => {
        const isLast = idx === poly.crono.length - 1;
        return `
          ${idx > 0 ? '<span class="poly-chain-arrow">➔</span>' : ''}
          <div class="poly-chain-chip ${isLast ? 'is-latest' : ''}">
            <span class="chip-num">${s.n}</span>
            <span class="chip-date">${formatearFechaHumana(s.f)}</span>
          </div>
        `;
      }).join('') + `
        <span class="poly-chain-arrow">➔</span>
        <div class="poly-chain-chip" style="border-style:dashed;border-color:var(--accent-amber);">
          <span class="chip-num" style="color:var(--accent-amber);">????</span>
          <span class="chip-date">Próximo</span>
        </div>
      `;
    }

    // 4. Panel de Validación (solo si está en modo simulación histórica)
    const panelBacktest = document.getElementById('panelBacktestPolinomico');
    if (panelBacktest) {
      if (poly.sorteoSiguienteReal) {
        panelBacktest.style.display = 'block';
        const real = (esB10 && realNextSorteo) ? realNextSorteo : poly.sorteoSiguienteReal;
        const realDigs = [0, 1, 2, 3].map(p => parseInt(real.n[p], 10));

        const evalChips = poly.predicciones.map(pred => {
          const proj = proyectarNumSiBase10(pred.numero, baseNum, modoPoly);
          const predDigs = proj.numero.split('').map(Number);
          let exactos = 0;
          let cercanos = 0;
          const digsHtml = predDigs.map((d, p) => {
            const dist = PolyMod.distCircular(d, realDigs[p]);
            if (dist === 0) exactos++;
            if (dist <= 1) cercanos++;
            const style = dist === 0
              ? 'color:#10b981;font-weight:900;text-decoration:underline;'
              : dist === 1
                ? 'color:#f59e0b;font-weight:700;'
                : 'opacity:0.65;';
            return `<span style="${style}">${d}</span>`;
          }).join('');
          return `
            <div style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);padding:0.45rem 0.7rem;display:flex;align-items:center;gap:0.55rem;">
              <span class="poly-pred-code" style="background:${pred.colorSoft};color:${pred.color};">${pred.code}</span>
              <span style="font-family:var(--font-mono);font-size:1.05rem;letter-spacing:0.1em;">${digsHtml}</span>
              <span style="font-size:0.72rem;color:var(--text-muted);">${exactos}/4 exact. (${cercanos}/4 ±1)</span>
            </div>
          `;
        }).join('');

        panelBacktest.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
            <div>
              <span class="badge badge-primary" style="font-size:0.72rem;margin-bottom:0.25rem;">Validación Histórica Real${esB10 ? ' · Base 10' : ''}</span>
              <div style="font-size:0.85rem;color:var(--text-main);">
                Sorteo real siguiente (${formatearFechaHumana(real.f)}):
                <strong style="font-family:var(--font-mono);font-size:1.15rem;color:#38bdf8;letter-spacing:0.1em;margin-left:0.35rem;">#${real.n}</strong>
                <span style="font-size:0.78rem;color:var(--text-muted);margin-left:0.35rem;">(${real.s || ''}${esB10 && real.db10 ? ' · DB10 real: ' + real.db10 : ''})</span>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
              ${evalChips}
            </div>
          </div>
        `;
      } else {
        panelBacktest.style.display = 'none';
      }
    }

    // 5. Renderizar las 5 Tarjetas Hero de Predicciones
    const predGrid = document.getElementById('polyPrediccionesGrid');
    if (predGrid) {
      renderFlatSummaryStrip(
        'polyPrediccionesGrid',
        poly.predicciones.map(pred => {
          const proj = proyectarNumSiBase10(pred.numero, baseNum, modoPoly);
          return {
            numero: proj.numero,
            db10: proj.db10,
            origen: esB10 ? `Predictor Polinómico Base 10 (${pred.code})` : `Predictor Polinómico (${pred.code})`
          };
        }),
        { label: '5 Fórmulas:' }
      );
      predGrid.innerHTML = poly.predicciones.map((pred, idx) => {
        const proj = proyectarNumSiBase10(pred.numero, baseNum, modoPoly);
        const bt = pred.backtest;
        const r2Pct = Math.round(pred.r2Avg * 100);
        const origPoly = esB10 ? `Predictor Polinómico Base 10 (${pred.code})` : `Predictor Polinómico (${pred.code})`;
        return `
          <div class="poly-pred-card ${pred.esMejorBacktest ? 'is-best' : ''}" style="border-top: 3px solid ${pred.color};">
            <div class="poly-pred-header">
              <div style="display:flex;align-items:center;gap:0.45rem;">
                <span class="poly-pred-code" style="background:${pred.colorSoft};color:${pred.color};">${pred.code}</span>
                <span style="font-size:0.85rem;font-weight:700;color:var(--text-main);">${pred.nombre}</span>
              </div>
              ${pred.esMejorBacktest ? '<span class="badge badge-warning" style="font-size:0.68rem;">★ Mejor Backtest</span>' : `<span class="badge" style="font-size:0.68rem;">Opción #${idx + 1}</span>`}
            </div>

            <div>
              <div class="poly-pred-number pred-save-trigger" data-save-num="${proj.numero}" data-save-origen="${origPoly}" title="Clic para guardar #${proj.numero} en Mis Jugadas" style="color:${pred.color};">${proj.numero}</div>
              ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero) : ''}
            </div>

            <div style="font-size:0.76rem;color:var(--text-muted);line-height:1.35;">
              ${pred.subtitulo}
            </div>

            <div class="poly-pred-eq">${pred.ecuacionTipo}</div>

            <div class="poly-pred-metrics">
              <span class="convergencia-pill">Saltos: <strong>+${pred.saltos.join(', +')}</strong></span>
              ${pred.id === 'f5' && pred.extra
                ? `<span class="convergencia-pill">Prob. post.: <strong>${pred.extra.probMedia}%</strong></span>`
                : `<span class="convergencia-pill">R² medio: <strong>${r2Pct}%</strong></span>`}
              ${bt && poly.backtest.totalEval > 0
                ? `<span class="convergencia-pill highlight">Exacto: <strong>${bt.pctExacto.toFixed(1)}%</strong> | ±1: <strong>${bt.pctCercano.toFixed(1)}%</strong></span>`
                : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    // 6. Renderizar Cuadrícula de Gráficos y Fórmulas por Dígito (D1..D4)
    const digGrid = document.getElementById('polyDigitosGrid');
    if (digGrid) {
      const chartMode = state.polinomico.chartMode || 'both';
      digGrid.innerHTML = poly.posiciones.map(posData => {
        // Píldoras de pasos (d_prev -> d_curr (+Δ))
        const stepsHtml = posData.saltos.map((delta, i) => {
          const dPrev = posData.digitos[i];
          const dCurr = posData.digitos[i + 1];
          return `
            <span class="poly-step-pill" title="x=${i + 1}: de ${dPrev} a ${dCurr} = +${delta} (acumulado ${posData.acumulada[i + 1]})">
              x=${i + 1}: <strong>${dPrev}→${dCurr}</strong> <span class="step-delta">(+${delta})</span>
            </span>
          `;
        }).join('');

        // Gráficos SVG según modo elegido
        let chartsHtml = '';
        if (chartMode === 'both' || chartMode === 'saltos') {
          chartsHtml += PolyMod.renderChartSaltosSVG(posData);
        }
        if (chartMode === 'both' || chartMode === 'acumulada') {
          chartsHtml += PolyMod.renderChartAcumuladoSVG(posData);
        }

        // Filas de las fórmulas calculadas para este dígito (F1..F5)
        const rowsHtml = posData.formulas.map((f, fIdx) => {
          const meta = poly.formulaMeta[fIdx];
          const r2Str = meta.serie === 'hibrida' ? `${f.probPct}%` : `${Math.round(f.r2 * 100)}%`;
          const valDesc = meta.serie === 'acumulada'
            ? `S=${PolyMod.fmtNum(f.valorPredicho, 1)}`
            : meta.serie === 'hibrida'
              ? `+${f.saltoImplicito}`
              : `Δ=${PolyMod.fmtNum(f.valorPredicho, 2)}`;
          return `
            <tr>
              <td>
                <span class="poly-pred-code" style="background:${meta.colorSoft};color:${meta.color};">${meta.code}</span>
              </td>
              <td class="poly-formula-code">${f.formulaStr}</td>
              <td class="col-mono" style="white-space:nowrap;">${r2Str}</td>
              <td class="col-mono" style="white-space:nowrap;color:var(--text-muted);">${valDesc}</td>
              <td style="text-align:center;">
                <span class="poly-digit-badge" style="background:${meta.color};">${f.digitoPred}</span>
              </td>
            </tr>
          `;
        }).join('');

        return `
          <div class="poly-digit-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
              <div style="display:flex;align-items:center;gap:0.5rem;">
                <span class="badge badge-primary" style="font-size:0.78rem;font-weight:800;">${posData.label}</span>
                <span style="font-size:0.78rem;color:var(--text-muted);">
                  Último: <strong style="color:var(--text-main);font-family:var(--font-mono);">${posData.ultimoDigito}</strong>
                  &bull; Promedio salto: <strong style="color:var(--accent-cyan);font-family:var(--font-mono);">+${PolyMod.fmtNum(posData.promedioSaltos, 2)}</strong>
                </span>
              </div>
              <span class="badge badge-warning" style="font-size:0.74rem;">
                Consenso: ${posData.consenso.digit} (${posData.consenso.count}/${posData.formulas.length})
              </span>
            </div>

            <div class="poly-steps-strip">
              ${stepsHtml}
            </div>

            <div class="poly-charts-stack">
              ${chartsHtml}
            </div>

            <div class="table-responsive">
              <table class="poly-formula-table">
                <thead>
                  <tr>
                    <th>Mod.</th>
                    <th>Fórmula Estadística Hallada</th>
                    <th>R²</th>
                    <th>Proy.</th>
                    <th style="text-align:center;">Dígito</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }).join('');
    }

    // 7. Backtesting Comparativo (Gráfico SVG + Tabla)
    const btBadge = document.getElementById('polyBacktestBadge');
    if (btBadge) {
      btBadge.textContent = `${poly.backtest.totalEval} sorteos evaluados (ventana W=${poly.windowSize})`;
    }

    const btChartEl = document.getElementById('polyBacktestChart');
    if (btChartEl && poly.backtest.totalEval > 0) {
      btChartEl.innerHTML = PolyMod.renderChartBacktestSVG(poly.backtest);
    } else if (btChartEl) {
      btChartEl.innerHTML = '<div style="padding:1rem;text-align:center;color:var(--text-muted);font-size:0.82rem;">No hay suficientes sorteos anteriores para ejecutar backtesting.</div>';
    }

    const tbodyBt = document.getElementById('tbodyPolyBacktest');
    if (tbodyBt) {
      if (poly.backtest.totalEval === 0) {
        tbodyBt.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">Sin datos suficientes para backtesting.</td></tr>';
      } else {
        tbodyBt.innerHTML = poly.backtest.stats.map(s => {
          const isBest = s.id === poly.backtest.mejorId;
          const posBreakdown = s.pctPos.map(p => `${p.toFixed(0)}%`).join(' / ');
          return `
            <tr style="${isBest ? 'background:rgba(245,158,11,0.07);' : ''}">
              <td>
                <span class="poly-pred-code" style="background:${s.color}26;color:${s.color};margin-right:0.35rem;">${s.code}</span>
                <strong>${s.nombre}</strong>
                ${isBest ? '<span style="color:#f59e0b;margin-left:0.25rem;">★</span>' : ''}
              </td>
              <td class="col-mono" style="font-weight:800;color:${s.color};">${s.pctExacto.toFixed(1)}%</td>
              <td class="col-mono" style="font-weight:700;">${s.pctCercano.toFixed(1)}%</td>
              <td class="col-mono">${s.maeGlobal.toFixed(2)}</td>
              <td class="col-mono" style="font-size:0.75rem;color:var(--text-muted);">${posBreakdown}</td>
              <td class="col-mono">${s.sorteos2Mas} / ${poly.backtest.totalEval}</td>
            </tr>
          `;
        }).join('');
      }
    }
  }

  // ============================================================================
  // 10B2. PREDICTOR ADAPTATIVO & MÓDULO SEMANAL / RANGO DE DÍAS
  // ============================================================================
  function renderAdaptativo() {
    const sorteos = obtenerSorteosFiltrados();
    const adp = state.calculos.adaptativo;
    const AdpMod = window.AstroAdaptive;
    if (!AdpMod || !sorteos.length) return;

    const modoAdp = state.adaptativo.modo || 'numeros';
    const esB10 = modoAdp === 'base10';
    const baseSorteoReal = state.calculos.adaptativoBaseSorteo || sorteos[adp ? adp.targetIdx : 0] || sorteos[0];
    const realNextSorteo = state.calculos.adaptativoRealNext || null;
    const baseNum = (baseSorteoReal && baseSorteoReal.n) ? baseSorteoReal.n : '0000';
    renderBannerBase10('adaptativoBase10Banner', esB10, baseSorteoReal);

    const heroGrid = document.getElementById('adpHeroGrid');
    if (!adp) {
      if (heroGrid) {
        heroGrid.innerHTML = '<div class="card-panel" style="grid-column:1/-1;text-align:center;color:var(--text-muted);">Se necesitan al menos 60 sorteos en la ventana seleccionada (cambia el filtro temporal a 100, 1000 o Todo el Histórico).</div>';
      }
      return;
    }

    // 1. Selector de sorteo base / simulación (últimos 50)
    const selectEl = document.getElementById('selectSorteoAdaptativo');
    if (selectEl) {
      const maxOpts = Math.min(100, Math.max(1, sorteos.length - 60));
      const desiredKey = `adp-${state.loteria}-${state.timeWindow}-${maxOpts}`;
      if (selectEl.dataset.cacheKey !== desiredKey) {
        let html = '';
        for (let i = 0; i < maxOpts; i++) {
          const s = sorteos[i];
          const label = i === 0
            ? `🔴 EN VIVO: #${s.n} (${formatearFechaHumana(s.f)})`
            : `Simular desde #${s.n} (${formatearFechaHumana(s.f)})`;
          html += `<option value="${i}">${label}</option>`;
        }
        selectEl.innerHTML = html;
        selectEl.dataset.cacheKey = desiredKey;
      }
      selectEl.value = String(adp.targetIdx);
      syncFloatingBarSummaries();
    }

    // 2. Badges de contexto del día y modo
    const ctxBadges = document.getElementById('adpContextoBadges');
    if (ctxBadges) {
      const modoHtml = adp.targetIdx === 0
        ? '<span class="badge badge-info" style="font-size:0.74rem;">Modo: En Vivo</span>'
        : `<span class="badge badge-warning" style="font-size:0.74rem;">Simulación · Base #${adp.ultimo.n}</span>`;
      const ctxHtml = adp.contextoDia
        ? `<span class="badge badge-primary" style="font-size:0.74rem;">Ref. Día (${adp.contextoDia.loteria}): #${adp.contextoDia.numero} ${adp.contextoDia.signo}</span>`
        : '<span class="badge" style="font-size:0.74rem;">Ref. Día: Histórico propio</span>';
      const msHtml = `<span class="badge" style="font-size:0.72rem;opacity:0.85;">${adp.cfg.nHistorico} sorteos · ${adp.ms} ms</span>`;
      ctxBadges.innerHTML = modoHtml + ctxHtml + msHtml;
    }

    // 3. Panel de validación en simulación histórica
    const panelBt = document.getElementById('panelBacktestAdaptativo');
    if (panelBt) {
      if (adp.backtest) {
        panelBt.style.display = 'block';
        const bt = adp.backtest;
        const digHtml = bt.real.n.split('').map((ch, idx) => {
          const st = bt.aciertos[idx]
            ? 'color:#10b981;font-weight:900;text-decoration:underline;'
            : bt.enTop3[idx]
              ? 'color:#f59e0b;font-weight:700;'
              : 'opacity:0.65;';
          return `<span style="${st}">${ch}</span>`;
        }).join('');

        const histChips = bt.horizonteReal.map(s => {
          const hit2 = bt.hits2CEnRango.some(x => x.f === s.f && x.n === s.n);
          const hit3 = bt.hits3CEnRango.some(x => x.f === s.f && x.n === s.n);
          const bg = hit3
            ? 'border-color:#10b981;background:rgba(16,185,129,0.18);'
            : hit2
              ? 'border-color:#38bdf8;background:rgba(56,189,248,0.14);'
              : '';
          return `<span class="adp-pick-chip" style="${bg}">
            <strong>${s.n}</strong>
            <span class="chip-meta">${formatearFechaHumana(s.f)}${hit3 ? ' ★3C' : (hit2 ? ' ✓2C' : '')}</span>
          </span>`;
        }).join('');

        panelBt.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.85rem;">
            <div>
              <span class="badge badge-primary" style="font-size:0.72rem;margin-bottom:0.3rem;">Validación Real Sin Fuga</span>
              <div style="font-size:0.86rem;">
                Siguiente sorteo real (${formatearFechaHumana(bt.real.f)}):
                <strong style="font-family:var(--font-mono);font-size:1.15rem;letter-spacing:0.12em;margin:0 0.35rem;">#${digHtml}</strong>
                <span style="color:var(--text-muted);">(${bt.real.s || ''})</span>
              </div>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.25rem;">
                Exactos: <strong>${bt.totalAciertos}/4</strong> &bull;
                En Top-3 dígito: <strong>${bt.enTop3.filter(Boolean).length}/4</strong> &bull;
                Top-12 2C: <strong>${bt.en2C ? 'SÍ ✓' : 'No'}</strong> &bull;
                En rango ${adp.horizon.H}d: <strong>${bt.hits2CEnRango.length} aciertos 2C</strong> / <strong>${bt.hits3CEnRango.length} aciertos 3C</strong>
              </div>
            </div>
            <div style="flex:1;min-width:260px;">
              <div style="font-size:0.72rem;color:var(--text-muted);margin-bottom:0.3rem;">Sorteos reales ocurridos en los siguientes ${adp.horizon.H} sorteos:</div>
              <div class="adp-pills-wrap">${histChips || '<span style="font-size:0.76rem;color:var(--text-muted);">Sin sorteos futuros suficientes</span>'}</div>
            </div>
          </div>
        `;
      } else {
        panelBt.style.display = 'none';
      }
    }

    // 4. Tarjeta Hero + Top 4C / 3C / 2C para próximo sorteo
    if (heroGrid) {
      const topSigno = adp.signo && adp.signo.ranking.length ? adp.signo.ranking[0] : null;
      const top3Signos = adp.signo ? adp.signo.ranking.slice(0, 3) : [];
      const zSign = adp.validacion.z >= 0 ? '+' : '';
      const diff2C = adp.horizonBT.pct2C - adp.horizonBT.base2C;

      const top4Html = adp.top4C.slice(0, 8).map(item => {
        const proj = proyectarNumSiBase10(item.numero, baseNum, modoAdp);
        const orig = esB10 ? 'Adaptativo Base 10 (Top 4C)' : 'Adaptativo & Semanal (Top 4C)';
        return `
        <span class="adp-pick-chip">
          <span class="number-pill pred-save-trigger" data-num="${proj.numero}" data-save-num="${proj.numero}" data-save-signo="${item.signoSugerido || ''}" data-save-fecha="${adp.fechaProx}" data-save-origen="${orig}" title="Clic para guardar #${proj.numero} en Mis Jugadas">${proj.numero}</span>
          ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero, true) : ''}
          <span class="chip-meta">${item.lift.toFixed(2)}×${item.signoSugerido ? ' · ' + item.signoSugerido.slice(0, 3) : ''}</span>
        </span>
      `;
      }).join('');

      const top3Html = adp.top3C.slice(0, 8).map(item => {
        const p3 = proyectarSliceSiBase10(item.trio, baseNum, 1, modoAdp);
        return `
        <span class="adp-pick-chip">
          <strong style="color:var(--accent-purple);">${p3.valor}</strong>
          ${p3.db10 ? renderDB10Sub(p3.db10, baseNum.slice(1, 4), p3.valor, true) : ''}
          <span class="chip-meta">${(item.prob * 100).toFixed(2)}%</span>
        </span>
      `;
      }).join('');

      const top2Html = adp.top2C.slice(0, 10).map(item => {
        const p2 = proyectarSliceSiBase10(item.par, baseNum, 2, modoAdp);
        return `
        <span class="adp-pick-chip">
          <strong style="color:var(--accent-emerald);">${p2.valor}</strong>
          ${p2.db10 ? renderDB10Sub(p2.db10, baseNum.slice(2, 4), p2.valor, true) : ''}
          <span class="chip-meta">${(item.prob * 100).toFixed(2)}%</span>
        </span>
      `;
      }).join('');

      const projStar = proyectarNumSiBase10(adp.numeroEstrella, baseNum, modoAdp);
      const origStar = esB10 ? 'Adaptativo Base 10 (Estrella)' : 'Adaptativo & Semanal (Estrella)';

      heroGrid.innerHTML = `
        <div class="adp-star-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
            <span class="badge badge-info" style="font-size:0.72rem;">Próximo Sorteo · ${formatearFechaHumana(adp.fechaProx)}${esB10 ? ' · Base 10' : ''}</span>
            <span class="badge badge-warning" style="font-size:0.72rem;">Ensamble 10 Expertos</span>
          </div>

          <div style="display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
            <div>
              <span class="adp-star-number number-pill pred-save-trigger" data-num="${projStar.numero}" data-save-num="${projStar.numero}" data-save-signo="${topSigno ? topSigno.signo : ''}" data-save-fecha="${adp.fechaProx}" data-save-origen="${origStar}" style="background:none;border:none;padding:0;cursor:pointer;" title="Clic para guardar #${projStar.numero} en Mis Jugadas">${projStar.numero}</span>
              ${projStar.db10 ? renderDB10Sub(projStar.db10, baseNum, projStar.numero) : ''}
            </div>
            ${topSigno ? `<div style="font-size:0.95rem;font-weight:700;">${renderSignoWithIcon(topSigno.signo, 18)} <span style="font-size:0.76rem;color:var(--text-muted);">(${topSigno.pct}%)</span></div>` : ''}
          </div>

          ${top3Signos.length ? `
            <div style="font-size:0.76rem;color:var(--text-muted);">
              Signos top: ${top3Signos.map(s => `<strong>${s.signo}</strong> (${s.pct}%)`).join(' · ')}
            </div>
          ` : ''}

          <div class="poly-pred-metrics" style="border-top-color:rgba(56,189,248,0.25);">
            <span class="convergencia-pill highlight">Exacto (${adp.validacion.evalN}d): <strong>${adp.validacion.pctEns.toFixed(2)}%</strong> (z=${zSign}${adp.validacion.z.toFixed(2)})</span>
            <span class="convergencia-pill">Top-3 díg.: <strong>${adp.validacion.pctTop3Ens.toFixed(1)}%</strong></span>
            <span class="convergencia-pill">Rango ${adp.horizon.H}d 2C: <strong>${adp.horizonBT.pct2C.toFixed(1)}%</strong> (${diff2C >= 0 ? '+' : ''}${diff2C.toFixed(1)} pts vs azar)</span>
          </div>
        </div>

        <div class="adp-subcards-panel">
          <div>
            <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.4rem;">
              Top 8 Combinaciones 4 Cifras (Probabilidad Conjunta · clic para analizar)
            </div>
            <div class="adp-pills-wrap">${top4Html}</div>
          </div>
          <div>
            <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.4rem;">
              Top 8 Terminales 3 Cifras (D2–D4)
            </div>
            <div class="adp-pills-wrap">${top3Html}</div>
          </div>
          <div>
            <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.4rem;">
              Top 10 Terminales 2 Cifras (Posicional + Secuencial 2C)
            </div>
            <div class="adp-pills-wrap">${top2Html}</div>
          </div>
        </div>
      `;
    }

    // 5. Distribuciones SVG por posición
    const evalBadge = document.getElementById('adpEvalBadge');
    if (evalBadge) {
      evalBadge.textContent = `Walk-Forward: ${adp.validacion.evalN} sorteos (${adp.validacion.totalD} dígitos)`;
    }
    const distGrid = document.getElementById('adpDistGrid');
    if (distGrid) {
      distGrid.innerHTML = adp.posiciones.map(pos => {
        const top3 = pos.ranking.slice(0, 3).map(r => `<strong>${r.digit}</strong> (${r.pct}%)`).join(' · ');
        return `
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            ${AdpMod.renderDistribucionSVG(pos)}
            <div style="font-size:0.74rem;color:var(--text-muted);display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.25rem;">
              <span>Top-3: ${top3}</span>
              <span style="font-family:var(--font-mono);">BT: ${pos.ensAcierto.toFixed(1)}%</span>
            </div>
          </div>
        `;
      }).join('');
    }

    // 6. Módulo Semanal / Rango de Días
    const hData = adp.horizon;
    const hTit = document.getElementById('adpHorizonteTitulo');
    if (hTit) {
      hTit.textContent = hData.H === 7
        ? 'Proyección Semanal (Próximos 7 Sorteos)'
        : `Proyección de Rango: Próximos ${hData.H} Sorteos`;
    }
    const hBadge = document.getElementById('adpHorizonteRangoBadge');
    if (hBadge) {
      hBadge.textContent = `${formatearFechaHumana(hData.fechaInicio)} ➔ ${formatearFechaHumana(hData.fechaFin)}`;
    }

    const hTopGrid = document.getElementById('adpHorizonteTopGrid');
    if (hTopGrid) {
      const box4C = hData.top4C.map(x => {
        const proj = proyectarNumSiBase10(x.numero, baseNum, modoAdp);
        const origR = esB10 ? `Adaptativo Base 10 (Rango ${hData.H}d)` : `Adaptativo (Rango ${hData.H}d)`;
        return `
        <span class="adp-pick-chip">
          <span class="number-pill pred-save-trigger" data-num="${proj.numero}" data-save-num="${proj.numero}" data-save-signo="${x.signo || ''}" data-save-fecha="${hData.fechaInicio}" data-save-origen="${origR}" title="Clic para guardar #${proj.numero} en Mis Jugadas">${proj.numero}</span>
          ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero, true) : ''}
          <span class="chip-meta">${(x.prob * 100).toFixed(2)}% (${x.lift.toFixed(2)}×)</span>
        </span>
      `;
      }).join('');

      const box2C = hData.top2C.slice(0, 12).map(x => {
        const p2 = proyectarSliceSiBase10(x.par, baseNum, 2, modoAdp);
        return `
        <span class="adp-pick-chip">
          <strong style="color:var(--accent-emerald);">${p2.valor}</strong>
          ${p2.db10 ? renderDB10Sub(p2.db10, baseNum.slice(2, 4), p2.valor, true) : ''}
          <span class="chip-meta">${(x.prob * 100).toFixed(1)}% · ${x.lift.toFixed(2)}×</span>
        </span>
      `;
      }).join('');

      const box3C = hData.top3C.slice(0, 12).map(x => {
        const p3 = proyectarSliceSiBase10(x.trio, baseNum, 1, modoAdp);
        return `
        <span class="adp-pick-chip">
          <strong style="color:var(--accent-purple);">${p3.valor}</strong>
          ${p3.db10 ? renderDB10Sub(p3.db10, baseNum.slice(1, 4), p3.valor, true) : ''}
          <span class="chip-meta">${(x.prob * 100).toFixed(2)}% · ${x.lift.toFixed(2)}×</span>
        </span>
      `;
      }).join('');

      hTopGrid.innerHTML = `
        <div class="adp-horizon-box">
          <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--accent-cyan);">
            Top 8 Números 4C para los ${hData.H} sorteos
          </div>
          <div style="font-size:0.72rem;color:var(--text-muted);">Probabilidad acumulada de salir al menos una vez (base azar: ${(hData.base4C * 100).toFixed(3)}%)</div>
          <div class="adp-pills-wrap">${box4C}</div>
        </div>
        <div class="adp-horizon-box">
          <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--accent-emerald);">
            Top 12 Terminales 2C del Rango (${hData.H} sorteos)
          </div>
          <div style="font-size:0.72rem;color:var(--text-muted);">Base azar individual: ${(hData.base2C * 100).toFixed(1)}% en ${hData.H} sorteos</div>
          <div class="adp-pills-wrap">${box2C}</div>
        </div>
        <div class="adp-horizon-box">
          <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;color:var(--accent-purple);">
            Top 12 Terminales 3C del Rango (${hData.H} sorteos)
          </div>
          <div style="font-size:0.72rem;color:var(--text-muted);">Base azar individual: ${(hData.base3C * 100).toFixed(2)}% en ${hData.H} sorteos</div>
          <div class="adp-pills-wrap">${box3C}</div>
        </div>
      `;
    }

    // Tabla cronograma día por día
    const tbodyDias = document.getElementById('tbodyAdpDias');
    if (tbodyDias) {
      let runningBase = baseNum;
      tbodyDias.innerHTML = hData.dias.map(d => {
        const proj = proyectarNumSiBase10(d.numero, runningBase, modoAdp);
        const p2 = proyectarSliceSiBase10(d.top2C.par, runningBase, 2, modoAdp);
        const baseDiaUsada = runningBase;
        if (esB10) runningBase = proj.numero;
        const origDia = esB10 ? `Adaptativo Base 10 (Día +${d.h} ${d.dia})` : `Adaptativo (Día +${d.h} ${d.dia})`;
        const topDigStr = d.topDig.map((arr, p) =>
          `<span style="margin-right:0.45rem;"><strong style="color:var(--text-muted);font-size:0.7rem;">${esB10 ? 'Δ' : 'D'}${p + 1}:</strong> ${arr.map(x => x.digit).join(',')}</span>`
        ).join('');
        return `
          <tr>
            <td><span class="badge ${d.h === 1 ? 'badge-warning' : ''}" style="font-size:0.72rem;">Día +${d.h} (${d.dia})</span></td>
            <td class="col-mono" style="white-space:nowrap;">${formatearFechaHumana(d.fecha)}</td>
            <td>
              <span class="number-pill pred-save-trigger" data-num="${proj.numero}" data-save-num="${proj.numero}" data-save-signo="${d.signo || ''}" data-save-fecha="${d.fecha}" data-save-origen="${origDia}" title="Clic para guardar #${proj.numero} (${d.fecha}) en Mis Jugadas">${proj.numero}</span>
              ${proj.db10 ? renderDB10Sub(proj.db10, baseDiaUsada, proj.numero, true) : ''}
            </td>
            <td>${d.signo ? renderSignoWithIcon(d.signo, 14) : '-'}</td>
            <td class="col-mono" style="font-size:0.76rem;">${topDigStr}</td>
            <td class="col-mono"><strong style="color:var(--accent-emerald);">${p2.valor}</strong> ${p2.db10 ? `<span style="color:var(--accent-amber);font-size:0.68rem;">(Δ${p2.db10})</span>` : ''} <span style="color:var(--text-muted);font-size:0.72rem;">(${(d.top2C.prob * 100).toFixed(2)}%)</span></td>
          </tr>
        `;
      }).join('');
    }

    // Gráfico multi-horizonte y tablas de precisión / cobertura
    const hChart = document.getElementById('adpHorizonteChart');
    if (hChart) {
      hChart.innerHTML = AdpMod.renderHorizonteSVG(adp.resumenHorizontes);
    }

    const tbodyH = document.getElementById('tbodyAdpHorizontes');
    if (tbodyH) {
      tbodyH.innerHTML = adp.resumenHorizontes.map(r => {
        const esActual = r.H === hData.H;
        const diff = r.pct2C - r.base2C;
        const diffColor = diff >= 0 ? '#10b981' : '#f59e0b';
        return `
          <tr style="${esActual ? 'background:rgba(56,189,248,0.1);font-weight:700;' : ''}">
            <td class="col-mono">${r.H} ${r.H === 1 ? 'día' : 'días'}${esActual ? ' ★' : ''}</td>
            <td class="col-mono" style="font-weight:800;color:${diffColor};">${r.pct2C.toFixed(1)}%</td>
            <td class="col-mono" style="color:var(--text-muted);">${r.base2C.toFixed(1)}%</td>
            <td class="col-mono" style="color:${diffColor};">${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pts</td>
            <td class="col-mono">${r.pctDig.toFixed(1)}% <span style="color:var(--text-muted);font-size:0.7rem;">(azar ${r.baseDig.toFixed(1)}%)</span></td>
          </tr>
        `;
      }).join('');
    }

    const tbodyCob = document.getElementById('tbodyAdpCobertura');
    if (tbodyCob) {
      tbodyCob.innerHTML = hData.cobertura.map(c => `
        <tr>
          <td class="col-mono"><strong>Top ${c.k} terminales 2C</strong></td>
          <td class="col-mono" style="font-weight:800;color:var(--accent-emerald);">${(c.probModelo * 100).toFixed(1)}%</td>
          <td class="col-mono" style="color:var(--text-muted);">${(c.probAzar * 100).toFixed(1)}%</td>
          <td class="col-mono" style="color:${c.ventaja >= 0 ? '#10b981' : '#f59e0b'};">${c.ventaja >= 0 ? '+' : ''}${c.ventaja.toFixed(1)} pts</td>
        </tr>
      `).join('');
    }

    const digAcumBox = document.getElementById('adpDigAcumBox');
    if (digAcumBox) {
      digAcumBox.innerHTML = `
        <div style="font-size:0.74rem;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.4rem;">
          Dígitos más probables en los próximos ${hData.H} sorteos (base azar ${(hData.baseDig * 100).toFixed(1)}%)
        </div>
        <div class="adp-dig-acum-grid">
          ${hData.digAcum.map((arr, p) => `
            <div class="adp-dig-acum-item">
              <div style="font-weight:800;color:var(--accent-cyan);margin-bottom:0.2rem;">Posición D${p + 1}</div>
              <div class="col-mono">${arr.slice(0, 4).map(x => `<strong>${x.digit}</strong>(${(x.prob * 100).toFixed(0)}%)`).join(' · ')}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    // 7. Arena de los 10 expertos + gráfico de evolución de pesos
    const tbodyExp = document.getElementById('tbodyAdpExpertos');
    if (tbodyExp) {
      tbodyExp.innerHTML = adp.rankingExpertos.map((e, rank) => {
        const wPct = (e.peso * 100).toFixed(1);
        const barW = Math.min(100, e.peso * 260);
        const picks = adp.posiciones.map(pos => {
          const found = pos.expertos.find(x => x.id === e.id);
          return found ? found.top : '-';
        }).join(' / ');
        return `
          <tr style="${rank === 0 ? 'background:rgba(245,158,11,0.07);' : ''}">
            <td>
              <span class="poly-pred-code" style="background:${e.color}26;color:${e.color};margin-right:0.35rem;">${e.code}</span>
              <strong>${e.nombre}</strong>
            </td>
            <td class="col-mono" style="white-space:nowrap;">
              <span class="adp-weight-bar"><span style="width:${barW.toFixed(0)}%;background:${e.color};"></span></span>
              <strong>${wPct}%</strong>
            </td>
            <td class="col-mono" style="font-weight:700;">${e.acierto.toFixed(1)}%</td>
            <td class="col-mono" style="color:var(--text-muted);">${e.top3.toFixed(1)}%</td>
            <td class="col-mono" style="font-weight:700;color:${e.color};">${picks}</td>
          </tr>
        `;
      }).join('');
    }

    const pesosChart = document.getElementById('adpPesosChart');
    if (pesosChart) {
      const pIdx = Math.min(3, Math.max(0, state.adaptativo.pesosPos || 0));
      pesosChart.innerHTML = AdpMod.renderPesosSVG(adp.posiciones[pIdx]);
    }
  }

  // ============================================================================
  // 10B3. PREDICTOR MIXTO DE ALTA PROBABILIDAD (NORMAL × BASE 10)
  // ============================================================================
  function renderMixto() {
    const sorteos = obtenerSorteosFiltrados();
    const mix = state.calculos.mixto;
    if (!mix || !sorteos.length) return;

    // 1. Selector de punto de análisis (últimos 100 sorteos)
    const selectEl = document.getElementById('selectSorteoMixto');
    if (selectEl) {
      const maxOpts = Math.min(100, Math.max(1, sorteos.length - 30));
      const desiredKey = `mixto-${state.loteria}-${state.timeWindow}-${maxOpts}-${sorteos[0].f}-${sorteos[0].n}`;
      if (selectEl.dataset.cacheKey !== desiredKey) {
        let html = '';
        for (let i = 0; i < maxOpts; i++) {
          const s = sorteos[i];
          const sigTxt = s.s ? `${getSignoUnicode(s.s)} ${s.s}` : '';
          const label = i === 0
            ? `🔴 En Vivo: ${s.f} (#${s.n} ${sigTxt})`
            : `T-${i}: ${s.f} (#${s.n} ${sigTxt})`;
          html += `<option value="${i}">${label}</option>`;
        }
        selectEl.innerHTML = html;
        selectEl.dataset.cacheKey = desiredKey;
      }
      selectEl.value = String(mix.targetIdx);
      syncFloatingBarSummaries();
    }

    // 2. Badges de contexto y KPIs de cobertura
    const ctxEl = document.getElementById('mixtoContextBadges');
    if (ctxEl) {
      const modoHtml = mix.targetIdx === 0
        ? '<span class="badge badge-info" style="font-size:0.74rem;">Modo: En Vivo</span>'
        : `<span class="badge badge-warning" style="font-size:0.74rem;">Simulación · Base #${mix.baseSorteo.n} (${mix.baseSorteo.f})</span>`;
      const baseHtml = `<span class="badge" style="font-size:0.74rem;">Valor Base: <strong>#${mix.baseSorteo.n}</strong></span>`;
      const crossHtml = mix.crossContext
        ? `<span class="badge badge-primary" style="font-size:0.74rem;">Ref. ${mix.crossContext.loteria}: #${mix.crossContext.numero} ${mix.crossContext.signo}</span>`
        : '';
      const msHtml = `<span class="badge" style="font-size:0.72rem;opacity:0.85;">${mix.ms} ms</span>`;
      ctxEl.innerHTML = modoHtml + baseHtml + crossHtml + msHtml;
    }

    const kpisEl = document.getElementById('mixtoKpisGrid');
    if (kpisEl && mix.cobertura) {
      const c = mix.cobertura;
      const topSig = mix.signos && mix.signos.top4 && mix.signos.top4[0];
      kpisEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Cobertura Bloques 1+2</span><span class="kpi-icon">🛡️</span></div>
          <div class="kpi-value" style="color:var(--accent-amber);">${c.total_2c_unicas} / 16</div>
          <div class="kpi-sub">Terminales 2C únicos (3C únicos: <strong>${c.total_3c_unicas}/16</strong> · cero solapamiento)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Prob. Acierto 2C (B1+B2)</span><span class="kpi-icon">🎯</span></div>
          <div class="kpi-value" style="color:var(--accent-cyan);">${c.cob2_total_pct}%</div>
          <div class="kpi-sub">Bloque 1: <strong>${c.cob2_b1_pct}%</strong> · Bloque 2: <strong>${c.cob2_b2_pct}%</strong></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Prob. Acierto 3C (B1+B2)</span><span class="kpi-icon">🚀</span></div>
          <div class="kpi-value" style="color:var(--accent-emerald);">${c.cob3_total_pct}%</div>
          <div class="kpi-sub">Más del doble que un bloque clásico repetido</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Signo Estrella (Motor Empírico)</span><span class="kpi-icon">♈</span></div>
          <div class="kpi-value" style="font-size:1.35rem;">${topSig ? renderSignoWithIcon(topSig.signo, 20) : '--'}</div>
          <div class="kpi-sub">${topSig ? `${topSig.pct}% (${topSig.lift}×) · Top 4 cubren ${c.cob_signo_top4_pct}%` : ''}</div>
        </div>
      `;
    }

    // 3. Panel de Backtesting (solo en simulación histórica)
    const btPanel = document.getElementById('mixtoBacktestPanel');
    const bt = mix.backtest;
    if (btPanel) {
      if (bt) {
        btPanel.style.display = 'block';
        const b1 = bt.bloque1;
        const b2 = bt.bloque2;
        const b3 = bt.bloque3;
        const tot2 = b1.hits2C + b2.hits2C;
        const tot3 = b1.hits3C + b2.hits3C;
        const tot4 = b1.hits4C + b2.hits4C;
        btPanel.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
            <div>
              <div style="font-size:0.74rem;font-weight:700;color:var(--accent-emerald);text-transform:uppercase;">
                🎯 Verificación Real Sin Fuga (Backtest Predictor Mixto)
              </div>
              <div style="font-size:0.95rem;font-weight:800;margin-top:0.2rem;">
                Sorteo Real Siguiente (${formatearFechaHumana(bt.real.f)}):
                <span class="col-mono" style="color:#38bdf8;font-size:1.15rem;margin:0 0.35rem;">#${bt.real.n}</span>
                <span>${renderSignoWithIcon(bt.real.s, 14)}</span>
                <span style="font-size:0.78rem;color:var(--text-muted);font-weight:500;margin-left:0.35rem;">(DB10 real: ${bt.real.db10})</span>
              </div>
            </div>
            <div style="display:flex;gap:0.45rem;flex-wrap:wrap;">
              <span class="badge ${tot4 ? 'badge-success' : 'badge-info'}">B1+B2 4C: ${tot4 ? '¡PLENO!' : '0'}</span>
              <span class="badge ${tot3 ? 'badge-success' : 'badge-info'}">B1+B2 3C: ${tot3 ? `✓ (${tot3})` : '0'}</span>
              <span class="badge ${tot2 ? 'badge-success' : 'badge-warning'}">B1+B2 2C: ${tot2 ? `✓ (${tot2})` : '0'}</span>
              <span class="badge ${bt.signoEnTop4 ? 'badge-success' : 'badge-info'}">Signo Top 4: ${bt.signoEnTop1 ? '★ #1 EXACTO!' : (bt.signoEnTop4 ? '✓ Sí' : 'No')}</span>
              <span class="badge ${b3.hits2CSig ? 'badge-success' : 'badge-info'}">B3 Directo (2C+Sig): ${b3.hits2CSig ? `🏆 ✓ (${b3.hits2CSig})` : '0'}</span>
            </div>
          </div>
        `;
      } else {
        btPanel.style.display = 'none';
      }
    }

    // Helper para renderizar tarjetas de Bloque 1 y Bloque 2 (sin signo · TODOS)
    const renderSinSignoGrid = (gridId, items, btBlock, accentColor, rankPrefix, origenPrefix) => {
      const grid = document.getElementById(gridId);
      if (!grid) return;
      const numReal = bt ? bt.real.n : '';
      renderFlatSummaryStrip(
        gridId,
        items.map((it, idx) => {
          const ev = btBlock ? btBlock.evals[idx] : null;
          return {
            numero: it.numero,
            db10: it.db10,
            signo: 'TODOS',
            isHit: Boolean(ev && (ev.m4 || ev.m3 || ev.m2)),
            origen: `${origenPrefix} (#${it.rank})`
          };
        }),
        { label: `${origenPrefix} (${items.length}):`, comodinMotor: 'todos' }
      );
      grid.innerHTML = items.map((it, idx) => {
        const ev = btBlock ? btBlock.evals[idx] : null;
        const isHit = Boolean(ev && (ev.m4 || ev.m3 || ev.m2));
        const numHtml = ev
          ? it.numero.split('').map((ch, p) => (
              ch === numReal[p]
                ? `<span class="convergencia-digit-hit" title="Dígito acertado D${p + 1}">${ch}</span>`
                : ch
            )).join('')
          : it.numero;

        const btStrip = ev ? `
          <div class="convergencia-bt-strip ${isHit ? 'is-hit' : ''}">
            <span>Real: <strong>${numReal}</strong></span>
            <div style="display:flex;gap:0.3rem;align-items:center;">
              ${ev.m4 ? '<span class="badge badge-success" style="font-size:0.68rem;">¡PLENO 4C!</span>' : ''}
              ${!ev.m4 && ev.m3 ? '<span class="badge badge-success" style="font-size:0.68rem;">3C ✓</span>' : ''}
              ${!ev.m4 && !ev.m3 && ev.m2 ? '<span class="badge badge-success" style="font-size:0.68rem;">2C ✓</span>' : ''}
              <span class="badge ${ev.digs >= 2 ? 'badge-success' : 'badge-warning'}" style="font-size:0.68rem;">${ev.digs}/4 díg.</span>
            </div>
          </div>
        ` : '';

        return `
          <div class="convergencia-card ${idx === 0 ? 'is-top1' : ''} ${isHit ? 'is-bt-hit' : ''}" style="border-color:${idx === 0 ? accentColor : 'var(--border-subtle)'};">
            <div class="convergencia-header">
              <span class="convergencia-rank-badge" style="background:${accentColor}22;color:${accentColor};">#${it.rank} ${rankPrefix}</span>
              <span class="badge badge-primary" style="font-size:0.7rem;">TODOS</span>
            </div>

            <div class="convergencia-number-row">
              <div>
                <div class="convergencia-number pred-save-trigger" data-save-num="${it.numero}" data-save-signo="TODOS" data-save-origen="${origenPrefix} (#${it.rank})" data-comodin-target-motor="todos" title="Clic para guardar #${it.numero} (TODOS) en Mis Jugadas o enviarlo como Comodín">${numHtml}</div>
                ${renderDB10Sub(it.db10, it.baseNum, it.numero)}
              </div>
              <div class="convergencia-score-tag" style="color:${accentColor};">${it.score}%</div>
            </div>

            ${btStrip}

            <div style="font-size:0.71rem;font-weight:700;color:var(--text-main);opacity:0.92;">
              ${it.origenResumen}
            </div>

            <div class="convergencia-tags-row">
              <span class="convergencia-pill highlight">2C *${it.t2}: <strong>${it.prob2cPct}%</strong></span>
              <span class="convergencia-pill">D1-D4: <strong>${it.r14Pct}%</strong></span>
              <span class="convergencia-pill">Coh: <strong>${it.cohesion}x</strong></span>
              <span class="convergencia-pill">Votos: <strong>${it.votosTotal}</strong> (${it.votosNormal}N/${it.votosB10}B10)</span>
            </div>
          </div>
        `;
      }).join('');
    };

    renderSinSignoGrid('mixtoBloque1Grid', mix.bloque1, bt ? bt.bloque1 : null, '#f59e0b', 'CONSENSO', 'Mixto Bloque 1');
    renderSinSignoGrid('mixtoBloque2Grid', mix.bloque2, bt ? bt.bloque2 : null, '#38bdf8', 'EXPANSIÓN B10', 'Mixto Bloque 2');

    // 4. Bloque 3: Tira de Top 4 Signos + 8 boletos con Signo
    const sigStrip = document.getElementById('mixtoSignosStrip');
    if (sigStrip && mix.signos && mix.signos.top4) {
      sigStrip.innerHTML = mix.signos.top4.map((s, idx) => `
        <div style="display:inline-flex;align-items:center;gap:0.45rem;padding:0.35rem 0.75rem;border-radius:999px;background:${idx === 0 ? 'rgba(168,85,247,0.2)' : 'var(--bg-input)'};border:1px solid ${idx === 0 ? 'rgba(168,85,247,0.55)' : 'var(--border-subtle)'};font-size:0.78rem;">
          <span class="badge ${idx === 0 ? 'badge-warning' : 'badge-primary'}" style="font-size:0.66rem;">Top #${idx + 1}</span>
          <strong>${renderSignoWithIcon(s.signo, 15)}</strong>
          <span class="col-mono" style="color:var(--accent-emerald);font-weight:800;">${s.pct}%</span>
          <span style="font-size:0.7rem;color:var(--text-muted);">(${s.razon})</span>
        </div>
      `).join('');
    }

    const gridB3 = document.getElementById('mixtoBloque3Grid');
    if (gridB3) {
      const numReal = bt ? bt.real.n : '';
      const btB3 = bt ? bt.bloque3 : null;
      renderFlatSummaryStrip(
        'mixtoBloque3Grid',
        mix.bloque3.map((it, idx) => {
          const ev = btB3 ? btB3.evals[idx] : null;
          return {
            numero: it.numero,
            db10: it.db10,
            signo: it.signo,
            isHit: Boolean(ev && (ev.hit4Sign || ev.hit3Sign || ev.hit2Sign || ev.m3 || ev.m4)),
            origen: `Mixto Bloque 3 Directo (#${it.rank})`
          };
        }),
        { label: `Bloque 3 Directo (${mix.bloque3.length}):`, showSigno: true, comodinMotor: 'todos' }
      );
      gridB3.innerHTML = mix.bloque3.map((it, idx) => {
        const ev = btB3 ? btB3.evals[idx] : null;
        const isHit = Boolean(ev && (ev.hit4Sign || ev.hit3Sign || ev.hit2Sign || ev.m3 || ev.m4));
        const numHtml = ev
          ? it.numero.split('').map((ch, p) => (
              ch === numReal[p]
                ? `<span class="convergencia-digit-hit" title="Dígito acertado D${p + 1}">${ch}</span>`
                : ch
            )).join('')
          : it.numero;

        const btStrip = ev ? `
          <div class="convergencia-bt-strip ${isHit ? 'is-hit' : ''}">
            <span>Real: <strong>${numReal}</strong></span>
            <div style="display:flex;gap:0.3rem;align-items:center;flex-wrap:wrap;">
              ${ev.hit4Sign ? '<span class="badge badge-success" style="font-size:0.68rem;">🏆 ¡4C+SIGNO!</span>' : ''}
              ${!ev.hit4Sign && ev.hit3Sign ? '<span class="badge badge-success" style="font-size:0.68rem;">🏆 3C+Sig ✓</span>' : ''}
              ${!ev.hit4Sign && !ev.hit3Sign && ev.hit2Sign ? '<span class="badge badge-success" style="font-size:0.68rem;">🏆 2C+Sig ✓</span>' : ''}
              ${!ev.hit2Sign && ev.m2 ? '<span class="badge badge-info" style="font-size:0.68rem;">2C ✓</span>' : ''}
              ${ev.mSig ? '<span class="badge badge-success" style="font-size:0.68rem;">Signo ✓</span>' : ''}
              <span class="badge ${ev.digs >= 2 ? 'badge-success' : 'badge-warning'}" style="font-size:0.68rem;">${ev.digs}/4</span>
            </div>
          </div>
        ` : '';

        return `
          <div class="convergencia-card ${idx === 0 ? 'is-top1' : ''} ${isHit ? 'is-bt-hit' : ''}" style="border-color:${idx < 2 ? 'rgba(168, 85, 247, 0.65)' : 'rgba(168, 85, 247, 0.28)'};">
            <div class="convergencia-header">
              <span class="convergencia-rank-badge" style="background:rgba(168, 85, 247, 0.22);color:#e9d5ff;">#${it.rank} DIRECTO</span>
              <span class="sign-badge" style="font-size:0.78rem;padding:0.18rem 0.58rem;font-weight:800;border-color:rgba(168,85,247,0.5);">
                ${renderSignoWithIcon(it.signo, 15)}
              </span>
            </div>

            <div class="convergencia-number-row">
              <div>
                <div class="convergencia-number pred-save-trigger" data-save-num="${it.numero}" data-save-signo="${it.signo}" data-save-origen="Mixto Bloque 3 Directo (#${it.rank})" data-comodin-target-motor="todos" title="Clic para guardar #${it.numero} (${it.signo}) en Mis Jugadas o enviarlo como Comodín">${numHtml}</div>
                ${renderDB10Sub(it.db10, it.baseNum, it.numero)}
              </div>
              <div class="convergencia-score-tag" style="color:#c084fc;">${it.score}%</div>
            </div>

            ${btStrip}

            <div style="font-size:0.71rem;font-weight:700;color:var(--text-main);opacity:0.92;">
              ${it.origenResumen}
            </div>

            <div class="convergencia-tags-row">
              <span class="convergencia-pill highlight">Signo: <strong>${it.signoPct}%</strong> (${it.signoLift}×)</span>
              <span class="convergencia-pill">2C *${it.t2}: <strong>${it.prob2cPct}%</strong></span>
              <span class="convergencia-pill">${it.signoRazon}</span>
            </div>
          </div>
        `;
      }).join('');
    }

    // 5. Tabla de Radiografía Empírica de Fortalezas
    const tbodyHall = document.getElementById('tbodyMixtoHallazgos');
    if (tbodyHall && Array.isArray(mix.hallazgos)) {
      tbodyHall.innerHTML = mix.hallazgos.map(h => `
        <tr>
          <td><strong>${h.motor}</strong></td>
          <td><span class="badge badge-primary" style="font-size:0.71rem;">${h.fortaleza}</span></td>
          <td class="col-mono" style="font-size:0.75rem;color:var(--accent-emerald);">${h.metrica}</td>
          <td style="font-size:0.76rem;color:var(--text-muted);">${h.rol}</td>
        </tr>
      `).join('');
    }
  }

  function exportarMixtoTxt(cual) {
    const mix = state.calculos && state.calculos.mixto;
    if (!mix) {
      mostrarToast('Abre primero la pestaña Predictor Mixto para calcular las predicciones.', 'info');
      return;
    }
    const formatBloques4 = (arr, usarSigno) => {
      const lines = arr.map(it => `${it.numero} 1000 ${usarSigno ? signoParaTxt(it.signo) : 'TODOS'}`);
      const chunks = [];
      for (let i = 0; i < lines.length; i += 4) chunks.push(lines.slice(i, i + 4).join('\n'));
      return chunks.join('\n\n') + '\n';
    };

    let contenido = '';
    let nombreBase = '';
    if (cual === 'b1') {
      contenido = formatBloques4(mix.bloque1, false);
      nombreBase = `mixto_bloque1_todos_${state.loteria}_${fechaHoyLocalISO()}.txt`;
    } else if (cual === 'b2') {
      contenido = formatBloques4(mix.bloque2, false);
      nombreBase = `mixto_bloque2_b10_todos_${state.loteria}_${fechaHoyLocalISO()}.txt`;
    } else if (cual === 'b3') {
      contenido = formatBloques4(mix.bloque3, true);
      nombreBase = `mixto_bloque3_signos_${state.loteria}_${fechaHoyLocalISO()}.txt`;
    } else {
      contenido = formatBloques4(mix.bloque1.concat(mix.bloque2), false);
      nombreBase = `mixto_bloques1y2_16todos_${state.loteria}_${fechaHoyLocalISO()}.txt`;
    }

    const nombre = descargarArchivoTexto(nombreBase, contenido);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(contenido).catch(() => {});
    }
    mostrarToast(`Archivo TXT descargado (${nombre}) y copiado al portapapeles`, 'success');
  }

  // ============================================================================
  // 10C. LABORATORIO CUANTITATIVO (ML + FORENSE + CARTERA ÓPTIMA)
  // ============================================================================
  function poblarSelectorSorteoQuant() {
    const select = document.getElementById('selectSorteoQuant');
    const sorteosBase = obtenerSorteosActivosBase();
    if (!select || !sorteosBase || !sorteosBase.length) return;
    const cantOpciones = Math.min(100, Math.max(1, sorteosBase.length - 61));
    const cacheKey = `${state.loteria}-${cantOpciones}-${sorteosBase[0].f}-${sorteosBase[0].n}`;
    if (select.dataset.cacheKey !== cacheKey) {
      select.innerHTML = '';
      for (let i = 0; i < cantOpciones; i++) {
        const s = sorteosBase[i];
        const opt = document.createElement('option');
        opt.value = i.toString();
        const signoTxt = s.s ? `${getSignoUnicode(s.s)} ${s.s}` : '';
        opt.textContent = (i === 0)
          ? `🔴 En Vivo: ${s.f} (#${s.n} ${signoTxt})`
          : `T-${i}: ${s.f} (#${s.n} ${signoTxt})`;
        select.appendChild(opt);
      }
      select.dataset.cacheKey = cacheKey;
    }
    const maxIdxQ = Math.max(0, cantOpciones - 1);
    state.quant.targetIdx = Math.max(0, Math.min(state.quant.targetIdx || 0, maxIdxQ));
    select.value = String(state.quant.targetIdx);
    syncFloatingBarSummaries();
  }

  async function cargarYRenderizarQuant(force = false) {
    poblarSelectorSorteoQuant();
    const modoQ = state.quant.modo || 'numeros';
    const tIdxQ = state.quant.targetIdx || 0;
    const key = `${state.loteria}-${state.quant.evalWindow}-${modoQ}-${tIdxQ}`;
    if (!force && state.quant.data && state.quant.cacheKey === key) {
      renderQuant();
      return;
    }

    const btn = document.getElementById('btnRunQuant');
    if (btn) { btn.classList.add('loading'); btn.disabled = true; }

    const banner = document.getElementById('quantEdgeBanner');
    if (banner) {
      banner.className = 'edge-banner edge-amarillo';
      banner.innerHTML = `
        <div class="edge-dot"></div>
        <div>
          <div class="edge-title">Ejecutando motor cuantitativo${modoQ === 'base10' ? ' (Distancias Base 10)' : ''}${tIdxQ > 0 ? ` · Simulación T-${tIdxQ}` : ''} (Walk-Forward ${state.quant.evalWindow} sorteos)...</div>
          <div class="edge-desc">Evaluando χ², FDR Benjamini-Hochberg, Factor de Bayes, CUSUM, CTW, Regresión Logística L2 y Covering Design.</div>
        </div>
      `;
    }
    const fusionGridLoading = document.getElementById('quantFusion4Grid');
    if (fusionGridLoading) {
      fusionGridLoading.innerHTML = '<div style="grid-column:1/-1;padding:1rem;text-align:center;color:var(--text-muted);font-size:0.84rem;">⏳ Calculando Bloque Élite (4) — Convergencia Entrópica × Lab Cuantitativo (ML)...</div>';
    }

    let payload = null;
    try {
      const res = await apiFetch(
        `/api/quant?loteria=${encodeURIComponent(state.loteria)}&window=${state.quant.evalWindow}&modo=${encodeURIComponent(modoQ)}&target_idx=${tIdxQ}&t=${Date.now()}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        payload = await res.json();
      }
    } catch (e) {
      // Fallback a JS local si el servidor no responde
    }

    if (!payload || !payload.ok) {
      if (window.AstroQuant && typeof window.AstroQuant.computeFallbackJS === 'function') {
        const sorteosAll = obtenerSorteosActivosBase();
        const sorteosBase = tIdxQ > 0 ? sorteosAll.slice(tIdxQ) : sorteosAll;
        const serieQ = obtenerSerieParaPredictor(sorteosBase, modoQ);
        payload = window.AstroQuant.computeFallbackJS(serieQ, state.loteria, state.quant.evalWindow);
        if (payload) {
          payload.modo = modoQ;
          payload.target_idx = tIdxQ;
          payload.real_next = tIdxQ > 0 ? (sorteosAll[tIdxQ - 1] || null) : null;
        }
      }
    }

    if (btn) { btn.classList.remove('loading'); btn.disabled = false; }

    if (payload && payload.ok) {
      state.quant.data = payload;
      state.quant.cacheKey = key;
      renderQuant();
    } else if (banner) {
      banner.className = 'edge-banner edge-rojo';
      banner.innerHTML = `
        <div class="edge-dot"></div>
        <div>
          <div class="edge-title">No se pudo calcular el análisis cuantitativo</div>
          <div class="edge-desc">${(payload && payload.error) || 'Error inesperado'}</div>
        </div>
      `;
    }
  }

  function renderQuant() {
    poblarSelectorSorteoQuant();
    const q = state.quant.data;
    const QMod = window.AstroQuant;
    if (!q || !QMod) return;

    const modoQ = state.quant.modo || 'numeros';
    const esB10 = modoQ === 'base10';
    const tIdxQ = state.quant.targetIdx || 0;
    const sorteosAllQuant = obtenerSorteosActivosBase();
    const sorteosBaseQuant = tIdxQ > 0 ? sorteosAllQuant.slice(tIdxQ) : sorteosAllQuant;
    const baseSorteoReal = sorteosBaseQuant[0] || q.ultimo_sorteo || null;
    const realNextQ = tIdxQ > 0 ? (q.real_next || sorteosAllQuant[tIdxQ - 1] || null) : null;
    state.quant.baseSorteoReal = baseSorteoReal;
    state.quant.realNext = realNextQ;
    const baseNum = (baseSorteoReal && baseSorteoReal.n) ? baseSorteoReal.n : '0000';
    renderBannerBase10('quantBase10Banner', esB10, baseSorteoReal);

    // 1. Semáforo de Edge
    const banner = document.getElementById('quantEdgeBanner');
    if (banner && q.edge) {
      const cls = q.edge.nivel === 'verde' ? 'edge-verde' : q.edge.nivel === 'amarillo' ? 'edge-amarillo' : 'edge-rojo';
      banner.className = `edge-banner ${cls}`;
      banner.innerHTML = `
        <div class="edge-dot"></div>
        <div style="flex:1;">
          <div class="edge-title">${q.edge.titulo} ${esB10 ? '<span class="badge badge-warning" style="margin-left:0.4rem;">Base 10</span>' : ''} ${q.offline ? '<span class="badge badge-info" style="margin-left:0.4rem;">Offline JS</span>' : '<span class="badge badge-primary" style="margin-left:0.4rem;">Python NumPy</span>'}</div>
          <div class="edge-desc">${q.edge.descripcion}</div>
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
          <span class="convergencia-pill">Alertas FDR: <strong>${q.edge.anomalias_fdr}</strong></span>
          <span class="convergencia-pill">ΔLog-Loss: <strong>${q.edge.delta_ll_milinats >= 0 ? '+' : ''}${q.edge.delta_ll_milinats} mnat</strong></span>
          <span class="convergencia-pill">p-valor: <strong>${q.edge.pvalue_ensamble}</strong></span>
        </div>
      `;
    }

    // 1.5 Bloque Élite de 4 Números (Fusión Convergencia Entrópica × Lab Cuantitativo)
    const fusionKpisEl = document.getElementById('quantFusion4Kpis');
    const fusionGridEl = document.getElementById('quantFusion4Grid');
    const serieQuant = obtenerSerieParaPredictor(sorteosBaseQuant, modoQ);
    let fusion4 = null;
    let fusionErr = null;
    try {
      if (typeof QMod.computeFusionEntropicaCuantitativa === 'function') {
        fusion4 = QMod.computeFusionEntropicaCuantitativa(serieQuant, q);
      }
    } catch (err) {
      fusionErr = err;
      console.error('Error en computeFusionEntropicaCuantitativa:', err);
    }
    state.quant.fusion4 = fusion4;

    // Panel de Verificación Backtesting (cuando targetIdx > 0)
    const candsQ = [];
    if (fusion4 && Array.isArray(fusion4.tickets)) {
      fusion4.tickets.forEach(t => {
        const proj = proyectarNumSiBase10(t.numero, baseNum, modoQ);
        candsQ.push({ numero: proj.numero, signo: t.signo, origen: `Élite #${t.rank}` });
      });
    }
    const portActQ = q.cartera && (q.cartera[state.quant.portfolioMode || 'diversificada'] || q.cartera.diversificada);
    if (portActQ && Array.isArray(portActQ.tickets)) {
      portActQ.tickets.forEach((t, i) => {
        const proj = proyectarNumSiBase10(t.numero, baseNum, modoQ);
        candsQ.push({ numero: proj.numero, signo: t.signo, origen: `Cartera #${i + 1}` });
      });
    }
    renderPanelBacktestLista('panelBacktestQuant', 'Lab Cuantitativo', realNextQ, candsQ);

    if (!fusion4 && fusionGridEl) {
      renderFlatSummaryStrip('quantFusion4Grid', []);
      if (fusionKpisEl) fusionKpisEl.innerHTML = '';
      fusionGridEl.innerHTML = `<div style="grid-column:1/-1;padding:1rem;text-align:center;color:var(--text-muted);font-size:0.84rem;">${
        fusionErr
          ? `No se pudo calcular la fusión (${fusionErr.message}). Pulsa "Recalcular Lab".`
          : 'Se requieren al menos 20 sorteos y los resultados del Lab Cuantitativo para generar el Bloque Élite (4).'
      }</div>`;
    }

    if (fusion4 && fusionKpisEl) {
      fusionKpisEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Terminales 2C Únicas</span><span class="kpi-icon">🛡️</span></div>
          <div class="kpi-value" style="color:var(--accent-amber);">${fusion4.terminales_2c_unicas} / ${fusion4.tickets.length}</div>
          <div class="kpi-sub">3C únicas: <strong>${fusion4.terminales_3c_unicas}/${fusion4.tickets.length}</strong> (cero solapamiento)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Cobertura Bloque (4)</span><span class="kpi-icon">🎯</span></div>
          <div class="kpi-value" style="color:var(--accent-cyan);">${fusion4.cobertura_2c_pct}%</div>
          <div class="kpi-sub">Cobertura 3C: <strong>${fusion4.cobertura_3c_pct}%</strong> por sorteo</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Cohesión Entrópica</span><span class="kpi-icon">🌟</span></div>
          <div class="kpi-value" style="color:var(--accent-emerald);">${fusion4.cohesion_media}x</div>
          <div class="kpi-sub">Acompañamiento D1-D4 / D1-D2 / D3-D4</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Bloque 1×4 ($4.000)</span><span class="kpi-icon">💰</span></div>
          <div class="kpi-value">$${fusion4.ev_todos_total_cop.toLocaleString()}</div>
          <div class="kpi-sub">EV TODOS (${fusion4.ev_todos_pct}%) · Directo: <strong>$${fusion4.ev_directo_total_cop.toLocaleString()}</strong></div>
        </div>
      `;
    }

    if (fusion4 && fusionGridEl) {
      renderFlatSummaryStrip(
        'quantFusion4Grid',
        fusion4.tickets.map(t => {
          const proj = proyectarNumSiBase10(t.numero, baseNum, modoQ);
          return {
            numero: proj.numero,
            db10: proj.db10,
            signo: t.signo || '',
            origen: esB10 ? `Fusión Oro×Cuantitativo Base 10 (#${t.rank})` : `Fusión Oro×Cuantitativo (#${t.rank})`
          };
        }),
        { label: 'Bloque Élite (4):' }
      );
      fusionGridEl.innerHTML = fusion4.tickets.map(t => {
        const proj = proyectarNumSiBase10(t.numero, baseNum, modoQ);
        const origEl = esB10 ? `Fusión Oro×Cuantitativo Base 10 (#${t.rank})` : `Fusión Oro×Cuantitativo (#${t.rank})`;
        return `
        <div class="portfolio-ticket-card" style="border-color:${t.rank === 1 ? 'rgba(245, 158, 11, 0.6)' : 'rgba(56, 189, 248, 0.35)'};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;">
            <span class="badge ${t.rank === 1 ? 'badge-warning' : 'badge-info'}">#${t.rank} ÉLITE${esB10 ? ' B10' : ''}</span>
            <span class="sign-badge" style="padding:0.15rem 0.5rem;font-size:0.74rem;">${renderSignoWithIcon(t.signo, 14)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <div>
              <span class="portfolio-ticket-num number-pill pred-save-trigger" data-save-num="${proj.numero}" data-save-signo="${t.signo || ''}" data-save-origen="${origEl}" title="Clic para guardar #${proj.numero} en Mis Jugadas" style="background:transparent;border:none;padding:0;color:${t.rank === 1 ? 'var(--accent-amber)' : 'var(--accent-cyan)'};">${proj.numero}</span>
              ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero) : ''}
            </div>
            <span class="col-mono" style="font-size:0.86rem;font-weight:800;color:var(--accent-emerald);">${t.score_fusion}%</span>
          </div>
          <div style="font-size:0.7rem;font-weight:700;color:var(--text-main);opacity:0.9;">
            ${t.origen_tag}${t.oro_rank ? ` (Oro #${t.oro_rank})` : ''}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
            <span class="convergencia-pill highlight">D1-D4: <strong>${t.r14_pct}%</strong> (${t.diff14_pct >= 0 ? '+' : ''}${t.diff14_pct}%)</span>
            <span class="convergencia-pill">ML: <strong>${t.prob_ml_rel}%</strong></span>
            <span class="convergencia-pill">2C *${proj.numero.slice(2, 4)}: <strong>${t.prob_2c_pct}%</strong></span>
          </div>
          <div style="font-size:0.71rem;color:var(--text-muted);display:flex;justify-content:space-between;">
            <span>Cohesión: <strong>${t.cohesion}x</strong></span>
            <span>3C *${proj.numero.slice(1, 4)}: <strong>${t.prob_3c_pct}%</strong></span>
          </div>
        </div>
      `;
      }).join('');
    }

    // 2. Cartera Óptima de 8 Boletos
    const modo = state.quant.portfolioMode || 'diversificada';
    const port = q.cartera && (q.cartera[modo] || q.cartera.diversificada);
    const kpiEl = document.getElementById('quantPortfolioKpis');
    const gridEl = document.getElementById('quantPortfolioGrid');

    if (port && kpiEl) {
      kpiEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Terminales 2C Únicas</span><span class="kpi-icon">🛡️</span></div>
          <div class="kpi-value" style="color:var(--accent-emerald);">${port.terminales_2c_unicas} / ${port.tickets.length}</div>
          <div class="kpi-sub">3C únicas: <strong>${port.terminales_3c_unicas}/${port.tickets.length}</strong></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Prob. Acierto ≥1 (2C)</span><span class="kpi-icon">🎯</span></div>
          <div class="kpi-value" style="color:var(--accent-cyan);">${port.cobertura_2c_pct}%</div>
          <div class="kpi-sub">Cobertura 3C: <strong>${port.cobertura_3c_pct}%</strong> por sorteo</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">EV Cartera (TODOS)</span><span class="kpi-icon">💰</span></div>
          <div class="kpi-value">$${port.ev_todos_total_cop.toLocaleString()}</div>
          <div class="kpi-sub">Retorno teórico: <strong>${port.ev_todos_pct}%</strong> sobre $${port.costo_total_cop.toLocaleString()}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">EV Cartera (Signo Directo)</span><span class="kpi-icon">♈</span></div>
          <div class="kpi-value">$${port.ev_directo_total_cop.toLocaleString()}</div>
          <div class="kpi-sub">Retorno teórico: <strong>${port.ev_directo_pct}%</strong> (top signos calibrados)</div>
        </div>
      `;
    }

    if (port && gridEl) {
      renderFlatSummaryStrip(
        'quantPortfolioGrid',
        port.tickets.map(t => {
          const proj = proyectarNumSiBase10(t.numero, baseNum, modoQ);
          return {
            numero: proj.numero,
            db10: proj.db10,
            signo: t.signo || '',
            origen: esB10 ? `Lab Cuantitativo Base 10 (Cartera #${t.rank})` : `Lab Cuantitativo (Cartera #${t.rank})`
          };
        }),
        { label: `Cartera Óptima (${port.tickets.length}):` }
      );
      gridEl.innerHTML = port.tickets.map(t => {
        const proj = proyectarNumSiBase10(t.numero, baseNum, modoQ);
        const origCar = esB10 ? `Lab Cuantitativo Base 10 (Cartera #${t.rank})` : `Lab Cuantitativo (Cartera #${t.rank})`;
        return `
        <div class="portfolio-ticket-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="badge ${t.rank <= 3 ? 'badge-warning' : 'badge-primary'}">#${t.rank} ÓPTIMO${esB10 ? ' B10' : ''}</span>
            <span class="sign-badge" style="padding:0.15rem 0.5rem;font-size:0.74rem;">${renderSignoWithIcon(t.signo, 14)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:baseline;">
            <div>
              <span class="portfolio-ticket-num number-pill pred-save-trigger" data-save-num="${proj.numero}" data-save-signo="${t.signo || ''}" data-save-origen="${origCar}" title="Clic para guardar #${proj.numero} en Mis Jugadas" style="background:transparent;border:none;padding:0;">${proj.numero}</span>
              ${proj.db10 ? renderDB10Sub(proj.db10, baseNum, proj.numero) : ''}
            </div>
            <span class="col-mono" style="font-size:0.82rem;color:var(--accent-emerald);">${t.prob_4c_rel}% rel</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
            <span class="convergencia-pill">2C *${proj.numero.slice(2, 4)}: <strong>${t.prob_2c_pct}%</strong></span>
            <span class="convergencia-pill">3C *${proj.numero.slice(1, 4)}: <strong>${t.prob_3c_pct}%</strong></span>
          </div>
          <div style="font-size:0.72rem;color:var(--text-muted);display:flex;justify-content:space-between;">
            <span>EV TODOS: <strong>$${t.ev_todos_por_1000}/1k</strong></span>
            <span>Directo: <strong>$${t.ev_directo_por_1000}/1k</strong></span>
          </div>
        </div>
      `;
      }).join('');
    }

    // 3. Arena Walk-Forward
    const arena = q.arena;
    const subArena = document.getElementById('quantArenaSub');
    if (subArena && arena) {
      subArena.textContent = `Evaluados ${arena.eval_window} sorteos (${arena.total_digitos_evaluados.toLocaleString()} dígitos) del ${formatearFechaHumana(arena.fecha_inicio_eval)} al ${formatearFechaHumana(arena.fecha_fin_eval)}.`;
    }

    const arenaChart = document.getElementById('quantArenaChart');
    if (arenaChart && arena) {
      arenaChart.innerHTML = QMod.renderArenaChartSVG(arena.modelos);
    }

    const tbodyArena = document.getElementById('tbodyQuantArena');
    if (tbodyArena && arena) {
      tbodyArena.innerHTML = arena.modelos.map(m => {
        const isEns = m.id === 'm5_ensamble';
        const llColor = m.delta_ll_vs_azar > 0 ? 'var(--accent-emerald)' : m.delta_ll_vs_azar < -2 ? 'var(--accent-rose)' : 'var(--text-muted)';
        return `
          <tr style="${isEns ? 'background:rgba(245,158,11,0.08);' : ''}">
            <td>
              <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${m.color};margin-right:0.4rem;"></span>
              <strong>${m.nombre}</strong>
            </td>
            <td class="col-mono" style="font-weight:800;color:${m.exact_pct > 10 ? 'var(--accent-emerald)' : 'var(--text-main)'};">${m.exact_pct.toFixed(2)}%</td>
            <td class="col-mono">${m.near_pct.toFixed(1)}%</td>
            <td class="col-mono">${m.log_loss.toFixed(4)} <span style="color:${llColor};font-size:0.72rem;">(${m.delta_ll_vs_azar >= 0 ? '+' : ''}${m.delta_ll_vs_azar})</span></td>
            <td class="col-mono">${m.hits_2c} / ${m.hits_3c} / ${m.hits_4c}</td>
            <td class="col-mono" style="color:${m.roi_todos_pct >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)'};">${m.roi_todos_pct >= 0 ? '+' : ''}${m.roi_todos_pct}%</td>
            <td class="col-mono">${m.id === 'm5_ensamble' ? '—' : m.peso_ensamble_pct + '%'}</td>
            <td>${(() => {
              const projM = proyectarNumSiBase10(m.next_pick, baseNum, modoQ);
              const origM = esB10 ? `Lab Cuantitativo Base 10 (${m.nombre})` : `Lab Cuantitativo (${m.nombre})`;
              return `<span class="number-pill pred-save-trigger" data-save-num="${projM.numero}" data-save-signo="${m.next_signo || ''}" data-save-origen="${origM}" title="Clic para guardar #${projM.numero} en Mis Jugadas">${projM.numero}</span> <span style="font-size:0.7rem;color:var(--text-muted);">${m.next_signo}</span>${projM.db10 ? renderDB10Sub(projM.db10, baseNum, projM.numero, true) : ''}`;
            })()}</td>
          </tr>
        `;
      }).join('');
    }

    // Distribuciones Posteriores Calibradas (4 gráficos SVG)
    const postGrid = document.getElementById('quantPosteriorGrid');
    if (postGrid && arena && arena.ensamble_probs_pos) {
      postGrid.innerHTML = arena.ensamble_probs_pos.map((probs, pIdx) => QMod.renderPosteriorPosSVG(pIdx, probs)).join('');
    }

    // 4. Auditoría Forense & CUSUM
    const fGrid = document.getElementById('quantForensicGrid');
    if (fGrid && q.forense && q.forense.posiciones) {
      const posColors = ['#38bdf8', '#a855f7', '#10b981', '#f59e0b'];
      fGrid.innerHTML = q.forense.posiciones.map((pos, idx) => {
        const t1000 = pos.tests['1000'];
        const tAll = pos.tests['historico'];
        const t300 = pos.tests['300'];
        const anom = pos.anomalia_significativa;
        return `
          <div class="forensic-card ${anom ? 'is-anomaly' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="badge badge-primary">${pos.label}</span>
              <span class="badge ${anom ? 'badge-warning' : 'badge-info'}">
                ${anom ? '⚠️ Sesgo FDR < 0.05' : 'Uniforme (q=' + pos.qvalue_fdr_1000 + ')'}
              </span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0.4rem;font-size:0.73rem;">
              <div style="background:var(--bg-card);padding:0.4rem;border-radius:6px;border:1px solid var(--border-subtle);">
                <div style="color:var(--text-dim);">χ² Hist.</div>
                <div class="col-mono" style="font-weight:700;">${tAll.chi2} <span style="font-size:0.66rem;color:var(--text-muted);">p=${tAll.pvalue}</span></div>
              </div>
              <div style="background:var(--bg-card);padding:0.4rem;border-radius:6px;border:1px solid var(--border-subtle);">
                <div style="color:var(--text-dim);">χ² 1,000d</div>
                <div class="col-mono" style="font-weight:700;color:${t1000.pvalue < 0.05 ? 'var(--accent-amber)' : 'var(--text-main)'};">${t1000.chi2} <span style="font-size:0.66rem;">p=${t1000.pvalue}</span></div>
              </div>
              <div style="background:var(--bg-card);padding:0.4rem;border-radius:6px;border:1px solid var(--border-subtle);">
                <div style="color:var(--text-dim);">χ² 300d</div>
                <div class="col-mono" style="font-weight:700;">${t300.chi2} <span style="font-size:0.66rem;color:var(--text-muted);">p=${t300.pvalue}</span></div>
              </div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.74rem;color:var(--text-muted);">
              <span>Entropía: <strong class="col-mono">${(t1000.entropia_norm * 100).toFixed(2)}%</strong></span>
              <span>log₁₀(BF): <strong class="col-mono" style="color:${t1000.log10_bf > 0 ? 'var(--accent-amber)' : 'var(--text-main)'};">${t1000.log10_bf >= 0 ? '+' : ''}${t1000.log10_bf}</strong></span>
              <span>Top: <strong class="col-mono">#${t1000.top_digito} (${t1000.top_pct}%)</strong></span>
            </div>
            ${QMod.renderSparklineChi2SVG(pos.regimen.sparkline, posColors[idx])}
            <div style="font-size:0.71rem;color:var(--text-muted);">
              CUSUM: <strong>${pos.regimen.detectado ? '⚡ Posible cambio (' + (pos.regimen.fecha_cambio || '-') + ', díg. ' + pos.regimen.digito_impulsor + ')' : 'Sin cambio de régimen'}</strong>
            </div>
          </div>
        `;
      }).join('');
    }

    // Dependencias estructurales
    const depEl = document.getElementById('quantDependenciasStrip');
    if (depEl && q.forense && q.forense.dependencias) {
      const dep = q.forense.dependencias;
      const sg = q.forense.signos.tests['1000'];
      depEl.innerHTML = `
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Repetición Lag-1</span><span class="kpi-icon">🔁</span></div>
          <div class="kpi-value">${dep.lag1_repeat_pct}%</div>
          <div class="kpi-sub">Referencia azar puro: 10.00%</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Acoplamiento D1–D4</span><span class="kpi-icon">🔗</span></div>
          <div class="kpi-value">χ²=${dep.d1_d4.chi2}</div>
          <div class="kpi-sub">p-valor: <strong>${dep.d1_d4.pvalue}</strong> (df=99)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Cruce Sol ➔ Luna</span><span class="kpi-icon">☀️🌙</span></div>
          <div class="kpi-value">${dep.cross_sol_luna_pct !== null ? dep.cross_sol_luna_pct + '%' : 'N/A'}</div>
          <div class="kpi-sub">${dep.cross_days ? dep.cross_days.toLocaleString() + ' días compartidos (azar: 10%)' : 'Requiere ambas loterías'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-header"><span class="kpi-title">Signos Zodiacales (1,000d)</span><span class="kpi-icon">♈</span></div>
          <div class="kpi-value">χ²=${sg.chi2}</div>
          <div class="kpi-sub">p=${sg.pvalue} &bull; Top: <strong>${sg.top_signo} (${sg.top_pct}%)</strong></div>
        </div>
      `;
    }
  }

  function descargarArchivoTexto(nombreArchivo, contenido) {
    const safeName = (nombreArchivo || 'lista_numeros-3.txt').replace(/[\\/:*?"<>|]+/g, '_');
    const finalName = safeName.toLowerCase().endsWith('.txt') ? safeName : `${safeName}.txt`;
    const blob = new Blob([contenido], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = finalName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return finalName;
  }

  async function ejecutarExportacionQuantPlaywright() {
    const q = state.quant.data;
    const modo = state.quant.portfolioMode || 'diversificada';
    const modoQ = state.quant.modo || 'numeros';
    const baseS = obtenerSorteosActivosBase()[0] || (q && q.ultimo_sorteo) || null;
    const baseNum = (baseS && baseS.n) || '0000';
    const port = q && q.cartera && (q.cartera[modo] || q.cartera.diversificada);
    if (!port || !port.tickets || !port.tickets.length) {
      mostrarToast('Aún no se ha generado la cartera cuantitativa', 'error');
      return;
    }

    const nums = port.tickets.map(t => proyectarNumSiBase10(t.numero, baseNum, modoQ).numero);
    const bloque1 = nums.slice(0, 4).map(n => `${n} 1000 TODOS`).join('\n');
    const bloque2 = nums.slice(4, 8).map(n => `${n} 1000 TODOS`).join('\n');
    const topNum = nums[0];
    const signosTop = (q.cartera.signos_top || []).map(x => x.signo.toUpperCase());
    const sExtra = signosTop.find(s => s !== 'LEO' && s !== 'ESCORPION') || 'LIBRA';
    const bloque3 = [
      `${topNum} 500 TODOS`,
      `${topNum} 500 LEO`,
      `${topNum} 500 ESCORPION`,
      `${topNum} 500 ${sExtra}`
    ].join('\n');

    const contenido = `${bloque1}\n\n${bloque2}\n\n${bloque3}\n`;
    const tagModo = modoQ === 'base10' ? '_b10' : '';
    const nombre = descargarArchivoTexto(`cartera_${state.loteria}_${modo}${tagModo}.txt`, contenido);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(contenido).catch(() => {});
    }
    mostrarToast(`Cartera descargada (${nombre}) y copiada al portapapeles`, 'success');
  }

  function exportarFusion4QuantTxt() {
    const f4 = state.quant && state.quant.fusion4;
    if (!f4 || !f4.tickets || !f4.tickets.length) {
      mostrarToast('Primero carga el Lab Cuantitativo para generar el Bloque Élite (4).', 'info');
      return;
    }
    const modoQ = state.quant.modo || 'numeros';
    const baseS = obtenerSorteosActivosBase()[0] || null;
    const baseNum = (baseS && baseS.n) || '0000';
    const contenido = f4.tickets.map(t => `${proyectarNumSiBase10(t.numero, baseNum, modoQ).numero} 1000 TODOS`).join('\n') + '\n';
    const tagModo = modoQ === 'base10' ? '_b10' : '';
    const nombre = descargarArchivoTexto(`fusion_oro_ml_${state.loteria}${tagModo}_${fechaHoyLocalISO()}.txt`, contenido);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(contenido).catch(() => {});
    }
    mostrarToast(`Bloque Élite descargado (${nombre}) y copiado al portapapeles`, 'success');
  }

  function exportarSecFusionB10Txt() {
    const fus = state.calculos && state.calculos.secuencialFusionB10;
    if (!fus || !fus.items || !fus.items.length) {
      mostrarToast('Activa Distancias Base 10 en Predictor Secuencial para generar la Fusión (8).', 'info');
      return;
    }
    const b1 = fus.items.slice(0, 4).map(it => `${it.numero} 1000 TODOS`).join('\n');
    const b2 = fus.items.slice(4, 8).map(it => `${it.numero} 1000 TODOS`).join('\n');
    const contenido = `${b1}\n\n${b2}\n`;
    const nombre = descargarArchivoTexto(`fusion_secuencial_normal_b10_${state.loteria}_${fechaHoyLocalISO()}.txt`, contenido);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(contenido).catch(() => {});
    }
    mostrarToast(`Fusión Normal×Base 10 descargada (${nombre}) y copiada al portapapeles`, 'success');
  }

  function generarComodinParaMotor(motorKey) {
    const isDia = motorKey === 'diamante';
    const data = state.calculos && (isDia ? state.calculos.diamanteSecuencial : state.calculos.platinoSecuencial);
    if (!data || !Array.isArray(data.items) || data.items.length < 1) return null;

    const mS = state.secuencial.modo || 'numeros';
    const bS = (state.calculos.secuencialBaseSorteo && state.calculos.secuencialBaseSorteo.n)
      || (obtenerSorteosFiltrados()[0] && obtenerSorteosFiltrados()[0].n)
      || '0000';
    const top8 = data.items.slice(0, 8).map(item => ({
      ...item,
      numero: proyectarNumSiBase10(item.numero, bS, mS).numero
    }));

    const st = state.secuencial[isDia ? 'diamanteComodin' : 'platinoComodin'] || {
      cifras: { d1: null, d2: null, d3: null, d4: null },
      baseOverride: null,
      mask: { d1: true, d2: true, d3: false, d4: false }
    };
    const listaNums = top8.map(x => x.numero);
    const numBase = (st.baseOverride && listaNums.includes(st.baseOverride)) ? st.baseOverride : top8[0].numero;
    const rc = st.cifras || {};
    const mk = st.mask || { d1: true, d2: true, d3: false, d4: false };
    const firstDigit = (mk.d1 && rc.d1 !== null && rc.d1 !== undefined) ? String(rc.d1) : String(numBase[0]);
    const d2 = (mk.d2 && rc.d2 !== null && rc.d2 !== undefined) ? String(rc.d2) : String(numBase[1]);
    const d3 = (mk.d3 && rc.d3 !== null && rc.d3 !== undefined) ? String(rc.d3) : String(numBase[2]);
    const lastDigit = (mk.d4 && rc.d4 !== null && rc.d4 !== undefined) ? String(rc.d4) : String(numBase[3]);
    const numEspecial = `${firstDigit}${d2}${d3}${lastDigit}`;

    const countsSignos = {};
    top8.forEach(item => {
      if (item.signo) {
        const s = item.signo.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        countsSignos[s] = (countsSignos[s] || 0) + 1;
      }
    });
    const sortedSignos = Object.keys(countsSignos).sort((a, b) => countsSignos[b] - countsSignos[a]);
    let signoComun = sortedSignos.find(s => s !== 'LEO' && s !== 'ESCORPION');
    if (!signoComun) signoComun = 'LIBRA';

    const bloque1 = top8.slice(0, 4).map(x => `${x.numero} 1000 TODOS`).join('\n');
    const bloque2 = top8.slice(4, 8).map(x => `${x.numero} 1000 TODOS`).join('\n');
    const bloque3 = [
      `${numEspecial} 500 TODOS`,
      `${numEspecial} 500 LEO`,
      `${numEspecial} 500 ESCORPION`,
      `${numEspecial} 500 ${signoComun}`
    ].join('\n');

    return {
      contenido: `${bloque1}\n\n${bloque2}\n\n${bloque3}\n`,
      bloque3,
      numEspecial,
      numBase,
      signoComun,
      firstDigit,
      d2,
      d3,
      lastDigit,
      motorLabel: isDia ? 'Diamante' : 'Platino'
    };
  }

  function actualizarPreviewComodinMotor(motorKey) {
    const cap = motorKey === 'diamante' ? 'Diamante' : 'Platino';
    const stKey = motorKey === 'diamante' ? 'diamanteComodin' : 'platinoComodin';
    const badgeNum = document.getElementById(`badgeComodin${cap}Num`);
    const badgeSig = document.getElementById(`badgeComodin${cap}Sig`);
    const wrapPrev = document.getElementById(`previewComodin${cap}`);
    const prePrev = document.getElementById(`prePreviewComodin${cap}`);
    const txtToggle = document.getElementById(`txtTogglePreview${cap}`);

    const gen = generarComodinParaMotor(motorKey);
    if (gen) {
      if (badgeNum) {
        badgeNum.textContent = `#${gen.numEspecial} (Base #1: #${gen.numBase})`;
      }
      if (badgeSig) {
        badgeSig.innerHTML = `Signo: ${renderSignoWithIcon(gen.signoComun, 12)}`;
      }
    }

    const show = Boolean(state.secuencial[stKey] && state.secuencial[stKey].showPreview);
    if (wrapPrev) wrapPrev.style.display = show ? 'block' : 'none';
    if (txtToggle) txtToggle.textContent = show ? '▲ Ocultar Vista Previa' : '👁️ Vista Previa';
    if (show && prePrev) {
      prePrev.textContent = gen ? gen.bloque3 : 'Generando comodín...';
    }
  }

  function exportarDiamanteSecuencialTxt() {
    const gen = generarComodinParaMotor('diamante');
    if (!gen) {
      mostrarToast('Primero calcula Los 8 Números de Diamante en Predictor Secuencial.', 'info');
      return;
    }
    const mS = state.secuencial.modo || 'numeros';
    const suf = mS === 'base10' ? '_b10' : '';
    const nombre = descargarArchivoTexto(`secuencial_diamante8_comodin${suf}_${state.loteria}_${fechaHoyLocalISO()}.txt`, gen.contenido);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(gen.contenido).catch(() => {});
    }
    mostrarToast(`Los 8 de Diamante + Comodín #${gen.numEspecial} descargados (${nombre}) y copiados al portapapeles`, 'success');
  }

  function exportarPlatinoSecuencialTxt() {
    const gen = generarComodinParaMotor('platino');
    if (!gen) {
      mostrarToast('Primero calcula Los 8 Números de Platino en Predictor Secuencial.', 'info');
      return;
    }
    const mS = state.secuencial.modo || 'numeros';
    const suf = mS === 'base10' ? '_b10' : '';
    const nombre = descargarArchivoTexto(`secuencial_platino8_comodin${suf}_${state.loteria}_${fechaHoyLocalISO()}.txt`, gen.contenido);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(gen.contenido).catch(() => {});
    }
    mostrarToast(`Los 8 de Platino + Comodín #${gen.numEspecial} descargados (${nombre}) y copiados al portapapeles`, 'success');
  }

  // ============================================================================
  // 11. MODAL GUARDAR JUGADA & PESTAÑA MIS JUGADAS (ACIERTOS + EXPORTAR TXT)
  // ============================================================================
  function fechaHoyLocalISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function normalizarSignoParaCombo(raw) {
    const s = String(raw || '').trim();
    if (!s || s.toUpperCase() === 'TODOS') return 'TODOS';
    const clean = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const mapa = {
      aries: 'Aries', tauro: 'Tauro', geminis: 'Geminis', cancer: 'Cancer',
      leo: 'Leo', virgo: 'Virgo', libra: 'Libra', escorpion: 'Escorpion',
      escorpio: 'Escorpion', sagitario: 'Sagitario', capricornio: 'Capricornio',
      acuario: 'Acuario', piscis: 'Piscis'
    };
    return mapa[clean] || 'TODOS';
  }

  function signoParaTxt(signo) {
    const s = normalizarSignoParaCombo(signo);
    return s.toUpperCase();
  }

  function actualizarPreviewLineaModal() {
    const numEl = document.getElementById('modalJugadaNumero');
    const sigEl = document.getElementById('modalJugadaSigno');
    const valEl = document.getElementById('modalJugadaValor');
    const prevEl = document.getElementById('modalJugadaPreviewTxt');
    const btnGuardar = document.getElementById('btnConfirmarGuardarJugada');
    if (!prevEl) return;
    const num = ((numEl && numEl.value) || '').replace(/[^0-9]/g, '').padEnd(4, '0').slice(0, 4);

    if (state.jugadas.editingId) {
      const val = parseInt((valEl && valEl.value) || '1000', 10) || 1000;
      const sig = signoParaTxt(sigEl ? sigEl.value : 'TODOS');
      prevEl.innerHTML = `Línea TXT: <strong>${num} ${val} ${sig}</strong>`;
      return;
    }

    const lista = Array.isArray(state.jugadas.modalSignosSeleccionados) && state.jugadas.modalSignosSeleccionados.length
      ? state.jugadas.modalSignosSeleccionados
      : [{ signo: normalizarSignoParaCombo(sigEl ? sigEl.value : 'TODOS'), valor: parseInt((valEl && valEl.value) || '1000', 10) || 1000 }];

    if (lista.length === 1) {
      const item = lista[0];
      const val = parseInt(item.valor, 10) || 1000;
      prevEl.innerHTML = `Línea TXT: <strong>${num} ${val} ${signoParaTxt(item.signo)}</strong>`;
      if (btnGuardar && !btnGuardar.disabled) btnGuardar.textContent = '💾 Guardar Jugada';
      return;
    }

    const total = lista.reduce((acc, it) => acc + (parseInt(it.valor, 10) || 0), 0);
    const lineasHtml = lista.map(it => {
      const val = parseInt(it.valor, 10) || 0;
      return `<div><strong>${num} ${val} ${signoParaTxt(it.signo)}</strong></div>`;
    }).join('');
    prevEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;font-size:0.74rem;">
        <span>Líneas TXT (${lista.length} jugadas):</span>
        <strong style="color:var(--accent-cyan);">Total: $${total.toLocaleString('es-CO')}</strong>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.12rem;max-height:92px;overflow-y:auto;">${lineasHtml}</div>
    `;
    if (btnGuardar && !btnGuardar.disabled) {
      btnGuardar.textContent = `💾 Guardar ${lista.length} Jugadas ($${total.toLocaleString('es-CO')})`;
    }
  }

  function renderMultiSignoModal() {
    const picker = document.getElementById('modalJugadaSignosPicker');
    const rowsEl = document.getElementById('modalJugadaSignosRows');
    const countEl = document.getElementById('modalJugadaMultiCount');
    if (!Array.isArray(state.jugadas.modalSignosSeleccionados) || !state.jugadas.modalSignosSeleccionados.length) {
      state.jugadas.modalSignosSeleccionados = [{ signo: 'TODOS', valor: state.jugadas.modalValorPorDefecto || 1000 }];
    }
    const lista = state.jugadas.modalSignosSeleccionados;
    const activosSet = new Set(lista.map(it => it.signo));

    if (picker) {
      picker.querySelectorAll('[data-multi-signo]').forEach(btn => {
        const s = btn.getAttribute('data-multi-signo');
        btn.classList.toggle('active', activosSet.has(s));
      });
    }

    const total = lista.reduce((acc, it) => acc + (parseInt(it.valor, 10) || 0), 0);
    if (countEl) {
      countEl.textContent = `${lista.length} signo${lista.length === 1 ? '' : 's'} · $${total.toLocaleString('es-CO')}`;
    }

    if (rowsEl) {
      const presets = [500, 1000, 1500, 2000, 5000];
      rowsEl.innerHTML = lista.map(it => {
        const valNum = parseInt(it.valor, 10) || 1000;
        const labelHtml = it.signo === 'TODOS'
          ? '<span>🌐 TODOS</span>'
          : renderSignoWithIcon(it.signo, 13);
        const presetBtns = presets.map(p => {
          const shortLbl = p >= 1000 ? `$${(p / 1000).toString().replace('.', ',')}k` : `$${p}`;
          return `<button type="button" class="btn-action jug-val-chip ${valNum === p ? 'active' : ''}" data-row-signo="${it.signo}" data-row-preset="${p}" title="$${p.toLocaleString('es-CO')}">${shortLbl}</button>`;
        }).join('');
        return `
          <div class="multi-signo-row" data-signo-row="${it.signo}">
            <span class="multi-signo-row-label">${labelHtml}</span>
            <input type="number" class="time-select multi-signo-row-val" data-row-val-input="${it.signo}" value="${valNum}" min="100" max="10000000" step="100" aria-label="Valor para ${it.signo}">
            <div class="multi-signo-row-presets">${presetBtns}</div>
            <button type="button" class="multi-signo-row-rm" data-row-remove="${it.signo}" title="Quitar ${it.signo}" ${lista.length <= 1 ? 'disabled' : ''}>&times;</button>
          </div>
        `;
      }).join('');
    }

    actualizarPreviewLineaModal();
  }

  function sincronizarChipsValorInput(inputId) {
    const inp = document.getElementById(inputId);
    const val = inp ? String(inp.value || '').trim() : '';
    document.querySelectorAll(`[data-target-val="${inputId}"]`).forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-preset-val') === val);
    });
  }

  function esJugadaEditable(jugada) {
    if (!jugada || !jugada.fecha_sorteo) return false;
    return String(jugada.fecha_sorteo) >= fechaHoyLocalISO();
  }

  function esJugadaCopiable(jugada) {
    if (!jugada || !jugada.fecha_sorteo) return false;
    return String(jugada.fecha_sorteo) <= fechaHoyLocalISO();
  }

  function sumarDiasISO(isoStr, dias) {
    const parts = String(isoStr || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return fechaHoyLocalISO();
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + (dias || 0)));
    return dt.toISOString().slice(0, 10);
  }

  function calcularFechaMinimaCopia(jugadasList) {
    const hoy = fechaHoyLocalISO();
    let maxOrigen = '';
    (jugadasList || []).forEach(j => {
      if (j && j.fecha_sorteo && j.fecha_sorteo > maxOrigen) maxOrigen = j.fecha_sorteo;
    });
    const diaSig = maxOrigen ? sumarDiasISO(maxOrigen, 1) : sumarDiasISO(hoy, 1);
    return diaSig > hoy ? diaSig : hoy;
  }

  function renderChipsModalCopiar() {
    const chipsWrap = document.getElementById('modalCopiarChips');
    const countBadge = document.getElementById('modalCopiarCountBadge');
    const fecEl = document.getElementById('modalCopiarFecha');
    const subEl = document.getElementById('modalCopiarSub');
    const pending = state.jugadas.copyPending;
    const items = (pending && pending.items) || [];

    const minFecha = calcularFechaMinimaCopia(items);
    if (pending) pending.minFecha = minFecha;
    if (fecEl) {
      fecEl.min = minFecha;
      if (!fecEl.value || fecEl.value < minFecha) fecEl.value = minFecha;
    }
    if (subEl) {
      subEl.textContent = items.length === 1
        ? `Origen: ${items[0].fecha_sorteo} · Solo se permite copiar a ${minFecha} o posterior.`
        : `${items.length} jugada(s) seleccionadas · Fecha destino mínima permitida: ${minFecha}.`;
    }
    if (countBadge) {
      const totalVal = items.reduce((s, it) => s + (parseInt(it.valor || 1000, 10) || 1000), 0);
      countBadge.textContent = `${items.length} jugada(s) · $${totalVal.toLocaleString()}`;
    }
    if (!chipsWrap) return;
    if (!items.length) {
      chipsWrap.innerHTML = '<span style="font-size:0.78rem;color:var(--text-muted);">No quedan jugadas para copiar.</span>';
      return;
    }
    chipsWrap.innerHTML = items.map((it, idx) => {
      const lotIcon = it.loteria === 'sol' ? '☀️' : '🌙';
      return `
        <span class="lote-num-chip">
          <span>${lotIcon} #${it.numero}</span>
          <small>${it.signo} · $${(it.valor || 1000).toLocaleString()} · ${it.fecha_sorteo}</small>
          <button type="button" data-copy-remove="${idx}" title="Quitar">&times;</button>
        </span>
      `;
    }).join('');
  }

  function abrirModalCopiarJugadas(jugadasList, opts = {}) {
    const backdrop = document.getElementById('modalCopiarJugadas');
    if (!backdrop) return;
    const validas = (jugadasList || []).filter(esJugadaCopiable);
    const omitidas = (jugadasList || []).length - validas.length;

    if (!validas.length) {
      mostrarToast('Solo se pueden copiar jugadas con fecha actual o anterior.', 'info');
      return;
    }

    state.jugadas.copyPending = {
      items: validas.slice(),
      fromBulk: Boolean(opts.fromBulk),
      minFecha: calcularFechaMinimaCopia(validas)
    };

    const titEl = document.getElementById('modalCopiarTitle');
    const avisoEl = document.getElementById('modalCopiarAviso');
    const fecEl = document.getElementById('modalCopiarFecha');
    const lotEl = document.getElementById('modalCopiarLoteria');
    const sigEl = document.getElementById('modalCopiarSigno');
    const valEl = document.getElementById('modalCopiarValor');

    if (titEl) {
      titEl.textContent = validas.length === 1
        ? `📋 Copiar Jugada #${validas[0].numero} a Fecha Posterior`
        : `📋 Copiar Bloque (${validas.length} Jugadas) a Fecha Posterior`;
    }
    if (avisoEl) {
      if (omitidas > 0) {
        avisoEl.textContent = `Se omitieron ${omitidas} jugada(s) de fechas futuras (solo se copian registros de fecha actual o anterior).`;
        avisoEl.style.display = 'block';
      } else {
        avisoEl.style.display = 'none';
      }
    }
    if (fecEl) fecEl.value = state.jugadas.copyPending.minFecha;
    if (lotEl) lotEl.value = '';
    if (sigEl) sigEl.value = '';
    if (valEl) valEl.value = '';

    renderChipsModalCopiar();
    backdrop.style.display = 'flex';
    if (fecEl) setTimeout(() => fecEl.focus(), 30);
  }

  function actualizarPreviewValorLote() {
    const inp = document.getElementById('modalValorLoteInput');
    const prev = document.getElementById('modalValorLotePreview');
    const pending = state.jugadas.valorLotePending;
    const count = (pending && pending.ids) ? pending.ids.length : 0;
    const val = parseInt((inp && inp.value) || '0', 10) || 0;

    document.querySelectorAll('.jug-lote-val-chip').forEach(btn => {
      const bVal = parseInt(btn.getAttribute('data-lote-val') || '0', 10);
      btn.classList.toggle('primary', bVal === val);
    });

    if (prev) {
      const total = count * val;
      prev.innerHTML = `${count} jugada(s) × <strong>$${val.toLocaleString()}</strong> = Total apuesta: <strong style="color:var(--accent-emerald);">$${total.toLocaleString()}</strong>`;
    }
  }

  function abrirModalCambiarValorLote(jugadasList) {
    const backdrop = document.getElementById('modalCambiarValorLote');
    if (!backdrop) return;

    const editables = (jugadasList || []).filter(esJugadaEditable);
    const omitidas = (jugadasList || []).length - editables.length;

    if (!editables.length) {
      mostrarToast('Solo se puede cambiar el valor a jugadas con fecha actual o posterior.', 'info');
      return;
    }

    state.jugadas.valorLotePending = {
      ids: editables.map(j => j.id),
      omitidas
    };

    const tit = document.getElementById('modalValorLoteTitle');
    const sub = document.getElementById('modalValorLoteSub');
    const aviso = document.getElementById('modalValorLoteAviso');
    const inp = document.getElementById('modalValorLoteInput');

    if (tit) tit.textContent = `💰 Cambiar Valor (${editables.length} Jugada${editables.length === 1 ? '' : 's'})`;
    if (sub) sub.textContent = 'Selecciona un precio sugerido o escribe el valor deseado para aplicar a todo el bloque.';
    if (aviso) {
      if (omitidas > 0) {
        aviso.textContent = `Se omitieron ${omitidas} jugada(s) de fechas anteriores (solo se edita fecha actual o posterior).`;
        aviso.style.display = 'block';
      } else {
        aviso.style.display = 'none';
      }
    }
    if (inp) {
      const valInicial = parseInt(editables[0].valor || 1000, 10) || 1000;
      inp.value = String(valInicial);
    }

    actualizarPreviewValorLote();
    backdrop.style.display = 'flex';
    if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }

  function cerrarModalCambiarValorLote() {
    const backdrop = document.getElementById('modalCambiarValorLote');
    if (backdrop) backdrop.style.display = 'none';
    state.jugadas.valorLotePending = null;
  }

  async function confirmarCambiarValorLote(e) {
    e.preventDefault();
    const pending = state.jugadas.valorLotePending;
    if (!pending || !pending.ids || !pending.ids.length) return;

    const inp = document.getElementById('modalValorLoteInput');
    const btn = document.getElementById('btnConfirmarValorLote');
    const valor = parseInt((inp && inp.value) || '0', 10);
    if (isNaN(valor) || valor < 100 || valor > 10000000) {
      mostrarToast('El valor debe estar entre $100 y $10.000.000.', 'error');
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Aplicando...'; }
    try {
      const res = await apiFetch('/api/jugadas/actualizar_valor_lote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: pending.ids, valor })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.detail || data.error || 'No se pudo actualizar el valor');
      }

      const updMap = new Map();
      (data.jugadas || []).forEach(j => updMap.set(j.id, j));
      state.jugadas.items = (state.jugadas.items || []).map(j => updMap.has(j.id) ? updMap.get(j.id) : j);

      cerrarModalCambiarValorLote();
      actualizarBadgeJugadas();
      if (state.tab === 'jugadas') renderMisJugadas();

      const totalAct = Number(data.total || updMap.size);
      const omit = Number(data.omitidas || 0);
      mostrarToast(
        `Valor actualizado a $${valor.toLocaleString()} en ${totalAct} jugada(s)` +
          (omit > 0 ? ` (${omit} de fecha anterior omitida(s))` : ''),
        'success'
      );
    } catch (err) {
      mostrarToast(`Error cambiando valor: ${err.message}`, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '💰 Aplicar Nuevo Valor'; }
    }
  }

  function actualizarPreviewFechaLote() {
    const inp = document.getElementById('modalFechaLoteInput');
    const prev = document.getElementById('modalFechaLotePreview');
    const pending = state.jugadas.fechaLotePending;
    const count = (pending && pending.ids) ? pending.ids.length : 0;
    const fechaVal = (inp && inp.value) || '';
    const hoy = fechaHoyLocalISO();

    document.querySelectorAll('.jug-lote-fecha-chip').forEach(btn => {
      const off = parseInt(btn.getAttribute('data-lote-fecha-offset') || '0', 10) || 0;
      const chipFecha = sumarDiasISO(hoy, off);
      btn.classList.toggle('primary', chipFecha === fechaVal);
    });

    if (prev) {
      prev.innerHTML = `Se moverán <strong>${count} jugada${count === 1 ? '' : 's'}</strong> a la fecha de sorteo <strong style="color:var(--accent-cyan);">${fechaVal || '—'}</strong>`;
    }
  }

  function abrirModalCambiarFechaLote(jugadasList) {
    const backdrop = document.getElementById('modalCambiarFechaLote');
    if (!backdrop) return;

    const editables = (jugadasList || []).filter(esJugadaEditable);
    const omitidas = (jugadasList || []).length - editables.length;

    if (!editables.length) {
      mostrarToast('Solo se puede cambiar la fecha a jugadas con fecha actual o posterior (para fechas pasadas usa 📋 Copiar).', 'info');
      return;
    }

    state.jugadas.fechaLotePending = {
      ids: editables.map(j => j.id),
      omitidas
    };

    const tit = document.getElementById('modalFechaLoteTitle');
    const sub = document.getElementById('modalFechaLoteSub');
    const aviso = document.getElementById('modalFechaLoteAviso');
    const inp = document.getElementById('modalFechaLoteInput');
    const hoy = fechaHoyLocalISO();
    const manana = sumarDiasISO(hoy, 1);

    if (tit) tit.textContent = `📅 Cambiar Fecha (${editables.length} Jugada${editables.length === 1 ? '' : 's'})`;
    if (sub) sub.textContent = 'Mueve las jugadas seleccionadas a una misma fecha de sorteo (hoy o posterior).';
    if (aviso) {
      if (omitidas > 0) {
        aviso.textContent = `Se omitieron ${omitidas} jugada(s) de fechas anteriores (solo se reprograman jugadas de hoy o posteriores).`;
        aviso.style.display = 'block';
      } else {
        aviso.style.display = 'none';
      }
    }
    if (inp) {
      inp.min = hoy;
      inp.value = manana;
    }

    actualizarPreviewFechaLote();
    backdrop.style.display = 'flex';
    if (inp) setTimeout(() => inp.focus(), 30);
  }

  function cerrarModalCambiarFechaLote() {
    const backdrop = document.getElementById('modalCambiarFechaLote');
    if (backdrop) backdrop.style.display = 'none';
    state.jugadas.fechaLotePending = null;
  }

  async function confirmarCambiarFechaLote(e) {
    e.preventDefault();
    const pending = state.jugadas.fechaLotePending;
    if (!pending || !pending.ids || !pending.ids.length) return;

    const inp = document.getElementById('modalFechaLoteInput');
    const btn = document.getElementById('btnConfirmarFechaLote');
    const fecha_destino = (inp && inp.value) || '';
    const hoy = fechaHoyLocalISO();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha_destino) || fecha_destino < hoy) {
      mostrarToast(`La nueva fecha debe ser hoy (${hoy}) o posterior.`, 'error');
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Moviendo...'; }
    try {
      const res = await apiFetch('/api/jugadas/actualizar_fecha_lote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: pending.ids, fecha_destino })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.detail || data.error || 'No se pudo cambiar la fecha');
      }

      const updMap = new Map();
      (data.jugadas || []).forEach(j => updMap.set(j.id, j));
      state.jugadas.items = (state.jugadas.items || []).map(j => updMap.has(j.id) ? updMap.get(j.id) : j);
      state.jugadas.items.sort((a, b) =>
        (b.fecha_sorteo || '').localeCompare(a.fecha_sorteo || '') ||
        (b.created_at || '').localeCompare(a.created_at || '')
      );
      state.jugadas.selectedIds.clear();

      cerrarModalCambiarFechaLote();
      actualizarBadgeJugadas();
      if (state.tab === 'jugadas') renderMisJugadas();

      const totalAct = Number(data.total || updMap.size);
      const omit = Number(data.omitidas || 0);
      const dup = Number(data.duplicadas || 0);
      const ocultasPorFiltro = (state.jugadas.filtroDesde && fecha_destino < state.jugadas.filtroDesde) ||
        (state.jugadas.filtroHasta && fecha_destino > state.jugadas.filtroHasta);

      if (totalAct === 0 && dup > 0) {
        mostrarToast(
          `No se movieron jugadas: las ${dup} ya existían para el ${fecha_destino}.`,
          'info'
        );
      } else {
        const extras = [];
        if (omit > 0) extras.push(`${omit} de fecha anterior omitida(s)`);
        if (dup > 0) extras.push(`${dup} duplicada(s) omitida(s)`);
        const extraTxt = extras.length ? ` (${extras.join(', ')})` : '';
        mostrarToast(
          `Fecha actualizada a ${fecha_destino} en ${totalAct} jugada(s)${extraTxt}` +
            (ocultasPorFiltro ? ' · usa el filtro "Mañana" o el rango de fechas para verlas' : ''),
          'success'
        );
      }
    } catch (err) {
      mostrarToast(`Error cambiando fecha: ${err.message}`, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '📅 Aplicar Nueva Fecha'; }
    }
  }

  function esDespuesDeLas10PM() {
    return new Date().getHours() >= 22;
  }

  function requiereAvisoPost10PM(fechaISO) {
    if (!esDespuesDeLas10PM()) return false;
    if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return false;
    return fechaISO <= fechaHoyLocalISO();
  }

  function actualizarAviso10PMInline(fechaInputId, avisoId, habilitado = true) {
    const fecEl = document.getElementById(fechaInputId);
    const avisoEl = document.getElementById(avisoId);
    if (!fecEl || !avisoEl) return;

    const fechaSel = fecEl.value || fechaHoyLocalISO();
    if (!habilitado || !requiereAvisoPost10PM(fechaSel)) {
      avisoEl.style.display = 'none';
      avisoEl.innerHTML = '';
      return;
    }

    const manana = sumarDiasISO(fechaHoyLocalISO(), 1);
    avisoEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
        <span>🌙 <strong>Son más de las 10:00 p. m.</strong> La fecha seleccionada (<strong class="col-mono">${fechaSel}</strong>) no es del día siguiente; normalmente a esta hora las jugadas quedan para mañana (<strong class="col-mono">${manana}</strong>).</span>
        <button type="button" class="btn-action" data-post10-set-manana="${fechaInputId}" style="padding:0.2rem 0.55rem;font-size:0.72rem;border-color:rgba(245,158,11,0.55);color:#fbbf24;white-space:nowrap;">
          📅 Cambiar a mañana (${manana})
        </button>
      </div>
    `;
    avisoEl.style.display = 'block';
    const quickBtn = avisoEl.querySelector('[data-post10-set-manana]');
    if (quickBtn) {
      quickBtn.addEventListener('click', () => {
        fecEl.value = manana;
        fecEl.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
  }

  function pedirConfirmacionPost10PM(fechaActual, cantidad = 1) {
    return new Promise((resolve) => {
      const backdrop = document.getElementById('modalAvisoPost10PM');
      const msgEl = document.getElementById('modalPost10Msg');
      const btnCerrar = document.getElementById('btnCerrarModalPost10');
      const btnCancelar = document.getElementById('btnPost10Cancelar');
      const btnMantener = document.getElementById('btnPost10Mantener');
      const btnManana = document.getElementById('btnPost10Manana');

      const hoy = fechaHoyLocalISO();
      const manana = sumarDiasISO(hoy, 1);

      if (!backdrop || !msgEl) {
        const pasar = window.confirm(
          `Son más de las 10:00 p. m. y la fecha seleccionada (${fechaActual}) no es del día siguiente (${manana}). ¿Deseas cambiar la fecha a mañana (${manana}) antes de guardar?`
        );
        resolve(pasar ? 'manana' : 'mantener');
        return;
      }

      const sujeto = cantidad === 1
        ? 'esta jugada tiene'
        : `estas <strong>${cantidad} jugadas</strong> tienen`;
      msgEl.innerHTML = `
        Son más de las <strong>10:00 p. m.</strong> y ${sujeto} fecha de sorteo <strong class="col-mono" style="color:#fbbf24;">${fechaActual}</strong>.<br><br>
        A esta hora los sorteos del día suelen haber cerrado y normalmente las jugadas van a quedar registradas para la fecha posterior (<strong class="col-mono" style="color:var(--accent-cyan);">${manana}</strong>).<br><br>
        ¿Deseas cambiar la fecha a <strong>mañana (${manana})</strong> antes de guardar?
      `;

      if (btnMantener) btnMantener.textContent = `Mantener (${fechaActual})`;
      if (btnManana) btnManana.textContent = `📅 Pasar a mañana (${manana}) y Guardar`;

      let settled = false;
      const cleanupAndResolve = (decision) => {
        if (settled) return;
        settled = true;
        backdrop.style.display = 'none';
        if (btnCerrar) btnCerrar.removeEventListener('click', onCancel);
        if (btnCancelar) btnCancelar.removeEventListener('click', onCancel);
        if (btnMantener) btnMantener.removeEventListener('click', onMantener);
        if (btnManana) btnManana.removeEventListener('click', onManana);
        backdrop.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKeydown, true);
        resolve(decision);
      };

      const onCancel = () => cleanupAndResolve('cancelar');
      const onMantener = () => cleanupAndResolve('mantener');
      const onManana = () => cleanupAndResolve('manana');
      const onBackdrop = (ev) => { if (ev.target === backdrop) onCancel(); };
      const onKeydown = (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          onCancel();
        }
      };

      if (btnCerrar) btnCerrar.addEventListener('click', onCancel);
      if (btnCancelar) btnCancelar.addEventListener('click', onCancel);
      if (btnMantener) btnMantener.addEventListener('click', onMantener);
      if (btnManana) btnManana.addEventListener('click', onManana);
      backdrop.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKeydown, true);

      backdrop.style.display = 'flex';
      if (btnManana) setTimeout(() => btnManana.focus(), 30);
    });
  }

  function cerrarModalCopiarJugadas() {
    const backdrop = document.getElementById('modalCopiarJugadas');
    if (backdrop) backdrop.style.display = 'none';
    state.jugadas.copyPending = null;
  }

  async function confirmarCopiaJugadas(e) {
    e.preventDefault();
    const pending = state.jugadas.copyPending;
    if (!pending || !pending.items || !pending.items.length) {
      mostrarToast('No hay jugadas para copiar.', 'info');
      return;
    }
    const fecEl = document.getElementById('modalCopiarFecha');
    const lotEl = document.getElementById('modalCopiarLoteria');
    const sigEl = document.getElementById('modalCopiarSigno');
    const valEl = document.getElementById('modalCopiarValor');
    const btn = document.getElementById('btnConfirmarCopiarJugadas');

    const fecha_destino = (fecEl && fecEl.value) || '';
    const minFecha = calcularFechaMinimaCopia(pending.items);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha_destino) || fecha_destino < minFecha) {
      mostrarToast(`La fecha destino debe ser ${minFecha} o posterior.`, 'error');
      return;
    }

    const payload = {
      ids: pending.items.map(j => j.id),
      fecha_destino
    };
    if (lotEl && (lotEl.value === 'luna' || lotEl.value === 'sol')) {
      payload.loteria = lotEl.value;
    }
    if (sigEl && sigEl.value) {
      payload.signo = normalizarSignoParaCombo(sigEl.value);
    }
    if (valEl && valEl.value !== '') {
      const v = parseInt(valEl.value, 10);
      if (isNaN(v) || v < 100) {
        mostrarToast('El valor debe ser al menos $100.', 'error');
        return;
      }
      payload.valor = v;
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Copiando...'; }
    try {
      const res = await apiFetch('/api/jugadas/copiar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.detail || data.error || 'No se pudieron copiar las jugadas');
      }
      const nuevas = Array.isArray(data.jugadas) ? data.jugadas : [];
      const omitidas = Number(data.omitidas || 0);
      if (nuevas.length) {
        incorporarJugadasGuardadasEnEstado(nuevas, { ajustarFiltro: false });
      } else {
        actualizarBadgeJugadas();
        renderMisJugadas();
      }
      if (pending.fromBulk) {
        state.jugadas.selectedIds.clear();
        renderMisJugadas();
      }
      cerrarModalCopiarJugadas();

      const ocultasPorFiltro = state.jugadas.filtroHasta && fecha_destino > state.jugadas.filtroHasta;
      if (nuevas.length === 0 && omitidas > 0) {
        mostrarToast(
          `No se duplicaron jugadas: las ${omitidas} ya existían para el ${fecha_destino}.`,
          'info'
        );
      } else {
        const extraDup = omitidas > 0 ? ` (${omitidas} duplicada(s) omitida(s))` : '';
        mostrarToast(
          `${nuevas.length} jugada(s) copiada(s) al ${fecha_destino}${extraDup}` +
            (ocultasPorFiltro ? ' · ajusta el filtro de fechas para verlas' : ''),
          'success'
        );
      }
    } catch (err) {
      mostrarToast(`Error al copiar jugadas: ${err.message}`, 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '📋 Copiar a Fecha Posterior'; }
    }
  }

  function abrirModalGuardarJugada(opts = {}) {
    const backdrop = document.getElementById('modalGuardarJugada');
    if (!backdrop) return;

    const numEl = document.getElementById('modalJugadaNumero');
    const lotEl = document.getElementById('modalJugadaLoteria');
    const fecEl = document.getElementById('modalJugadaFecha');
    const sigEl = document.getElementById('modalJugadaSigno');
    const valEl = document.getElementById('modalJugadaValor');
    const subEl = document.getElementById('modalJugadaOrigenSub');
    const titEl = document.getElementById('modalJugadaTitle');
    const btnGuardar = document.getElementById('btnConfirmarGuardarJugada');

    const num = String(opts.numero || '').replace(/[^0-9]/g, '').slice(0, 4);
    const origen = opts.origen || 'Manual';
    state.jugadas.modalOrigen = origen;
    state.jugadas.editingId = null;
    state.jugadas.modalComodinMotor = opts.comodinMotor || '';

    const btnEnvCom = document.getElementById('btnModalEnviarComodin');
    if (btnEnvCom) {
      const motorSel = state.jugadas.modalComodinMotor;
      const esTodos = motorSel === 'todos';
      // Botones extra (Diamante / Platino) creados dinámicamente junto al de Oro
      [['diamante', 'Diamante'], ['platino', 'Platino']].forEach(([mk, lbl]) => {
        let b = document.getElementById(`btnModalEnviarComodin_${mk}`);
        if (!b) {
          b = btnEnvCom.cloneNode(false);
          b.id = `btnModalEnviarComodin_${mk}`;
          b.style.marginRight = '0';
          b.setAttribute('data-comodin-send', mk);
          btnEnvCom.insertAdjacentElement('afterend', b);
          b.addEventListener('click', () => window.__enviarComodinDesdeModal(mk));
        }
        b.textContent = `🎲 Enviar Comodín (${lbl})`;
        b.style.display = esTodos ? 'inline-flex' : 'none';
      });
      if (motorSel) {
        const lblM = motorSel === 'diamante' ? 'Diamante'
          : (motorSel === 'platino' ? 'Platino' : 'Oro');
        btnEnvCom.style.display = 'inline-flex';
        btnEnvCom.textContent = `🎲 Enviar Comodín (${lblM})`;
        btnEnvCom.style.marginRight = esTodos ? '0' : 'auto';
      } else {
        btnEnvCom.style.display = 'none';
      }
    }

    const lotDef = (opts.loteria === 'luna' || opts.loteria === 'sol')
      ? opts.loteria
      : (state.loteria === 'sol' ? 'sol' : 'luna');

    const fechaDef = (opts.fecha && /^\d{4}-\d{2}-\d{2}$/.test(opts.fecha))
      ? opts.fecha
      : fechaHoyLocalISO();

    const signoDef = opts.signo ? normalizarSignoParaCombo(opts.signo) : 'TODOS';
    const valorDef = parseInt(opts.valor || (valEl && valEl.value) || state.jugadas.modalValorPorDefecto || '1000', 10) || 1000;
    state.jugadas.modalValorPorDefecto = valorDef;
    state.jugadas.modalSignosSeleccionados = [{ signo: signoDef, valor: valorDef }];

    const wrapSigUnico = document.getElementById('wrapModalJugadaSignoUnico');
    const wrapValUnico = document.getElementById('wrapModalJugadaValorUnico');
    const wrapMulti = document.getElementById('wrapModalJugadaMultiSigno');
    if (wrapSigUnico) wrapSigUnico.style.display = 'none';
    if (wrapValUnico) wrapValUnico.style.display = 'none';
    if (wrapMulti) wrapMulti.style.display = 'block';
    if (sigEl) { sigEl.value = signoDef; sigEl.required = false; }
    if (valEl) { valEl.value = String(valorDef); valEl.required = false; }

    if (numEl) numEl.value = num;
    if (lotEl) { lotEl.value = lotDef; lotEl.disabled = false; }
    if (fecEl) { fecEl.value = fechaDef; fecEl.disabled = false; }
    if (titEl) titEl.textContent = num ? `Guardar Número #${num}` : 'Registrar Nueva Jugada';
    if (subEl) subEl.textContent = `Origen: ${origen} · Puedes elegir uno o varios signos con su valor`;
    if (btnGuardar) btnGuardar.textContent = '💾 Guardar Jugada';

    renderMultiSignoModal();
    actualizarAviso10PMInline('modalJugadaFecha', 'modalJugadaAviso10PM', true);
    backdrop.style.display = 'flex';
    if (numEl && !num) {
      setTimeout(() => numEl.focus(), 30);
    } else if (fecEl) {
      setTimeout(() => fecEl.focus(), 30);
    }
  }

  function abrirModalEditarJugada(jugada) {
    if (!jugada || !jugada.id) return;
    if (!esJugadaEditable(jugada)) {
      mostrarToast('Solo se pueden editar jugadas con fecha actual o posterior.', 'info');
      return;
    }

    const backdrop = document.getElementById('modalGuardarJugada');
    if (!backdrop) return;

    const numEl = document.getElementById('modalJugadaNumero');
    const lotEl = document.getElementById('modalJugadaLoteria');
    const fecEl = document.getElementById('modalJugadaFecha');
    const sigEl = document.getElementById('modalJugadaSigno');
    const valEl = document.getElementById('modalJugadaValor');
    const subEl = document.getElementById('modalJugadaOrigenSub');
    const titEl = document.getElementById('modalJugadaTitle');
    const btnGuardar = document.getElementById('btnConfirmarGuardarJugada');

    state.jugadas.editingId = jugada.id;
    state.jugadas.modalOrigen = jugada.origen || 'Manual';
    state.jugadas.modalComodinMotor = '';
    const btnEnvCom = document.getElementById('btnModalEnviarComodin');
    if (btnEnvCom) btnEnvCom.style.display = 'none';
    ['diamante', 'platino'].forEach(mk => {
      const bx = document.getElementById(`btnModalEnviarComodin_${mk}`);
      if (bx) bx.style.display = 'none';
    });

    const lotLabel = jugada.loteria === 'sol' ? '☀️ Astro Sol' : '🌙 Astro Luna';

    const wrapSigUnico = document.getElementById('wrapModalJugadaSignoUnico');
    const wrapValUnico = document.getElementById('wrapModalJugadaValorUnico');
    const wrapMulti = document.getElementById('wrapModalJugadaMultiSigno');
    if (wrapSigUnico) wrapSigUnico.style.display = '';
    if (wrapValUnico) wrapValUnico.style.display = '';
    if (wrapMulti) wrapMulti.style.display = 'none';

    if (numEl) numEl.value = String(jugada.numero || '').padStart(4, '0').slice(0, 4);
    if (lotEl) { lotEl.value = jugada.loteria === 'sol' ? 'sol' : 'luna'; lotEl.disabled = true; }
    if (fecEl) { fecEl.value = jugada.fecha_sorteo || fechaHoyLocalISO(); fecEl.disabled = true; }
    if (sigEl) { sigEl.value = normalizarSignoParaCombo(jugada.signo || 'TODOS'); sigEl.required = true; }
    if (valEl) { valEl.value = String(parseInt(jugada.valor || 1000, 10) || 1000); valEl.required = true; }
    if (titEl) titEl.textContent = `✏️ Editar Jugada #${jugada.numero}`;
    if (subEl) subEl.textContent = `${lotLabel} · ${jugada.fecha_sorteo} · Edita número, valor o signo`;
    if (btnGuardar) btnGuardar.textContent = '💾 Guardar Cambios';

    actualizarPreviewLineaModal();
    actualizarAviso10PMInline('modalJugadaFecha', 'modalJugadaAviso10PM', false);
    backdrop.style.display = 'flex';
    if (numEl) {
      setTimeout(() => { numEl.focus(); numEl.select(); }, 30);
    }
  }

  function cerrarModalGuardarJugada() {
    const backdrop = document.getElementById('modalGuardarJugada');
    if (backdrop) backdrop.style.display = 'none';
    state.jugadas.editingId = null;
    const lotEl = document.getElementById('modalJugadaLoteria');
    const fecEl = document.getElementById('modalJugadaFecha');
    const btnGuardar = document.getElementById('btnConfirmarGuardarJugada');
    if (lotEl) lotEl.disabled = false;
    if (fecEl) fecEl.disabled = false;
    if (btnGuardar) btnGuardar.textContent = '💾 Guardar Jugada';
  }

  async function guardarJugadaDesdeModal(e) {
    e.preventDefault();
    const numEl = document.getElementById('modalJugadaNumero');
    const lotEl = document.getElementById('modalJugadaLoteria');
    const fecEl = document.getElementById('modalJugadaFecha');
    const sigEl = document.getElementById('modalJugadaSigno');
    const valEl = document.getElementById('modalJugadaValor');
    const btn = document.getElementById('btnConfirmarGuardarJugada');
    const editingId = state.jugadas.editingId;

    const numero = ((numEl && numEl.value) || '').replace(/[^0-9]/g, '');
    if (numero.length !== 4) {
      mostrarToast('El número debe tener exactamente 4 dígitos.', 'error');
      return;
    }
    const loteria = (lotEl && lotEl.value === 'sol') ? 'sol' : 'luna';
    let fecha_sorteo = (fecEl && fecEl.value) || fechaHoyLocalISO();

    if (editingId) {
      const signo = normalizarSignoParaCombo(sigEl ? sigEl.value : 'TODOS');
      const valor = parseInt((valEl && valEl.value) || '1000', 10);
      if (isNaN(valor) || valor < 100) {
        mostrarToast('El valor debe ser al menos $100.', 'error');
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
      try {
        const res = await apiFetch(`/api/jugadas/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ numero, signo, valor })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.detail || data.error || 'No se pudo actualizar la jugada');
        }
        if (data.jugada) {
          const idx = (state.jugadas.items || []).findIndex(j => j.id === editingId);
          if (idx >= 0) state.jugadas.items[idx] = data.jugada;
          actualizarBadgeJugadas();
          if (state.tab === 'jugadas') renderMisJugadas();
        }
        cerrarModalGuardarJugada();
        mostrarToast(`Jugada actualizada: #${numero} · ${signo} · $${valor.toLocaleString()}`, 'success');
      } catch (err) {
        mostrarToast(`Error al actualizar jugada: ${err.message}`, 'error');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = state.jugadas.editingId ? '💾 Guardar Cambios' : '💾 Guardar Jugada';
        }
      }
      return;
    }

    // Modo creación: uno o varios signos, cada uno con su valor correspondiente
    const seleccion = Array.isArray(state.jugadas.modalSignosSeleccionados) && state.jugadas.modalSignosSeleccionados.length
      ? state.jugadas.modalSignosSeleccionados
      : [{ signo: normalizarSignoParaCombo(sigEl ? sigEl.value : 'TODOS'), valor: parseInt((valEl && valEl.value) || '1000', 10) || 1000 }];

    for (let i = 0; i < seleccion.length; i++) {
      const v = parseInt(seleccion[i].valor, 10);
      if (isNaN(v) || v < 100) {
        mostrarToast(`El valor para ${seleccion[i].signo} debe ser al menos $100.`, 'error');
        return;
      }
    }

    if (requiereAvisoPost10PM(fecha_sorteo)) {
      const decision = await pedirConfirmacionPost10PM(fecha_sorteo, seleccion.length);
      if (decision === 'cancelar') return;
      if (decision === 'manana') {
        fecha_sorteo = sumarDiasISO(fechaHoyLocalISO(), 1);
        if (fecEl) fecEl.value = fecha_sorteo;
        actualizarAviso10PMInline('modalJugadaFecha', 'modalJugadaAviso10PM', true);
      }
    }

    if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
    try {
      if (seleccion.length === 1) {
        const signo = normalizarSignoParaCombo(seleccion[0].signo);
        const valor = parseInt(seleccion[0].valor, 10);
        const res = await apiFetch('/api/jugadas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            loteria,
            fecha_sorteo,
            numero,
            signo,
            valor,
            origen: state.jugadas.modalOrigen || 'Manual'
          })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error(data.detail || data.error || 'No se pudo guardar la jugada');
        }

        let infoVis = null;
        if (data.jugada && !data.duplicada) {
          infoVis = incorporarJugadasGuardadasEnEstado([data.jugada], { ajustarFiltro: true });
        }
        cerrarModalGuardarJugada();
        if (data.duplicada) {
          mostrarToast(
            `La jugada #${numero} (${signo}, ${loteria === 'luna' ? 'Luna' : 'Sol'} · ${fecha_sorteo}) ya existe en Mis Jugadas (no se duplicó).`,
            'info'
          );
        } else {
          const extraFiltro = infoVis && infoVis.ocultasPorOtrosFiltros > 0
            ? ' · (oculta por otro filtro activo en Mis Jugadas)'
            : '';
          mostrarToast(`Jugada #${numero} (${signo}, ${loteria === 'luna' ? 'Luna' : 'Sol'} · ${fecha_sorteo}) guardada${extraFiltro}`, 'success');
        }
      } else {
        const payload = seleccion.map(it => ({
          loteria,
          fecha_sorteo,
          numero,
          signo: normalizarSignoParaCombo(it.signo),
          valor: parseInt(it.valor, 10),
          origen: state.jugadas.modalOrigen || 'Manual'
        }));
        const resLote = await guardarLoteJugadasAPI(payload);
        cerrarModalGuardarJugada();
        const notaFiltro = resLote.ocultasPorOtrosFiltros > 0
          ? ' · (algunas ocultas por otro filtro activo en Mis Jugadas)'
          : '';
        if (resLote.jugadas.length === 0 && resLote.omitidas > 0) {
          mostrarToast(`Todas las combinaciones de #${numero} (${resLote.omitidas}) ya existían para el ${fecha_sorteo} (no se duplicaron).`, 'info');
        } else if (resLote.omitidas > 0) {
          mostrarToast(`#${numero}: ${resLote.jugadas.length} jugada(s) guardada(s) (${resLote.omitidas} duplicada(s) omitida(s))${notaFiltro}.`, 'success');
        } else {
          const totalGuardado = payload.reduce((acc, p) => acc + p.valor, 0);
          mostrarToast(`#${numero}: ${resLote.jugadas.length} signos guardados ($${totalGuardado.toLocaleString('es-CO')})${notaFiltro}`, 'success');
        }
      }
    } catch (err) {
      mostrarToast(`Error al guardar jugada: ${err.message}`, 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        actualizarPreviewLineaModal();
      }
    }
  }

  function sincronizarBotonesRangoRapidoJugadas() {
    const fDesde = document.getElementById('jugFiltroDesde');
    const fHasta = document.getElementById('jugFiltroHasta');
    if (fDesde) fDesde.value = state.jugadas.filtroDesde || '';
    if (fHasta) fHasta.value = state.jugadas.filtroHasta || '';

    const hoy = fechaHoyLocalISO();
    const manana = sumarDiasISO(hoy, 1);
    const ayer = sumarDiasISO(hoy, -1);
    const antier = sumarDiasISO(hoy, -2);
    const d = state.jugadas.filtroDesde || '';
    const h = state.jugadas.filtroHasta || '';

    let rangoDetectado = '';
    if (!d && !h) rangoDetectado = 'todas';
    else if (d === hoy && h === hoy) rangoDetectado = 'hoy';
    else if (d === manana && h === manana) rangoDetectado = 'manana';
    else if (d === ayer && h === ayer) rangoDetectado = 'ayer';
    else if (d === antier && h === antier) rangoDetectado = 'antier';
    else if (d === sumarDiasISO(hoy, -6) && !h) rangoDetectado = '7d';
    else if (d === (hoy.slice(0, 8) + '01') && !h) rangoDetectado = 'mes';

    state.jugadas.rangoRapido = rangoDetectado;
    document.querySelectorAll('[data-jug-rango]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-jug-rango') === rangoDetectado);
    });
  }

  function sincronizarCambioDeDiaEnFiltroJugadas() {
    if (state.jugadas.rangoRapido === 'hoy') {
      const hoyActual = fechaHoyLocalISO();
      if (state.jugadas.filtroDesde !== hoyActual || state.jugadas.filtroHasta !== hoyActual) {
        state.jugadas.filtroDesde = hoyActual;
        state.jugadas.filtroHasta = hoyActual;
        sincronizarBotonesRangoRapidoJugadas();
      }
    }
  }

  function asegurarFechaVisibleEnFiltroJugadas(nuevas) {
    sincronizarCambioDeDiaEnFiltroJugadas();
    const fechas = Array.from(new Set(
      (nuevas || []).map(j => String(j && j.fecha_sorteo || '').trim()).filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f))
    )).sort();
    if (!fechas.length) return false;

    const minF = fechas[0];
    const maxF = fechas[fechas.length - 1];
    const curDesde = state.jugadas.filtroDesde || '';
    const curHasta = state.jugadas.filtroHasta || '';

    const fueraPorDesde = Boolean(curDesde && minF < curDesde);
    const fueraPorHasta = Boolean(curHasta && maxF > curHasta);
    if (!fueraPorDesde && !fueraPorHasta) return false;

    if (fechas.length === 1 && curDesde && curDesde === curHasta) {
      // Filtro de un solo día (ej. Hoy o Mañana): cambiamos directamente a la fecha recién guardada
      state.jugadas.filtroDesde = minF;
      state.jugadas.filtroHasta = minF;
    } else {
      if (fueraPorDesde) state.jugadas.filtroDesde = minF;
      if (fueraPorHasta) state.jugadas.filtroHasta = maxF;
    }
    sincronizarBotonesRangoRapidoJugadas();
    return true;
  }

  function incorporarJugadasGuardadasEnEstado(nuevas, opts = {}) {
    const lista = Array.isArray(nuevas) ? nuevas.filter(Boolean) : [];
    state.jugadas.mutationSeq = (state.jugadas.mutationSeq || 0) + 1;

    if (lista.length) {
      const existingIds = new Set((state.jugadas.items || []).map(j => j.id));
      const sinDup = lista.filter(j => !existingIds.has(j.id));
      if (sinDup.length) {
        state.jugadas.items = sinDup.concat(state.jugadas.items || []);
        state.jugadas.items.sort((a, b) =>
          (b.fecha_sorteo || '').localeCompare(a.fecha_sorteo || '') ||
          (b.created_at || '').localeCompare(a.created_at || '')
        );
      }
    }

    const filtroFechaAjustado = (opts.ajustarFiltro !== false && lista.length)
      ? asegurarFechaVisibleEnFiltroJugadas(lista)
      : false;

    renderMisJugadas();

    const idsNuevas = new Set(lista.map(j => j.id));
    const visiblesActuales = obtenerJugadasFiltradasConEval();
    let visiblesNuevas = 0;
    visiblesActuales.forEach(x => {
      if (idsNuevas.has(x.jugada.id)) visiblesNuevas++;
    });
    const ocultasPorOtrosFiltros = Math.max(0, lista.length - visiblesNuevas);

    return {
      filtroFechaAjustado,
      visiblesNuevas,
      ocultasPorOtrosFiltros,
      fechaFiltroActual: state.jugadas.filtroDesde || ''
    };
  }

  function actualizarBadgeJugadas(cantidadFiltrada) {
    const b = document.getElementById('navBadgeJugadas');
    if (!b) return;
    const total = (state.jugadas.items || []).length;
    const cant = (typeof cantidadFiltrada === 'number')
      ? cantidadFiltrada
      : obtenerJugadasFiltradasConEval().length;
    b.textContent = String(cant);
    b.setAttribute('title', `${cant} jugadas en el filtro actual (de ${total} totales)`);
  }

  async function cargarJugadasUsuario(silencioso = false) {
    if (state.jugadas.loading) return;
    state.jugadas.loading = true;
    const seqInicio = state.jugadas.mutationSeq || 0;
    try {
      const res = await apiFetch(`/api/jugadas?t=${Date.now()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.detail || data.error || 'Error cargando jugadas');
      }
      const remotas = Array.isArray(data.jugadas) ? data.jugadas : [];
      if ((state.jugadas.mutationSeq || 0) !== seqInicio) {
        // Si hubo un guardado mientras llegaba la consulta, combinamos sin perder las nuevas jugadas
        const remIds = new Set(remotas.map(j => j.id));
        const localesNuevas = (state.jugadas.items || []).filter(j => !remIds.has(j.id));
        state.jugadas.items = localesNuevas.concat(remotas);
        state.jugadas.items.sort((a, b) =>
          (b.fecha_sorteo || '').localeCompare(a.fecha_sorteo || '') ||
          (b.created_at || '').localeCompare(a.created_at || '')
        );
      } else {
        state.jugadas.items = remotas;
      }
      state.jugadas.loaded = true;
      sincronizarCambioDeDiaEnFiltroJugadas();
      // Limpiar IDs seleccionados que ya no existen
      const validIds = new Set(state.jugadas.items.map(j => j.id));
      state.jugadas.selectedIds.forEach(id => {
        if (!validIds.has(id)) state.jugadas.selectedIds.delete(id);
      });
      renderMisJugadas();
    } catch (err) {
      if (!silencioso) {
        mostrarToast(`No se pudieron cargar tus jugadas: ${err.message}`, 'error');
      }
    } finally {
      state.jugadas.loading = false;
    }
  }

  async function cargarYRenderizarJugadas() {
    sincronizarCambioDeDiaEnFiltroJugadas();
    renderPanelHistoricoResultadosActuales();
    if (!state.jugadas.loaded) {
      await cargarJugadasUsuario(false);
    } else {
      renderMisJugadas();
      cargarJugadasUsuario(true);
    }
  }

  function obtenerMapaSorteosPorFecha(loteria) {
    const map = new Map();
    if (!state.data || !Array.isArray(state.data[loteria])) return map;
    state.data[loteria].forEach(s => {
      if (s && s.f) map.set(s.f, s);
    });
    return map;
  }

  function evaluarAciertoJugada(jugada, mapasSorteos) {
    const mapa = mapasSorteos[jugada.loteria];
    const real = mapa ? mapa.get(jugada.fecha_sorteo) : null;
    if (!real) {
      return {
        estado: 'pendiente',
        nivel: 'pendiente',
        etiqueta: '⏳ Pendiente',
        badgeClass: 'badge-info',
        sorteoReal: null,
        digitosMatch: [false, false, false, false],
        acierto4C: false,
        acierto3C: false,
        acierto2C: false,
        aciertoSigno: false
      };
    }

    const numJ = String(jugada.numero || '').padStart(4, '0');
    const numR = String(real.n || '').padStart(4, '0');
    const digitosMatch = [0, 1, 2, 3].map(k => numJ[k] === numR[k]);

    const acierto4C = numJ === numR;
    const acierto3C = numJ.slice(1, 4) === numR.slice(1, 4);
    const acierto2C = numJ.slice(2, 4) === numR.slice(2, 4);

    const sigJ = normalizarSignoParaCombo(jugada.signo);
    const sigR = normalizarSignoParaCombo(real.s);
    const aciertoSigno = (sigJ === 'TODOS') || (sigJ === sigR);

    if (acierto4C && aciertoSigno) {
      return { estado: 'acierto', nivel: 'pleno_4c', etiqueta: '🏆 PLENO 4C + Signo', badgeClass: 'badge-success', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
    }
    if (acierto4C) {
      return { estado: 'acierto', nivel: '4c', etiqueta: '🎯 4 Cifras', badgeClass: 'badge-success', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
    }
    if (acierto3C && aciertoSigno) {
      return { estado: 'acierto', nivel: '3c_signo', etiqueta: '⭐ 3C Fin + Signo', badgeClass: 'badge-success', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
    }
    if (acierto3C) {
      return { estado: 'acierto', nivel: '3c', etiqueta: '⭐ 3C Fin', badgeClass: 'badge-warning', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
    }
    if (acierto2C && aciertoSigno) {
      return { estado: 'acierto', nivel: '2c_signo', etiqueta: '✨ 2C Fin + Signo', badgeClass: 'badge-success', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
    }
    if (acierto2C) {
      return { estado: 'acierto', nivel: '2c', etiqueta: '✨ 2C Fin', badgeClass: 'badge-warning', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
    }
    if (sigJ !== 'TODOS' && aciertoSigno) {
      return { estado: 'sin_acierto', nivel: 'signo', etiqueta: '♈ Solo Signo', badgeClass: 'badge-primary', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
    }
    return { estado: 'sin_acierto', nivel: 'ninguno', etiqueta: '— Sin acierto', badgeClass: '', sorteoReal: real, digitosMatch, acierto4C, acierto3C, acierto2C, aciertoSigno };
  }

  function coincidePatronNumero(numeroStr, rawPatron) {
    const clean = String(rawPatron || '').trim();
    if (!clean) return true;
    const num = String(numeroStr || '').padStart(4, '0');
    const tokens = clean.split(/[\s,;]+/).map(t => t.replace(/[^0-9*?_]/g, '')).filter(Boolean);
    if (!tokens.length) return true;

    return tokens.some(tok => {
      if (/[*?_]/.test(tok)) {
        const rxStr = '^' + tok
          .replace(/\*/g, '\\d*')
          .replace(/[?_]/g, '\\d') + '$';
        try {
          return new RegExp(rxStr).test(num);
        } catch (e) {
          return false;
        }
      }
      return num.includes(tok);
    });
  }

  function puntajeAciertoParaOrden(evalRes) {
    if (!evalRes) return 0;
    if (evalRes.acierto4C) return 6;
    if (evalRes.acierto3C) return 5;
    if (evalRes.acierto2C) return 4;
    if (evalRes.estado === 'acierto') return 3;
    if (evalRes.estado === 'pendiente') return 2;
    return 1;
  }

  function poblarFiltroOrigenJugadas() {
    const sel = document.getElementById('jugFiltroOrigen');
    if (!sel) return;
    const origenes = Array.from(new Set(
      (state.jugadas.items || []).map(j => String(j.origen || 'Manual').trim() || 'Manual')
    )).sort((a, b) => a.localeCompare(b));
    const current = state.jugadas.filtroOrigen || 'todos';
    const key = origenes.join('|');
    if (sel.dataset.cacheKey !== key) {
      sel.innerHTML = '<option value="todos">Origen: Todos</option>' +
        origenes.map(o => `<option value="${o.replace(/"/g, '&quot;')}">${o}</option>`).join('');
      sel.dataset.cacheKey = key;
    }
    if (current !== 'todos' && !origenes.includes(current)) {
      state.jugadas.filtroOrigen = 'todos';
    }
    sel.value = state.jugadas.filtroOrigen || 'todos';
  }

  function actualizarIconosOrdenJugadas() {
    const col = state.jugadas.sortCol || 'fecha_sorteo';
    const dir = state.jugadas.sortDir || 'desc';
    document.querySelectorAll('#tableMisJugadas thead th[data-jug-sort]').forEach(th => {
      const k = th.getAttribute('data-jug-sort');
      const icon = th.querySelector('.sort-icon');
      const activo = k === col;
      th.classList.toggle('active-sort', activo);
      if (icon) icon.textContent = activo ? (dir === 'asc' ? '↑' : '↓') : '↕';
    });
  }

  function obtenerJugadasFiltradasConEval() {
    const cfg = state.jugadas;
    const mapas = {
      luna: obtenerMapaSorteosPorFecha('luna'),
      sol: obtenerMapaSorteosPorFecha('sol')
    };
    const q = (cfg.filtroSearch || '').toLowerCase();
    const patron = (cfg.filtroPatron || '').trim();
    const fSigno = cfg.filtroSigno || 'todos';
    const fValor = cfg.filtroValor || 'todos';
    const fOrigen = cfg.filtroOrigen || 'todos';

    const filtradas = (cfg.items || []).map(j => ({
      jugada: j,
      evalRes: evaluarAciertoJugada(j, mapas)
    })).filter(({ jugada, evalRes }) => {
      if (cfg.filtroDesde && jugada.fecha_sorteo < cfg.filtroDesde) return false;
      if (cfg.filtroHasta && jugada.fecha_sorteo > cfg.filtroHasta) return false;
      if (cfg.filtroLoteria !== 'todas' && jugada.loteria !== cfg.filtroLoteria) return false;
      if (fSigno === '__directo__') {
        if (String(jugada.signo || 'TODOS').toUpperCase() === 'TODOS') return false;
      } else if (fSigno !== 'todos') {
        if (normalizarSignoParaCombo(jugada.signo) !== normalizarSignoParaCombo(fSigno)) return false;
      }
      if (fValor !== 'todos') {
        const val = parseInt(jugada.valor || 0, 10) || 0;
        if (fValor === 'gt2000') {
          if (val <= 2000) return false;
        } else if (val !== parseInt(fValor, 10)) {
          return false;
        }
      }
      if (fOrigen !== 'todos' && String(jugada.origen || 'Manual') !== fOrigen) return false;
      if (patron && !coincidePatronNumero(jugada.numero, patron)) return false;
      if (cfg.filtroEstado !== 'todos' && evalRes.estado !== cfg.filtroEstado) return false;
      if (q) {
        const hay = `${jugada.numero} ${jugada.signo} ${jugada.fecha_sorteo} ${jugada.origen} ${jugada.loteria} ${jugada.valor}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const col = cfg.sortCol || 'fecha_sorteo';
    const mul = cfg.sortDir === 'asc' ? 1 : -1;
    filtradas.sort((a, b) => {
      const ja = a.jugada, jb = b.jugada;
      let cmp = 0;
      if (col === 'fecha_sorteo') {
        cmp = (ja.fecha_sorteo || '').localeCompare(jb.fecha_sorteo || '');
      } else if (col === 'loteria') {
        cmp = (ja.loteria || '').localeCompare(jb.loteria || '');
      } else if (col === 'numero') {
        cmp = String(ja.numero || '').padStart(4, '0').localeCompare(String(jb.numero || '').padStart(4, '0'));
      } else if (col === 'signo') {
        cmp = String(ja.signo || '').localeCompare(String(jb.signo || ''));
      } else if (col === 'valor') {
        cmp = (parseInt(ja.valor || 0, 10) || 0) - (parseInt(jb.valor || 0, 10) || 0);
      } else if (col === 'origen') {
        cmp = String(ja.origen || '').localeCompare(String(jb.origen || ''));
      } else if (col === 'real') {
        const ra = a.evalRes.sorteoReal ? a.evalRes.sorteoReal.n : '';
        const rb = b.evalRes.sorteoReal ? b.evalRes.sorteoReal.n : '';
        cmp = ra.localeCompare(rb);
      } else if (col === 'acierto') {
        cmp = puntajeAciertoParaOrden(a.evalRes) - puntajeAciertoParaOrden(b.evalRes);
      } else if (col === 'created_at') {
        cmp = (ja.created_at || '').localeCompare(jb.created_at || '');
      }
      if (cmp !== 0) return cmp * mul;
      return (jb.fecha_sorteo || '').localeCompare(ja.fecha_sorteo || '') ||
        (jb.created_at || '').localeCompare(ja.created_at || '');
    });

    return filtradas;
  }

  /**
   * Divide las jugadas seleccionadas separando primero por lotería (Astro Luna / Astro Sol)
   * y luego en bloques de 4 registros y máximo 5 bloques (= 20 registros) por archivo TXT.
   * Formato de línea: NUMERO VALOR SIGNO.
   * Nombre sugerido: luna_MM_DD.txt / luna_MM_DD_parte1_de_2.txt (y sol_MM_DD...txt).
   */
  function construirArchivosTxtJugadas(jugadasSeleccionadas) {
    const BLOCK_SIZE = 4;
    const MAX_BLOCKS_PER_FILE = 5;

    if (!jugadasSeleccionadas || !jugadasSeleccionadas.length) return [];

    const gruposPorLoteria = { luna: [], sol: [] };
    jugadasSeleccionadas.forEach(j => {
      const lot = String(j.loteria || 'luna').toLowerCase() === 'sol' ? 'sol' : 'luna';
      gruposPorLoteria[lot].push(j);
    });

    const extraerFechaMMDD = (lista) => {
      const conteo = {};
      lista.forEach(j => {
        const f = String(j.fecha_sorteo || '').trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
          conteo[f] = (conteo[f] || 0) + 1;
        }
      });
      let fechaElegida = fechaHoyLocalISO();
      let maxC = 0;
      Object.entries(conteo).forEach(([f, c]) => {
        if (c > maxC || (c === maxC && f > fechaElegida)) {
          maxC = c;
          fechaElegida = f;
        }
      });
      const partes = fechaElegida.split('-');
      return partes.length === 3 ? `${partes[1]}_${partes[2]}` : fechaElegida.replace(/-/g, '_');
    };

    const archivos = [];
    const ordenLoterias = [
      { key: 'luna', label: '🌙 Astro Luna', shortLabel: '🌙 Luna' },
      { key: 'sol', label: '☀️ Astro Sol', shortLabel: '☀️ Sol' }
    ];

    ordenLoterias.forEach(({ key, label, shortLabel }) => {
      const listaLot = gruposPorLoteria[key];
      if (!listaLot.length) return;

      const mmdd = extraerFechaMMDD(listaLot);
      const lineas = listaLot.map(j => ({
        linea: `${String(j.numero).padStart(4, '0')} ${parseInt(j.valor || 1000, 10) || 1000} ${signoParaTxt(j.signo)}`,
        valor: parseInt(j.valor || 1000, 10) || 1000
      }));

      const bloques = [];
      for (let i = 0; i < lineas.length; i += BLOCK_SIZE) {
        bloques.push(lineas.slice(i, i + BLOCK_SIZE));
      }

      const totalArchivosLot = Math.ceil(bloques.length / MAX_BLOCKS_PER_FILE);

      for (let fIdx = 0; fIdx < totalArchivosLot; fIdx++) {
        const subBloques = bloques.slice(
          fIdx * MAX_BLOCKS_PER_FILE,
          (fIdx + 1) * MAX_BLOCKS_PER_FILE
        );
        const registrosEnArchivo = subBloques.reduce((acc, b) => acc + b.length, 0);
        const valorEnArchivo = subBloques.reduce((acc, b) => acc + b.reduce((s, it) => s + it.valor, 0), 0);
        const contenido = subBloques.map(b => b.map(it => it.linea).join('\n')).join('\n\n') + '\n';
        const nombre = totalArchivosLot === 1
          ? `${key}_${mmdd}.txt`
          : `${key}_${mmdd}_parte${fIdx + 1}_de_${totalArchivosLot}.txt`;

        archivos.push({
          loteria: key,
          loteriaLabel: label,
          loteriaShort: shortLabel,
          parte: fIdx + 1,
          totalPartes: totalArchivosLot,
          bloques: subBloques.length,
          registros: registrosEnArchivo,
          valorTotal: valorEnArchivo,
          nombre,
          contenido
        });
      }
    });

    return archivos;
  }

  function applyExportPanelCollapsed(collapsed, save = true) {
    state.jugadas.exportCollapsed = !!collapsed;
    const body = document.getElementById('jugExportBody');
    const btn = document.getElementById('btnToggleExportPanel');
    if (body) body.style.display = collapsed ? 'none' : 'block';
    if (btn) {
      btn.textContent = collapsed ? '▼ Expandir' : '▲ Contraer';
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    }
    if (save) {
      try {
        localStorage.setItem('astro_jug_export_collapsed', collapsed ? '1' : '0');
      } catch (e) {}
    }
  }

  function renderPanelExportacionJugadas(filtradasOpc = null) {
    const resumenEl = document.getElementById('jugExportResumen');
    const avisoEl = document.getElementById('jugExportAviso');
    const actionsEl = document.getElementById('jugExportActions');
    const prevWrap = document.getElementById('jugExportPreviewWrap');
    const prevGrid = document.getElementById('jugExportPreviewGrid');
    if (!resumenEl || !actionsEl) return;

    const filtradas = Array.isArray(filtradasOpc) ? filtradasOpc : obtenerJugadasFiltradasConEval();
    const seleccionadas = filtradas
      .map(x => x.jugada)
      .filter(j => state.jugadas.selectedIds.has(j.id));
    const n = seleccionadas.length;

    if (n === 0) {
      resumenEl.textContent = 'Selecciona una o más jugadas en la tabla inferior para generar tus archivos TXT separados por lotería (bloques de 4, máx. 5 bloques = 20 jugadas por TXT).';
      if (avisoEl) {
        avisoEl.style.display = 'none';
        avisoEl.innerHTML = '';
      }
      actionsEl.innerHTML = '<span style="font-size:0.78rem;color:var(--text-muted);">Sin jugadas seleccionadas.</span>';
      if (prevWrap) prevWrap.style.display = 'none';
      if (prevGrid) prevGrid.innerHTML = '';
      return;
    }

    const archivos = construirArchivosTxtJugadas(seleccionadas);
    const archivosLuna = archivos.map((a, idx) => ({ ...a, _idx: idx })).filter(a => a.loteria === 'luna');
    const archivosSol = archivos.map((a, idx) => ({ ...a, _idx: idx })).filter(a => a.loteria === 'sol');
    const jugLunaCount = archivosLuna.reduce((s, a) => s + a.registros, 0);
    const jugSolCount = archivosSol.reduce((s, a) => s + a.registros, 0);

    const partesResumen = [];
    if (archivosLuna.length) partesResumen.push(`🌙 Luna: <strong>${jugLunaCount}</strong> jug. (${archivosLuna.length} TXT)`);
    if (archivosSol.length) partesResumen.push(`☀️ Sol: <strong>${jugSolCount}</strong> jug. (${archivosSol.length} TXT)`);
    resumenEl.innerHTML = `Seleccionadas: <strong>${n} jugadas</strong> &bull; ${partesResumen.join(' &bull; ')} &bull; Total: <strong>${archivos.length} archivo(s) TXT</strong>.`;

    const algunaDividida = archivosLuna.length > 1 || archivosSol.length > 1;
    if (avisoEl) {
      if (algunaDividida) {
        avisoEl.style.display = 'block';
        avisoEl.innerHTML = `⚠️ <strong>Alguna lotería supera el límite de 5 bloques (20 jugadas) por archivo TXT.</strong> Se generaron archivos separados por lotería respetando máximo 4 registros por bloque y 5 bloques por archivo.`;
      } else {
        avisoEl.style.display = 'none';
        avisoEl.innerHTML = '';
      }
    }

    const renderGrupoLoteriaHtml = (lotKey, titulo, badgeClass, borderColor, bgColor, lista) => {
      if (!lista.length) return '';
      const totalJug = lista.reduce((s, a) => s + a.registros, 0);
      const totalBlq = lista.reduce((s, a) => s + a.bloques, 0);
      const totalVal = lista.reduce((s, a) => s + (a.valorTotal || 0), 0);
      const dlLotBtn = lista.length > 1
        ? `<button type="button" class="btn-action primary" data-jug-dl-lot="${lotKey}" style="font-size:0.76rem;">⬇ Todos ${lotKey === 'luna' ? 'Luna' : 'Sol'} (${lista.length})</button>`
        : '';
      const fileBtns = lista.map(a => `
        <div style="display:inline-flex;align-items:center;gap:0.25rem;">
          <button type="button" class="btn-action ${lista.length === 1 ? 'primary' : ''}" data-jug-dl="${a._idx}" style="font-size:0.76rem;" title="Descargar ${a.nombre}">
            ⬇ <span class="col-mono">${a.nombre}</span> (${a.registros} jug. · ${a.bloques} blq.)
          </button>
          <button type="button" class="btn-action" data-jug-copy="${a._idx}" style="font-size:0.74rem;padding:0.35rem 0.5rem;" title="Copiar contenido de ${a.nombre}">📋</button>
        </div>
      `).join('');

      return `
        <div data-jug-export-group="${lotKey}" style="width:100%;padding:0.6rem 0.75rem;border-radius:var(--radius-sm);border:1px solid ${borderColor};background:${bgColor};display:flex;flex-direction:column;gap:0.45rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
            <span class="badge ${badgeClass}" style="font-size:0.74rem;font-weight:800;">${titulo}</span>
            <span style="font-size:0.74rem;color:var(--text-muted);" class="col-mono">${totalJug} jug. · ${totalBlq} blq. · ${lista.length} TXT · $${totalVal.toLocaleString('es-CO')}</span>
          </div>
          <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
            ${dlLotBtn}
            ${fileBtns}
          </div>
        </div>
      `;
    };

    const topBarBtns = `
      <div style="width:100%;display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
        ${archivos.length > 1 ? `<button type="button" class="btn-action primary" data-jug-dl-all="1">⬇ Descargar Todos los TXT (${archivos.length} archivos)</button>` : ''}
        <button type="button" class="btn-action" data-jug-dl-unif="1" style="border-color:rgba(16,185,129,0.5);color:#34d399;" title="Un solo listado continuo (LOTERIA NUMERO VALOR SIGNO) con Luna y Sol">📄 Lista unificada (${n}) · lista_numeros.txt</button>
        <button type="button" class="btn-action" data-jug-copy-unif="1" title="Copiar la lista unificada">📋 Copiar lista</button>
        <button type="button" class="btn-action" id="btnToggleJugPreview">${state.jugadas.showPreview ? '▲ Ocultar Vista Previa' : '👁️ Vista Previa TXT'}</button>
      </div>
    `;

    actionsEl.innerHTML =
      topBarBtns +
      renderGrupoLoteriaHtml('luna', '🌙 Astro Luna', 'badge-info', 'rgba(99, 102, 241, 0.35)', 'rgba(99, 102, 241, 0.08)', archivosLuna) +
      renderGrupoLoteriaHtml('sol', '☀️ Astro Sol', 'badge-warning', 'rgba(245, 158, 11, 0.38)', 'rgba(245, 158, 11, 0.08)', archivosSol);

    // Bind botones de descarga / copia / preview
    actionsEl.querySelectorAll('[data-jug-dl]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-jug-dl'), 10);
        const a = archivos[idx];
        if (a) {
          descargarArchivoTexto(a.nombre, a.contenido);
          mostrarToast(`Descargado ${a.nombre} (${a.registros} jugadas en ${a.bloques} bloque(s))`, 'success');
        }
      });
    });

    const contenidoUnificado = seleccionadas.map(j =>
      `${String(j.loteria).toLowerCase() === 'sol' ? 'SOL' : 'LUNA'} ${String(j.numero).padStart(4, '0')} ${parseInt(j.valor || 1000, 10) || 1000} ${signoParaTxt(j.signo)}`
    ).join('\n') + '\n';
    const btnUnif = actionsEl.querySelector('[data-jug-dl-unif]');
    if (btnUnif) {
      btnUnif.addEventListener('click', () => {
        descargarArchivoTexto('lista_numeros.txt', contenidoUnificado);
        mostrarToast(`Descargado lista_numeros.txt (${n} jugadas, Luna + Sol)`, 'success');
      });
    }
    const btnUnifCopy = actionsEl.querySelector('[data-jug-copy-unif]');
    if (btnUnifCopy) {
      btnUnifCopy.addEventListener('click', () => {
        if (navigator.clipboard) {
          navigator.clipboard.writeText(contenidoUnificado).then(() => {
            mostrarToast('Lista unificada copiada al portapapeles', 'success');
          }).catch(() => {});
        }
      });
    }

    actionsEl.querySelectorAll('[data-jug-dl-lot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const lotKey = btn.getAttribute('data-jug-dl-lot');
        const lista = archivos.filter(a => a.loteria === lotKey);
        lista.forEach((a, idx) => {
          setTimeout(() => descargarArchivoTexto(a.nombre, a.contenido), idx * 280);
        });
        const lotNom = lotKey === 'sol' ? 'Astro Sol' : 'Astro Luna';
        mostrarToast(`Descargando ${lista.length} archivos TXT de ${lotNom}...`, 'success');
      });
    });

    const btnAll = actionsEl.querySelector('[data-jug-dl-all]');
    if (btnAll) {
      btnAll.addEventListener('click', () => {
        archivos.forEach((a, idx) => {
          setTimeout(() => descargarArchivoTexto(a.nombre, a.contenido), idx * 280);
        });
        mostrarToast(`Descargando ${archivos.length} archivos TXT (${n} jugadas en total)...`, 'success');
      });
    }

    actionsEl.querySelectorAll('[data-jug-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-jug-copy'), 10);
        const a = archivos[idx];
        if (a && navigator.clipboard) {
          navigator.clipboard.writeText(a.contenido).then(() => {
            mostrarToast(`Contenido de ${a.nombre} copiado al portapapeles`, 'success');
          }).catch(() => {});
        }
      });
    });

    const btnPrev = document.getElementById('btnToggleJugPreview');
    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        state.jugadas.showPreview = !state.jugadas.showPreview;
        renderPanelExportacionJugadas(filtradas);
      });
    }

    if (prevWrap && prevGrid) {
      if (state.jugadas.showPreview) {
        prevWrap.style.display = 'block';
        prevGrid.innerHTML = archivos.map((a, idx) => {
          const badgeCls = a.loteria === 'sol' ? 'badge-warning' : 'badge-info';
          const borderCol = a.loteria === 'sol' ? 'rgba(245, 158, 11, 0.35)' : 'rgba(99, 102, 241, 0.35)';
          return `
            <div class="jugadas-preview-card" style="border-color:${borderCol};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;font-size:0.75rem;">
                <div style="display:flex;align-items:center;gap:0.35rem;flex-wrap:wrap;">
                  <span class="badge ${badgeCls}" style="font-size:0.66rem;">${a.loteriaShort}</span>
                  <strong class="col-mono" style="color:var(--accent-cyan);">${a.nombre}</strong>
                </div>
                <div style="display:flex;align-items:center;gap:0.3rem;">
                  <span class="badge badge-primary" style="font-size:0.66rem;">${a.bloques} blq · ${a.registros} jug</span>
                  <button type="button" class="btn-action" data-prev-dl="${idx}" style="padding:0.15rem 0.4rem;font-size:0.7rem;" title="Descargar ${a.nombre}">⬇</button>
                  <button type="button" class="btn-action" data-prev-copy="${idx}" style="padding:0.15rem 0.4rem;font-size:0.7rem;" title="Copiar ${a.nombre}">📋</button>
                </div>
              </div>
              <pre>${a.contenido}</pre>
            </div>
          `;
        }).join('');
        prevGrid.querySelectorAll('[data-prev-dl]').forEach(btn => {
          btn.addEventListener('click', () => {
            const a = archivos[parseInt(btn.getAttribute('data-prev-dl'), 10)];
            if (a) {
              descargarArchivoTexto(a.nombre, a.contenido);
              mostrarToast(`Descargado ${a.nombre}`, 'success');
            }
          });
        });
        prevGrid.querySelectorAll('[data-prev-copy]').forEach(btn => {
          btn.addEventListener('click', () => {
            const a = archivos[parseInt(btn.getAttribute('data-prev-copy'), 10)];
            if (a && navigator.clipboard) {
              navigator.clipboard.writeText(a.contenido).then(() => {
                mostrarToast(`Copiado ${a.nombre} al portapapeles`, 'success');
              }).catch(() => {});
            }
          });
        });
      } else {
        prevWrap.style.display = 'none';
        prevGrid.innerHTML = '';
      }
    }
  }

  function describirTiempoAtras(fechaAntISO, fechaRefISO) {
    if (!fechaAntISO || !fechaRefISO) return '';
    const d1 = new Date(`${fechaAntISO}T00:00:00`);
    const d2 = new Date(`${fechaRefISO}T00:00:00`);
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return '';
    const dias = Math.round((d2.getTime() - d1.getTime()) / 86400000);
    if (dias < 0) return `en ${Math.abs(dias)} día${Math.abs(dias) === 1 ? '' : 's'}`;
    if (dias === 0) return 'mismo día';
    if (dias === 1) return 'hace 1 día';
    if (dias < 30) return `hace ${dias} días`;
    const meses = Math.floor(dias / 30.4375);
    if (meses < 12) return `hace ${meses} mes${meses === 1 ? '' : 'es'}`;
    const anios = Math.floor(dias / 365.25);
    const mesesRest = Math.floor((dias - anios * 365.25) / 30.4375);
    return mesesRest > 0
      ? `hace ${anios} año${anios === 1 ? '' : 's'} y ${mesesRest} mes${mesesRest === 1 ? '' : 'es'}`
      : `hace ${anios} año${anios === 1 ? '' : 's'}`;
  }

  function renderPanelHistoricoResultadosActuales() {
    const panel = document.getElementById('panelHistoricoResultadosActuales');
    if (!panel || !state.data) return;

    const misJugadas = Array.isArray(state.jugadas && state.jugadas.items) ? state.jugadas.items : [];
    const lunaArr = Array.isArray(state.data.luna) ? state.data.luna : [];
    const solArr = Array.isArray(state.data.sol) ? state.data.sol : [];
    if (!misJugadas.length || (!lunaArr.length && !solArr.length)) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }

    const analizarLoteriaEnMisJugadas = (lotKey, nombre, icono, arr) => {
      if (!arr.length) return null;
      const actual = arr[0];
      const num4 = String(actual.n || '').padStart(4, '0').slice(0, 4);
      const num3 = num4.slice(1, 4);
      const pat2i1f = `${num4.slice(0, 2)}*${num4[3]}`;
      const fechaActual = actual.f || '';
      const realSigNorm = normSignoAcierto(actual.s);

      const hits4C = [];
      const hits3C = [];
      const hits2Ini1Fin = [];

      for (let i = 0; i < misJugadas.length; i++) {
        const j = misJugadas[i];
        if (!j || !j.numero) continue;
        const jNum = String(j.numero).padStart(4, '0').slice(0, 4);
        const es4C = jNum === num4;
        const es3C = !es4C && jNum.slice(1, 4) === num3;
        const es2Ini1Fin = !es4C && !es3C && jNum.slice(0, 2) === num4.slice(0, 2) && jNum[3] === num4[3];
        if (!es4C && !es3C && !es2Ini1Fin) continue;

        const sigNorm = normSignoAcierto(j.signo);
        const cubreSigno = sigNorm === 'TODOS' || (Boolean(realSigNorm) && sigNorm === realSigNorm);
        const mismoSorteo = j.fecha_sorteo === fechaActual && j.loteria === lotKey;
        const rec = {
          id: j.id,
          f: j.fecha_sorteo || '',
          n: jNum,
          s: j.signo || 'TODOS',
          lot: j.loteria || 'luna',
          valor: parseInt(j.valor || 1000, 10) || 1000,
          origen: j.origen || 'Manual',
          cubreSigno,
          mismoSorteo
        };
        if (es4C) hits4C.push(rec);
        else if (es3C) hits3C.push(rec);
        else hits2Ini1Fin.push(rec);
      }

      hits4C.sort((a, b) => (b.f || '').localeCompare(a.f || ''));
      hits3C.sort((a, b) => (b.f || '').localeCompare(a.f || ''));
      hits2Ini1Fin.sort((a, b) => (b.f || '').localeCompare(a.f || ''));

      return {
        lotKey,
        nombre,
        icono,
        actual: { f: fechaActual, n: num4, n3: num3, pat2i1f, s: actual.s || '' },
        hits4C,
        hits3C,
        hits2Ini1Fin
      };
    };

    const bloques = [
      analizarLoteriaEnMisJugadas('luna', 'Astro Luna', '🌙', lunaArr),
      analizarLoteriaEnMisJugadas('sol', 'Astro Sol', '☀️', solArr)
    ].filter(Boolean);

    const hayAlguno = bloques.some(b => b.hits4C.length > 0 || b.hits3C.length > 0 || b.hits2Ini1Fin.length > 0);
    if (!hayAlguno) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }

    let colapsado = false;
    try {
      colapsado = localStorage.getItem('astro_jug_hist_actual_collapsed') === '1';
    } catch (e) {}

    const renderPill = (item, fechaRef, tipo) => {
      const lotIco = item.lot === 'luna' ? '🌙 Luna' : '☀️ Sol';
      const tiempoTxt = item.mismoSorteo
        ? '✓ este sorteo'
        : describirTiempoAtras(item.f, fechaRef);
      const numMostrar = tipo === '4c'
        ? `<strong class="col-mono" style="color:#fbbf24;">#${item.n}</strong>`
        : (tipo === '3c'
          ? `<span class="col-mono">${item.n[0]}<strong style="color:#34d399;">${item.n.slice(1, 4)}</strong></span>`
          : `<span class="col-mono"><strong style="color:#c084fc;">${item.n.slice(0, 2)}</strong>${item.n[2]}<strong style="color:#c084fc;">${item.n[3]}</strong></span>`);
      const pillCls = tipo === '4c' ? 'is-4c' : (tipo === '3c' ? 'is-3c' : 'is-2i1f');
      const sigTxt = item.s === 'TODOS'
        ? '<span style="font-weight:700;color:var(--accent-cyan);">TODOS</span>'
        : `<span>${renderSignoWithIcon(item.s, 12)}</span>`;
      const sigOk = item.cubreSigno ? '<span style="color:#34d399;font-weight:800;" title="Cubría el signo ganador">✓</span>' : '';
      const origCorto = String(item.origen || 'Manual');
      return `
        <span class="jug-hist-date-pill ${pillCls}" data-jug-hist-goto-fecha="${item.f}" style="cursor:pointer;" title="Clic para filtrar Mis Jugadas al ${formatearFechaHumana(item.f)} · Origen: ${origCorto} · Valor: $${item.valor.toLocaleString()}">
          <strong class="col-mono">${formatearFechaHumana(item.f)}</strong>
          <span>·</span>
          ${numMostrar}
          <span style="opacity:0.88;">${lotIco}</span>
          ${sigTxt}${sigOk}
          <span style="color:var(--text-muted);font-size:0.68rem;">· ${origCorto} ($${item.valor.toLocaleString()})</span>
          ${tiempoTxt ? `<span style="color:${item.mismoSorteo ? '#34d399' : 'var(--text-muted)'};font-size:0.68rem;font-weight:${item.mismoSorteo ? '800' : '500'};">(${tiempoTxt})</span>` : ''}
        </span>
      `;
    };

    const cardsHtml = bloques.map(b => {
      const lim4 = 8;
      const lim3 = 6;
      const lim2i1f = 6;
      const html4C = b.hits4C.length
        ? `
          <div class="jug-hist-chips-list">
            ${b.hits4C.slice(0, lim4).map(it => renderPill(it, b.actual.f, '4c')).join('')}
          </div>
          ${b.hits4C.length > lim4 ? `
            <div class="jug-hist-chips-list" id="jugHistExtra4_${b.lotKey}" style="display:none;margin-top:0.35rem;">
              ${b.hits4C.slice(lim4).map(it => renderPill(it, b.actual.f, '4c')).join('')}
            </div>
            <button type="button" class="btn-action" data-jug-hist-more="jugHistExtra4_${b.lotKey}" style="align-self:flex-start;padding:0.18rem 0.55rem;font-size:0.71rem;margin-top:0.3rem;">
              Ver ${b.hits4C.length - lim4} jugada(s) más de 4C ▾
            </button>
          ` : ''}
        `
        : '<span style="font-size:0.76rem;color:var(--text-muted);">No habías jugado este número de 4 cifras exactas antes.</span>';

      const html3C = b.hits3C.length
        ? `
          <div class="jug-hist-chips-list">
            ${b.hits3C.slice(0, lim3).map(it => renderPill(it, b.actual.f, '3c')).join('')}
          </div>
          ${b.hits3C.length > lim3 ? `
            <div class="jug-hist-chips-list" id="jugHistExtra3_${b.lotKey}" style="display:none;margin-top:0.35rem;">
              ${b.hits3C.slice(lim3).map(it => renderPill(it, b.actual.f, '3c')).join('')}
            </div>
            <button type="button" class="btn-action" data-jug-hist-more="jugHistExtra3_${b.lotKey}" style="align-self:flex-start;padding:0.18rem 0.55rem;font-size:0.71rem;margin-top:0.3rem;">
              Ver ${b.hits3C.length - lim3} jugada(s) más de 3C (*${b.actual.n3}) ▾
            </button>
          ` : ''}
        `
        : '<span style="font-size:0.76rem;color:var(--text-muted);">No habías jugado estas 3 cifras finales (*' + b.actual.n3 + ') antes.</span>';

      const html2i1f = b.hits2Ini1Fin.length
        ? `
          <div class="jug-hist-chips-list">
            ${b.hits2Ini1Fin.slice(0, lim2i1f).map(it => renderPill(it, b.actual.f, '2i1f')).join('')}
          </div>
          ${b.hits2Ini1Fin.length > lim2i1f ? `
            <div class="jug-hist-chips-list" id="jugHistExtra2i1f_${b.lotKey}" style="display:none;margin-top:0.35rem;">
              ${b.hits2Ini1Fin.slice(lim2i1f).map(it => renderPill(it, b.actual.f, '2i1f')).join('')}
            </div>
            <button type="button" class="btn-action" data-jug-hist-more="jugHistExtra2i1f_${b.lotKey}" style="align-self:flex-start;padding:0.18rem 0.55rem;font-size:0.71rem;margin-top:0.3rem;">
              Ver ${b.hits2Ini1Fin.length - lim2i1f} jugada(s) más de 2 Ini + Últ (${b.actual.pat2i1f}) ▾
            </button>
          ` : ''}
        `
        : '<span style="font-size:0.76rem;color:var(--text-muted);">No habías jugado esta combinación de 2 iniciales + última (' + b.actual.pat2i1f + ') antes.</span>';

      return `
        <div class="jug-hist-lot-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.45rem;border-bottom:1px solid var(--border-subtle);padding-bottom:0.5rem;">
            <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
              <strong>${b.icono} ${b.nombre}</strong>
              <span class="badge badge-info col-mono" style="font-size:0.7rem;">${formatearFechaHumana(b.actual.f)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:0.45rem;">
              <span class="col-mono" style="font-size:1.08rem;font-weight:900;color:var(--accent-cyan);">#${b.actual.n}</span>
              ${b.actual.s ? renderSignoWithIcon(b.actual.s, 14) : ''}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
              <span style="font-size:0.73rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#fbbf24;">🏆 4 Cifras (#${b.actual.n}) en tus jugadas</span>
              <span class="badge ${b.hits4C.length ? 'badge-warning' : ''}" style="font-size:0.68rem;">
                ${b.hits4C.length ? `Lo jugaste ${b.hits4C.length} ${b.hits4C.length === 1 ? 'vez' : 'veces'}` : '0 veces'}
              </span>
            </div>
            ${html4C}
          </div>

          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
              <span style="font-size:0.73rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#34d399;">🎯 3 Cifras Finales (*${b.actual.n3}) en tus jugadas</span>
              <span class="badge ${b.hits3C.length ? 'badge-success' : ''}" style="font-size:0.68rem;">
                ${b.hits3C.length ? `Lo jugaste ${b.hits3C.length} ${b.hits3C.length === 1 ? 'vez' : 'veces'}` : '0 veces'}
              </span>
            </div>
            ${html3C}
          </div>

          <div style="display:flex;flex-direction:column;gap:0.3rem;">
            <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
              <span style="font-size:0.73rem;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;color:#c084fc;">⚡ 2 Iniciales + Última (${b.actual.pat2i1f}) en tus jugadas</span>
              <span class="badge ${b.hits2Ini1Fin.length ? 'badge-primary' : ''}" style="font-size:0.68rem;">
                ${b.hits2Ini1Fin.length ? `Lo jugaste ${b.hits2Ini1Fin.length} ${b.hits2Ini1Fin.length === 1 ? 'vez' : 'veces'}` : '0 veces'}
              </span>
            </div>
            ${html2i1f}
          </div>
        </div>
      `;
    }).join('');

    panel.innerHTML = `
      <div class="panel-header" style="flex-wrap:wrap;gap:0.6rem;margin-bottom:${colapsado ? '0' : '0.85rem'};">
        <div class="panel-title">
          <span style="font-size:1.3rem;">🎫</span>
          <div>
            <h3 style="font-size:1.04rem;font-weight:800;">¿Ya Habías Jugado el Resultado Actual? (Histórico de Mis Jugadas · 4C, 3C y 2 Ini + Últ)</h3>
            <p style="font-size:0.77rem;color:var(--text-muted);margin-top:0.15rem;">
              Revisa todo tu histórico de <strong>${misJugadas.length} jugada(s)</strong> para detectar si el último resultado de Astro Luna o Astro Sol (4 cifras o 3 cifras finales) ya lo habías apostado antes — haz clic en cualquier fecha para verla en la tabla.
            </p>
          </div>
        </div>
        <button type="button" id="btnToggleJugHistActual" class="btn-action" style="font-size:0.75rem;">
          ${colapsado ? '▼ Mostrar' : '▲ Ocultar'}
        </button>
      </div>
      <div id="jugHistActualBody" style="display:${colapsado ? 'none' : 'block'};">
        <div class="jug-hist-lot-grid">${cardsHtml}</div>
      </div>
    `;
    panel.style.display = 'block';

    const btnTog = document.getElementById('btnToggleJugHistActual');
    const bodyEl = document.getElementById('jugHistActualBody');
    if (btnTog && bodyEl) {
      btnTog.addEventListener('click', () => {
        const oculto = bodyEl.style.display !== 'none';
        bodyEl.style.display = oculto ? 'none' : 'block';
        btnTog.textContent = oculto ? '▼ Mostrar' : '▲ Ocultar';
        const hdr = panel.querySelector('.panel-header');
        if (hdr) hdr.style.marginBottom = oculto ? '0' : '0.85rem';
        try { localStorage.setItem('astro_jug_hist_actual_collapsed', oculto ? '1' : '0'); } catch (e) {}
      });
    }

    panel.querySelectorAll('[data-jug-hist-more]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-jug-hist-more');
        const extra = targetId ? document.getElementById(targetId) : null;
        if (!extra) return;
        const visible = extra.style.display !== 'none';
        extra.style.display = visible ? 'none' : 'flex';
        btn.textContent = visible
          ? (btn.dataset.origLabel || 'Ver más ▾')
          : 'Ocultar adicionales ▴';
      });
      btn.dataset.origLabel = btn.textContent.trim();
    });

    panel.querySelectorAll('[data-jug-hist-goto-fecha]').forEach(pill => {
      pill.addEventListener('click', () => {
        const fechaIr = pill.getAttribute('data-jug-hist-goto-fecha');
        if (!fechaIr || !/^\d{4}-\d{2}-\d{2}$/.test(fechaIr)) return;
        state.jugadas.filtroDesde = fechaIr;
        state.jugadas.filtroHasta = fechaIr;
        sincronizarBotonesRangoRapidoJugadas();
        renderMisJugadas();
        mostrarToast(`Tabla filtrada a tus jugadas del ${formatearFechaHumana(fechaIr)}`, 'info');
      });
    });
  }

  const altaProbCache = { key: '', data: null, loteria: null, collapsed: false };

  function calcularNumerosAltaProbabilidad(loteriaKey) {
    if (!state.data) return null;
    const lot = loteriaKey === 'sol' ? 'sol' : 'luna';
    const arr = state.data[lot] || [];
    const otra = state.data[lot === 'luna' ? 'sol' : 'luna'] || null;
    if (!arr.length || arr.length < 40) return null;

    const baseNum = String(arr[0].n || '0000').padStart(4, '0').slice(0, 4);
    const cacheKey = `${lot}|${arr.length}|${arr[0].f}|${baseNum}`;
    if (altaProbCache.key === cacheKey && altaProbCache.data) {
      return altaProbCache.data;
    }

    const Engine = window.AstroEngine;
    if (!Engine) return null;
    const serieB10 = Engine.construirSerieBase10(arr);
    const proy = (db10) => Engine.sumarDB10ANumero(baseNum, String(db10 || '').padStart(4, '0').slice(0, 4));
    const norm4 = (x) => String(x || '').replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);

    // Recolectar fuentes: Predictor Secuencial, Predictor Polinómico y Predictor Mixto (Normal y Base 10)
    const fuentes = [];
    const addFuente = (nombre, numsRaw) => {
      const unicos = Array.from(new Set((numsRaw || []).map(norm4).filter(n => n.length === 4)));
      if (unicos.length) fuentes.push({ nombre, nums: unicos });
    };

    try {
      const secN = Engine.computePredictorSecuencial(arr, 0, 7);
      if (secN && secN.consolidado) {
        addFuente('Secuencial (N)', [secN.consolidado.numeroEstrella, ...(secN.consolidado.alternativos || [])]);
      }
      const secB = Engine.computePredictorSecuencial(serieB10, 0, 7);
      if (secB && secB.consolidado) {
        addFuente('Secuencial (B10)', [secB.consolidado.numeroEstrella, ...(secB.consolidado.alternativos || [])].map(proy));
      }
      const oroN = Engine.computeConvergenciaEntropica(arr, 0) || [];
      addFuente('Oro (N)', oroN.map(x => x.numero));
      const oroB = Engine.computeConvergenciaEntropica(serieB10, 0) || [];
      addFuente('Oro (B10)', oroB.map(x => proy(x.numero)));

      if (typeof Engine.computeDiamanteEntropico === 'function') {
        const diaN = Engine.computeDiamanteEntropico(arr, 0, { isBase10Series: false });
        if (diaN && diaN.items) addFuente('Diamante (N)', diaN.items.map(x => x.numero));
        const diaB = Engine.computeDiamanteEntropico(serieB10, 0, { isBase10Series: true });
        if (diaB && diaB.items) addFuente('Diamante (B10)', diaB.items.map(x => proy(x.numero)));
      }
      if (typeof Engine.computePlatinoAutocalibrado === 'function') {
        const plaN = Engine.computePlatinoAutocalibrado(arr, 0, { modo: 'numeros', skipBacktestTop8: true });
        if (plaN && plaN.items) addFuente('Platino (N)', plaN.items.map(x => x.numero));
        const plaB = Engine.computePlatinoAutocalibrado(arr, 0, { modo: 'base10', skipBacktestTop8: true });
        if (plaB && plaB.items) addFuente('Platino (B10)', plaB.items.map(x => proy(x.numero)));
      }
      if (typeof Engine.computeFusionSecuencialNormalYBase10 === 'function') {
        const fus = Engine.computeFusionSecuencialNormalYBase10(arr, 0);
        if (fus && fus.items) addFuente('Fusión N×B10', fus.items.map(x => x.numero));
      }
    } catch (e) {
      console.warn('Error evaluando Secuencial en Alta Probabilidad:', e);
    }

    try {
      if (window.AstroPolynomial && typeof window.AstroPolynomial.evaluarVentana === 'function') {
        const polyN = window.AstroPolynomial.evaluarVentana(arr, 0, 5, true);
        if (polyN) {
          const lN = (polyN.predicciones || []).map(p => p.numero);
          if (polyN.numeroConsenso) lN.unshift(polyN.numeroConsenso);
          addFuente('Polinómico (N)', lN);
        }
        const polyB = window.AstroPolynomial.evaluarVentana(serieB10, 0, 5, true);
        if (polyB) {
          const lB = (polyB.predicciones || []).map(p => proy(p.numero));
          if (polyB.numeroConsenso) lB.unshift(proy(polyB.numeroConsenso));
          addFuente('Polinómico (B10)', lB);
        }
      }
    } catch (e) {
      console.warn('Error evaluando Polinómico en Alta Probabilidad:', e);
    }

    try {
      if (window.AstroMixto && typeof window.AstroMixto.compute === 'function') {
        const mix = window.AstroMixto.compute(arr, { targetIdx: 0, loteria: lot, otra, signoModo: '8x_top' });
        if (mix) {
          addFuente('Mixto B1 (Consenso)', (mix.bloque1 || []).map(x => x.numero));
          addFuente('Mixto B2 (B10)', (mix.bloque2 || []).map(x => x.numero));
          addFuente('Mixto B3 (Directo)', (mix.bloque3_8x || mix.bloque3 || []).map(x => x.numero));
        }
      }
    } catch (e) {
      console.warn('Error evaluando Mixto en Alta Probabilidad:', e);
    }

    const contarPatron = (extractor) => {
      const mapa = new Map();
      fuentes.forEach(f => {
        const vistosEnFuente = new Set();
        f.nums.forEach(num => {
          const key = extractor(num);
          if (!mapa.has(key)) mapa.set(key, { valor: key, count: 0, totalApariciones: 0, fuentes: [], ejemplos: new Set() });
          const rec = mapa.get(key);
          rec.totalApariciones++;
          rec.ejemplos.add(num);
          if (!vistosEnFuente.has(key)) {
            vistosEnFuente.add(key);
            rec.count++;
            rec.fuentes.push(f.nombre);
          }
        });
      });
      return Array.from(mapa.values())
        .sort((a, b) => (b.count - a.count) || (b.totalApariciones - a.totalApariciones) || a.valor.localeCompare(b.valor))
        .slice(0, 2)
        .map(r => ({
          valor: r.valor,
          repeticiones: r.count,
          totalApariciones: r.totalApariciones,
          fuentes: r.fuentes,
          ejemplos: Array.from(r.ejemplos).slice(0, 4)
        }));
    };

    const resultado = {
      loteria: lot,
      baseNum,
      baseFecha: arr[0].f,
      baseSigno: arr[0].s || '',
      totalFuentes: fuentes.length,
      top4C: contarPatron(n => n),
      top3CFin: contarPatron(n => n.slice(1, 4)),
      top3CIni: contarPatron(n => n.slice(0, 3)),
      top2CFin: contarPatron(n => n.slice(2, 4)),
      top2CIni: contarPatron(n => n.slice(0, 2))
    };

    altaProbCache.key = cacheKey;
    altaProbCache.data = resultado;
    return resultado;
  }

  function renderPanelNumerosAltaProbabilidad() {
    const panel = document.getElementById('panelNumerosAltaProbabilidad');
    if (!panel || !state.data) return;

    const lotAct = altaProbCache.loteria || (state.loteria === 'sol' ? 'sol' : 'luna');
    const res = calcularNumerosAltaProbabilidad(lotAct);
    if (!res) {
      panel.style.display = 'none';
      return;
    }
    panel.style.display = 'block';

    const renderBloque = (titulo, icono, items, tipo) => {
      const es4C = tipo === '4c';
      const rowsHtml = items.map((it, idx) => {
        const displayVal = tipo === '4c' ? it.valor
          : (tipo === '3c_fin' ? `*${it.valor}`
            : (tipo === '3c_ini' ? `${it.valor}*`
              : (tipo === '2c_fin' ? `**${it.valor}` : `${it.valor}**`)));
        const numParaGuardar = es4C ? it.valor : (it.ejemplos[0] || '');
        const clickAttr = es4C
          ? `class="alta-prob-val pred-save-trigger" data-save-num="${it.valor}" data-save-signo="TODOS" data-save-origen="Números Alta Probabilidad (×${it.repeticiones})" title="Clic para guardar #${it.valor} en Mis Jugadas" style="cursor:pointer;"`
          : `class="alta-prob-val"`;
        const ejemplosHtml = (!es4C && it.ejemplos.length)
          ? `<div style="display:flex;gap:0.25rem;flex-wrap:wrap;margin-top:0.15rem;">${it.ejemplos.map(ej => `<span class="badge badge-secondary col-mono pred-save-trigger" data-save-num="${ej}" data-save-signo="TODOS" data-save-origen="Alta Prob. ${displayVal} (×${it.repeticiones})" style="font-size:0.68rem;cursor:pointer;" title="Guardar #${ej} en Mis Jugadas">#${ej}</span>`).join('')}</div>`
          : '';
        return `
          <div class="alta-prob-item">
            <div class="alta-prob-item-top">
              <span ${clickAttr}>${idx === 0 ? '🥇' : '🥈'} ${displayVal}</span>
              <span class="badge ${it.repeticiones >= 3 ? 'badge-success' : 'badge-warning'} col-mono" style="font-size:0.72rem;font-weight:800;" title="Aparece en ${it.repeticiones} de ${res.totalFuentes} motores (${it.totalApariciones} menciones)">
                ×${it.repeticiones} rep.
              </span>
            </div>
            <div class="alta-prob-sources">${it.fuentes.slice(0, 5).join(' · ')}${it.fuentes.length > 5 ? ` +${it.fuentes.length - 5}` : ''}</div>
            ${ejemplosHtml}
          </div>
        `;
      }).join('');

      return `
        <div class="alta-prob-box ${es4C ? 'is-4c' : ''}">
          <div style="font-size:0.76rem;font-weight:800;color:var(--text-main);display:flex;align-items:center;gap:0.35rem;">
            <span>${icono}</span> <span>${titulo}</span>
          </div>
          ${rowsHtml}
        </div>
      `;
    };

    const collapsed = !!altaProbCache.collapsed;
    panel.innerHTML = `
      <div class="panel-header" style="flex-wrap:wrap;gap:0.65rem;margin-bottom:${collapsed ? '0' : '0.2rem'};">
        <div class="panel-title">
          <span style="font-size:1.35rem;">🎯</span>
          <div>
            <h3 style="font-size:1.12rem;font-weight:800;">Números Alta Probabilidad — Top 2 Más Repetidos</h3>
            <p style="font-size:0.77rem;color:var(--text-muted);margin-top:0.12rem;">
              Cruza <strong>Predictor Secuencial</strong> (Estrella, Oro, Diamante, Platino, Fusión), <strong>Polinómico</strong> y <strong>Mixto</strong> en <strong>Números y Base 10</strong> (${res.totalFuentes} motores · Base #${res.baseNum} ${formatearFechaHumana(res.baseFecha)}). Clic en cualquier número para guardarlo.
            </p>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:0.45rem;flex-wrap:wrap;">
          <div class="segmented-control">
            <button type="button" class="segmented-btn ${lotAct === 'luna' ? 'active' : ''}" data-altaprob-lot="luna">🌙 Astro Luna</button>
            <button type="button" class="segmented-btn ${lotAct === 'sol' ? 'active' : ''}" data-altaprob-lot="sol">☀️ Astro Sol</button>
          </div>
          <button type="button" id="btnToggleAltaProbPanel" class="btn-action" style="font-size:0.74rem;padding:0.3rem 0.6rem;">
            ${collapsed ? '▼ Mostrar' : '▲ Contraer'}
          </button>
        </div>
      </div>
      <div style="display:${collapsed ? 'none' : 'block'};">
        <div class="alta-prob-grid">
          ${renderBloque('4 Cifras Exactas (Top 2)', '🏆', res.top4C, '4c')}
          ${renderBloque('3 Cifras Finales (*BCD)', '🎯', res.top3CFin, '3c_fin')}
          ${renderBloque('3 Cifras Iniciales (ABC*)', '🔹', res.top3CIni, '3c_ini')}
          ${renderBloque('2 Cifras Finales (**CD)', '✨', res.top2CFin, '2c_fin')}
          ${renderBloque('2 Cifras Iniciales (AB**)', '🧭', res.top2CIni, '2c_ini')}
        </div>
      </div>
    `;

    panel.querySelectorAll('[data-altaprob-lot]').forEach(btn => {
      btn.addEventListener('click', () => {
        altaProbCache.loteria = btn.getAttribute('data-altaprob-lot') === 'sol' ? 'sol' : 'luna';
        renderPanelNumerosAltaProbabilidad();
      });
    });
    const btnTog = document.getElementById('btnToggleAltaProbPanel');
    if (btnTog) {
      btnTog.addEventListener('click', () => {
        altaProbCache.collapsed = !altaProbCache.collapsed;
        renderPanelNumerosAltaProbabilidad();
      });
    }
  }

  function renderResumenMasJugados(filtradas) {
    const box = document.getElementById('jugMasJugadosResumen');
    if (!box) return;
    if (!Array.isArray(filtradas) || !filtradas.length) {
      box.style.display = 'none';
      box.innerHTML = '';
      return;
    }

    const contar = (fn, limit = 5) => {
      const m = new Map();
      filtradas.forEach(({ jugada }) => {
        const num = String((jugada && jugada.numero) || '').padStart(4, '0').slice(0, 4);
        if (!/^\d{4}$/.test(num)) return;
        const k = fn(num);
        m.set(k, (m.get(k) || 0) + 1);
      });
      return Array.from(m.entries())
        .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
        .slice(0, limit);
    };

    const top3Fin = contar(n => n.slice(1, 4), 5);
    const top3Ini = contar(n => n.slice(0, 3), 5);
    const top2Fin = contar(n => n.slice(2, 4), 6);
    const top2Ini = contar(n => n.slice(0, 2), 6);
    const top1Fin = contar(n => n[3], 5);
    const top1Ini = contar(n => n[0], 5);

    // 1 cifra global (todos los dígitos del listado)
    const digGlobal = new Map();
    filtradas.forEach(({ jugada }) => {
      const num = String((jugada && jugada.numero) || '').padStart(4, '0').slice(0, 4);
      if (!/^\d{4}$/.test(num)) return;
      for (let i = 0; i < 4; i++) {
        digGlobal.set(num[i], (digGlobal.get(num[i]) || 0) + 1);
      }
    });
    const top1Global = Array.from(digGlobal.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const renderPills = (entries, fmtLabel, fmtPattern) => {
      if (!entries.length) return '<span style="font-size:0.74rem;color:var(--text-muted);">Sin datos</span>';
      return `<div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-top:0.38rem;">${entries.map(([val, cnt]) => {
        const pat = fmtPattern ? fmtPattern(val) : '';
        return `<button type="button" class="jug-freq-pill" ${pat ? `data-jug-apply-pattern="${pat}" title="Clic para filtrar por ${pat} en la tabla"` : ''}><span>${fmtLabel(val)}</span><span class="freq-cnt">×${cnt}</span></button>`;
      }).join('')}</div>`;
    };

    box.style.display = 'block';
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
        <div style="font-size:0.86rem;font-weight:800;color:var(--text-main);display:flex;align-items:center;gap:0.4rem;">
          <span>📊</span> <span>Patrones Más Jugados en este Listado (3 Cifras, 2 Cifras y 1 Cifra)</span>
        </div>
        <span style="font-size:0.72rem;color:var(--text-muted);">Calculado sobre las <strong>${filtradas.length}</strong> jugadas filtradas · Clic en un patrón para filtrar</span>
      </div>
      <div class="jug-mas-jugados-grid">
        <div class="jug-mas-jugados-col">
          <div style="font-size:0.73rem;font-weight:700;color:#38bdf8;">🎯 3 Cifras Finales (*BCD)</div>
          ${renderPills(top3Fin, v => `*${v}`, v => `*${v}`)}
          <div style="font-size:0.73rem;font-weight:700;color:#818cf8;margin-top:0.55rem;">🔹 3 Cifras Iniciales (ABC*)</div>
          ${renderPills(top3Ini, v => `${v}*`, v => `${v}*`)}
        </div>
        <div class="jug-mas-jugados-col">
          <div style="font-size:0.73rem;font-weight:700;color:#34d399;">✨ 2 Cifras Finales (**CD)</div>
          ${renderPills(top2Fin, v => `**${v}`, v => `*${v}`)}
          <div style="font-size:0.73rem;font-weight:700;color:#fbbf24;margin-top:0.55rem;">🧭 2 Cifras Iniciales (AB**)</div>
          ${renderPills(top2Ini, v => `${v}**`, v => `${v}*`)}
        </div>
        <div class="jug-mas-jugados-col">
          <div style="font-size:0.73rem;font-weight:700;color:#f472b6;">📍 1 Cifra — Último Dígito (***D)</div>
          ${renderPills(top1Fin, v => `***${v}`, v => `*${v}`)}
          <div style="font-size:0.73rem;font-weight:700;color:#c084fc;margin-top:0.55rem;">📍 1 Cifra — Primer Dígito (D***)</div>
          ${renderPills(top1Ini, v => `${v}***`, v => `${v}*`)}
          <div style="font-size:0.71rem;font-weight:700;color:var(--text-muted);margin-top:0.55rem;">🔢 Dígitos más repetidos (global D1–D4)</div>
          ${renderPills(top1Global, v => `#${v}`, null)}
        </div>
      </div>
    `;

    box.querySelectorAll('[data-jug-apply-pattern]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pat = btn.getAttribute('data-jug-apply-pattern') || '';
        const inp = document.getElementById('jugFiltroPatron');
        if (inp) inp.value = pat;
        state.jugadas.filtroPatron = pat;
        renderMisJugadas();
        mostrarToast(`Filtrando Mis Jugadas por patrón: ${pat}`, 'info');
      });
    });
  }

  function renderMisJugadas() {
    renderPanelNumerosAltaProbabilidad();
    renderPanelHistoricoResultadosActuales();
    poblarFiltroOrigenJugadas();
    actualizarIconosOrdenJugadas();
    const filtradas = obtenerJugadasFiltradasConEval();
    actualizarBadgeJugadas(filtradas.length);
    const kpiGrid = document.getElementById('jugKpiGrid');
    const tbody = document.getElementById('tbodyMisJugadas');
    const tfoot = document.getElementById('tfootMisJugadas');
    const badge = document.getElementById('jugTablaBadge');
    const totalValBadge = document.getElementById('jugTablaValorTotal');
    const selResumenBadge = document.getElementById('jugTablaSelResumen');
    const chkAll = document.getElementById('chkJugadasAll');

    // KPIs y totales de la tabla
    let cnt4C = 0, cnt3C = 0, cnt2C = 0, cntPend = 0, inversion = 0;
    let selCount = 0, selInversion = 0;
    const numerosUnicosSet = new Set();
    filtradas.forEach(({ jugada, evalRes }) => {
      const valNum = parseInt(jugada.valor || 0, 10) || 0;
      inversion += valNum;
      if (jugada.numero) numerosUnicosSet.add(String(jugada.numero));
      if (state.jugadas.selectedIds.has(jugada.id)) {
        selCount++;
        selInversion += valNum;
      }
      if (evalRes.estado === 'pendiente') cntPend++;
      if (evalRes.acierto4C) cnt4C++;
      else if (evalRes.acierto3C) cnt3C++;
      else if (evalRes.acierto2C) cnt2C++;
    });
    const numerosUnicos = numerosUnicosSet.size;

    if (kpiGrid) {
      kpiGrid.innerHTML = `
        <div class="res-kpi-card">
          <span class="res-kpi-label">Jugadas Filtradas</span>
          <span class="res-kpi-value">${filtradas.length} <small style="font-size:0.74rem;color:var(--accent-cyan);">(${selCount} sel.)</small></span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Aciertos 4 Cifras</span>
          <span class="res-kpi-value" style="color:var(--accent-emerald);">${cnt4C}</span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Aciertos 3 Cifras (Fin)</span>
          <span class="res-kpi-value" style="color:var(--accent-purple);">${cnt3C}</span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Aciertos 2 Cifras (Fin)</span>
          <span class="res-kpi-value" style="color:var(--accent-cyan);">${cnt2C}</span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Pendientes por Jugar</span>
          <span class="res-kpi-value" style="color:var(--accent-amber);">${cntPend}</span>
        </div>
        <div class="res-kpi-card">
          <span class="res-kpi-label">Inversión Filtrada</span>
          <span class="res-kpi-value">$${inversion.toLocaleString()}</span>
        </div>
      `;
    }

    if (badge) {
      const unicosTxt = (filtradas.length > 0 && numerosUnicos !== filtradas.length)
        ? ` (${numerosUnicos} únicos)`
        : '';
      badge.textContent = `${filtradas.length} número(s)${unicosTxt} de ${(state.jugadas.items || []).length}`;
    }
    if (totalValBadge) {
      totalValBadge.textContent = `Total apuesta: $${inversion.toLocaleString()}`;
    }
    if (selResumenBadge) {
      if (selCount > 0) {
        selResumenBadge.style.display = 'inline-flex';
        selResumenBadge.textContent = `Sel.: ${selCount} ($${selInversion.toLocaleString()})`;
      } else {
        selResumenBadge.style.display = 'none';
      }
    }

    if (chkAll) {
      const allSel = filtradas.length > 0 && filtradas.every(x => state.jugadas.selectedIds.has(x.jugada.id));
      chkAll.checked = allSel;
    }

    if (tbody) {
      if (!filtradas.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="12" style="text-align:center;padding:2rem;color:var(--text-muted);">
              No hay jugadas guardadas para este filtro. Haz clic en cualquier número predicho de 4 cifras en los predictores (o en "➕ Guardar Número") para registrar tu primera jugada.
            </td>
          </tr>
        `;
      } else {
        const totalFilas = filtradas.length;
        tbody.innerHTML = filtradas.map(({ jugada, evalRes }, idx) => {
          const regNum = totalFilas - idx;
          const checked = state.jugadas.selectedIds.has(jugada.id) ? 'checked' : '';
          const lotBadge = jugada.loteria === 'luna'
            ? '<span class="badge badge-info" style="font-size:0.72rem;">🌙 Luna</span>'
            : '<span class="badge badge-warning" style="font-size:0.72rem;">☀️ Sol</span>';

          const numHtml = evalRes.sorteoReal
            ? String(jugada.numero).split('').map((ch, p) =>
                evalRes.digitosMatch[p] ? `<span class="jug-hit-digit">${ch}</span>` : ch
              ).join('')
            : jugada.numero;

          const signoHtml = jugada.signo === 'TODOS'
            ? '<span class="badge badge-primary" style="font-size:0.72rem;">TODOS</span>'
            : renderSignoWithIcon(jugada.signo, 14);

          const realHtml = evalRes.sorteoReal
            ? `<span class="col-mono" style="font-weight:800;color:var(--accent-cyan);">${evalRes.sorteoReal.n}</span> <span style="font-size:0.74rem;color:var(--text-muted);">${renderSignoWithIcon(evalRes.sorteoReal.s, 13)}</span>`
            : '<span style="font-size:0.76rem;color:var(--text-muted);">Sin resultado aún</span>';

          const creadoCorto = jugada.created_at ? jugada.created_at.slice(0, 16).replace('T', ' ') : '—';
          const rowBg = evalRes.estado === 'acierto' ? 'background:rgba(16,185,129,0.08);' : '';
          const editable = esJugadaEditable(jugada);
          const copiable = esJugadaCopiable(jugada);
          const editBtnHtml = editable
            ? `<button type="button" class="btn-action" data-jug-edit="${jugada.id}" style="padding:0.2rem 0.45rem;font-size:0.74rem;color:var(--accent-cyan);" title="Editar número, valor o signo">✏️</button>`
            : '';
          const copyBtnHtml = copiable
            ? `<button type="button" class="btn-action" data-jug-copy="${jugada.id}" style="padding:0.2rem 0.45rem;font-size:0.74rem;color:var(--accent-amber);" title="Copiar esta jugada a una fecha posterior">📋</button>`
            : '';

          return `
            <tr style="${rowBg}">
              <td style="text-align:center;">
                <input type="checkbox" class="chk-jugada-row" data-jug-id="${jugada.id}" ${checked}>
              </td>
              <td class="col-mono" style="text-align:center;font-size:0.74rem;color:var(--text-muted);font-weight:700;white-space:nowrap;">#${regNum}</td>
              <td class="col-mono" style="white-space:nowrap;">${jugada.fecha_sorteo}</td>
              <td>${lotBadge}</td>
              <td class="col-mono" style="font-size:1rem;font-weight:800;letter-spacing:0.08em;">${numHtml}</td>
              <td>${signoHtml}</td>
              <td class="col-mono">$${(jugada.valor || 1000).toLocaleString()}</td>
              <td style="font-size:0.74rem;color:var(--text-muted);">${jugada.origen || 'Manual'}</td>
              <td style="white-space:nowrap;">${realHtml}</td>
              <td><span class="badge ${evalRes.badgeClass}" style="font-size:0.72rem;">${evalRes.etiqueta}</span></td>
              <td class="col-mono" style="font-size:0.72rem;color:var(--text-muted);white-space:nowrap;">${creadoCorto}</td>
              <td style="text-align:center;white-space:nowrap;">
                <div style="display:inline-flex;gap:0.25rem;align-items:center;">
                  ${editBtnHtml}
                  ${copyBtnHtml}
                  <button type="button" class="btn-action" data-jug-del="${jugada.id}" style="padding:0.2rem 0.45rem;font-size:0.74rem;color:var(--accent-rose);" title="Eliminar esta jugada">🗑️</button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }
    }

    if (tfoot) {
      if (!filtradas.length) {
        tfoot.innerHTML = '';
      } else {
        const unicosSub = numerosUnicos !== filtradas.length
          ? ` <span style="font-size:0.72rem;font-weight:600;color:var(--text-muted);">(${numerosUnicos} únicos)</span>`
          : '';
        const selFooterInfo = selCount > 0
          ? `<span style="color:var(--accent-amber);font-weight:700;">Seleccionados: ${selCount} número(s) · $${selInversion.toLocaleString()}</span>`
          : `<span style="color:var(--text-muted);font-size:0.75rem;">Total de los registros visibles en el filtro actual</span>`;
        tfoot.innerHTML = `
          <tr style="background:rgba(99, 102, 241, 0.12);border-top:2px solid rgba(99, 102, 241, 0.35);font-weight:800;">
            <td colspan="4" style="text-transform:uppercase;letter-spacing:0.05em;font-size:0.76rem;color:var(--text-main);">
              Totales
            </td>
            <td class="col-mono" style="color:var(--accent-cyan);font-size:0.9rem;white-space:nowrap;">
              ${filtradas.length} número${filtradas.length === 1 ? '' : 's'}${unicosSub}
            </td>
            <td style="color:var(--text-muted);">—</td>
            <td class="col-mono" style="color:var(--accent-emerald);font-size:0.95rem;white-space:nowrap;">
              $${inversion.toLocaleString()}
            </td>
            <td colspan="5" style="font-size:0.78rem;">
              ${selFooterInfo}
            </td>
          </tr>
        `;
      }
    }

    renderResumenMasJugados(filtradas);
    renderPanelExportacionJugadas(filtradas);
  }

  // ============================================================================
  // SUB-PESTAÑA: MIS JUGADAS PERMANENTES (ASTRO LUNA & ASTRO SOL + ENVÍO DIARIO)
  // ============================================================================

  function setJugadasSubTab(subTab) {
    const target = subTab === 'permanentes' ? 'permanentes' : 'registro';
    state.permanentes.subTab = target;
    const regEl = document.getElementById('jugSubTabRegistro');
    const permEl = document.getElementById('jugSubTabPermanentes');
    if (regEl) regEl.style.display = target === 'registro' ? 'block' : 'none';
    if (permEl) permEl.style.display = target === 'permanentes' ? 'block' : 'none';
    document.querySelectorAll('[data-jug-subtab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-jug-subtab') === target);
    });
    if (target === 'permanentes') {
      if (!state.permanentes.loaded) {
        cargarJugadasPermanentes(false);
      } else {
        renderJugadasPermanentes();
      }
    }
  }

  async function cargarJugadasPermanentes(silent = false) {
    try {
      const res = await apiFetch('/api/jugadas_permanentes', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !data.ok) throw new Error((data && data.detail) || 'Error cargando permanentes');
      const prevLoaded = state.permanentes.loaded;
      const prevSel = state.permanentes.selectedIds;
      const items = Array.isArray(data.jugadas) ? data.jugadas : [];
      state.permanentes.items = items;
      state.permanentes.loaded = true;

      // Por defecto, al cargar inicialmente todas quedan marcadas para envío rápido;
      // en recargas posteriores conservamos selección y marcamos cualquier nueva jugada.
      const nextSel = new Set();
      items.forEach(it => {
        if (!prevLoaded || prevSel.has(it.id)) nextSel.add(it.id);
      });
      state.permanentes.selectedIds = nextSel;
      renderJugadasPermanentes();
    } catch (err) {
      if (!silent) mostrarToast(`No se pudieron cargar las jugadas permanentes: ${err.message}`, 'error');
    }
  }

  function renderJugadasPermanentes() {
    const all = Array.isArray(state.permanentes.items) ? state.permanentes.items : [];
    const badgeSub = document.getElementById('badgeSubTabPermanentes');
    if (badgeSub) badgeSub.textContent = String(all.length);

    let selGlobalCount = 0;
    let selGlobalDinero = 0;

    const renderTablaLoteria = (lotKey) => {
      const cap = lotKey === 'luna' ? 'Luna' : 'Sol';
      const lista = all.filter(it => it.loteria === lotKey);
      const tbody = document.getElementById(`tbodyPerm${cap}`);
      const tfoot = document.getElementById(`tfootPerm${cap}`);
      const badge = document.getElementById(`perm${cap}ResumenBadge`);
      const chkAll = document.getElementById(`chkPermAll${cap}`);
      const btnEnviar = document.getElementById(`btnPermEnviar${cap}`);

      let totalVal = 0;
      let selCount = 0;
      let selVal = 0;
      lista.forEach(it => {
        const v = parseInt(it.valor || 0, 10) || 0;
        totalVal += v;
        if (state.permanentes.selectedIds.has(it.id)) {
          selCount++;
          selVal += v;
        }
      });
      selGlobalCount += selCount;
      selGlobalDinero += selVal;

      if (badge) {
        badge.textContent = `${lista.length} núm. · Total $${totalVal.toLocaleString('es-CO')} · Sel: ${selCount} ($${selVal.toLocaleString('es-CO')})`;
      }
      if (btnEnviar) {
        btnEnviar.textContent = selCount > 0
          ? `🚀 Enviar ${cap} (${selCount} · $${selVal.toLocaleString('es-CO')})`
          : `🚀 Enviar ${cap} a Mis Jugadas`;
      }
      if (chkAll) {
        chkAll.checked = lista.length > 0 && selCount === lista.length;
        chkAll.indeterminate = selCount > 0 && selCount < lista.length;
      }

      if (tbody) {
        if (!lista.length) {
          tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:1.25rem;color:var(--text-muted);">No tienes jugadas permanentes en Astro ${cap}. Pulsa <strong>➕ Agregar a ${cap}</strong> para crear tu lista fija.</td></tr>`;
        } else {
          const totalFilas = lista.length;
          tbody.innerHTML = lista.map((it, idx) => {
            const numReg = totalFilas - idx;
            const checked = state.permanentes.selectedIds.has(it.id);
            const creadoTxt = it.created_at ? String(it.created_at).slice(0, 16).replace('T', ' ') : '-';
            const sigHtml = it.signo === 'TODOS'
              ? '<span style="font-weight:700;color:var(--accent-cyan);">TODOS</span>'
              : renderSignoWithIcon(it.signo, 13);
            const valNum = parseInt(it.valor || 1000, 10) || 1000;
            return `
              <tr class="${checked ? 'jug-row-selected' : ''}">
                <td style="text-align:center;">
                  <input type="checkbox" data-perm-chk="${it.id}" data-perm-lot="${lotKey}" ${checked ? 'checked' : ''}>
                </td>
                <td class="col-mono" style="text-align:center;color:var(--text-muted);font-size:0.74rem;">${numReg}</td>
                <td class="col-mono" style="font-size:0.74rem;color:var(--text-muted);white-space:nowrap;">${creadoTxt}</td>
                <td class="col-mono" style="font-size:0.98rem;font-weight:900;color:var(--text-main);letter-spacing:0.06em;">${it.numero}</td>
                <td style="white-space:nowrap;">${sigHtml}</td>
                <td class="col-mono" style="font-weight:800;color:#34d399;white-space:nowrap;">$${valNum.toLocaleString('es-CO')}</td>
                <td style="text-align:center;white-space:nowrap;">
                  <button type="button" class="btn-action" data-perm-edit="${it.id}" style="padding:0.2rem 0.45rem;font-size:0.74rem;" title="Editar jugada permanente">✏️</button>
                  <button type="button" class="btn-action" data-perm-del="${it.id}" style="padding:0.2rem 0.45rem;font-size:0.74rem;color:var(--accent-rose);" title="Eliminar jugada permanente">🗑️</button>
                </td>
              </tr>
            `;
          }).join('');
        }
      }

      if (tfoot) {
        if (!lista.length) {
          tfoot.innerHTML = '';
        } else {
          tfoot.innerHTML = `
            <tr class="jug-totals-row">
              <td colspan="3" style="text-transform:uppercase;font-size:0.74rem;color:var(--text-main);">Totales Astro ${cap}</td>
              <td class="col-mono" style="color:var(--accent-cyan);font-weight:800;">${lista.length} núm.</td>
              <td style="color:var(--text-muted);font-size:0.74rem;">Sel: ${selCount}</td>
              <td class="col-mono" style="color:var(--accent-emerald);font-weight:900;">$${totalVal.toLocaleString('es-CO')}</td>
              <td class="col-mono" style="text-align:center;font-size:0.74rem;color:#fbbf24;">A enviar: $${selVal.toLocaleString('es-CO')}</td>
            </tr>
          `;
        }
      }
    };

    renderTablaLoteria('luna');
    renderTablaLoteria('sol');

    const globalBadge = document.getElementById('permTotalGlobalBadge');
    if (globalBadge) {
      globalBadge.textContent = `Seleccionadas: ${selGlobalCount} · Total a apostar: $${selGlobalDinero.toLocaleString('es-CO')}`;
    }
    const btnTodas = document.getElementById('btnPermEnviarTodas');
    if (btnTodas) {
      btnTodas.textContent = selGlobalCount > 0
        ? `🚀 Enviar Seleccionadas (${selGlobalCount} · $${selGlobalDinero.toLocaleString('es-CO')})`
        : '🚀 Enviar Seleccionadas (Luna + Sol)';
    }
  }

  function actualizarPreviewModalPermanente() {
    const numEl = document.getElementById('modalPermNumero');
    const prevEl = document.getElementById('modalPermPreviewTxt');
    const btnOk = document.getElementById('btnConfirmarModalPerm');
    if (!prevEl) return;
    const num = ((numEl && numEl.value) || '').replace(/[^0-9]/g, '').padEnd(4, '0').slice(0, 4);

    if (state.permanentes.editingId) {
      const sigEl = document.getElementById('modalPermSignoUnico');
      const valEl = document.getElementById('modalPermValorUnico');
      const val = parseInt((valEl && valEl.value) || '1000', 10) || 1000;
      const sig = signoParaTxt(sigEl ? sigEl.value : 'TODOS');
      prevEl.innerHTML = `Línea TXT: <strong>${num} ${val} ${sig}</strong>`;
      if (btnOk && !btnOk.disabled) btnOk.textContent = '💾 Guardar Cambios';
      return;
    }

    const lista = state.permanentes.modalSignos || [{ signo: 'TODOS', valor: 1000 }];
    const total = lista.reduce((acc, it) => acc + (parseInt(it.valor, 10) || 0), 0);
    if (lista.length === 1) {
      const it = lista[0];
      prevEl.innerHTML = `Línea TXT: <strong>${num} ${parseInt(it.valor, 10) || 1000} ${signoParaTxt(it.signo)}</strong>`;
      if (btnOk && !btnOk.disabled) btnOk.textContent = '💾 Guardar Permanente';
    } else {
      const lineas = lista.map(it => `<div><strong>${num} ${parseInt(it.valor, 10) || 0} ${signoParaTxt(it.signo)}</strong></div>`).join('');
      prevEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.25rem;font-size:0.74rem;">
          <span>Líneas TXT (${lista.length} jugadas):</span>
          <strong style="color:var(--accent-cyan);">Total: $${total.toLocaleString('es-CO')}</strong>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.12rem;max-height:92px;overflow-y:auto;">${lineas}</div>
      `;
      if (btnOk && !btnOk.disabled) btnOk.textContent = `💾 Guardar ${lista.length} Permanentes ($${total.toLocaleString('es-CO')})`;
    }
  }

  function renderMultiSignoModalPermanente() {
    const picker = document.getElementById('modalPermSignosPicker');
    const rowsEl = document.getElementById('modalPermSignosRows');
    const countEl = document.getElementById('modalPermMultiCount');
    if (!Array.isArray(state.permanentes.modalSignos) || !state.permanentes.modalSignos.length) {
      state.permanentes.modalSignos = [{ signo: 'TODOS', valor: state.permanentes.modalValorDefecto || 1000 }];
    }
    const lista = state.permanentes.modalSignos;
    const activos = new Set(lista.map(it => it.signo));

    if (picker) {
      picker.querySelectorAll('[data-perm-signo]').forEach(btn => {
        btn.classList.toggle('active', activos.has(btn.getAttribute('data-perm-signo')));
      });
    }
    const total = lista.reduce((acc, it) => acc + (parseInt(it.valor, 10) || 0), 0);
    if (countEl) countEl.textContent = `${lista.length} signo${lista.length === 1 ? '' : 's'} · $${total.toLocaleString('es-CO')}`;

    if (rowsEl) {
      const presets = [500, 1000, 1500, 2000, 5000];
      rowsEl.innerHTML = lista.map(it => {
        const valNum = parseInt(it.valor, 10) || 1000;
        const lbl = it.signo === 'TODOS' ? '<span>🌐 TODOS</span>' : renderSignoWithIcon(it.signo, 13);
        const pBtns = presets.map(p => {
          const shortLbl = p >= 1000 ? `$${(p / 1000).toString().replace('.', ',')}k` : `$${p}`;
          return `<button type="button" class="btn-action jug-val-chip ${valNum === p ? 'active' : ''}" data-perm-row-signo="${it.signo}" data-perm-row-preset="${p}">${shortLbl}</button>`;
        }).join('');
        return `
          <div class="multi-signo-row">
            <span class="multi-signo-row-label">${lbl}</span>
            <input type="number" class="time-select multi-signo-row-val" data-perm-row-val="${it.signo}" value="${valNum}" min="100" max="10000000" step="100">
            <div class="multi-signo-row-presets">${pBtns}</div>
            <button type="button" class="multi-signo-row-rm" data-perm-row-rm="${it.signo}" ${lista.length <= 1 ? 'disabled' : ''}>&times;</button>
          </div>
        `;
      }).join('');
    }
    actualizarPreviewModalPermanente();
  }

  function abrirModalJugadaPermanente(loteriaDef = 'luna') {
    const backdrop = document.getElementById('modalJugadaPermanente');
    if (!backdrop) return;
    state.permanentes.editingId = null;
    state.permanentes.modalSignos = [{ signo: 'TODOS', valor: state.permanentes.modalValorDefecto || 1000 }];

    const numEl = document.getElementById('modalPermNumero');
    const lotEl = document.getElementById('modalPermLoteria');
    const titEl = document.getElementById('modalPermTitle');
    const subEl = document.getElementById('modalPermSub');
    const wrapMulti = document.getElementById('wrapModalPermMultiSigno');
    const wrapUnico = document.getElementById('wrapModalPermUnico');

    if (numEl) numEl.value = '';
    if (lotEl) lotEl.value = loteriaDef === 'sol' ? 'sol' : 'luna';
    if (titEl) titEl.textContent = `📌 Agregar Permanente — ${loteriaDef === 'sol' ? '☀️ Astro Sol' : '🌙 Astro Luna'}`;
    if (subEl) subEl.textContent = 'Se guardará permanentemente en tu lista · Puedes elegir uno o varios signos con su valor';
    if (wrapMulti) wrapMulti.style.display = 'block';
    if (wrapUnico) wrapUnico.style.display = 'none';

    renderMultiSignoModalPermanente();
    backdrop.style.display = 'flex';
    if (numEl) setTimeout(() => numEl.focus(), 30);
  }

  function abrirModalEditarPermanente(item) {
    if (!item || !item.id) return;
    const backdrop = document.getElementById('modalJugadaPermanente');
    if (!backdrop) return;
    state.permanentes.editingId = item.id;

    const numEl = document.getElementById('modalPermNumero');
    const lotEl = document.getElementById('modalPermLoteria');
    const sigEl = document.getElementById('modalPermSignoUnico');
    const valEl = document.getElementById('modalPermValorUnico');
    const titEl = document.getElementById('modalPermTitle');
    const subEl = document.getElementById('modalPermSub');
    const wrapMulti = document.getElementById('wrapModalPermMultiSigno');
    const wrapUnico = document.getElementById('wrapModalPermUnico');

    if (numEl) numEl.value = String(item.numero || '').padStart(4, '0').slice(0, 4);
    if (lotEl) lotEl.value = item.loteria === 'sol' ? 'sol' : 'luna';
    if (sigEl) sigEl.value = normalizarSignoParaCombo(item.signo || 'TODOS');
    if (valEl) valEl.value = String(parseInt(item.valor || 1000, 10) || 1000);
    if (titEl) titEl.textContent = `✏️ Editar Permanente #${item.numero}`;
    if (subEl) subEl.textContent = 'Modifica lotería, número, signo o valor permanente';
    if (wrapMulti) wrapMulti.style.display = 'none';
    if (wrapUnico) wrapUnico.style.display = 'block';

    sincronizarChipsValorInput('modalPermValorUnico');
    actualizarPreviewModalPermanente();
    backdrop.style.display = 'flex';
    if (numEl) setTimeout(() => { numEl.focus(); numEl.select(); }, 30);
  }

  function cerrarModalJugadaPermanente() {
    const backdrop = document.getElementById('modalJugadaPermanente');
    if (backdrop) backdrop.style.display = 'none';
    state.permanentes.editingId = null;
  }

  async function guardarJugadaPermanenteDesdeModal(e) {
    e.preventDefault();
    const numEl = document.getElementById('modalPermNumero');
    const lotEl = document.getElementById('modalPermLoteria');
    const btn = document.getElementById('btnConfirmarModalPerm');
    const numero = ((numEl && numEl.value) || '').replace(/[^0-9]/g, '');
    if (numero.length !== 4) {
      mostrarToast('El número debe tener exactamente 4 dígitos.', 'error');
      return;
    }
    const loteria = (lotEl && lotEl.value === 'sol') ? 'sol' : 'luna';
    const editingId = state.permanentes.editingId;

    if (editingId) {
      const sigEl = document.getElementById('modalPermSignoUnico');
      const valEl = document.getElementById('modalPermValorUnico');
      const signo = normalizarSignoParaCombo(sigEl ? sigEl.value : 'TODOS');
      const valor = parseInt((valEl && valEl.value) || '1000', 10);
      if (isNaN(valor) || valor < 100) {
        mostrarToast('El valor debe ser al menos $100.', 'error');
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
      try {
        const res = await apiFetch(`/api/jugadas_permanentes/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ loteria, numero, signo, valor })
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.detail || 'No se pudo actualizar');
        if (data.jugada) {
          const idx = state.permanentes.items.findIndex(x => x.id === editingId);
          if (idx >= 0) state.permanentes.items[idx] = data.jugada;
        }
        cerrarModalJugadaPermanente();
        renderJugadasPermanentes();
        mostrarToast(`Permanente actualizada: #${numero} (${signo}) · $${valor.toLocaleString('es-CO')}`, 'success');
      } catch (err) {
        mostrarToast(`Error actualizando permanente: ${err.message}`, 'error');
      } finally {
        if (btn) { btn.disabled = false; actualizarPreviewModalPermanente(); }
      }
      return;
    }

    const seleccion = state.permanentes.modalSignos || [{ signo: 'TODOS', valor: 1000 }];
    for (let i = 0; i < seleccion.length; i++) {
      const v = parseInt(seleccion[i].valor, 10);
      if (isNaN(v) || v < 100) {
        mostrarToast(`El valor para ${seleccion[i].signo} debe ser al menos $100.`, 'error');
        return;
      }
    }

    const payload = seleccion.map(it => ({
      loteria,
      numero,
      signo: normalizarSignoParaCombo(it.signo),
      valor: parseInt(it.valor, 10)
    }));

    if (btn) { btn.disabled = true; btn.textContent = 'Guardando...'; }
    try {
      const res = await apiFetch('/api/jugadas_permanentes/lote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jugadas: payload })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.detail || 'No se pudo guardar');
      const creadas = Array.isArray(data.jugadas) ? data.jugadas : [];
      creadas.forEach(c => {
        state.permanentes.items.unshift(c);
        state.permanentes.selectedIds.add(c.id);
      });
      cerrarModalJugadaPermanente();
      renderJugadasPermanentes();
      if (creadas.length === 0 && data.omitidas > 0) {
        mostrarToast(`#${numero} ya estaba en tus permanentes de Astro ${loteria === 'sol' ? 'Sol' : 'Luna'}.`, 'info');
      } else if (data.omitidas > 0) {
        mostrarToast(`${creadas.length} permanente(s) guardada(s) (${data.omitidas} ya existía(n)).`, 'success');
      } else {
        mostrarToast(`#${numero}: ${creadas.length} jugada(s) permanente(s) guardada(s) en Astro ${loteria === 'sol' ? 'Sol' : 'Luna'}.`, 'success');
      }
    } catch (err) {
      mostrarToast(`Error guardando permanente: ${err.message}`, 'error');
    } finally {
      if (btn) { btn.disabled = false; actualizarPreviewModalPermanente(); }
    }
  }

  async function eliminarJugadaPermanenteUI(permId) {
    const it = state.permanentes.items.find(x => x.id === permId);
    if (!it) return;
    if (!confirm(`¿Eliminar la jugada permanente #${it.numero} (${it.signo}) de Astro ${it.loteria === 'sol' ? 'Sol' : 'Luna'}?`)) return;
    try {
      const res = await apiFetch(`/api/jugadas_permanentes/${encodeURIComponent(permId)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.detail || 'No se pudo eliminar');
      state.permanentes.items = state.permanentes.items.filter(x => x.id !== permId);
      state.permanentes.selectedIds.delete(permId);
      renderJugadasPermanentes();
      mostrarToast(`Permanente #${it.numero} eliminada.`, 'success');
    } catch (err) {
      mostrarToast(`Error eliminando permanente: ${err.message}`, 'error');
    }
  }

  function abrirModalEnviarPermanentes(loteriaFiltro = 'todas') {
    const all = state.permanentes.items || [];
    const elegidas = all.filter(it => {
      if (!state.permanentes.selectedIds.has(it.id)) return false;
      if (loteriaFiltro === 'luna' || loteriaFiltro === 'sol') return it.loteria === loteriaFiltro;
      return true;
    });
    if (!elegidas.length) {
      mostrarToast('Marca con check al menos una jugada permanente para enviar a Mis Jugadas.', 'info');
      return;
    }

    state.permanentes.envioPending = elegidas.map(it => ({
      id: it.id,
      loteria: it.loteria,
      numero: it.numero,
      signo: it.signo,
      valor: parseInt(it.valor || 1000, 10) || 1000
    }));

    const backdrop = document.getElementById('modalEnviarPermanentes');
    const tit = document.getElementById('modalEnviarPermTitle');
    const fecEl = document.getElementById('modalEnviarPermFecha');
    if (tit) {
      const lbl = loteriaFiltro === 'luna' ? '🌙 Astro Luna' : (loteriaFiltro === 'sol' ? '☀️ Astro Sol' : 'Luna + Sol');
      tit.textContent = `🚀 Vista Previa de Envío (${lbl})`;
    }
    if (fecEl) fecEl.value = fechaHoyLocalISO();
    actualizarAviso10PMInline('modalEnviarPermFecha', 'modalEnviarPermAviso10PM', true);
    renderRowsModalEnviarPermanentes();
    if (backdrop) backdrop.style.display = 'flex';
  }

  function cerrarModalEnviarPermanentes() {
    const backdrop = document.getElementById('modalEnviarPermanentes');
    if (backdrop) backdrop.style.display = 'none';
    state.permanentes.envioPending = [];
  }

  function actualizarTotalesModalEnviarPermanentes() {
    const lista = state.permanentes.envioPending || [];
    const total = lista.reduce((acc, it) => acc + (parseInt(it.valor, 10) || 0), 0);
    const badge = document.getElementById('modalEnviarPermCountBadge');
    const totEl = document.getElementById('modalEnviarPermTotalDinero');
    const btnOk = document.getElementById('btnConfirmarEnviarPerm');
    if (badge) badge.textContent = `${lista.length} jugada${lista.length === 1 ? '' : 's'}`;
    if (totEl) totEl.textContent = `$${total.toLocaleString('es-CO')}`;
    if (btnOk && !btnOk.disabled) {
      btnOk.textContent = `🚀 Enviar ${lista.length} a Mis Jugadas ($${total.toLocaleString('es-CO')})`;
    }
  }

  function renderRowsModalEnviarPermanentes() {
    const rowsEl = document.getElementById('modalEnviarPermRows');
    const lista = state.permanentes.envioPending || [];
    if (rowsEl) {
      if (!lista.length) {
        rowsEl.innerHTML = '<div style="padding:0.75rem;text-align:center;color:var(--text-muted);font-size:0.8rem;">No hay jugadas en la lista de envío.</div>';
      } else {
        const presets = [500, 1000, 1500, 2000, 5000];
        rowsEl.innerHTML = lista.map((it, idx) => {
          const valNum = parseInt(it.valor, 10) || 1000;
          const lotIco = it.loteria === 'sol' ? '☀️' : '🌙';
          const sigHtml = it.signo === 'TODOS' ? 'TODOS' : renderSignoWithIcon(it.signo, 12);
          const pBtns = presets.map(p => {
            const shortLbl = p >= 1000 ? `$${(p / 1000).toString().replace('.', ',')}k` : `$${p}`;
            return `<button type="button" class="btn-action jug-val-chip ${valNum === p ? 'active' : ''}" data-envperm-idx="${idx}" data-envperm-preset="${p}">${shortLbl}</button>`;
          }).join('');
          return `
            <div class="multi-signo-row" data-envperm-row="${idx}">
              <span class="multi-signo-row-label" style="min-width:142px;">
                <span>${lotIco}</span>
                <strong class="col-mono" style="color:var(--accent-cyan);font-size:0.88rem;">${it.numero}</strong>
                <span style="font-size:0.72rem;color:var(--text-muted);">${sigHtml}</span>
              </span>
              <input type="number" class="time-select multi-signo-row-val" data-envperm-val="${idx}" value="${valNum}" min="100" max="10000000" step="100">
              <div class="multi-signo-row-presets">${pBtns}</div>
              <button type="button" class="multi-signo-row-rm" data-envperm-rm="${idx}" title="Quitar de este envío">&times;</button>
            </div>
          `;
        }).join('');
      }
    }
    actualizarTotalesModalEnviarPermanentes();
  }

  async function confirmarEnvioPermanentesDesdeModal(e) {
    e.preventDefault();
    const lista = state.permanentes.envioPending || [];
    if (!lista.length) {
      mostrarToast('No hay jugadas para enviar.', 'info');
      return;
    }
    for (let i = 0; i < lista.length; i++) {
      const v = parseInt(lista[i].valor, 10);
      if (isNaN(v) || v < 100) {
        mostrarToast(`El valor para #${lista[i].numero} (${lista[i].signo}) debe ser al menos $100.`, 'error');
        return;
      }
    }

    const fecEl = document.getElementById('modalEnviarPermFecha');
    const btnOk = document.getElementById('btnConfirmarEnviarPerm');
    let fecha_sorteo = (fecEl && fecEl.value) || fechaHoyLocalISO();

    if (requiereAvisoPost10PM(fecha_sorteo)) {
      const decision = await pedirConfirmacionPost10PM(fecha_sorteo, lista.length);
      if (decision === 'cancelar') return;
      if (decision === 'manana') {
        fecha_sorteo = sumarDiasISO(fechaHoyLocalISO(), 1);
        if (fecEl) fecEl.value = fecha_sorteo;
        actualizarAviso10PMInline('modalEnviarPermFecha', 'modalEnviarPermAviso10PM', true);
      }
    }

    const payload = lista.map(it => ({
      loteria: it.loteria,
      fecha_sorteo,
      numero: String(it.numero).padStart(4, '0').slice(0, 4),
      signo: normalizarSignoParaCombo(it.signo),
      valor: parseInt(it.valor, 10),
      origen: 'Jugadas Permanentes'
    }));

    if (btnOk) { btnOk.disabled = true; btnOk.textContent = 'Enviando...'; }
    try {
      const resLote = await guardarLoteJugadasAPI(payload);
      const totalDinero = payload.reduce((acc, p) => acc + p.valor, 0);
      cerrarModalEnviarPermanentes();
      if (resLote.jugadas.length === 0 && resLote.omitidas > 0) {
        mostrarToast(`Todas las jugadas (${resLote.omitidas}) ya existían en Mis Jugadas para el ${fecha_sorteo}.`, 'info');
      } else if (resLote.omitidas > 0) {
        mostrarToast(`${resLote.jugadas.length} jugada(s) enviadas a Mis Jugadas (${resLote.omitidas} duplicada(s) omitida(s)).`, 'success');
      } else {
        mostrarToast(`¡${resLote.jugadas.length} jugada(s) permanentes enviadas a Mis Jugadas ($${totalDinero.toLocaleString('es-CO')})!`, 'success');
      }
    } catch (err) {
      mostrarToast(`Error enviando permanentes: ${err.message}`, 'error');
    } finally {
      if (btnOk) { btnOk.disabled = false; actualizarTotalesModalEnviarPermanentes(); }
    }
  }

  function setupPermanentesEvents() {
    // Sub-pestañas dentro de Mis Jugadas
    document.querySelectorAll('[data-jug-subtab]').forEach(btn => {
      btn.addEventListener('click', () => {
        setJugadasSubTab(btn.getAttribute('data-jug-subtab') || 'registro');
      });
    });

    const btnRefPerm = document.getElementById('btnRefrescarPermanentes');
    if (btnRefPerm) {
      btnRefPerm.addEventListener('click', async () => {
        await cargarJugadasPermanentes(false);
        mostrarToast('Jugadas permanentes actualizadas', 'info');
      });
    }

    const btnAddLuna = document.getElementById('btnPermAgregarLuna');
    const btnAddSol = document.getElementById('btnPermAgregarSol');
    if (btnAddLuna) btnAddLuna.addEventListener('click', () => abrirModalJugadaPermanente('luna'));
    if (btnAddSol) btnAddSol.addEventListener('click', () => abrirModalJugadaPermanente('sol'));

    const btnEnvLuna = document.getElementById('btnPermEnviarLuna');
    const btnEnvSol = document.getElementById('btnPermEnviarSol');
    const btnEnvTodas = document.getElementById('btnPermEnviarTodas');
    if (btnEnvLuna) btnEnvLuna.addEventListener('click', () => abrirModalEnviarPermanentes('luna'));
    if (btnEnvSol) btnEnvSol.addEventListener('click', () => abrirModalEnviarPermanentes('sol'));
    if (btnEnvTodas) btnEnvTodas.addEventListener('click', () => abrirModalEnviarPermanentes('todas'));

    // Importar Jugadas Permanentes desde .TXT (formato: NUMERO VALOR SIGNO)
    const parsearLineasPermTxt = (texto) => {
      const lineas = String(texto || '').split(/\r?\n/);
      const validas = [];
      const invalidas = [];
      const claves = new Set();
      let duplicadasEnTxt = 0;

      for (let i = 0; i < lineas.length; i++) {
        const raw = lineas[i].trim();
        if (!raw || raw.startsWith('#') || raw.startsWith('//')) continue;
        const partes = raw.split(/\s+/);
        if (partes.length < 2) {
          invalidas.push({ linea: i + 1, texto: raw });
          continue;
        }
        const num = partes[0].replace(/[^0-9]/g, '');
        const val = parseInt(partes[1].replace(/[^0-9]/g, ''), 10);
        const sigRaw = partes.slice(2).join(' ').trim() || 'TODOS';
        const sig = normalizarSignoParaCombo(sigRaw);
        if (num.length !== 4 || isNaN(val) || val < 100 || val > 10000000) {
          invalidas.push({ linea: i + 1, texto: raw });
          continue;
        }
        const clave = `${num}|${sig}`;
        if (claves.has(clave)) {
          duplicadasEnTxt++;
          continue;
        }
        claves.add(clave);
        validas.push({ numero: num, valor: val, signo: sig });
      }
      return { validas, invalidas, duplicadasEnTxt };
    };

    const actualizarPreviewImportPermTxt = () => {
      const ta = document.getElementById('txtImportPermContenido');
      const box = document.getElementById('importPermResumenBox');
      const totEl = document.getElementById('importPermTotalDinero');
      const btnOk = document.getElementById('btnConfirmarImportPerm');
      const parsed = parsearLineasPermTxt(ta ? ta.value : '');
      const totalDinero = parsed.validas.reduce((acc, it) => acc + it.valor, 0);

      if (totEl) {
        totEl.textContent = `${parsed.validas.length} jugada${parsed.validas.length === 1 ? '' : 's'} · $${totalDinero.toLocaleString('es-CO')}`;
      }
      if (btnOk) {
        btnOk.disabled = parsed.validas.length === 0;
        btnOk.textContent = parsed.validas.length > 0
          ? `💾 Importar ${parsed.validas.length} a Permanentes`
          : '💾 Importar a Permanentes';
      }
      if (box) {
        if (!parsed.validas.length && !parsed.invalidas.length) {
          box.style.display = 'none';
          box.innerHTML = '';
        } else {
          box.style.display = 'block';
          const muestra = parsed.validas.slice(0, 6).map(it => `${it.numero} $${it.valor.toLocaleString('es-CO')} ${signoParaTxt(it.signo)}`).join(' · ');
          const extra = parsed.validas.length > 6 ? ` · +${parsed.validas.length - 6} más` : '';
          const warnInv = parsed.invalidas.length
            ? `<div style="color:#fbbf24;margin-top:0.25rem;">⚠️ ${parsed.invalidas.length} línea(s) ignorada(s) por formato inválido (ej. línea ${parsed.invalidas[0].linea}).</div>`
            : '';
          const warnDup = parsed.duplicadasEnTxt
            ? `<div style="color:var(--text-muted);margin-top:0.15rem;">ℹ️ ${parsed.duplicadasEnTxt} línea(s) repetida(s) dentro del mismo TXT omitida(s).</div>`
            : '';
          box.innerHTML = `
            <div><strong>${parsed.validas.length}</strong> jugada(s) lista(s): ${muestra}${extra}</div>
            ${warnInv}${warnDup}
          `;
        }
      }
      return parsed;
    };

    const abrirModalImportPerm = () => {
      const bd = document.getElementById('modalImportarPermTxt');
      const lotEl = document.getElementById('modalImportPermLoteria');
      const ta = document.getElementById('txtImportPermContenido');
      const infoEl = document.getElementById('importPermFilesInfo');
      const fileInp = document.getElementById('fileImportPermTxt');
      if (lotEl) lotEl.value = state.loteria === 'sol' ? 'sol' : 'luna';
      if (ta) ta.value = '';
      if (infoEl) infoEl.textContent = '';
      if (fileInp) fileInp.value = '';
      actualizarPreviewImportPermTxt();
      if (bd) bd.style.display = 'flex';
    };

    const cerrarModalImportPerm = () => {
      const bd = document.getElementById('modalImportarPermTxt');
      if (bd) bd.style.display = 'none';
    };

    const btnOpenImportPerm = document.getElementById('btnPermImportarTxt');
    const bdImportPerm = document.getElementById('modalImportarPermTxt');
    const btnCloseImportPerm = document.getElementById('btnCerrarModalImportPerm');
    const btnCancelImportPerm = document.getElementById('btnCancelarModalImportPerm');
    const btnPickFileImport = document.getElementById('btnPickFileImportPerm');
    const fileImportPerm = document.getElementById('fileImportPermTxt');
    const taImportPerm = document.getElementById('txtImportPermContenido');
    const formImportPerm = document.getElementById('formImportarPermTxt');

    if (btnOpenImportPerm) btnOpenImportPerm.addEventListener('click', abrirModalImportPerm);
    if (btnCloseImportPerm) btnCloseImportPerm.addEventListener('click', cerrarModalImportPerm);
    if (btnCancelImportPerm) btnCancelImportPerm.addEventListener('click', cerrarModalImportPerm);
    if (bdImportPerm) bdImportPerm.addEventListener('click', (e) => { if (e.target === bdImportPerm) cerrarModalImportPerm(); });
    if (btnPickFileImport && fileImportPerm) {
      btnPickFileImport.addEventListener('click', () => fileImportPerm.click());
    }
    if (fileImportPerm) {
      fileImportPerm.addEventListener('change', async () => {
        const files = Array.from(fileImportPerm.files || []);
        if (!files.length) return;
        const contenidos = await Promise.all(files.map(f => f.text()));
        if (taImportPerm) taImportPerm.value = contenidos.join('\n');
        const infoEl = document.getElementById('importPermFilesInfo');
        if (infoEl) infoEl.textContent = files.map(f => f.name).join(', ');
        actualizarPreviewImportPermTxt();
      });
    }
    if (taImportPerm) {
      taImportPerm.addEventListener('input', actualizarPreviewImportPermTxt);
    }
    if (formImportPerm) {
      formImportPerm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const parsed = actualizarPreviewImportPermTxt();
        if (!parsed.validas.length) {
          mostrarToast('No se encontraron líneas válidas con formato NUMERO VALOR SIGNO.', 'error');
          return;
        }
        const lotEl = document.getElementById('modalImportPermLoteria');
        const btnOk = document.getElementById('btnConfirmarImportPerm');
        const loteria = (lotEl && lotEl.value === 'sol') ? 'sol' : 'luna';
        const payloadAll = parsed.validas.map(it => ({
          loteria,
          numero: it.numero,
          signo: it.signo,
          valor: it.valor
        }));

        if (btnOk) { btnOk.disabled = true; btnOk.textContent = 'Importando...'; }
        try {
          let totalCreadas = 0;
          let totalOmitidas = 0;
          for (let i = 0; i < payloadAll.length; i += 100) {
            const chunk = payloadAll.slice(i, i + 100);
            const res = await apiFetch('/api/jugadas_permanentes/lote', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ jugadas: chunk })
            });
            const data = await res.json();
            if (!res.ok || !data.ok) throw new Error(data.detail || 'Error al importar lote');
            const creadas = Array.isArray(data.jugadas) ? data.jugadas : [];
            creadas.forEach(c => {
              state.permanentes.items.unshift(c);
              state.permanentes.selectedIds.add(c.id);
            });
            totalCreadas += creadas.length;
            totalOmitidas += (data.omitidas || 0);
          }
          cerrarModalImportPerm();
          renderJugadasPermanentes();
          const lotNom = loteria === 'sol' ? 'Astro Sol' : 'Astro Luna';
          if (totalCreadas === 0 && totalOmitidas > 0) {
            mostrarToast(`Todas las jugadas (${totalOmitidas}) ya existían en tus permanentes de ${lotNom}.`, 'info');
          } else if (totalOmitidas > 0) {
            mostrarToast(`${totalCreadas} permanente(s) importada(s) a ${lotNom} (${totalOmitidas} duplicada(s) omitida(s)).`, 'success');
          } else {
            mostrarToast(`¡${totalCreadas} jugada(s) permanentes importadas a ${lotNom}!`, 'success');
          }
        } catch (err) {
          mostrarToast(`Error importando TXT: ${err.message}`, 'error');
        } finally {
          if (btnOk) { btnOk.disabled = false; actualizarPreviewImportPermTxt(); }
        }
      });
    }

    // Checkboxes maestros y tablas de Luna y Sol
    ['luna', 'sol'].forEach(lotKey => {
      const cap = lotKey === 'luna' ? 'Luna' : 'Sol';
      const chkAll = document.getElementById(`chkPermAll${cap}`);
      if (chkAll) {
        chkAll.addEventListener('change', () => {
          const itemsLot = (state.permanentes.items || []).filter(it => it.loteria === lotKey);
          itemsLot.forEach(it => {
            if (chkAll.checked) state.permanentes.selectedIds.add(it.id);
            else state.permanentes.selectedIds.delete(it.id);
          });
          renderJugadasPermanentes();
        });
      }
      const tbody = document.getElementById(`tbodyPerm${cap}`);
      if (tbody) {
        tbody.addEventListener('change', (e) => {
          const chk = e.target.closest('[data-perm-chk]');
          if (!chk) return;
          const pid = parseInt(chk.getAttribute('data-perm-chk'), 10);
          if (isNaN(pid)) return;
          if (chk.checked) state.permanentes.selectedIds.add(pid);
          else state.permanentes.selectedIds.delete(pid);
          renderJugadasPermanentes();
        });
        tbody.addEventListener('click', (e) => {
          const btnEd = e.target.closest('[data-perm-edit]');
          if (btnEd) {
            const pid = parseInt(btnEd.getAttribute('data-perm-edit'), 10);
            const item = (state.permanentes.items || []).find(x => x.id === pid);
            if (item) abrirModalEditarPermanente(item);
            return;
          }
          const btnDel = e.target.closest('[data-perm-del]');
          if (btnDel) {
            const pid = parseInt(btnDel.getAttribute('data-perm-del'), 10);
            if (!isNaN(pid)) eliminarJugadaPermanenteUI(pid);
          }
        });
      }
    });

    // Modal Agregar / Editar Jugada Permanente
    const bdPerm = document.getElementById('modalJugadaPermanente');
    const btnClosePerm = document.getElementById('btnCerrarModalPerm');
    const btnCancelPerm = document.getElementById('btnCancelarModalPerm');
    if (btnClosePerm) btnClosePerm.addEventListener('click', cerrarModalJugadaPermanente);
    if (btnCancelPerm) btnCancelPerm.addEventListener('click', cerrarModalJugadaPermanente);
    if (bdPerm) bdPerm.addEventListener('click', (e) => { if (e.target === bdPerm) cerrarModalJugadaPermanente(); });

    const inpPermNum = document.getElementById('modalPermNumero');
    const selPermSigU = document.getElementById('modalPermSignoUnico');
    const inpPermValU = document.getElementById('modalPermValorUnico');
    if (inpPermNum) {
      inpPermNum.addEventListener('input', () => {
        inpPermNum.value = inpPermNum.value.replace(/[^0-9]/g, '').slice(0, 4);
        actualizarPreviewModalPermanente();
      });
    }
    if (selPermSigU) selPermSigU.addEventListener('change', actualizarPreviewModalPermanente);
    if (inpPermValU) inpPermValU.addEventListener('input', actualizarPreviewModalPermanente);

    const permPicker = document.getElementById('modalPermSignosPicker');
    if (permPicker) {
      permPicker.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-perm-signo]');
        if (!chip) return;
        const sig = chip.getAttribute('data-perm-signo');
        const lista = state.permanentes.modalSignos || [];
        const idx = lista.findIndex(x => x.signo === sig);
        if (idx >= 0) {
          if (lista.length <= 1) return;
          lista.splice(idx, 1);
        } else {
          lista.push({ signo: sig, valor: state.permanentes.modalValorDefecto || 1000 });
        }
        state.permanentes.modalSignos = lista;
        renderMultiSignoModalPermanente();
      });
    }

    document.querySelectorAll('[data-perm-val-all]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = parseInt(btn.getAttribute('data-perm-val-all') || '1000', 10) || 1000;
        state.permanentes.modalValorDefecto = val;
        (state.permanentes.modalSignos || []).forEach(it => { it.valor = val; });
        renderMultiSignoModalPermanente();
      });
    });

    const permRows = document.getElementById('modalPermSignosRows');
    if (permRows) {
      permRows.addEventListener('click', (e) => {
        const btnP = e.target.closest('[data-perm-row-preset]');
        if (btnP) {
          const sig = btnP.getAttribute('data-perm-row-signo');
          const val = parseInt(btnP.getAttribute('data-perm-row-preset') || '1000', 10) || 1000;
          const it = (state.permanentes.modalSignos || []).find(x => x.signo === sig);
          if (it) { it.valor = val; state.permanentes.modalValorDefecto = val; renderMultiSignoModalPermanente(); }
          return;
        }
        const btnRm = e.target.closest('[data-perm-row-rm]');
        if (btnRm) {
          const sig = btnRm.getAttribute('data-perm-row-rm');
          const lista = state.permanentes.modalSignos || [];
          if (lista.length <= 1) return;
          state.permanentes.modalSignos = lista.filter(x => x.signo !== sig);
          renderMultiSignoModalPermanente();
        }
      });
      const onPermRowVal = (e) => {
        const inp = e.target.closest('[data-perm-row-val]');
        if (!inp) return;
        const sig = inp.getAttribute('data-perm-row-val');
        const val = parseInt(inp.value || '0', 10) || 0;
        const it = (state.permanentes.modalSignos || []).find(x => x.signo === sig);
        if (it) {
          it.valor = val;
          if (val >= 100) state.permanentes.modalValorDefecto = val;
          const countEl = document.getElementById('modalPermMultiCount');
          const lista = state.permanentes.modalSignos || [];
          const tot = lista.reduce((a, b) => a + (parseInt(b.valor, 10) || 0), 0);
          if (countEl) countEl.textContent = `${lista.length} signo${lista.length === 1 ? '' : 's'} · $${tot.toLocaleString('es-CO')}`;
          actualizarPreviewModalPermanente();
        }
      };
      permRows.addEventListener('input', onPermRowVal);
      permRows.addEventListener('change', onPermRowVal);
    }

    const formPerm = document.getElementById('formJugadaPermanente');
    if (formPerm) formPerm.addEventListener('submit', guardarJugadaPermanenteDesdeModal);

    // Modal Vista Previa de Envío Diario
    const bdEnv = document.getElementById('modalEnviarPermanentes');
    const btnCloseEnv = document.getElementById('btnCerrarModalEnviarPerm');
    const btnCancelEnv = document.getElementById('btnCancelarModalEnviarPerm');
    if (btnCloseEnv) btnCloseEnv.addEventListener('click', cerrarModalEnviarPermanentes);
    if (btnCancelEnv) btnCancelEnv.addEventListener('click', cerrarModalEnviarPermanentes);
    if (bdEnv) bdEnv.addEventListener('click', (e) => { if (e.target === bdEnv) cerrarModalEnviarPermanentes(); });

    const fecEnv = document.getElementById('modalEnviarPermFecha');
    if (fecEnv) {
      const onFecEnv = () => actualizarAviso10PMInline('modalEnviarPermFecha', 'modalEnviarPermAviso10PM', true);
      fecEnv.addEventListener('change', onFecEnv);
      fecEnv.addEventListener('input', onFecEnv);
    }
    const btnEnvHoy = document.getElementById('btnEnviarPermHoy');
    const btnEnvMan = document.getElementById('btnEnviarPermManana');
    if (btnEnvHoy && fecEnv) btnEnvHoy.addEventListener('click', () => { fecEnv.value = fechaHoyLocalISO(); fecEnv.dispatchEvent(new Event('change')); });
    if (btnEnvMan && fecEnv) btnEnvMan.addEventListener('click', () => { fecEnv.value = sumarDiasISO(fechaHoyLocalISO(), 1); fecEnv.dispatchEvent(new Event('change')); });

    document.querySelectorAll('[data-envperm-val-all]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = parseInt(btn.getAttribute('data-envperm-val-all') || '1000', 10) || 1000;
        (state.permanentes.envioPending || []).forEach(it => { it.valor = val; });
        renderRowsModalEnviarPermanentes();
      });
    });

    const envRows = document.getElementById('modalEnviarPermRows');
    if (envRows) {
      envRows.addEventListener('click', (e) => {
        const btnP = e.target.closest('[data-envperm-preset]');
        if (btnP) {
          const idx = parseInt(btnP.getAttribute('data-envperm-idx'), 10);
          const val = parseInt(btnP.getAttribute('data-envperm-preset') || '1000', 10) || 1000;
          if (!isNaN(idx) && state.permanentes.envioPending[idx]) {
            state.permanentes.envioPending[idx].valor = val;
            renderRowsModalEnviarPermanentes();
          }
          return;
        }
        const btnRm = e.target.closest('[data-envperm-rm]');
        if (btnRm) {
          const idx = parseInt(btnRm.getAttribute('data-envperm-rm'), 10);
          if (!isNaN(idx)) {
            state.permanentes.envioPending.splice(idx, 1);
            renderRowsModalEnviarPermanentes();
          }
        }
      });
      const onEnvVal = (e) => {
        const inp = e.target.closest('[data-envperm-val]');
        if (!inp) return;
        const idx = parseInt(inp.getAttribute('data-envperm-val'), 10);
        const val = parseInt(inp.value || '0', 10) || 0;
        if (!isNaN(idx) && state.permanentes.envioPending[idx]) {
          state.permanentes.envioPending[idx].valor = val;
          const row = inp.closest('[data-envperm-row]');
          if (row) {
            row.querySelectorAll('[data-envperm-preset]').forEach(b => {
              b.classList.toggle('active', parseInt(b.getAttribute('data-envperm-preset'), 10) === val);
            });
          }
          actualizarTotalesModalEnviarPermanentes();
        }
      };
      envRows.addEventListener('input', onEnvVal);
      envRows.addEventListener('change', onEnvVal);
    }

    const formEnv = document.getElementById('formEnviarPermanentes');
    if (formEnv) formEnv.addEventListener('submit', confirmarEnvioPermanentesDesdeModal);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (bdPerm && bdPerm.style.display !== 'none') cerrarModalJugadaPermanente();
        if (bdEnv && bdEnv.style.display !== 'none') cerrarModalEnviarPermanentes();
        if (bdImportPerm && bdImportPerm.style.display !== 'none') cerrarModalImportPerm();
      }
    });
  }


  function setupJugadasEvents() {
    // Modal: abrir manual, cerrar, vista previa TXT, submit, chips de valor y Ver Vecinos
    const btnManual = document.getElementById('btnNuevaJugadaManual');
    if (btnManual) {
      btnManual.addEventListener('click', () => abrirModalGuardarJugada({ origen: 'Manual' }));
    }

    const btnCerrar = document.getElementById('btnCerrarModalJugada');
    const btnCancelar = document.getElementById('btnCancelarModalJugada');
    const backdrop = document.getElementById('modalGuardarJugada');
    if (btnCerrar) btnCerrar.addEventListener('click', cerrarModalGuardarJugada);
    if (btnCancelar) btnCancelar.addEventListener('click', cerrarModalGuardarJugada);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) cerrarModalGuardarJugada();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop && backdrop.style.display !== 'none') {
        cerrarModalGuardarJugada();
      }
    });

    ['modalJugadaNumero', 'modalJugadaSigno', 'modalJugadaValor'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', actualizarPreviewLineaModal);
      if (el) el.addEventListener('change', actualizarPreviewLineaModal);
    });
    const modalJugadaFechaEl = document.getElementById('modalJugadaFecha');
    if (modalJugadaFechaEl) {
      const onJugFecChange = () => actualizarAviso10PMInline('modalJugadaFecha', 'modalJugadaAviso10PM', !state.jugadas.editingId);
      modalJugadaFechaEl.addEventListener('change', onJugFecChange);
      modalJugadaFechaEl.addEventListener('input', onJugFecChange);
    }

    document.querySelectorAll('[data-jug-val]').forEach(btn => {
      btn.addEventListener('click', () => {
        const valEl = document.getElementById('modalJugadaValor');
        if (valEl) {
          valEl.value = btn.getAttribute('data-jug-val') || '1000';
          actualizarPreviewLineaModal();
        }
      });
    });

    // Precios predefinidos ($500, $1.000, $1.500, $2.000, $5.000) para modalGuardarLote y modalCopiarJugadas
    document.querySelectorAll('[data-target-val][data-preset-val]').forEach(btn => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target-val');
        const presetVal = btn.getAttribute('data-preset-val') || '1000';
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (targetEl) {
          targetEl.value = presetVal;
          targetEl.dispatchEvent(new Event('input', { bubbles: true }));
          sincronizarChipsValorInput(targetId);
        }
      });
    });

    ['modalLoteValor', 'modalCopiarValor'].forEach(inpId => {
      const el = document.getElementById(inpId);
      if (el) {
        el.addEventListener('input', () => sincronizarChipsValorInput(inpId));
        el.addEventListener('change', () => sincronizarChipsValorInput(inpId));
      }
    });

    // Selector múltiple de signos en modalGuardarJugada
    const multiPicker = document.getElementById('modalJugadaSignosPicker');
    if (multiPicker) {
      multiPicker.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-multi-signo]');
        if (!btn) return;
        const signo = btn.getAttribute('data-multi-signo');
        if (!signo) return;
        const lista = Array.isArray(state.jugadas.modalSignosSeleccionados)
          ? state.jugadas.modalSignosSeleccionados
          : [];
        const idx = lista.findIndex(it => it.signo === signo);
        if (idx >= 0) {
          if (lista.length <= 1) {
            mostrarToast('Debe haber al menos un signo seleccionado.', 'info');
            return;
          }
          lista.splice(idx, 1);
        } else {
          lista.push({ signo, valor: state.jugadas.modalValorPorDefecto || 1000 });
        }
        state.jugadas.modalSignosSeleccionados = lista;
        renderMultiSignoModal();
      });
    }

    // Botones "Aplicar a todos" ($500..$5.000) en modo multi-signo
    document.querySelectorAll('[data-multi-val-all]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = parseInt(btn.getAttribute('data-multi-val-all') || '1000', 10) || 1000;
        state.jugadas.modalValorPorDefecto = val;
        if (Array.isArray(state.jugadas.modalSignosSeleccionados)) {
          state.jugadas.modalSignosSeleccionados.forEach(it => { it.valor = val; });
        }
        renderMultiSignoModal();
      });
    });

    // Eventos por fila de signo (cambiar valor individual, preset rápido o quitar)
    const multiRows = document.getElementById('modalJugadaSignosRows');
    if (multiRows) {
      multiRows.addEventListener('click', (e) => {
        const btnPreset = e.target.closest('[data-row-preset]');
        if (btnPreset) {
          const sig = btnPreset.getAttribute('data-row-signo');
          const val = parseInt(btnPreset.getAttribute('data-row-preset') || '1000', 10) || 1000;
          const item = (state.jugadas.modalSignosSeleccionados || []).find(it => it.signo === sig);
          if (item) {
            item.valor = val;
            state.jugadas.modalValorPorDefecto = val;
            renderMultiSignoModal();
          }
          return;
        }
        const btnRm = e.target.closest('[data-row-remove]');
        if (btnRm) {
          const sig = btnRm.getAttribute('data-row-remove');
          const lista = state.jugadas.modalSignosSeleccionados || [];
          if (lista.length <= 1) return;
          state.jugadas.modalSignosSeleccionados = lista.filter(it => it.signo !== sig);
          renderMultiSignoModal();
        }
      });

      const onRowValChange = (e) => {
        const inp = e.target.closest('[data-row-val-input]');
        if (!inp) return;
        const sig = inp.getAttribute('data-row-val-input');
        const val = parseInt(inp.value || '0', 10) || 0;
        const item = (state.jugadas.modalSignosSeleccionados || []).find(it => it.signo === sig);
        if (item) {
          item.valor = val;
          if (val >= 100) state.jugadas.modalValorPorDefecto = val;
          const row = inp.closest('.multi-signo-row');
          if (row) {
            row.querySelectorAll('[data-row-preset]').forEach(b => {
              b.classList.toggle('active', parseInt(b.getAttribute('data-row-preset'), 10) === val);
            });
          }
          const countEl = document.getElementById('modalJugadaMultiCount');
          const lista = state.jugadas.modalSignosSeleccionados || [];
          const total = lista.reduce((acc, it) => acc + (parseInt(it.valor, 10) || 0), 0);
          if (countEl) countEl.textContent = `${lista.length} signo${lista.length === 1 ? '' : 's'} · $${total.toLocaleString('es-CO')}`;
          actualizarPreviewLineaModal();
        }
      };
      multiRows.addEventListener('input', onRowValChange);
      multiRows.addEventListener('change', onRowValChange);
    }

    const enviarComodinDesdeModal = (motorForzado) => {
      const motor = motorForzado || state.jugadas.modalComodinMotor;
      const numEl = document.getElementById('modalJugadaNumero');
      const num = ((numEl && numEl.value) || '').replace(/[^0-9]/g, '');
      if (!motor || motor === 'todos' || num.length !== 4) return;
      if (motor === 'oro') {
        state.secuencial.randomBaseOverride = num;
        state.secuencial.randomCifras = { d1: null, d2: null, d3: null, d4: null };
        actualizarPreviewFichero();
        mostrarToast(`Comodín Oro fijado con base #${num}`, 'success');
      } else if (motor === 'diamante' || motor === 'platino') {
        const stKey = motor === 'diamante' ? 'diamanteComodin' : 'platinoComodin';
        if (state.secuencial[stKey]) {
          state.secuencial[stKey].baseOverride = num;
          state.secuencial[stKey].cifras = { d1: null, d2: null, d3: null, d4: null };
        }
        actualizarPreviewComodinMotor(motor);
        const lbl = motor === 'diamante' ? 'Diamante' : 'Platino';
        mostrarToast(`Comodín ${lbl} fijado con base #${num}`, 'success');
      }
      cerrarModalGuardarJugada();
    };
    window.__enviarComodinDesdeModal = enviarComodinDesdeModal;
    const btnModalEnvCom = document.getElementById('btnModalEnviarComodin');
    if (btnModalEnvCom) {
      btnModalEnvCom.addEventListener('click', () => {
        const m = state.jugadas.modalComodinMotor;
        enviarComodinDesdeModal(m === 'todos' ? 'oro' : m);
      });
    }
    const btnVerVec = document.getElementById('btnModalVerVecinos');
    if (btnVerVec) {
      btnVerVec.addEventListener('click', () => {
        const numEl = document.getElementById('modalJugadaNumero');
        const num = ((numEl && numEl.value) || '').replace(/[^0-9]/g, '');
        if (num.length === 4) {
          cerrarModalGuardarJugada();
          state.vecinos.query = num;
          state.vecinos.subTab = 'num';
          const inp = document.getElementById('inputVecinos');
          if (inp) inp.value = num;
          setTab('vecinos');
        }
      });
    }

    const form = document.getElementById('formGuardarJugada');
    if (form) form.addEventListener('submit', guardarJugadaDesdeModal);

    // Filtros de Mis Jugadas
    const btnRef = document.getElementById('btnRefrescarJugadas');
    if (btnRef) {
      btnRef.addEventListener('click', async () => {
        await cargarJugadasUsuario(false);
        mostrarToast('Lista de jugadas actualizada', 'info');
      });
    }

    const fDesde = document.getElementById('jugFiltroDesde');
    const fHasta = document.getElementById('jugFiltroHasta');
    const fPatron = document.getElementById('jugFiltroPatron');
    const fLot = document.getElementById('jugFiltroLoteria');
    const fSigno = document.getElementById('jugFiltroSigno');
    const fValor = document.getElementById('jugFiltroValor');
    const fOrigen = document.getElementById('jugFiltroOrigen');
    const fEst = document.getElementById('jugFiltroEstado');
    const fSearch = document.getElementById('jugFiltroSearch');
    const btnLimpiarFiltros = document.getElementById('btnJugLimpiarFiltros');

    // Filtro inicial por defecto: fecha actual (Hoy)
    const hoyInit = fechaHoyLocalISO();
    if (!state.jugadas.filtroDesde && !state.jugadas.filtroHasta) {
      state.jugadas.filtroDesde = hoyInit;
      state.jugadas.filtroHasta = hoyInit;
    }
    if (fDesde) fDesde.value = state.jugadas.filtroDesde;
    if (fHasta) fHasta.value = state.jugadas.filtroHasta;

    const resetRangoBtns = () => {
      state.jugadas.rangoRapido = '';
      document.querySelectorAll('[data-jug-rango]').forEach(b => b.classList.remove('active'));
    };

    if (fDesde) {
      fDesde.addEventListener('change', (e) => {
        state.jugadas.filtroDesde = e.target.value || '';
        resetRangoBtns();
        renderMisJugadas();
      });
    }
    if (fHasta) {
      fHasta.addEventListener('change', (e) => {
        state.jugadas.filtroHasta = e.target.value || '';
        resetRangoBtns();
        renderMisJugadas();
      });
    }
    if (fPatron) {
      fPatron.addEventListener('input', (e) => {
        state.jugadas.filtroPatron = e.target.value.trim();
        renderMisJugadas();
      });
    }
    if (fLot) {
      fLot.addEventListener('change', (e) => {
        state.jugadas.filtroLoteria = e.target.value || 'todas';
        renderMisJugadas();
      });
    }
    if (fSigno) {
      fSigno.addEventListener('change', (e) => {
        state.jugadas.filtroSigno = e.target.value || 'todos';
        renderMisJugadas();
      });
    }
    if (fValor) {
      fValor.addEventListener('change', (e) => {
        state.jugadas.filtroValor = e.target.value || 'todos';
        renderMisJugadas();
      });
    }
    if (fOrigen) {
      fOrigen.addEventListener('change', (e) => {
        state.jugadas.filtroOrigen = e.target.value || 'todos';
        renderMisJugadas();
      });
    }
    if (fEst) {
      fEst.addEventListener('change', (e) => {
        state.jugadas.filtroEstado = e.target.value || 'todos';
        renderMisJugadas();
      });
    }
    if (fSearch) {
      fSearch.addEventListener('input', (e) => {
        state.jugadas.filtroSearch = e.target.value.trim().toLowerCase();
        renderMisJugadas();
      });
    }
    if (btnLimpiarFiltros) {
      btnLimpiarFiltros.addEventListener('click', () => {
        state.jugadas.filtroPatron = '';
        state.jugadas.filtroLoteria = 'todas';
        state.jugadas.filtroSigno = 'todos';
        state.jugadas.filtroValor = 'todos';
        state.jugadas.filtroOrigen = 'todos';
        state.jugadas.filtroEstado = 'todos';
        state.jugadas.filtroSearch = '';
        if (fPatron) fPatron.value = '';
        if (fLot) fLot.value = 'todas';
        if (fSigno) fSigno.value = 'todos';
        if (fValor) fValor.value = 'todos';
        if (fOrigen) fOrigen.value = 'todos';
        if (fEst) fEst.value = 'todos';
        if (fSearch) fSearch.value = '';
        renderMisJugadas();
      });
    }

    // Ordenamiento desde la cabecera de cada columna
    document.querySelectorAll('#tableMisJugadas thead th[data-jug-sort]').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.getAttribute('data-jug-sort');
        if (!col) return;
        if (state.jugadas.sortCol === col) {
          state.jugadas.sortDir = state.jugadas.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          state.jugadas.sortCol = col;
          state.jugadas.sortDir = (col === 'fecha_sorteo' || col === 'created_at' || col === 'valor' || col === 'acierto') ? 'desc' : 'asc';
        }
        renderMisJugadas();
      });
    });

    document.querySelectorAll('[data-jug-rango]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tipo = btn.getAttribute('data-jug-rango');
        document.querySelectorAll('[data-jug-rango]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const hoy = fechaHoyLocalISO();
        if (tipo === 'manana') {
          const manana = sumarDiasISO(hoy, 1);
          state.jugadas.filtroDesde = manana;
          state.jugadas.filtroHasta = manana;
        } else if (tipo === 'hoy') {
          state.jugadas.filtroDesde = hoy;
          state.jugadas.filtroHasta = hoy;
        } else if (tipo === 'ayer') {
          const ayer = sumarDiasISO(hoy, -1);
          state.jugadas.filtroDesde = ayer;
          state.jugadas.filtroHasta = ayer;
        } else if (tipo === 'antier') {
          const antier = sumarDiasISO(hoy, -2);
          state.jugadas.filtroDesde = antier;
          state.jugadas.filtroHasta = antier;
        } else if (tipo === '7d') {
          state.jugadas.filtroDesde = sumarDiasISO(hoy, -6);
          state.jugadas.filtroHasta = '';
        } else if (tipo === 'mes') {
          state.jugadas.filtroDesde = hoy.slice(0, 8) + '01';
          state.jugadas.filtroHasta = '';
        } else {
          state.jugadas.filtroDesde = '';
          state.jugadas.filtroHasta = '';
        }
        if (fDesde) fDesde.value = state.jugadas.filtroDesde;
        if (fHasta) fHasta.value = state.jugadas.filtroHasta;
        state.jugadas.rangoRapido = tipo || '';
        renderMisJugadas();
      });
    });

    // Control para contraer/expandir el panel Exportador TXT
    const btnToggleExp = document.getElementById('btnToggleExportPanel');
    try {
      if (localStorage.getItem('astro_jug_export_collapsed') === '1') {
        state.jugadas.exportCollapsed = true;
      }
    } catch (e) {}
    applyExportPanelCollapsed(state.jugadas.exportCollapsed, false);
    if (btnToggleExp) {
      btnToggleExp.addEventListener('click', () => {
        applyExportPanelCollapsed(!state.jugadas.exportCollapsed, true);
      });
    }

    // Selección masiva y borrado
    const chkAll = document.getElementById('chkJugadasAll');
    if (chkAll) {
      chkAll.addEventListener('change', () => {
        const visibles = obtenerJugadasFiltradasConEval();
        if (chkAll.checked) {
          visibles.forEach(x => state.jugadas.selectedIds.add(x.jugada.id));
        } else {
          visibles.forEach(x => state.jugadas.selectedIds.delete(x.jugada.id));
        }
        renderMisJugadas();
      });
    }

    const btnSelVis = document.getElementById('btnJugSelVisibles');
    if (btnSelVis) {
      btnSelVis.addEventListener('click', () => {
        obtenerJugadasFiltradasConEval().forEach(x => state.jugadas.selectedIds.add(x.jugada.id));
        renderMisJugadas();
      });
    }

    const btnSelPend = document.getElementById('btnJugSelPendientes');
    if (btnSelPend) {
      btnSelPend.addEventListener('click', () => {
        state.jugadas.selectedIds.clear();
        obtenerJugadasFiltradasConEval().forEach(x => {
          if (x.evalRes.estado === 'pendiente') state.jugadas.selectedIds.add(x.jugada.id);
        });
        renderMisJugadas();
      });
    }

    const btnLimpiar = document.getElementById('btnJugLimpiarSel');
    if (btnLimpiar) {
      btnLimpiar.addEventListener('click', () => {
        state.jugadas.selectedIds.clear();
        renderMisJugadas();
      });
    }

    const btnCambiarValSel = document.getElementById('btnJugCambiarValorSel');
    if (btnCambiarValSel) {
      btnCambiarValSel.addEventListener('click', () => {
        const ids = state.jugadas.selectedIds;
        if (!ids || !ids.size) {
          mostrarToast('Selecciona al menos una jugada para cambiarle el precio.', 'info');
          return;
        }
        const seleccionadas = (state.jugadas.items || []).filter(j => ids.has(j.id));
        abrirModalCambiarValorLote(seleccionadas);
      });
    }

    const modalValLote = document.getElementById('modalCambiarValorLote');
    const btnCerrarValLote = document.getElementById('btnCerrarModalValorLote');
    const btnCancelarValLote = document.getElementById('btnCancelarModalValorLote');
    const formValLote = document.getElementById('formCambiarValorLote');
    const inpValLote = document.getElementById('modalValorLoteInput');
    if (btnCerrarValLote) btnCerrarValLote.addEventListener('click', cerrarModalCambiarValorLote);
    if (btnCancelarValLote) btnCancelarValLote.addEventListener('click', cerrarModalCambiarValorLote);
    if (modalValLote) {
      modalValLote.addEventListener('click', (e) => {
        if (e.target === modalValLote) cerrarModalCambiarValorLote();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalValLote && modalValLote.style.display !== 'none') {
        cerrarModalCambiarValorLote();
      }
    });
    if (inpValLote) {
      inpValLote.addEventListener('input', actualizarPreviewValorLote);
      inpValLote.addEventListener('change', actualizarPreviewValorLote);
    }
    document.querySelectorAll('.jug-lote-val-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        if (inpValLote) {
          inpValLote.value = btn.getAttribute('data-lote-val') || '1000';
          actualizarPreviewValorLote();
        }
      });
    });
    if (formValLote) formValLote.addEventListener('submit', confirmarCambiarValorLote);

    const btnCambiarFechaSel = document.getElementById('btnJugCambiarFechaSel');
    if (btnCambiarFechaSel) {
      btnCambiarFechaSel.addEventListener('click', () => {
        const ids = state.jugadas.selectedIds;
        if (!ids || !ids.size) {
          mostrarToast('Selecciona al menos una jugada para cambiarle la fecha.', 'info');
          return;
        }
        const seleccionadas = (state.jugadas.items || []).filter(j => ids.has(j.id));
        abrirModalCambiarFechaLote(seleccionadas);
      });
    }

    const modalFechaLote = document.getElementById('modalCambiarFechaLote');
    const btnCerrarFechaLote = document.getElementById('btnCerrarModalFechaLote');
    const btnCancelarFechaLote = document.getElementById('btnCancelarModalFechaLote');
    const formFechaLote = document.getElementById('formCambiarFechaLote');
    const inpFechaLote = document.getElementById('modalFechaLoteInput');
    if (btnCerrarFechaLote) btnCerrarFechaLote.addEventListener('click', cerrarModalCambiarFechaLote);
    if (btnCancelarFechaLote) btnCancelarFechaLote.addEventListener('click', cerrarModalCambiarFechaLote);
    if (modalFechaLote) {
      modalFechaLote.addEventListener('click', (e) => {
        if (e.target === modalFechaLote) cerrarModalCambiarFechaLote();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalFechaLote && modalFechaLote.style.display !== 'none') {
        cerrarModalCambiarFechaLote();
      }
    });
    if (inpFechaLote) {
      inpFechaLote.addEventListener('input', actualizarPreviewFechaLote);
      inpFechaLote.addEventListener('change', actualizarPreviewFechaLote);
    }
    document.querySelectorAll('.jug-lote-fecha-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        if (inpFechaLote) {
          const off = parseInt(btn.getAttribute('data-lote-fecha-offset') || '0', 10) || 0;
          inpFechaLote.value = sumarDiasISO(fechaHoyLocalISO(), off);
          actualizarPreviewFechaLote();
        }
      });
    });
    if (formFechaLote) formFechaLote.addEventListener('submit', confirmarCambiarFechaLote);

    const btnCopiarSel = document.getElementById('btnJugCopiarSel');
    if (btnCopiarSel) {
      btnCopiarSel.addEventListener('click', () => {
        const ids = state.jugadas.selectedIds;
        if (!ids || !ids.size) {
          mostrarToast('Selecciona al menos una jugada (fecha actual o anterior) para copiar.', 'info');
          return;
        }
        const seleccionadas = (state.jugadas.items || []).filter(j => ids.has(j.id));
        abrirModalCopiarJugadas(seleccionadas, { fromBulk: true });
      });
    }

    const modalCopiar = document.getElementById('modalCopiarJugadas');
    const btnCerrarCopiar = document.getElementById('btnCerrarModalCopiar');
    const btnCancelarCopiar = document.getElementById('btnCancelarModalCopiar');
    const formCopiar = document.getElementById('formCopiarJugadas');
    const chipsCopiar = document.getElementById('modalCopiarChips');
    if (btnCerrarCopiar) btnCerrarCopiar.addEventListener('click', cerrarModalCopiarJugadas);
    if (btnCancelarCopiar) btnCancelarCopiar.addEventListener('click', cerrarModalCopiarJugadas);
    if (modalCopiar) {
      modalCopiar.addEventListener('click', (e) => {
        if (e.target === modalCopiar) cerrarModalCopiarJugadas();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalCopiar && modalCopiar.style.display !== 'none') {
        cerrarModalCopiarJugadas();
      }
    });
    if (chipsCopiar) {
      chipsCopiar.addEventListener('click', (e) => {
        const rm = e.target.closest('[data-copy-remove]');
        if (!rm || !state.jugadas.copyPending) return;
        const idx = parseInt(rm.getAttribute('data-copy-remove'), 10);
        if (!isNaN(idx)) {
          state.jugadas.copyPending.items.splice(idx, 1);
          renderChipsModalCopiar();
        }
      });
    }
    if (formCopiar) formCopiar.addEventListener('submit', confirmarCopiaJugadas);

    const btnDelSel = document.getElementById('btnJugEliminarSel');
    if (btnDelSel) {
      btnDelSel.addEventListener('click', async () => {
        const ids = Array.from(state.jugadas.selectedIds);
        if (!ids.length) {
          mostrarToast('Selecciona al menos una jugada para eliminar.', 'info');
          return;
        }
        try {
          const res = await apiFetch('/api/jugadas/eliminar_lote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.detail || 'Error al eliminar');
          const idSet = new Set(ids);
          state.jugadas.items = state.jugadas.items.filter(j => !idSet.has(j.id));
          state.jugadas.selectedIds.clear();
          actualizarBadgeJugadas();
          renderMisJugadas();
          mostrarToast(`Se eliminaron ${data.eliminados || ids.length} jugadas.`, 'success');
        } catch (err) {
          mostrarToast(`No se pudieron eliminar: ${err.message}`, 'error');
        }
      });
    }

    // Delegación en la tabla (checkboxes individuales y botón borrar)
    const tbody = document.getElementById('tbodyMisJugadas');
    if (tbody) {
      tbody.addEventListener('change', (e) => {
        const chk = e.target.closest('.chk-jugada-row');
        if (!chk) return;
        const id = chk.getAttribute('data-jug-id');
        if (!id) return;
        if (chk.checked) state.jugadas.selectedIds.add(id);
        else state.jugadas.selectedIds.delete(id);
        renderMisJugadas();
      });

      tbody.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('[data-jug-edit]');
        if (editBtn) {
          const id = editBtn.getAttribute('data-jug-edit');
          const jugada = (state.jugadas.items || []).find(j => j.id === id);
          if (jugada) abrirModalEditarJugada(jugada);
          return;
        }

        const copyBtn = e.target.closest('[data-jug-copy]');
        if (copyBtn) {
          const id = copyBtn.getAttribute('data-jug-copy');
          const jugada = (state.jugadas.items || []).find(j => j.id === id);
          if (jugada) abrirModalCopiarJugadas([jugada], { fromBulk: false });
          return;
        }

        const delBtn = e.target.closest('[data-jug-del]');
        if (!delBtn) return;
        const id = delBtn.getAttribute('data-jug-del');
        if (!id) return;
        try {
          const res = await apiFetch(`/api/jugadas/${encodeURIComponent(id)}`, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok || !data.ok) throw new Error(data.detail || 'Error al eliminar');
          state.jugadas.items = state.jugadas.items.filter(j => j.id !== id);
          state.jugadas.selectedIds.delete(id);
          actualizarBadgeJugadas();
          renderMisJugadas();
          mostrarToast('Jugada eliminada.', 'info');
        } catch (err) {
          mostrarToast(`Error eliminando jugada: ${err.message}`, 'error');
        }
      });
    }

    // Inicializar eventos del Generador Personal y del Envío de Bloques Completos
    setupCustomPredictorAndLoteEvents();
  }

  // ============================================================================
  // 11B. GENERADOR PERSONAL (TU NÚMERO + PREDICTOR) & ENVÍO DE BLOQUES COMPLETOS
  // ============================================================================
  async function guardarLoteJugadasAPI(jugadasPayload) {
    const res = await apiFetch('/api/jugadas/lote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jugadas: jugadasPayload })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.detail || data.error || 'No se pudo guardar el bloque');
    }
    const nuevas = Array.isArray(data.jugadas) ? data.jugadas : [];
    const omitidas = Number(data.omitidas || 0);
    let infoVis = { filtroFechaAjustado: false, visiblesNuevas: 0, ocultasPorOtrosFiltros: 0, fechaFiltroActual: '' };
    if (nuevas.length) {
      infoVis = incorporarJugadasGuardadasEnEstado(nuevas, { ajustarFiltro: true });
    } else {
      actualizarBadgeJugadas();
    }
    return { jugadas: nuevas, omitidas, ...infoVis };
  }

  function historialRapidoNumero(sorteos, num4) {
    let freq = 0;
    let ultimoIdx = -1;
    let ultimaFecha = '';
    for (let i = 0; i < sorteos.length; i++) {
      if (sorteos[i].n === num4) {
        freq++;
        if (ultimoIdx === -1) {
          ultimoIdx = i;
          ultimaFecha = sorteos[i].f;
        }
      }
    }
    if (freq === 0) return 'Inédito en histórico (0 salidas)';
    return `${freq} salida(s) · última hace ${ultimoIdx} sorteos (${ultimaFecha})`;
  }

  // ============================================================================
  // 12. CREADOR PERSONAL (TU NÚMERO + PREDICTOR) Y ENVÍO DE BLOQUES DESDE PREDICTORES
  // ============================================================================

  function combinarNumeroConPredictor(numeroBase, predictorId, loteria) {
    const numU = String(numeroBase || '').replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
    const u = [0, 1, 2, 3].map(k => parseInt(numU[k], 10));
    const lot = (loteria === 'sol') ? 'sol' : 'luna';
    const sorteos = (state.data && Array.isArray(state.data[lot]) && state.data[lot].length)
      ? state.data[lot]
      : obtenerSorteosActivosBase();

    if (!sorteos || sorteos.length < 10) return null;

    // Signos más maduros (JEV) como respaldo
    let signosTop = ['Aries', 'Leo', 'Escorpion', 'Libra'];
    if (typeof AstroEngine.computePronosticosJEVSignos === 'function') {
      const jevS = AstroEngine.computePronosticosJEVSignos(sorteos);
      if (jevS && jevS.length >= 4) signosTop = jevS.slice(0, 4).map(x => x.signo);
    }

    let predNombre = 'Predictor Secuencial';
    let predNum = '0000';
    let altNum = '0000';
    let top2C = '00';
    let saltos = [1, 2, 3, 4];
    let topPos = [0, 0, 0, 0];
    let runnerPos = [1, 1, 1, 1];
    let detalleMotor = '';

    if (predictorId === 'secuencial') {
      predNombre = 'Predictor Secuencial';
      const sec = AstroEngine.computePredictorSecuencial(sorteos, 0, 7);
      const conv = AstroEngine.computeConvergenciaEntropica(sorteos, 0) || [];
      predNum = (sec && sec.consolidado) ? sec.consolidado.numeroEstrella : sorteos[0].n;
      altNum = (conv.length > 0) ? conv[0].numero : ((sec && sec.consolidado.alternativos[0]) || predNum);
      top2C = (sec && sec.consolidado.top2CFinal) ? sec.consolidado.top2CFinal.par : predNum.slice(2, 4);
      if (sec && sec.posiciones) {
        topPos = sec.posiciones.map(p => p.topPick.digit);
        runnerPos = sec.posiciones.map(p => p.runnerUp.digit);
      }
      if (conv.length >= 4) {
        signosTop = conv.slice(0, 4).map(x => x.signo || signosTop[0]);
      }
      const ult = sorteos[0].d || [0, 0, 0, 0];
      saltos = topPos.map((d, k) => (d - ult[k] + 10) % 10);
      detalleMotor = `Estrella #${predNum} · Terminal 2C más repetido: *${top2C}`;
    } else if (predictorId === 'polinomico' && window.AstroPolynomial) {
      predNombre = 'Predictor Polinómico (5 Fórmulas)';
      const poly = window.AstroPolynomial.computePredictorPolinomico(sorteos, 0, 5);
      const f5 = poly.predicciones.find(p => p.id === 'f5') || poly.predicciones[0];
      const best = poly.predicciones.find(p => p.esMejorBacktest) || poly.predicciones[1] || f5;
      predNum = f5.numero;
      altNum = best.numero !== predNum ? best.numero : poly.numeroConsenso;
      top2C = predNum.slice(2, 4);
      topPos = f5.digitos.slice();
      runnerPos = best.digitos.slice();
      saltos = f5.saltos.slice();
      detalleMotor = `F5 Híbrida #${f5.numero} · Consenso #${poly.numeroConsenso} · Saltos +${saltos.join(',+')}`;
    } else if (predictorId === 'adaptativo' && window.AstroAdaptive) {
      predNombre = 'Adaptativo & Semanal (10 Expertos)';
      const otra = state.data ? (lot === 'luna' ? state.data.sol : state.data.luna) : null;
      const adp = window.AstroAdaptive.compute(sorteos, { targetIdx: 0, loteria: lot, otra, horizonte: 7 });
      predNum = adp.numeroEstrella;
      altNum = (adp.top4C && adp.top4C[1]) ? adp.top4C[1].numero : predNum;
      top2C = (adp.top2C && adp.top2C[0]) ? adp.top2C[0].par : predNum.slice(2, 4);
      topPos = adp.posiciones.map(p => p.ranking[0].digit);
      runnerPos = adp.posiciones.map(p => p.ranking[1].digit);
      if (adp.signo && adp.signo.ranking.length >= 4) {
        signosTop = adp.signo.ranking.slice(0, 4).map(x => x.signo);
      }
      const ult = sorteos[0].d || [0, 0, 0, 0];
      saltos = topPos.map((d, k) => (d - ult[k] + 10) % 10);
      detalleMotor = `Ensamble #${predNum} · Top 2C: *${top2C} · Contexto diario activo`;
    } else if (predictorId === 'quant' && window.AstroQuant) {
      predNombre = 'Lab Cuantitativo (ML)';
      let q = (state.quant && state.quant.data && state.loteria === lot) ? state.quant.data : null;
      if (!q) {
        q = window.AstroQuant.computeFallbackJS(sorteos, lot, 300);
      }
      const tickets = (q && q.cartera && q.cartera.diversificada && q.cartera.diversificada.tickets) || [];
      predNum = tickets[0] ? tickets[0].numero : sorteos[0].n;
      altNum = tickets[1] ? tickets[1].numero : predNum;
      top2C = tickets[0] ? tickets[0].t2 : predNum.slice(2, 4);
      topPos = predNum.split('').map(Number);
      runnerPos = altNum.split('').map(Number);
      if (tickets.length >= 4) {
        signosTop = tickets.slice(0, 4).map(t => t.signo || signosTop[0]);
      }
      const ult = sorteos[0].d || [0, 0, 0, 0];
      saltos = topPos.map((d, k) => (d - ult[k] + 10) % 10);
      detalleMotor = `Boleto #1 Cartera ML: #${predNum} · Cobertura terminal *${top2C}`;
    } else {
      predNombre = 'Pronósticos IA (JEV + Distancias)';
      const jevIni = AstroEngine.computePronosticosJEVPrimeras(sorteos) || [];
      const jevFin = AstroEngine.computePronosticosJEV(sorteos) || [];
      const jevSig = AstroEngine.computePronosticosJEVSignos(sorteos) || [];
      const combs = AstroEngine.computeCombinacionesTop5(sorteos, jevIni, jevFin, jevSig) || [];
      const p4 = AstroEngine.computePronosticos(sorteos) || [];
      predNum = combs[0] ? combs[0].numero : (p4[0] ? p4[0].num : sorteos[0].n);
      altNum = combs[1] ? combs[1].numero : (p4[1] ? p4[1].num : predNum);
      top2C = jevFin[0] ? jevFin[0].num : predNum.slice(2, 4);
      topPos = predNum.split('').map(Number);
      runnerPos = altNum.split('').map(Number);
      if (jevSig.length >= 4) signosTop = jevSig.slice(0, 4).map(x => x.signo);
      const ult = sorteos[0].d || [0, 0, 0, 0];
      saltos = topPos.map((d, k) => (d - ult[k] + 10) % 10);
      detalleMotor = `Super Pick IA #${predNum} · Terminal JEV más maduro: *${top2C}`;
    }

    // Construir 4 posibilidades ÚNICAS combinando tu número U con el predictor
    const usados = new Set();
    const asegurarUnico = (cand, fallbackSeed) => {
      let c = String(cand).padStart(4, '0').slice(0, 4);
      let step = 0;
      while (usados.has(c) && step < 20) {
        const d = c.split('').map(Number);
        const posMod = (fallbackSeed + step) % 4;
        d[posMod] = (d[posMod] + 1 + (step % 3)) % 10;
        c = d.join('');
        step++;
      }
      usados.add(c);
      return c;
    };

    // 1. Tu número base intacto
    const c1 = asegurarUnico(numU, 0);

    // 2. Tus 2 primeras cifras + Terminal 2C más fuerte del predictor
    const cand2 = `${u[0]}${u[1]}${top2C}`;
    const c2 = asegurarUnico(cand2, 2);

    // 3. Inicio (2 primeras) del predictor + Tu cierre de 2 cifras
    const cand3 = `${predNum[0]}${predNum[1]}${u[2]}${u[3]}`;
    const c3 = asegurarUnico(cand3, 1);

    // 4. Fusión estructural/modular específica según el predictor
    let cand4 = '';
    let regla4 = '';
    if (predictorId === 'polinomico') {
      cand4 = [0, 1, 2, 3].map(k => (u[k] + saltos[k]) % 10).join('');
      regla4 = `Aplica los saltos modulares (+${saltos.join(',+')}) de F5 sobre tu base #${numU}`;
    } else if (predictorId === 'secuencial') {
      cand4 = `${u[0]}${topPos[1]}${topPos[2]}${u[3]}`;
      regla4 = `Conserva tus extremos (${u[0]}__${u[3]}) y refuerza el centro con N-gramas (${topPos[1]}${topPos[2]})`;
    } else if (predictorId === 'adaptativo') {
      cand4 = `${topPos[0]}${u[1]}${runnerPos[2]}${topPos[3]}`;
      regla4 = `Cruza tu centena (${u[1]}) con los dígitos de mayor peso del ensamble bayesiano`;
    } else if (predictorId === 'quant') {
      cand4 = `${u[0]}${altNum[1]}${altNum[2]}${u[3]}`;
      regla4 = `Integra tus extremos (${u[0]}__${u[3]}) con cobertura diversificada ML (${altNum.slice(1, 3)})`;
    } else {
      cand4 = `${u[0]}${topPos[1]}${topPos[2]}${topPos[3]}`;
      regla4 = `Conserva tu cifra inicial (${u[0]}) y proyecta 3C terminales del Super Pick IA (${predNum.slice(1)})`;
    }
    const c4 = asegurarUnico(cand4, 3);

    const posibilidades = [
      {
        rank: 1,
        numero: c1,
        titulo: 'Tu Número Base (Ancla)',
        regla: `Tu número especial tal cual lo ingresaste, evaluado contra el histórico de Astro ${lot === 'luna' ? 'Luna' : 'Sol'}.`,
        signoSugerido: signosTop[0] || 'Aries',
        historialTxt: historialRapidoNumero(sorteos, c1),
        esBase: true,
        color: '#f59e0b'
      },
      {
        rank: 2,
        numero: c2,
        titulo: 'Tu Inicio + Terminal 2C del Predictor',
        regla: `Mantiene tus 2 primeras cifras (${numU.slice(0, 2)}__) y remata con el terminal *${top2C} de ${predNombre}.`,
        signoSugerido: signosTop[1] || 'Leo',
        historialTxt: historialRapidoNumero(sorteos, c2),
        esBase: false,
        color: '#38bdf8'
      },
      {
        rank: 3,
        numero: c3,
        titulo: 'Arranque del Predictor + Tu Cierre',
        regla: `Arranca con ${predNum.slice(0, 2)}__ de ${predNombre} y conserva tu terminación especial (__${numU.slice(2, 4)}).`,
        signoSugerido: signosTop[2] || 'Escorpion',
        historialTxt: historialRapidoNumero(sorteos, c3),
        esBase: false,
        color: '#a855f7'
      },
      {
        rank: 4,
        numero: c4,
        titulo: 'Fusión Algorítmica Híbrida',
        regla: regla4,
        signoSugerido: signosTop[3] || 'Libra',
        historialTxt: historialRapidoNumero(sorteos, c4),
        esBase: false,
        color: '#10b981'
      }
    ];

    return {
      numeroBase: numU,
      predictorId,
      predNombre,
      loteria: lot,
      detalleMotor,
      posibilidades
    };
  }

  function renderCustomPredictorResultados() {
    const res = state.jugadas.customResult;
    const wrap = document.getElementById('jugCustomResultadosWrap');
    const infoEl = document.getElementById('jugCustomResumenInfo');
    const grid = document.getElementById('jugCustomCardsGrid');
    if (!wrap || !grid) return;

    if (!res) {
      renderFlatSummaryStrip('jugCustomCardsGrid', []);
      wrap.style.display = 'none';
      return;
    }

    const fecEl = document.getElementById('jugCustomFecha');
    const sigEl = document.getElementById('jugCustomSigno');
    const valEl = document.getElementById('jugCustomValor');
    const fechaSel = (fecEl && fecEl.value) || fechaHoyLocalISO();
    const signoModo = (sigEl && sigEl.value) || 'TODOS';
    const valorSel = parseInt((valEl && valEl.value) || '1000', 10) || 1000;

    renderFlatSummaryStrip(
      'jugCustomCardsGrid',
      (res.posibilidades || []).map(p => ({
        numero: p.numero,
        signo: signoModo === 'SUGERIDO' ? p.signoSugerido : signoModo,
        fecha: fechaSel,
        origen: `Tu Número + ${res.predNombre}`
      })),
      { label: 'Bloque (4):' }
    );

    wrap.style.display = 'block';
    if (infoEl) {
      infoEl.innerHTML = `Base <strong class="col-mono" style="color:var(--accent-amber);">#${res.numeroBase}</strong> combinada con <strong>${res.predNombre}</strong> (${res.loteria === 'luna' ? 'Astro Luna' : 'Astro Sol'}) &bull; <span>${res.detalleMotor}</span>`;
    }

    grid.innerHTML = res.posibilidades.map((p, idx) => {
      const signoFinal = signoModo === 'SUGERIDO' ? p.signoSugerido : signoModo;
      return `
        <div class="custom-pred-card ${p.esBase ? 'is-base' : ''}" style="border-top-color:${p.color};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;">
            <span class="badge ${p.esBase ? 'badge-warning' : 'badge-primary'}" style="font-size:0.68rem;">#${p.rank} ${p.titulo}</span>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
            <span class="custom-pred-card-num pred-save-trigger" data-save-num="${p.numero}" data-save-signo="${signoFinal}" data-save-fecha="${fechaSel}" data-save-loteria="${res.loteria}" data-save-origen="Tu Número + ${res.predNombre}" title="Clic para ajustar y guardar #${p.numero}" style="color:${p.color};">${p.numero}</span>
            <span class="badge" style="font-size:0.72rem;">${signoFinal === 'TODOS' ? 'TODOS' : renderSignoWithIcon(signoFinal, 13)}</span>
          </div>
          <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.35;">${p.regla}</div>
          <div style="font-size:0.7rem;color:var(--text-dim);font-family:var(--font-mono);margin-top:auto;">${p.historialTxt}</div>
          <button type="button" class="btn-action" data-custom-save-one="${idx}" style="font-size:0.75rem;justify-content:center;margin-top:0.25rem;">
            💾 Guardar #${p.numero} ($${valorSel.toLocaleString()})
          </button>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('[data-custom-save-one]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = parseInt(btn.getAttribute('data-custom-save-one'), 10);
        const p = res.posibilidades[idx];
        if (!p) return;
        const signoFinal = signoModo === 'SUGERIDO' ? p.signoSugerido : signoModo;
        let fechaFinal = fechaSel;
        if (requiereAvisoPost10PM(fechaFinal)) {
          const decision = await pedirConfirmacionPost10PM(fechaFinal, 1);
          if (decision === 'cancelar') return;
          if (decision === 'manana') {
            fechaFinal = sumarDiasISO(fechaHoyLocalISO(), 1);
            if (fecEl) fecEl.value = fechaFinal;
          }
        }
        btn.disabled = true;
        try {
          const resLote = await guardarLoteJugadasAPI([{
            loteria: res.loteria,
            fecha_sorteo: fechaFinal,
            numero: p.numero,
            signo: signoFinal,
            valor: valorSel,
            origen: `Tu Número + ${res.predNombre}`
          }]);
          if (resLote.jugadas.length === 0 && resLote.omitidas > 0) {
            mostrarToast(`La jugada #${p.numero} (${signoFinal} · ${fechaFinal}) ya existe en Mis Jugadas (no se duplicó).`, 'info');
          } else {
            mostrarToast(`Jugada #${p.numero} (${signoFinal} · ${fechaFinal}) guardada en Mis Jugadas`, 'success');
          }
        } catch (err) {
          mostrarToast(`Error guardando jugada: ${err.message}`, 'error');
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  function obtenerBloquePredictor(tipoBloque) {
    const lotDef = state.loteria === 'sol' ? 'sol' : 'luna';
    const hoy = fechaHoyLocalISO();
    const ultBase = (obtenerSorteosFiltrados()[0] && obtenerSorteosFiltrados()[0].n) || '0000';

    if (tipoBloque === 'pronosticos_top5') {
      const combs = (state.calculos.combinacionesTop5 || []).slice(0, 5);
      const mP = state.pronosticos.modo || 'numeros';
      const bP = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || ultBase;
      return {
        titulo: `Pronósticos IA${mP === 'base10' ? ' Base 10' : ''} — Super Picks Top 5`,
        origen: mP === 'base10' ? 'Pronósticos IA Base 10 (Top 5)' : 'Pronósticos IA (Top 5)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'SUGERIDO',
        items: combs.map(c => {
          const p = proyectarNumSiBase10(c.numero, bP, mP);
          return { numero: p.numero, signo: c.signo || 'TODOS', fecha: hoy, tag: p.db10 ? `Δ${p.db10}` : '' };
        })
      };
    }
    if (tipoBloque === 'pronosticos_4c') {
      const proms = (state.calculos.pronosticos || []).slice(0, 8);
      const mP = state.pronosticos.modo || 'numeros';
      const bP = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || ultBase;
      return {
        titulo: `Pronósticos IA${mP === 'base10' ? ' Base 10' : ''} — Proyecciones 4C (${proms.length})`,
        origen: mP === 'base10' ? 'Pronósticos IA Base 10 (4C)' : 'Pronósticos IA (4C)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        items: proms.map(p => {
          const pr = proyectarNumSiBase10(p.num, bP, mP);
          return { numero: pr.numero, signo: 'TODOS', fecha: hoy, tag: pr.db10 ? `Δ${pr.db10}` : '' };
        })
      };
    }
    if (tipoBloque === 'secuencial_base') {
      const sec = state.calculos.secuencial;
      if (!sec || !sec.consolidado) return null;
      const mS = state.secuencial.modo || 'numeros';
      const bS = (state.calculos.secuencialBaseSorteo && state.calculos.secuencialBaseSorteo.n) || ultBase;
      const nums = [sec.consolidado.numeroEstrella].concat((sec.consolidado.alternativos || []).slice(0, 3));
      return {
        titulo: `Predictor Secuencial${mS === 'base10' ? ' Base 10' : ''} — Bloque Base (Estrella + 3 Alt.)`,
        origen: mS === 'base10' ? 'Predictor Secuencial Base 10 (Bloque)' : 'Predictor Secuencial (Bloque)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        items: nums.map(n => {
          const pr = proyectarNumSiBase10(n, bS, mS);
          return { numero: pr.numero, signo: 'TODOS', fecha: hoy, tag: pr.db10 ? `Δ${pr.db10}` : '' };
        })
      };
    }
    if (tipoBloque === 'secuencial_top8') {
      const top8 = (state.calculos.top8Convergencia || []).slice(0, 8);
      const mS = state.secuencial.modo || 'numeros';
      const bS = (state.calculos.secuencialBaseSorteo && state.calculos.secuencialBaseSorteo.n) || ultBase;
      return {
        titulo: `Predictor Secuencial${mS === 'base10' ? ' Base 10' : ''} — Los 8 Números de Oro (2 Bloques)`,
        origen: mS === 'base10' ? 'Secuencial Base 10 (Top 8 Oro)' : 'Secuencial (Top 8 Oro)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        valorDefecto: 1000,
        items: top8.map(item => {
          const pr = proyectarNumSiBase10(item.numero, bS, mS);
          return { numero: pr.numero, signo: item.signo || 'TODOS', fecha: hoy, tag: pr.db10 ? `Δ${pr.db10}` : '' };
        })
      };
    }
    if (tipoBloque === 'secuencial_diamante') {
      const dia = state.calculos.diamanteSecuencial;
      if (!dia || !dia.items || !dia.items.length) return null;
      const mS = state.secuencial.modo || 'numeros';
      const bS = (state.calculos.secuencialBaseSorteo && state.calculos.secuencialBaseSorteo.n) || ultBase;
      return {
        titulo: `Predictor Secuencial${mS === 'base10' ? ' Base 10' : ''} — Los 8 Números de Diamante (2 Bloques)`,
        origen: mS === 'base10' ? 'Secuencial Diamante Base 10 (Top 8)' : 'Secuencial Diamante (Top 8)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        valorDefecto: 1000,
        items: dia.items.map(item => {
          const pr = proyectarNumSiBase10(item.numero, bS, mS);
          return { numero: pr.numero, signo: item.signo || 'TODOS', fecha: hoy, tag: pr.db10 ? `Δ${pr.db10}` : `#${item.rank}` };
        })
      };
    }
    if (tipoBloque === 'secuencial_platino') {
      const pla = state.calculos.platinoSecuencial;
      if (!pla || !pla.items || !pla.items.length) return null;
      const mS = state.secuencial.modo || 'numeros';
      const bS = (state.calculos.secuencialBaseSorteo && state.calculos.secuencialBaseSorteo.n) || ultBase;
      return {
        titulo: `Predictor Secuencial${mS === 'base10' ? ' Base 10' : ''} — Los 8 Números de Platino (Pesos Online)`,
        origen: mS === 'base10' ? 'Secuencial Platino Base 10 (Top 8)' : 'Secuencial Platino (Top 8)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        valorDefecto: 1000,
        items: pla.items.map(item => {
          const pr = proyectarNumSiBase10(item.numero, bS, mS);
          return { numero: pr.numero, signo: item.signo || 'TODOS', fecha: hoy, tag: pr.db10 ? `Δ${pr.db10}` : `#${item.rank}` };
        })
      };
    }
    if (tipoBloque === 'secuencial_fusion_b10') {
      const fus = state.calculos.secuencialFusionB10;
      if (!fus || !fus.items || !fus.items.length) return null;
      return {
        titulo: 'Fusión Secuencial Normal × Base 10 (8 Resultados · 2 Bloques)',
        origen: 'Fusión Secuencial Normal×Base10',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        valorDefecto: 1000,
        items: fus.items.map(it => ({ numero: it.numero, signo: it.signo || 'TODOS', fecha: hoy, tag: `Δ${it.db10}` }))
      };
    }
    if (tipoBloque === 'secuencial_comodin') {
      const gen = generarContenidoFicheroApuestas();
      if (!gen || !gen.numEspecial) return null;
      const signoComunNorm = normalizarSignoParaCombo(gen.signoComun);
      const signosBloque = ['TODOS', 'Leo', 'Escorpion', signoComunNorm];
      return {
        titulo: `Comodín Oro #${gen.numEspecial} (Bloque de 4)`,
        origen: `Secuencial Oro (Comodín #${gen.numEspecial})`,
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'SUGERIDO',
        valorDefecto: 500,
        items: signosBloque.map(s => ({
          numero: gen.numEspecial,
          signo: s,
          fecha: hoy,
          tag: s
        }))
      };
    }
    if (tipoBloque === 'secuencial_diamante_comodin' || tipoBloque === 'secuencial_platino_comodin') {
      const motorKey = tipoBloque === 'secuencial_diamante_comodin' ? 'diamante' : 'platino';
      const gen = generarComodinParaMotor(motorKey);
      if (!gen || !gen.numEspecial) return null;
      const signoComunNorm = normalizarSignoParaCombo(gen.signoComun);
      const signosBloque = ['TODOS', 'Leo', 'Escorpion', signoComunNorm];
      return {
        titulo: `Comodín ${gen.motorLabel} #${gen.numEspecial} (Base #1: #${gen.numBase} · Bloque de 4)`,
        origen: `Secuencial ${gen.motorLabel} (Comodín #${gen.numEspecial})`,
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'SUGERIDO',
        valorDefecto: 500,
        items: signosBloque.map(s => ({
          numero: gen.numEspecial,
          signo: s,
          fecha: hoy,
          tag: s
        }))
      };
    }
    if (tipoBloque === 'polinomico_5') {
      const poly = state.calculos.polinomico;
      if (!poly || !poly.predicciones) return null;
      const mPoly = state.polinomico.modo || 'numeros';
      const bPoly = (state.calculos.polinomicoBaseSorteo && state.calculos.polinomicoBaseSorteo.n) || ultBase;
      return {
        titulo: `Predictor Polinómico${mPoly === 'base10' ? ' Base 10' : ''} — Las 5 Fórmulas (F1–F5)`,
        origen: mPoly === 'base10' ? 'Predictor Polinómico Base 10 (F1–F5)' : 'Predictor Polinómico (F1–F5)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        items: poly.predicciones.map(p => {
          const pr = proyectarNumSiBase10(p.numero, bPoly, mPoly);
          return { numero: pr.numero, signo: 'TODOS', fecha: hoy, tag: pr.db10 ? `${p.code}·Δ${pr.db10}` : p.code };
        })
      };
    }
    if (tipoBloque === 'adaptativo_top8') {
      const adp = state.calculos.adaptativo;
      if (!adp || !adp.top4C) return null;
      const mAdp = state.adaptativo.modo || 'numeros';
      const bAdp = (state.calculos.adaptativoBaseSorteo && state.calculos.adaptativoBaseSorteo.n) || ultBase;
      return {
        titulo: `Adaptativo${mAdp === 'base10' ? ' Base 10' : ''} — Top 8 Próximo Sorteo (2 Bloques)`,
        origen: mAdp === 'base10' ? 'Adaptativo Base 10 (Top 8)' : 'Adaptativo (Top 8)',
        loteria: lotDef,
        usarFechasPropias: false,
        fechaBase: adp.fechaProx || hoy,
        signoDefecto: 'TODOS',
        items: adp.top4C.slice(0, 8).map(x => {
          const pr = proyectarNumSiBase10(x.numero, bAdp, mAdp);
          return { numero: pr.numero, signo: x.signoSugerido || 'TODOS', fecha: adp.fechaProx || hoy, tag: pr.db10 ? `Δ${pr.db10}` : '' };
        })
      };
    }
    if (tipoBloque === 'adaptativo_semanal') {
      const adp = state.calculos.adaptativo;
      if (!adp || !adp.horizon || !adp.horizon.dias) return null;
      const mAdp = state.adaptativo.modo || 'numeros';
      let runBase = (state.calculos.adaptativoBaseSorteo && state.calculos.adaptativoBaseSorteo.n) || ultBase;
      return {
        titulo: `Adaptativo${mAdp === 'base10' ? ' Base 10' : ''} — Cronograma (${adp.horizon.dias.length} días)`,
        origen: mAdp === 'base10' ? `Adaptativo Base 10 (Semanal ${adp.horizon.H}d)` : `Adaptativo (Semanal ${adp.horizon.H}d)`,
        loteria: lotDef,
        usarFechasPropias: true,
        fechaBase: adp.horizon.fechaInicio || hoy,
        signoDefecto: 'SUGERIDO',
        items: adp.horizon.dias.map(d => {
          const pr = proyectarNumSiBase10(d.numero, runBase, mAdp);
          if (mAdp === 'base10') runBase = pr.numero;
          return { numero: pr.numero, signo: d.signo || 'TODOS', fecha: d.fecha, tag: pr.db10 ? `${d.dia}·Δ${pr.db10}` : d.dia };
        })
      };
    }
    if (tipoBloque === 'quant_cartera') {
      const q = state.quant && state.quant.data;
      const modo = state.quant.portfolioMode || 'diversificada';
      const modoQ = state.quant.modo || 'numeros';
      const baseQ = (state.quant.baseSorteoReal && state.quant.baseSorteoReal.n)
        || (obtenerSorteosActivosBase()[0] && obtenerSorteosActivosBase()[0].n)
        || ultBase;
      const port = q && q.cartera && (q.cartera[modo] || q.cartera.diversificada);
      if (!port || !port.tickets) return null;
      return {
        titulo: `Lab Cuantitativo${modoQ === 'base10' ? ' Base 10' : ''} — Cartera Óptima (${port.tickets.length} boletos)`,
        origen: modoQ === 'base10' ? 'Lab Cuantitativo Base 10 (Cartera)' : 'Lab Cuantitativo (Cartera)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        items: port.tickets.map(t => {
          const pr = proyectarNumSiBase10(t.numero, baseQ, modoQ);
          return { numero: pr.numero, signo: t.signo || 'TODOS', fecha: hoy, tag: pr.db10 ? `Δ${pr.db10}` : '' };
        })
      };
    }
    if (tipoBloque === 'quant_fusion4') {
      const f4 = state.quant && state.quant.fusion4;
      if (!f4 || !f4.tickets || !f4.tickets.length) return null;
      const modoQ = state.quant.modo || 'numeros';
      const baseQ = (state.quant.baseSorteoReal && state.quant.baseSorteoReal.n)
        || (obtenerSorteosActivosBase()[0] && obtenerSorteosActivosBase()[0].n)
        || ultBase;
      return {
        titulo: `Bloque Élite (4)${modoQ === 'base10' ? ' Base 10' : ''} — Convergencia Entrópica × Lab Cuantitativo`,
        origen: modoQ === 'base10' ? 'Fusión Oro × Cuantitativo (Base 10)' : 'Fusión Oro × Cuantitativo',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'TODOS',
        valorDefecto: 1000,
        items: f4.tickets.map(t => {
          const pr = proyectarNumSiBase10(t.numero, baseQ, modoQ);
          return { numero: pr.numero, signo: t.signo || 'TODOS', fecha: hoy, tag: pr.db10 ? `#${t.rank}·Δ${pr.db10}` : `#${t.rank}` };
        })
      };
    }
    if (tipoBloque === 'mixto_b1' || tipoBloque === 'mixto_b2' || tipoBloque === 'mixto_b3' || tipoBloque === 'mixto_b12') {
      const mix = state.calculos && state.calculos.mixto;
      if (!mix) return null;
      if (tipoBloque === 'mixto_b1') {
        return {
          titulo: 'Predictor Mixto — Bloque 1 (8 Sin Signo · Consenso Máximo)',
          origen: 'Predictor Mixto (Bloque 1)',
          loteria: lotDef,
          usarFechasPropias: false,
          signoDefecto: 'TODOS',
          valorDefecto: 1000,
          items: mix.bloque1.map(it => ({ numero: it.numero, signo: 'TODOS', fecha: hoy, tag: `Δ${it.db10}` }))
        };
      }
      if (tipoBloque === 'mixto_b2') {
        return {
          titulo: 'Predictor Mixto — Bloque 2 (8 Sin Signo · Expansión Base 10)',
          origen: 'Predictor Mixto (Bloque 2)',
          loteria: lotDef,
          usarFechasPropias: false,
          signoDefecto: 'TODOS',
          valorDefecto: 1000,
          items: mix.bloque2.map(it => ({ numero: it.numero, signo: 'TODOS', fecha: hoy, tag: `Δ${it.db10}` }))
        };
      }
      if (tipoBloque === 'mixto_b12') {
        return {
          titulo: 'Predictor Mixto — Bloques 1 + 2 (16 Sin Signo · Cobertura 16/16)',
          origen: 'Predictor Mixto (Bloques 1+2)',
          loteria: lotDef,
          usarFechasPropias: false,
          signoDefecto: 'TODOS',
          valorDefecto: 1000,
          items: mix.bloque1.concat(mix.bloque2).map(it => ({ numero: it.numero, signo: 'TODOS', fecha: hoy, tag: `Δ${it.db10}` }))
        };
      }
      return {
        titulo: 'Predictor Mixto — Bloque 3 (8 Con Signo · Directo)',
        origen: 'Predictor Mixto (Bloque 3 Directo)',
        loteria: lotDef,
        usarFechasPropias: false,
        signoDefecto: 'SUGERIDO',
        valorDefecto: 1000,
        items: mix.bloque3.map(it => ({ numero: it.numero, signo: it.signo || 'TODOS', fecha: hoy, tag: `${it.signo}·Δ${it.db10}` }))
      };
    }
    return null;
  }

  function renderChipsModalLote() {
    const lote = state.jugadas.lotePending;
    const wrap = document.getElementById('modalLoteChips');
    const badge = document.getElementById('modalLoteCountBadge');
    const btnOk = document.getElementById('btnConfirmarGuardarLote');
    if (!lote || !wrap) return;

    const n = lote.items.length;
    const bloq = Math.ceil(n / 4);
    if (badge) badge.textContent = `${n} número(s) · ${bloq} bloque(s) de 4`;
    if (btnOk) {
      btnOk.disabled = (n === 0);
      btnOk.textContent = `💾 Guardar Bloque (${n})`;
    }

    if (!n) {
      wrap.innerHTML = '<span style="font-size:0.78rem;color:var(--text-muted);">No quedan números en este bloque.</span>';
      return;
    }

    wrap.innerHTML = lote.items.map((it, idx) => `
      <span class="lote-chip">
        <strong style="color:var(--accent-cyan);">${it.numero}</strong>
        ${it.tag ? `<span style="font-size:0.68rem;color:var(--text-muted);">${it.tag}</span>` : ''}
        ${lote.usarFechasPropias && it.fecha ? `<span style="font-size:0.68rem;color:var(--accent-amber);">${it.fecha.slice(5)}</span>` : ''}
        <button type="button" class="lote-chip-rm" data-lote-rm="${idx}" title="Quitar de este bloque">&times;</button>
      </span>
    `).join('');

    wrap.querySelectorAll('[data-lote-rm]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-lote-rm'), 10);
        if (!isNaN(idx)) {
          lote.items.splice(idx, 1);
          renderChipsModalLote();
        }
      });
    });
  }

  function abrirModalGuardarLote(tipoBloque) {
    const lote = obtenerBloquePredictor(tipoBloque);
    if (!lote || !lote.items || !lote.items.length) {
      mostrarToast('Primero genera las predicciones en esta pestaña para enviar el bloque.', 'info');
      return;
    }

    state.jugadas.lotePending = lote;
    const backdrop = document.getElementById('modalGuardarLote');
    if (!backdrop) return;

    const tit = document.getElementById('modalLoteTitle');
    const sub = document.getElementById('modalLoteSub');
    const lotEl = document.getElementById('modalLoteLoteria');
    const fecEl = document.getElementById('modalLoteFecha');
    const sigEl = document.getElementById('modalLoteSigno');
    const valEl = document.getElementById('modalLoteValor');
    const notaFec = document.getElementById('modalLoteFechasAutoNota');
    const chkFec = document.getElementById('chkModalLoteUsarFechasPropias');

    if (tit) tit.textContent = lote.titulo;
    if (sub) sub.textContent = `Origen: ${lote.origen} · Se guardarán en tu cuenta para comparar aciertos y exportar TXT`;
    if (lotEl) lotEl.value = lote.loteria || 'luna';
    if (fecEl) fecEl.value = lote.fechaBase || fechaHoyLocalISO();
    if (sigEl) sigEl.value = lote.signoDefecto || 'TODOS';
    if (valEl) valEl.value = String(lote.valorDefecto || 1000);
    sincronizarChipsValorInput('modalLoteValor');
    if (notaFec) notaFec.style.display = lote.usarFechasPropias ? 'block' : 'none';
    if (chkFec) chkFec.checked = !!lote.usarFechasPropias;

    renderChipsModalLote();
    actualizarAviso10PMInline('modalLoteFecha', 'modalLoteAviso10PM', !lote.usarFechasPropias);
    backdrop.style.display = 'flex';
  }

  function cerrarModalGuardarLote() {
    const backdrop = document.getElementById('modalGuardarLote');
    if (backdrop) backdrop.style.display = 'none';
    state.jugadas.lotePending = null;
  }

  function setupCustomPredictorAndLoteEvents() {
    // 1. Valores por defecto del generador personal
    const fecCustom = document.getElementById('jugCustomFecha');
    if (fecCustom && !fecCustom.value) fecCustom.value = fechaHoyLocalISO();
    const lotCustom = document.getElementById('jugCustomLoteria');
    if (lotCustom) lotCustom.value = state.loteria === 'sol' ? 'sol' : 'luna';

    const btnAzar = document.getElementById('btnJugCustomAzar');
    const inpNum = document.getElementById('jugCustomNumero');
    if (btnAzar && inpNum) {
      btnAzar.addEventListener('click', () => {
        const rnd = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
        inpNum.value = rnd;
      });
    }

    const btnGen = document.getElementById('btnJugCustomGenerar');
    if (btnGen) {
      btnGen.addEventListener('click', () => {
        const raw = ((inpNum && inpNum.value) || '').replace(/[^0-9]/g, '');
        if (raw.length !== 4) {
          mostrarToast('Escribe un número de 4 cifras (ej. 1402) o presiona 🎲 Azar.', 'error');
          if (inpNum) inpNum.focus();
          return;
        }
        const predSel = document.getElementById('jugCustomPredictor');
        const lotSel = document.getElementById('jugCustomLoteria');
        const res = combinarNumeroConPredictor(
          raw,
          predSel ? predSel.value : 'secuencial',
          lotSel ? lotSel.value : 'luna'
        );
        if (!res) {
          mostrarToast('Aún no hay suficientes datos históricos cargados para calcular.', 'error');
          return;
        }
        state.jugadas.customResult = res;
        renderCustomPredictorResultados();
        mostrarToast(`4 posibilidades generadas combinando #${raw} con ${res.predNombre}`, 'success');
      });
    }

    ['jugCustomFecha', 'jugCustomSigno', 'jugCustomValor'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', () => {
          if (state.jugadas.customResult) renderCustomPredictorResultados();
        });
      }
    });

    const btnGuardarBloqueCustom = document.getElementById('btnJugCustomGuardarBloque');
    if (btnGuardarBloqueCustom) {
      btnGuardarBloqueCustom.addEventListener('click', async () => {
        const res = state.jugadas.customResult;
        if (!res || !res.posibilidades || !res.posibilidades.length) return;
        const fecEl = document.getElementById('jugCustomFecha');
        const sigEl = document.getElementById('jugCustomSigno');
        const valEl = document.getElementById('jugCustomValor');
        let fechaSel = (fecEl && fecEl.value) || fechaHoyLocalISO();
        const signoModo = (sigEl && sigEl.value) || 'TODOS';
        const valorSel = parseInt((valEl && valEl.value) || '1000', 10) || 1000;

        if (requiereAvisoPost10PM(fechaSel)) {
          const decision = await pedirConfirmacionPost10PM(fechaSel, res.posibilidades.length);
          if (decision === 'cancelar') return;
          if (decision === 'manana') {
            fechaSel = sumarDiasISO(fechaHoyLocalISO(), 1);
            if (fecEl) fecEl.value = fechaSel;
          }
        }

    renderFlatSummaryStrip(
      'jugCustomCardsGrid',
      (res.posibilidades || []).map(p => ({
        numero: p.numero,
        signo: signoModo === 'SUGERIDO' ? p.signoSugerido : signoModo,
        fecha: fechaSel,
        origen: `Tu Número + ${res.predNombre}`
      })),
      { label: 'Bloque (4):' }
    );

        btnGuardarBloqueCustom.disabled = true;
        btnGuardarBloqueCustom.textContent = 'Guardando bloque...';
        try {
          const payload = res.posibilidades.map(p => ({
            loteria: res.loteria,
            fecha_sorteo: fechaSel,
            numero: p.numero,
            signo: signoModo === 'SUGERIDO' ? p.signoSugerido : signoModo,
            valor: valorSel,
            origen: `Tu Número + ${res.predNombre}`
          }));
          const resLote = await guardarLoteJugadasAPI(payload);
          if (resLote.jugadas.length === 0 && resLote.omitidas > 0) {
            mostrarToast(`Todas las jugadas (${resLote.omitidas}) ya existían para el ${fechaSel} (no se duplicaron).`, 'info');
          } else if (resLote.omitidas > 0) {
            mostrarToast(`${resLote.jugadas.length} jugada(s) guardada(s) en Mis Jugadas (${resLote.omitidas} duplicada(s) omitida(s)).`, 'success');
          } else {
            mostrarToast(`¡Bloque de ${resLote.jugadas.length} jugadas guardado en Mis Jugadas!`, 'success');
          }
        } catch (err) {
          mostrarToast(`Error guardando bloque: ${err.message}`, 'error');
        } finally {
          btnGuardarBloqueCustom.disabled = false;
          btnGuardarBloqueCustom.textContent = '💾 Guardar Bloque Completo (4) en Mis Jugadas';
        }
      });
    }

    // 2. Delegación global para botones [data-send-block] en los 5 predictores
    document.addEventListener('click', (e) => {
      const btnBlock = e.target.closest('[data-send-block]');
      if (btnBlock) {
        const tipo = btnBlock.getAttribute('data-send-block');
        if (tipo) abrirModalGuardarLote(tipo);
        return;
      }

      const btnPhoto = e.target.closest('[data-photo-block]');
      if (btnPhoto) {
        e.preventDefault();
        const tipo = btnPhoto.getAttribute('data-photo-block');
        if (tipo) descargarFotoBloque(tipo);
      }
    });

    // 3. Eventos de la Modal de Guardar Lote
    const backdropLote = document.getElementById('modalGuardarLote');
    const btnCloseLote = document.getElementById('btnCerrarModalLote');
    const btnCancelLote = document.getElementById('btnCancelarModalLote');
    if (btnCloseLote) btnCloseLote.addEventListener('click', cerrarModalGuardarLote);
    if (btnCancelLote) btnCancelLote.addEventListener('click', cerrarModalGuardarLote);
    if (backdropLote) {
      backdropLote.addEventListener('click', (e) => {
        if (e.target === backdropLote) cerrarModalGuardarLote();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdropLote && backdropLote.style.display !== 'none') {
        cerrarModalGuardarLote();
      }
    });

    const modalLoteFechaEl = document.getElementById('modalLoteFecha');
    const chkLoteFecPropiasEl = document.getElementById('chkModalLoteUsarFechasPropias');
    const onLoteFecChange = () => {
      const lote = state.jugadas.lotePending;
      const usaPropias = Boolean(lote && lote.usarFechasPropias && chkLoteFecPropiasEl && chkLoteFecPropiasEl.checked);
      actualizarAviso10PMInline('modalLoteFecha', 'modalLoteAviso10PM', !usaPropias);
    };
    if (modalLoteFechaEl) {
      modalLoteFechaEl.addEventListener('change', onLoteFecChange);
      modalLoteFechaEl.addEventListener('input', onLoteFecChange);
    }
    if (chkLoteFecPropiasEl) {
      chkLoteFecPropiasEl.addEventListener('change', onLoteFecChange);
    }

    const formLote = document.getElementById('formGuardarLote');
    if (formLote) {
      formLote.addEventListener('submit', async (e) => {
        e.preventDefault();
        const lote = state.jugadas.lotePending;
        if (!lote || !lote.items.length) return;

        const lotEl = document.getElementById('modalLoteLoteria');
        const fecEl = document.getElementById('modalLoteFecha');
        const sigEl = document.getElementById('modalLoteSigno');
        const valEl = document.getElementById('modalLoteValor');
        const chkFec = document.getElementById('chkModalLoteUsarFechasPropias');
        const btnOk = document.getElementById('btnConfirmarGuardarLote');

        const loteria = (lotEl && lotEl.value === 'sol') ? 'sol' : 'luna';
        let fechaComun = (fecEl && fecEl.value) || fechaHoyLocalISO();
        const usarFechasPropias = Boolean(lote.usarFechasPropias && chkFec && chkFec.checked);
        const signoModo = (sigEl && sigEl.value) || 'TODOS';
        const valor = parseInt((valEl && valEl.value) || '1000', 10) || 1000;

        if (!usarFechasPropias && requiereAvisoPost10PM(fechaComun)) {
          const decision = await pedirConfirmacionPost10PM(fechaComun, lote.items.length);
          if (decision === 'cancelar') return;
          if (decision === 'manana') {
            fechaComun = sumarDiasISO(fechaHoyLocalISO(), 1);
            if (fecEl) fecEl.value = fechaComun;
            actualizarAviso10PMInline('modalLoteFecha', 'modalLoteAviso10PM', true);
          }
        }

        const payload = lote.items.map(it => ({
          loteria,
          fecha_sorteo: (usarFechasPropias && it.fecha) ? it.fecha : fechaComun,
          numero: String(it.numero).padStart(4, '0').slice(0, 4),
          signo: signoModo === 'SUGERIDO' ? normalizarSignoParaCombo(it.signo) : normalizarSignoParaCombo(signoModo),
          valor,
          origen: lote.origen
        }));

        if (btnOk) { btnOk.disabled = true; btnOk.textContent = 'Guardando bloque...'; }
        try {
          const resLote = await guardarLoteJugadasAPI(payload);
          cerrarModalGuardarLote();
          const notaFiltro = resLote.ocultasPorOtrosFiltros > 0
            ? ' · (algunas ocultas por filtros activos en Mis Jugadas)'
            : (resLote.filtroFechaAjustado ? ` · filtro ajustado a ${resLote.fechaFiltroActual}` : '');
          if (resLote.jugadas.length === 0 && resLote.omitidas > 0) {
            mostrarToast(`Todas las jugadas del bloque (${resLote.omitidas}) ya existían para esa fecha (no se duplicaron).`, 'info');
          } else if (resLote.omitidas > 0) {
            mostrarToast(`${resLote.jugadas.length} jugada(s) enviada(s) a Mis Jugadas (${resLote.omitidas} duplicada(s) omitida(s))${notaFiltro}.`, 'success');
          } else {
            mostrarToast(`¡Bloque de ${resLote.jugadas.length} jugadas enviado a Mis Jugadas${notaFiltro}!`, 'success');
          }
        } catch (err) {
          mostrarToast(`Error guardando bloque: ${err.message}`, 'error');
        } finally {
          if (btnOk) { btnOk.disabled = false; btnOk.textContent = `💾 Guardar Bloque (${payload.length})`; }
        }
      });
    }
  }

  function construirPayloadFotoBloque(tipoBloque) {
    const lotLabel = state.loteria === 'luna'
      ? 'Astro Luna'
      : (state.loteria === 'sol' ? 'Astro Sol' : 'Combinado');
    const sorteos = obtenerSorteosFiltrados();
    const ult = sorteos && sorteos.length ? sorteos[0] : null;
    const fechaTag = fechaHoyLocalISO();
    const baseStr = ult
      ? `Último sorteo base: #${ult.n} ${ult.s || ''} (${formatearFechaHumana(ult.f)})`
      : `Fecha: ${formatearFechaHumana(fechaTag)}`;

    const ultBaseNum = ult ? ult.n : '0000';

    if (tipoBloque === 'secuencial_base') {
      const sec = state.calculos.secuencial;
      if (!sec || !sec.consolidado) return null;
      const cons = sec.consolidado;
      const mS = state.secuencial.modo || 'numeros';
      const esB10 = mS === 'base10';
      const baseSecReal = state.calculos.secuencialBaseSorteo || ult;
      const bNum = (baseSecReal && baseSecReal.n) || ultBaseNum;
      const modoTxt = sec.esBacktest && baseSecReal
        ? `Simulación${esB10 ? ' Base 10' : ''} · Base #${bNum} (${baseSecReal.f})`
        : (baseSecReal ? `En Vivo${esB10 ? ' Base 10' : ''} · Base #${bNum} ${baseSecReal.s || ''} (${formatearFechaHumana(baseSecReal.f)})` : baseStr);
      const pEst = proyectarNumSiBase10(cons.numeroEstrella, bNum, mS);
      const pTop2 = cons.top2CFinal ? proyectarSliceSiBase10(cons.top2CFinal.par, bNum, 2, mS) : null;
      const pTop3 = cons.top3CFinal ? proyectarSliceSiBase10(cons.top3CFinal.trio, bNum, 1, mS) : null;

      const items = [
        {
          rankLabel: esB10 ? '★ ESTRELLA BASE 10' : '★ NÚMERO ESTRELLA',
          numero: pEst.numero,
          score: `${cons.confianzaPromedio}%`,
          meta: pEst.db10 ? `DB10: ${pEst.db10}` : 'Certeza prom.',
          sub: `${pEst.db10 ? `DB10: ${pEst.db10} (#${bNum}+${pEst.db10}) · ` : ''}Profundidad: ${cons.profundidadPromedio}s · Top 2C: *${pTop2 ? pTop2.valor : '--'} · Top 3C: *${pTop3 ? pTop3.valor : '---'}`,
          color: '#f59e0b',
          highlight: true
        }
      ].concat((cons.alternativos || []).slice(0, 3).map((num, idx) => {
        const pAlt = proyectarNumSiBase10(num, bNum, mS);
        return {
          rankLabel: `ALTERNATIVO #${idx + 1}`,
          numero: pAlt.numero,
          score: '4 Cifras',
          meta: pAlt.db10 ? `DB10: ${pAlt.db10}` : 'Cruce 2º lugar',
          sub: pAlt.db10 ? `Distancia Base 10 predicha: ${pAlt.db10} (#${bNum} + ${pAlt.db10} = #${pAlt.numero})` : 'Variación posicional cruzando segundos lugares N-grama',
          color: idx === 0 ? '#38bdf8' : (idx === 1 ? '#a855f7' : '#10b981')
        };
      }));

      return {
        titulo: `Predictor Secuencial${esB10 ? ' (Base 10)' : ''} — Bloque Consolidado`,
        subtitulo: esB10
          ? `Principal = (#${bNum} + DB10) mod 10 · Debajo: distancia Base 10 predicha`
          : 'Patrones históricos multi-nivel (N-gramas) · Pronóstico Estrella + 3 Alternativos',
        loteriaLabel: lotLabel,
        badgeDerecho: esB10 ? 'Base 10 · Bloque 4' : 'Bloque de 4',
        baseInfo: modoTxt,
        kpis: [
          { label: 'Certeza Promedio', value: `${cons.confianzaPromedio}%`, sub: 'Dominancia dígitos #1', color: '#38bdf8' },
          { label: 'Profundidad Máx.', value: `${cons.profundidadPromedio}s`, sub: 'Longitud de patrón', color: '#a855f7' },
          { label: 'Terminal Top 2C', value: pTop2 ? `*${pTop2.valor}` : '--', sub: pTop2 && pTop2.db10 ? `DB10: ${pTop2.db10}` : (cons.top2CFinal ? `${cons.top2CFinal.pct}% (${cons.top2CFinal.freq}x)` : ''), color: '#10b981' },
          { label: 'Trío Top 3C', value: pTop3 ? `*${pTop3.valor}` : '---', sub: pTop3 && pTop3.db10 ? `DB10: ${pTop3.db10}` : (cons.top3CFinal ? `${cons.top3CFinal.pct}% (${cons.top3CFinal.freq}x)` : ''), color: '#f59e0b' }
        ],
        items,
        filename: `${state.loteria}_secuencial${esB10 ? '_b10' : ''}_consolidado_${fechaTag}`
      };
    }

    if (tipoBloque === 'secuencial_top8') {
      const top8 = (state.calculos.top8Convergencia || []).slice(0, 8);
      if (!top8.length) return null;
      const sec = state.calculos.secuencial;
      const mS = state.secuencial.modo || 'numeros';
      const esB10 = mS === 'base10';
      const baseSecReal = state.calculos.secuencialBaseSorteo || ult;
      const bNum = (baseSecReal && baseSecReal.n) || ultBaseNum;
      const modoTxt = (sec && sec.esBacktest && baseSecReal)
        ? `Simulación${esB10 ? ' Base 10' : ''} · Base #${bNum} (${baseSecReal.f})`
        : (baseSecReal ? `En Vivo${esB10 ? ' Base 10' : ''} · Base #${bNum} ${baseSecReal.s || ''} (${formatearFechaHumana(baseSecReal.f)})` : baseStr);

      const gen = generarContenidoFicheroApuestas();
      const extraSection = (gen && gen.numEspecial) ? {
        titulo: `🎲 Bloque Comodín C2-C3: #${gen.numEspecial} (${gen.firstDigit}-${gen.d2}-${gen.d3}-${gen.lastDigit})`,
        subtitulo: 'Combinación especial con primer y último dígito dominante + C2/C3 re-sorteadas ($500 c/u)',
        items: ['TODOS', 'Leo', 'Escorpion', normalizarSignoParaCombo(gen.signoComun)].map(s => ({
          numero: gen.numEspecial,
          signo: s,
          valor: 500
        }))
      } : null;

      return {
        titulo: `Predictor Secuencial${esB10 ? ' (Base 10)' : ''} — Los 8 Números de Oro`,
        subtitulo: esB10
          ? `Convergencia Entrópica Base 10 · Resultado = (#${bNum} + DB10) mod 10`
          : 'Motor de Convergencia Entrópica (Secuencial + Matrices + Acompañamiento D1-D4)',
        loteriaLabel: lotLabel,
        badgeDerecho: esB10 ? 'Top 8 Oro · Base 10' : 'Top 8 Oro · 2 Bloques',
        baseInfo: modoTxt,
        items: top8.map((it, idx) => {
          const pr = proyectarNumSiBase10(it.numero, bNum, mS);
          return {
            rankLabel: `#${it.rank || (idx + 1)} ${esB10 ? 'ORO B10' : 'ORO'}`,
            numero: pr.numero,
            signo: it.signo || 'TODOS',
            score: `${it.score}%`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : `Cohesión ${it.cohesionScore}x`,
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}D1-D4: ${it.r14}% (${it.diff14Pct >= 0 ? '+' : ''}${it.diff14Pct}%) · Par Fin: ${it.r34}% · Sec: ${it.secAvg}%`,
            color: idx === 0 ? '#f59e0b' : (idx < 4 ? '#38bdf8' : '#a855f7'),
            highlight: idx === 0
          };
        }),
        extraSection,
        filename: `${state.loteria}_secuencial${esB10 ? '_b10' : ''}_top8_oro_${fechaTag}`
      };
    }

    if (tipoBloque === 'secuencial_diamante') {
      const dia = state.calculos.diamanteSecuencial;
      if (!dia || !dia.items || !dia.items.length) return null;
      const mS = state.secuencial.modo || 'numeros';
      const esB10 = mS === 'base10';
      const baseSecReal = state.calculos.secuencialBaseSorteo || ult;
      const bNum = (baseSecReal && baseSecReal.n) || ultBaseNum;
      const sec = state.calculos.secuencial;
      const modoTxt = sec && sec.esBacktest && baseSecReal
        ? `Simulación${esB10 ? ' Base 10' : ''} · Base #${bNum} (${baseSecReal.f})`
        : (baseSecReal ? `En Vivo${esB10 ? ' Base 10' : ''} · Base #${bNum} ${baseSecReal.s || ''} (${formatearFechaHumana(baseSecReal.f)})` : baseStr);
      return {
        titulo: `Predictor Secuencial${esB10 ? ' (Base 10)' : ''} — Los 8 Números de Diamante`,
        subtitulo: esB10
          ? `Dígitos + Parejas + 1ª/2ª Terna en Base 10 · (#${bNum} + DB10) mod 10`
          : 'Motor Diamante: Dígitos + Parejas (P12–P34) + 1ª/2ª Terna + Cobertura 8/8 2C/3C Únicos',
        loteriaLabel: lotLabel,
        badgeDerecho: esB10 ? 'Diamante Base 10 (8)' : 'Top 8 Diamante · 8/8',
        baseInfo: modoTxt,
        kpis: [
          { label: 'Terminales 2C', value: `${dia.terminales2CUnicas}/8`, sub: 'Sin solapamiento', color: '#38bdf8' },
          { label: 'Ternas 3C', value: `${dia.terminales3CUnicas}/8`, sub: 'Cobertura máxima', color: '#818cf8' },
          { label: '2ª Terna Base', value: dia.telemetria ? `_${dia.telemetria.ternas.t234.actual}` : '---', sub: dia.telemetria ? `${dia.telemetria.ternas.t234.exactas}x + ${dia.telemetria.ternas.t234.analogos} vec.` : '', color: '#10b981' },
          { label: 'Signos Top', value: (dia.signosTop && dia.signosTop[0] && dia.signosTop[0].signo) || 'Aries', sub: (dia.signosTop || []).slice(1, 3).map(s => s.signo).join(' · '), color: '#f59e0b' }
        ],
        items: dia.items.map((it, idx) => {
          const pr = proyectarNumSiBase10(it.numero, bNum, mS);
          return {
            rankLabel: `#${it.rank} ${esB10 ? 'DIAMANTE B10' : 'DIAMANTE'}`,
            numero: pr.numero,
            signo: it.signo || 'TODOS',
            score: `${it.score}%`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : `Coh ${it.cohesionScore}x`,
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}2ªT: ${it.liftT234}% · 1ªT: ${it.liftT123}% · P34: ${it.liftP34}%`,
            color: idx === 0 ? '#38bdf8' : (idx < 4 ? '#818cf8' : '#10b981'),
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_secuencial${esB10 ? '_b10' : ''}_top8_diamante_${fechaTag}`
      };
    }

    if (tipoBloque === 'secuencial_platino') {
      const pla = state.calculos.platinoSecuencial;
      if (!pla || !pla.items || !pla.items.length) return null;
      const mS = state.secuencial.modo || 'numeros';
      const esB10 = mS === 'base10';
      const baseSecReal = state.calculos.secuencialBaseSorteo || ult;
      const bNum = (baseSecReal && baseSecReal.n) || ultBaseNum;
      const sec = state.calculos.secuencial;
      const modoTxt = sec && sec.esBacktest && baseSecReal
        ? `Simulación${esB10 ? ' Base 10' : ''} · Base #${bNum} (${baseSecReal.f})`
        : (baseSecReal ? `En Vivo${esB10 ? ' Base 10' : ''} · Base #${bNum} ${baseSecReal.s || ''} (${formatearFechaHumana(baseSecReal.f)})` : baseStr);
      const ac = pla.aciertos;
      return {
        titulo: `Predictor Secuencial${esB10 ? ' (Base 10)' : ''} — Los 8 Números de Platino`,
        subtitulo: esB10
          ? `Motor Neuronal Autocalibrado Base 10 (${pla.totalEntrenados.toLocaleString()} sorteos) · (#${bNum} + DB10) mod 10`
          : `Motor Neuronal Autocalibrado Online (${pla.totalEntrenados.toLocaleString()} sorteos · 9+5+4 cabezas de atención)`,
        loteriaLabel: lotLabel,
        badgeDerecho: esB10 ? 'Platino Base 10 (8)' : 'Top 8 Platino · Online',
        baseInfo: modoTxt,
        kpis: [
          { label: `2C Últ. ${ac.ventana}`, value: `${ac.pct2}%`, sub: `${ac.h2} aciertos`, color: '#34d399' },
          { label: `3C Últ. ${ac.ventana}`, value: `${ac.pct3}%`, sub: `${ac.h3} aciertos · 4C: ${ac.h4}`, color: '#38bdf8' },
          { label: 'Signo Top 4', value: `${ac.sigTop4Pct}%`, sub: (pla.signosTop || []).slice(0, 2).map(s => s.signo).join(' · '), color: '#c084fc' },
          { label: 'Cabeza Líder', value: (pla.pesosPos[0] && pla.pesosPos[0].nombre) || 'Equil-JEV', sub: `${(pla.pesosPos[0] && pla.pesosPos[0].pesoPct) || 0}% peso`, color: '#f59e0b' }
        ],
        items: pla.items.map((it, idx) => {
          const pr = proyectarNumSiBase10(it.numero, bNum, mS);
          return {
            rankLabel: `#${it.rank} ${esB10 ? 'PLATINO B10' : 'PLATINO'}`,
            numero: pr.numero,
            signo: it.signo || 'TODOS',
            score: `${it.score}%`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : `2C ${it.prob2CPct}%`,
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}Lift 2C: ${it.lift2CRel}% · Pos: ${it.posRelPct}% · ${it.motorDom.replace(/^[^A-Za-zÁÉÍÓÚáéíóú0-9]+/, '')}`,
            color: idx === 0 ? '#34d399' : (idx < 4 ? '#38bdf8' : '#c084fc'),
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_secuencial${esB10 ? '_b10' : ''}_top8_platino_${fechaTag}`
      };
    }

    if (tipoBloque === 'secuencial_fusion_b10') {
      const fus = state.calculos.secuencialFusionB10;
      if (!fus || !fus.items || !fus.items.length) return null;
      return {
        titulo: 'Fusión Secuencial (Normal × Base 10) — 8 Resultados',
        subtitulo: `Producto de expertos N-gramas Normal × Distancias Base 10 proyectadas desde #${fus.baseNum}`,
        loteriaLabel: lotLabel,
        badgeDerecho: 'Fusión N×B10 (8)',
        baseInfo: `Sorteo base: #${fus.baseNum} ${fus.baseSigno || ''} (${formatearFechaHumana(fus.baseFecha)}) · Doble consenso: ${fus.dobleConsensoCount}`,
        kpis: [
          { label: 'Valor Base Actual', value: `#${fus.baseNum}`, sub: formatearFechaHumana(fus.baseFecha), color: '#f59e0b' },
          { label: 'Terminales 2C', value: `${fus.terminales2CUnicas}/8`, sub: 'Cobertura bloque fusión', color: '#38bdf8' },
          { label: 'Doble Consenso', value: `${fus.dobleConsensoCount}`, sub: 'Coincide Normal + Base 10', color: '#a855f7' },
          { label: 'Bloques TXT', value: '2 × 4', sub: '8 jugadas listas', color: '#10b981' }
        ],
        items: fus.items.map((it, idx) => ({
          rankLabel: `#${it.rank} FUSIÓN`,
          numero: it.numero,
          signo: it.signo || 'TODOS',
          score: `${it.score}%`,
          meta: `DB10: ${it.db10}`,
          sub: `DB10: ${it.db10} (#${it.baseNum}+${it.db10}) · ${it.origenTag.replace(/^[^A-Za-zÁÉÍÓÚáéíóú]+/, '')} · Coh: ${it.cohesionComb}x`,
          color: idx === 0 ? '#a855f7' : (idx < 4 ? '#38bdf8' : '#10b981'),
          highlight: idx === 0
        })),
        filename: `${state.loteria}_fusion_secuencial_normal_b10_${fechaTag}`
      };
    }

    if (tipoBloque === 'secuencial_comodin') {
      const gen = generarContenidoFicheroApuestas();
      if (!gen || !gen.numEspecial) return null;
      const signoComunNorm = normalizarSignoParaCombo(gen.signoComun);
      const signos = ['TODOS', 'Leo', 'Escorpion', signoComunNorm];
      const colors = ['#f59e0b', '#38bdf8', '#a855f7', '#10b981'];
      return {
        titulo: `Predictor Secuencial — Bloque Comodín #${gen.numEspecial}`,
        subtitulo: `Base #1 del listado (#${gen.numBase}) · Comodín (${gen.firstDigit} - ${gen.d2} - ${gen.d3} - ${gen.lastDigit}) · 4 Jugadas de $500`,
        loteriaLabel: lotLabel,
        badgeDerecho: 'Bloque Comodín (4)',
        baseInfo: baseStr,
        items: signos.map((s, idx) => ({
          rankLabel: `BOLETO #${idx + 1}`,
          numero: gen.numEspecial,
          signo: s,
          score: '$500',
          meta: s === 'TODOS' ? 'Todos los signos' : 'Signo directo',
          sub: `Línea TXT: ${gen.numEspecial} 500 ${signoParaTxt(s)}`,
          color: colors[idx],
          highlight: idx === 0
        })),
        filename: `${state.loteria}_comodin_${gen.numEspecial}_${fechaTag}`
      };
    }

    if (tipoBloque === 'secuencial_diamante_comodin' || tipoBloque === 'secuencial_platino_comodin') {
      const motorKey = tipoBloque === 'secuencial_diamante_comodin' ? 'diamante' : 'platino';
      const gen = generarComodinParaMotor(motorKey);
      if (!gen || !gen.numEspecial) return null;
      const signoComunNorm = normalizarSignoParaCombo(gen.signoComun);
      const signos = ['TODOS', 'Leo', 'Escorpion', signoComunNorm];
      const colors = motorKey === 'diamante'
        ? ['#38bdf8', '#818cf8', '#a855f7', '#10b981']
        : ['#34d399', '#38bdf8', '#a855f7', '#f59e0b'];
      return {
        titulo: `Motor ${gen.motorLabel} — Bloque Comodín #${gen.numEspecial}`,
        subtitulo: `Base #1 del listado (#${gen.numBase}) · Comodín (${gen.firstDigit} - ${gen.d2} - ${gen.d3} - ${gen.lastDigit}) · 4 Jugadas de $500`,
        loteriaLabel: lotLabel,
        badgeDerecho: `Comodín ${gen.motorLabel} (4)`,
        baseInfo: baseStr,
        items: signos.map((s, idx) => ({
          rankLabel: `BOLETO #${idx + 1}`,
          numero: gen.numEspecial,
          signo: s,
          score: '$500',
          meta: s === 'TODOS' ? 'Todos los signos' : 'Signo directo',
          sub: `Línea TXT: ${gen.numEspecial} 500 ${signoParaTxt(s)}`,
          color: colors[idx],
          highlight: idx === 0
        })),
        filename: `${state.loteria}_comodin_${motorKey}_${gen.numEspecial}_${fechaTag}`
      };
    }

    if (tipoBloque === 'pronosticos_top5') {
      const combs = (state.calculos.combinacionesTop5 || []).slice(0, 5);
      if (!combs.length) return null;
      const mP = state.pronosticos.modo || 'numeros';
      const esB10 = mP === 'base10';
      const bP = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || ultBaseNum;
      return {
        titulo: `Pronósticos IA${esB10 ? ' (Base 10)' : ''} — Super Combinaciones Top 5`,
        subtitulo: esB10
          ? `Cruce JEV Base 10 proyectado sobre #${bP} · Principal + distancia DB10`
          : 'Cruce JEV entre Top 5 (2C Iniciales) × Top 5 (2C Terminales) + Signos Rezagados',
        loteriaLabel: lotLabel,
        badgeDerecho: esB10 ? 'Top 5 IA · Base 10' : 'Top 5 IA',
        baseInfo: baseStr,
        items: combs.map((c, idx) => {
          const pr = proyectarNumSiBase10(c.numero, bP, mP);
          return {
            rankLabel: `TOP #${c.rank || (idx + 1)}`,
            numero: pr.numero,
            signo: c.signo || 'TODOS',
            score: `${c.scoreGlobal} pts`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : (c.esInedito ? 'Inédito' : 'Histórico'),
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}2C Ini: ${c.parIni} (${c.atrasoIni}s) · 2C Fin: ${c.parFin} (${c.atrasoFin}s)`,
            color: idx === 0 ? '#f59e0b' : '#38bdf8',
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_pronosticos${esB10 ? '_b10' : ''}_top5_${fechaTag}`
      };
    }

    if (tipoBloque === 'pronosticos_4c') {
      const proms = (state.calculos.pronosticos || []).slice(0, 8);
      if (!proms.length) return null;
      const mP = state.pronosticos.modo || 'numeros';
      const esB10 = mP === 'base10';
      const bP = (state.calculos.pronosticosBaseSorteo && state.calculos.pronosticosBaseSorteo.n) || ultBaseNum;
      return {
        titulo: `Pronósticos IA${esB10 ? ' (Base 10)' : ''} — Proyecciones 4 Cifras`,
        subtitulo: esB10
          ? `Motor Posicional Base 10 proyectado sobre #${bP}`
          : 'Motor Estadístico Posicional (Matriz 100d + Distancias Modulares)',
        loteriaLabel: lotLabel,
        badgeDerecho: `${proms.length} Candidatos`,
        baseInfo: baseStr,
        items: proms.map((p, idx) => {
          const pr = proyectarNumSiBase10(p.num, bP, mP);
          return {
            rankLabel: `OPCIÓN #${idx + 1}`,
            numero: pr.numero,
            score: `${p.score}%`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : 'Prob. comp.',
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}${String(p.razon || '').replace(/<[^>]+>/g, '')}`,
            color: idx === 0 ? '#10b981' : '#38bdf8',
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_pronosticos${esB10 ? '_b10' : ''}_4c_${fechaTag}`
      };
    }

    if (tipoBloque === 'polinomico_5') {
      const poly = state.calculos.polinomico;
      if (!poly || !poly.predicciones) return null;
      const mPoly = state.polinomico.modo || 'numeros';
      const esB10 = mPoly === 'base10';
      const bPolyS = state.calculos.polinomicoBaseSorteo || ult;
      const bPoly = (bPolyS && bPolyS.n) || ultBaseNum;
      const pCons = proyectarNumSiBase10(poly.numeroConsenso, bPoly, mPoly);
      return {
        titulo: `Predictor Polinómico${esB10 ? ' (Base 10)' : ''} — 5 Fórmulas + Híbrida`,
        subtitulo: `Ventana W=${poly.windowSize} sorteos · Consenso: #${pCons.numero}${pCons.db10 ? ` (DB10: ${pCons.db10})` : ''}`,
        loteriaLabel: lotLabel,
        badgeDerecho: `Consenso #${pCons.numero}`,
        baseInfo: bPolyS ? `Sorteo Base: #${bPoly} (${formatearFechaHumana(bPolyS.f)})` : baseStr,
        items: poly.predicciones.map(p => {
          const pr = proyectarNumSiBase10(p.numero, bPoly, mPoly);
          return {
            rankLabel: `${p.code} · ${p.nombreCorto}`,
            numero: pr.numero,
            score: p.backtest ? `${p.backtest.pctExacto.toFixed(1)}%` : '',
            meta: pr.db10 ? `DB10: ${pr.db10}` : (p.backtest ? `±1: ${p.backtest.pctCercano.toFixed(1)}%` : ''),
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}Saltos: +${p.saltos.join(', +')} · ${p.esMejorBacktest ? '★ Mejor Backtest' : p.ecuacionTipo}`,
            color: p.color,
            highlight: !!p.esMejorBacktest || p.id === 'f5'
          };
        }),
        filename: `${state.loteria}_polinomico${esB10 ? '_b10' : ''}_5formulas_${fechaTag}`
      };
    }

    if (tipoBloque === 'adaptativo_top8') {
      const adp = state.calculos.adaptativo;
      if (!adp || !adp.top4C) return null;
      const mAdp = state.adaptativo.modo || 'numeros';
      const esB10 = mAdp === 'base10';
      const bAdp = (state.calculos.adaptativoBaseSorteo && state.calculos.adaptativoBaseSorteo.n) || ultBaseNum;
      const pStar = proyectarNumSiBase10(adp.numeroEstrella, bAdp, mAdp);
      const topSigno = adp.signo && adp.signo.ranking[0] ? adp.signo.ranking[0].signo : '';
      return {
        titulo: `Predictor Adaptativo${esB10 ? ' (Base 10)' : ''} — Top 8 Próximo Sorteo`,
        subtitulo: `Ensamble Bayesiano (10 Expertos) · Estrella: #${pStar.numero}${pStar.db10 ? ` (DB10: ${pStar.db10})` : ''} ${topSigno}`,
        loteriaLabel: lotLabel,
        badgeDerecho: `Próximo: ${formatearFechaHumana(adp.fechaProx)}`,
        baseInfo: baseStr,
        items: adp.top4C.slice(0, 8).map((x, idx) => {
          const pr = proyectarNumSiBase10(x.numero, bAdp, mAdp);
          return {
            rankLabel: idx === 0 ? '★ #1 ESTRELLA' : `#${idx + 1} ENSAMBLE`,
            numero: pr.numero,
            signo: x.signoSugerido || 'TODOS',
            score: `${x.lift.toFixed(2)}×`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : 'Lift vs azar',
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}Walk-Forward (${adp.validacion.evalN}d): Exacto ${adp.validacion.pctEns.toFixed(2)}% · Top-3: ${adp.validacion.pctTop3Ens.toFixed(1)}%`,
            color: idx === 0 ? '#f59e0b' : (idx < 4 ? '#38bdf8' : '#10b981'),
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_adaptativo${esB10 ? '_b10' : ''}_top8_${fechaTag}`
      };
    }

    if (tipoBloque === 'adaptativo_semanal') {
      const adp = state.calculos.adaptativo;
      if (!adp || !adp.horizon || !adp.horizon.dias) return null;
      const mAdp = state.adaptativo.modo || 'numeros';
      const esB10 = mAdp === 'base10';
      let runBase = (state.calculos.adaptativoBaseSorteo && state.calculos.adaptativoBaseSorteo.n) || ultBaseNum;
      const dias = adp.horizon.dias.slice(0, 14);
      return {
        titulo: `Proyección Semanal${esB10 ? ' (Base 10)' : ''} (${adp.horizon.H} Sorteos)`,
        subtitulo: `Cronograma día por día del ${formatearFechaHumana(adp.horizon.fechaInicio)} al ${formatearFechaHumana(adp.horizon.fechaFin)}`,
        loteriaLabel: lotLabel,
        badgeDerecho: `${dias.length} días`,
        baseInfo: baseStr,
        cardHeight: dias.length > 8 ? 104 : 128,
        items: dias.map((d, idx) => {
          const pr = proyectarNumSiBase10(d.numero, runBase, mAdp);
          if (esB10) runBase = pr.numero;
          return {
            rankLabel: `DÍA +${d.h} (${d.dia})`,
            numero: pr.numero,
            signo: d.signo || 'TODOS',
            score: formatearFechaHumana(d.fecha).slice(0, 5),
            meta: pr.db10 ? `DB10: ${pr.db10}` : `2C *${d.top2C.par}`,
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}Fecha: ${formatearFechaHumana(d.fecha)} · Terminal 2C: *${pr.numero.slice(2, 4)} (${(d.top2C.prob * 100).toFixed(2)}%)`,
            color: idx === 0 ? '#f59e0b' : '#38bdf8',
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_proyeccion${esB10 ? '_b10' : ''}_${adp.horizon.H}d_${fechaTag}`
      };
    }

    if (tipoBloque === 'quant_cartera') {
      const q = state.quant && state.quant.data;
      const modo = state.quant.portfolioMode || 'diversificada';
      const modoQ = state.quant.modo || 'numeros';
      const esB10 = modoQ === 'base10';
      const baseQ = (obtenerSorteosActivosBase()[0] && obtenerSorteosActivosBase()[0].n) || ultBaseNum;
      const port = q && q.cartera && (q.cartera[modo] || q.cartera.diversificada);
      if (!port || !port.tickets) return null;
      return {
        titulo: `Lab Cuantitativo${esB10 ? ' (Base 10)' : ''} — Cartera Óptima de 8 Boletos`,
        subtitulo: `Modo: ${modo === 'diversificada' ? 'Cobertura 2C/3C' : 'Máx. Verosimilitud'} · Cobertura 2C: ${port.cobertura_2c_pct}% · 3C: ${port.cobertura_3c_pct}%`,
        loteriaLabel: lotLabel,
        badgeDerecho: esB10 ? '8 Boletos · Base 10' : '8 Boletos ML',
        baseInfo: baseStr,
        items: port.tickets.map((t, idx) => {
          const pr = proyectarNumSiBase10(t.numero, baseQ, modoQ);
          return {
            rankLabel: `#${t.rank} ÓPTIMO`,
            numero: pr.numero,
            signo: t.signo || 'TODOS',
            score: `${t.prob_4c_rel}%`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : 'Prob. rel.',
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}2C *${pr.numero.slice(2, 4)} (${t.prob_2c_pct}%) · 3C *${pr.numero.slice(1, 4)} (${t.prob_3c_pct}%)`,
            color: idx < 3 ? '#f59e0b' : '#10b981',
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_cartera_ml${esB10 ? '_b10' : ''}_8_${fechaTag}`
      };
    }

    if (tipoBloque === 'quant_fusion4') {
      const f4 = state.quant && state.quant.fusion4;
      if (!f4 || !f4.tickets || !f4.tickets.length) return null;
      const modoQ = state.quant.modo || 'numeros';
      const esB10 = modoQ === 'base10';
      const baseQ = (obtenerSorteosActivosBase()[0] && obtenerSorteosActivosBase()[0].n) || ultBaseNum;
      return {
        titulo: `Bloque Élite (4)${esB10 ? ' Base 10' : ''} — Convergencia Entrópica × ML`,
        subtitulo: esB10
          ? `Fusión Oro × ML sobre Distancias Base 10 proyectadas desde #${baseQ}`
          : 'Fusión de Los 8 Números de Oro (N-gramas + Cohesión D1-D4) con Meta-Ensamble Cuantitativo y Cobertura 4/4',
        loteriaLabel: lotLabel,
        badgeDerecho: esB10 ? 'Élite Base 10 (4)' : 'Bloque Élite (4)',
        baseInfo: baseStr,
        kpis: [
          { label: 'Terminales 2C Únicas', value: `${f4.terminales_2c_unicas}/4`, sub: `3C únicas: ${f4.terminales_3c_unicas}/4`, color: '#f59e0b' },
          { label: 'Cobertura 2C', value: `${f4.cobertura_2c_pct}%`, sub: `3C: ${f4.cobertura_3c_pct}%`, color: '#38bdf8' },
          { label: 'Cohesión Media', value: `${f4.cohesion_media}x`, sub: 'D1-D4 / D1-D2 / D3-D4', color: '#10b981' },
          { label: 'Signos Top', value: f4.signos_top[0] || 'Aries', sub: f4.signos_top.slice(1, 3).join(' · '), color: '#a855f7' }
        ],
        items: f4.tickets.map((t, idx) => {
          const pr = proyectarNumSiBase10(t.numero, baseQ, modoQ);
          return {
            rankLabel: `#${t.rank} ÉLITE`,
            numero: pr.numero,
            signo: t.signo || 'TODOS',
            score: `${t.score_fusion}%`,
            meta: pr.db10 ? `DB10: ${pr.db10}` : `Cohesión ${t.cohesion}x`,
            sub: `${pr.db10 ? `DB10: ${pr.db10} · ` : ''}${t.origen_tag.replace(/^[^A-Za-zÁÉÍÓÚáéíóú]+/, '')} · D1-D4: ${t.r14_pct}% · ML: ${t.prob_ml_rel}%`,
            color: idx === 0 ? '#f59e0b' : (idx === 1 ? '#38bdf8' : (idx === 2 ? '#10b981' : '#a855f7')),
            highlight: idx === 0
          };
        }),
        filename: `${state.loteria}_bloque_elite_oro_ml${esB10 ? '_b10' : ''}_${fechaTag}`
      };
    }

    if (tipoBloque === 'mixto_b1' || tipoBloque === 'mixto_b2' || tipoBloque === 'mixto_b3') {
      const mix = state.calculos && state.calculos.mixto;
      if (!mix) return null;
      const baseMixStr = `Base: #${mix.baseSorteo.n} ${mix.baseSorteo.s || ''} (${formatearFechaHumana(mix.baseSorteo.f)}) · Cobertura 2C B1+B2: ${mix.cobertura.cob2_total_pct}%`;
      if (tipoBloque === 'mixto_b1') {
        return {
          titulo: 'Predictor Mixto — Bloque 1 (8 Sin Signo · TODOS)',
          subtitulo: 'Consenso Máximo Multi-Motor (Normal × Base 10) · 8/8 Terminales 2C y 3C Únicos',
          loteriaLabel: lotLabel,
          badgeDerecho: 'Bloque 1 · TODOS',
          baseInfo: baseMixStr,
          items: mix.bloque1.map((it, idx) => ({
            rankLabel: `#${it.rank} CONSENSO`,
            numero: it.numero,
            signo: 'TODOS',
            score: `${it.score}%`,
            meta: `DB10: ${it.db10}`,
            sub: `DB10: ${it.db10} · 2C *${it.t2} (${it.prob2cPct}%) · ${it.origenResumen.replace(/^[^A-Za-zÁÉÍÓÚáéíóú]+/, '')}`,
            color: idx === 0 ? '#f59e0b' : (idx < 4 ? '#38bdf8' : '#10b981'),
            highlight: idx === 0
          })),
          filename: `${state.loteria}_mixto_bloque1_todos_${fechaTag}`
        };
      }
      if (tipoBloque === 'mixto_b2') {
        return {
          titulo: 'Predictor Mixto — Bloque 2 (8 Sin Signo · Base 10)',
          subtitulo: 'Expansión Complementaria Base 10 + Polinómico + JEV 3C · 100% Disjunto del Bloque 1',
          loteriaLabel: lotLabel,
          badgeDerecho: 'Bloque 2 · Base 10',
          baseInfo: baseMixStr,
          items: mix.bloque2.map((it, idx) => ({
            rankLabel: `#${it.rank} EXPANSIÓN`,
            numero: it.numero,
            signo: 'TODOS',
            score: `${it.score}%`,
            meta: `DB10: ${it.db10}`,
            sub: `DB10: ${it.db10} · 2C *${it.t2} (${it.prob2cPct}%) · ${it.origenResumen.replace(/^[^A-Za-zÁÉÍÓÚáéíóú]+/, '')}`,
            color: idx === 0 ? '#38bdf8' : '#06b6d4',
            highlight: idx === 0
          })),
          filename: `${state.loteria}_mixto_bloque2_b10_${fechaTag}`
        };
      }
      return {
        titulo: 'Predictor Mixto — Bloque 3 (8 Con Signo · Directo)',
        subtitulo: `Número + Signo Más Probable (Motor Empírico: EWMA + Markov + Sol↔Luna) · Top Signo: ${mix.signos.top4[0].signo}`,
        loteriaLabel: lotLabel,
        badgeDerecho: mix.signoModo === '2x4_estrella' ? '2 Estrella × 4 Signos' : '8 Directo + Signo',
        baseInfo: baseMixStr,
        items: mix.bloque3.map((it, idx) => ({
          rankLabel: `#${it.rank} DIRECTO`,
          numero: it.numero,
          signo: it.signo,
          score: `${it.score}%`,
          meta: `DB10: ${it.db10}`,
          sub: `DB10: ${it.db10} · Signo ${it.signoPct}% (${it.signoRazon}) · 2C *${it.t2}`,
          color: idx < 2 ? '#a855f7' : '#ec4899',
          highlight: idx < 2
        })),
        filename: `${state.loteria}_mixto_bloque3_signos_${fechaTag}`
      };
    }

    if (tipoBloque === 'custom_bloque4') {
      const res = state.jugadas.customResult;
      if (!res || !res.posibilidades) return null;
      const sigEl = document.getElementById('jugCustomSigno');
      const fecEl = document.getElementById('jugCustomFecha');
      const signoModo = (sigEl && sigEl.value) || 'TODOS';
      const fechaSel = (fecEl && fecEl.value) || fechaTag;
      return {
        titulo: `Tu Número #${res.numeroBase} + ${res.predNombre}`,
        subtitulo: `Bloque personalizado de 4 posibilidades · ${res.detalleMotor}`,
        loteriaLabel: res.loteria === 'sol' ? 'Astro Sol' : 'Astro Luna',
        badgeDerecho: `Sorteo: ${formatearFechaHumana(fechaSel)}`,
        baseInfo: `Número base elegido: #${res.numeroBase}`,
        items: res.posibilidades.map(p => ({
          rankLabel: `#${p.rank} ${p.titulo}`,
          numero: p.numero,
          signo: signoModo === 'SUGERIDO' ? p.signoSugerido : signoModo,
          score: p.esBase ? 'BASE' : 'FUSIÓN',
          meta: res.loteria === 'sol' ? 'Astro Sol' : 'Astro Luna',
          sub: p.regla,
          color: p.color,
          highlight: p.esBase
        })),
        filename: `${res.loteria}_personal_${res.numeroBase}_${fechaTag}`
      };
    }

    return null;
  }

  async function descargarFotoBloque(tipoBloque) {
    if (!window.AstroShareCard || typeof window.AstroShareCard.downloadBlockPhoto !== 'function') {
      mostrarToast('El generador de fotos no está disponible en este momento.', 'error');
      return;
    }
    const payload = construirPayloadFotoBloque(tipoBloque);
    if (!payload) {
      mostrarToast('Primero calcula las predicciones de este bloque para descargar la foto.', 'info');
      return;
    }
    try {
      const filename = await window.AstroShareCard.downloadBlockPhoto(payload);
      mostrarToast(`Foto PNG descargada: ${filename}`, 'success');
    } catch (err) {
      console.error('Error generando foto PNG del bloque:', tipoBloque, err);
      mostrarToast(`No se pudo generar la foto: ${err.message}`, 'error');
    }
  }

  // ============================================================================
  // EXPORTADOR DE FICHERO DE APUESTAS (PLAYWRIGHT)
  // ============================================================================
  function generarContenidoFicheroApuestas() {
    const top8Raw = state.calculos.top8Convergencia || [];
    if (!top8Raw || top8Raw.length < 8) return null;

    const mS = state.secuencial.modo || 'numeros';
    const bS = (state.calculos.secuencialBaseSorteo && state.calculos.secuencialBaseSorteo.n)
      || (obtenerSorteosFiltrados()[0] && obtenerSorteosFiltrados()[0].n)
      || '0000';
    const top8 = top8Raw.slice(0, 8).map(item => ({
      ...item,
      numero: proyectarNumSiBase10(item.numero, bS, mS).numero
    }));

    // Base del comodín: número elegido del listado (o #1 por defecto), respetando solo cifras marcadas
    const listaNums = top8.map(x => x.numero);
    const ov = state.secuencial.randomBaseOverride;
    const numBase = (ov && listaNums.includes(ov)) ? ov : top8[0].numero;
    const baseD1 = numBase[0];
    const baseD2 = numBase[1];
    const baseD3 = numBase[2];
    const baseD4 = numBase[3];

    const countsSignos = {};
    top8.forEach(item => {
      if (item.signo) {
        const s = item.signo.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        countsSignos[s] = (countsSignos[s] || 0) + 1;
      }
    });

    // Signo más común del pronóstico, asegurando no duplicar con LEO ni ESCORPION
    const sortedSignos = Object.keys(countsSignos).sort((a, b) => countsSignos[b] - countsSignos[a]);
    let signoComun = sortedSignos.find(s => s !== 'LEO' && s !== 'ESCORPION');
    if (!signoComun) {
      signoComun = 'LIBRA';
    }

    const rc = state.secuencial.randomCifras || {};
    const mk = state.secuencial.randomMask || { d1: false, d2: true, d3: true, d4: false };
    const firstDigit = (mk.d1 && rc.d1 !== null && rc.d1 !== undefined) ? String(rc.d1) : String(baseD1);
    const d2 = (mk.d2 && rc.d2 !== null && rc.d2 !== undefined) ? String(rc.d2) : String(baseD2);
    const d3 = (mk.d3 && rc.d3 !== null && rc.d3 !== undefined) ? String(rc.d3) : String(baseD3);
    const lastDigit = (mk.d4 && rc.d4 !== null && rc.d4 !== undefined) ? String(rc.d4) : String(baseD4);
    const numEspecial = `${firstDigit}${d2}${d3}${lastDigit}`;

    // Bloque 1: Primeros 4 números favoritos con 1000 TODOS
    const bloque1 = top8.slice(0, 4).map(x => `${x.numero} 1000 TODOS`).join('\n');
    // Bloque 2: Siguientes 4 números favoritos con 1000 TODOS
    const bloque2 = top8.slice(4, 8).map(x => `${x.numero} 1000 TODOS`).join('\n');
    // Bloque 3: Número comodín con 500 y signos TODOS, LEO, ESCORPION y el más común
    const bloque3 = [
      `${numEspecial} 500 TODOS`,
      `${numEspecial} 500 LEO`,
      `${numEspecial} 500 ESCORPION`,
      `${numEspecial} 500 ${signoComun}`
    ].join('\n');

    const contenido = `${bloque1}\n\n${bloque2}\n\n${bloque3}\n`;

    return {
      contenido,
      numEspecial,
      numBase,
      signoComun,
      firstDigit,
      lastDigit,
      d2,
      d3
    };
  }

  function actualizarPreviewFichero() {
    const container = document.getElementById('previewFicheroContainer');
    const pre = document.getElementById('prePreviewFichero');
    const tagNum = document.getElementById('previewNumeroEspecialTag');
    const tagSigno = document.getElementById('previewSignoComunTag');
    const textToggle = document.getElementById('textTogglePreview');

    if (!container || !pre) return;

    if (state.secuencial.showPreview) {
      container.style.display = 'block';
      if (textToggle) textToggle.textContent = '▲ Ocultar Vista Previa';
      const gen = generarContenidoFicheroApuestas();
      if (gen) {
        pre.textContent = gen.contenido;
        if (tagNum) tagNum.textContent = `Comodín: #${gen.numEspecial} (Base #1: #${gen.numBase} · ${gen.firstDigit}-${gen.d2}-${gen.d3}-${gen.lastDigit})`;
        if (tagSigno) tagSigno.innerHTML = `Signo: ${renderSignoWithIcon(gen.signoComun, 13)}`;
      } else {
        pre.textContent = 'Generando pronósticos de apuestas...';
      }
    } else {
      container.style.display = 'none';
      if (textToggle) textToggle.textContent = '👁️ Vista Previa';
    }
  }

  async function copiarFicheroApuestasAlPortapapeles() {
    const gen = generarContenidoFicheroApuestas();
    if (!gen) {
      mostrarToast('Aún no se han generado los 8 números de oro para copiar', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(gen.contenido);
      mostrarToast('Lista de boletos copiada al portapapeles', 'success');
    } catch (err) {
      mostrarToast('No se pudo acceder al portapapeles en este navegador', 'error');
    }
  }

  async function ejecutarExportacionFicheroPlaywright() {
    const gen = generarContenidoFicheroApuestas();
    if (!gen) {
      mostrarToast('Aún no se han generado los 8 números de oro para exportar', 'error');
      return;
    }

    const inputRuta = document.getElementById('inputRutaExportFichero');
    const nombreBase = (inputRuta && inputRuta.value.trim()) ? inputRuta.value.trim() : state.secuencial.rutaFichero;
    state.secuencial.rutaFichero = nombreBase;

    const finalName = descargarArchivoTexto(nombreBase, gen.contenido);
    const lineas = gen.contenido.trim().splitlines ? gen.contenido.trim().splitlines().length : gen.contenido.trim().split('\n').length;
    mostrarToast(`¡Archivo descargado (${finalName} - ${lineas} líneas)!`, 'success');
  }

  async function guardarListaUsuarioEnNube() {
    const inputEvaluador = document.getElementById('inputEvaluador');
    const texto = inputEvaluador ? inputEvaluador.value : (state.evaluador.lista || '');
    const tokens = texto.split(/\r?\n|[,;\s]+/).map(t => t.trim()).filter(t => /^\d{4}$/.test(t));
    const unicos = Array.from(new Set(tokens));
    if (!unicos.length) {
      mostrarToast('Ingresa al menos un número de 4 cifras para guardar.', 'error');
      return;
    }

    mostrarToast('Guardando lista en tu cuenta de Supabase...', 'info');
    try {
      const res = await apiFetch('/api/lista_usuario', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ numeros: unicos })
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        mostrarToast(`¡Lista guardada en la nube! (${data.total} números)`, 'success');
      } else {
        throw new Error(data.detail || data.error || 'No se pudo guardar');
      }
    } catch (err) {
      mostrarToast(`Error al guardar lista: ${err.message}`, 'error');
    }
  }

  // ============================================================================
  // AUXILIARES DE PAGINACIÓN Y FORMATO
  // ============================================================================

  function renderPaginationControls(elementId, cfg, totalPages, renderFn) {
    const el = document.getElementById(elementId);
    if (!el) return;

    el.innerHTML = `
      <div class="pagination-buttons">
        <button class="btn-page" ${cfg.page <= 1 ? 'disabled' : ''} id="${elementId}-prev">‹</button>
        <span style="font-size:0.8rem;padding:0 0.5rem;">Pág. ${cfg.page} de ${totalPages}</span>
        <button class="btn-page" ${cfg.page >= totalPages ? 'disabled' : ''} id="${elementId}-next">›</button>
      </div>
    `;

    const prev = document.getElementById(`${elementId}-prev`);
    const next = document.getElementById(`${elementId}-next`);
    if (prev) prev.addEventListener('click', () => { if (cfg.page > 1) { cfg.page--; renderFn(); } });
    if (next) next.addEventListener('click', () => { if (cfg.page < totalPages) { cfg.page++; renderFn(); } });
  }

  function formatearFechaHumana(fStr) {
    if (!fStr) return '';
    const partes = fStr.split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return fStr;
  }

  // ============================================================================
  // PANEL CERRABLE DE ACIERTOS 4C / 3C DIRECTAS EN EL ÚLTIMO RESULTADO
  // ============================================================================

  function normSignoAcierto(s) {
    return String(s || '')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace('ESCORPIO', 'ESCORPION')
      .replace('ESCORPIONN', 'ESCORPION');
  }

  function evaluarAciertosPredictoresParaLoteria(loteria, arr, otra, incluirAdaptativo = false) {
    if (!Array.isArray(arr) || arr.length < 35) return null;
    const Engine = window.AstroEngine;
    if (!Engine) return null;

    const real = arr[0];
    const base = arr[1];
    const realNum = String(real.n || '').padStart(4, '0').slice(0, 4);
    const baseNum = String(base.n || '').padStart(4, '0').slice(0, 4);
    const realSigNorm = normSignoAcierto(real.s);

    const hits = [];
    const vistos = new Set();

    const registrarSiAcierto = (numRaw, signo, predictor, bloque, tabId, modo, rank) => {
      const num = String(numRaw || '').replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
      if (num.length !== 4) return;
      const es4C = num === realNum;
      const es3C = !es4C && num.slice(1, 4) === realNum.slice(1, 4);
      const es2Ini1Fin = !es4C && !es3C && num.slice(0, 2) === realNum.slice(0, 2) && num[3] === realNum[3];
      const es2C = !es4C && !es3C && !es2Ini1Fin && num.slice(2, 4) === realNum.slice(2, 4);
      if (!es4C && !es3C && !es2Ini1Fin && !es2C) return;

      const sigNorm = normSignoAcierto(signo);
      const esSigno = Boolean(sigNorm && sigNorm !== 'TODOS' && realSigNorm && sigNorm === realSigNorm);
      const tipoCode = es4C ? '4' : (es3C ? '3' : (es2Ini1Fin ? '2i1f' : '2'));
      const clave = `${tabId}|${modo}|${bloque}|${num}|${tipoCode}|${esSigno ? 'S' : ''}`;
      if (vistos.has(clave)) return;
      vistos.add(clave);

      hits.push({
        loteria,
        numero: num,
        signo: signo || '',
        es4C,
        es3C,
        es2Ini1Fin,
        es2C,
        esSigno,
        predictor,
        bloque,
        tabId,
        modo: modo || 'numeros',
        rank: rank || 1
      });
    };

    const sinFuga = arr.slice(1);
    const serieB10All = Engine.construirSerieBase10(arr);
    const sinFugaB10 = serieB10All.slice(1);
    const proyB10 = (db10Num) => Engine.sumarDB10ANumero(baseNum, db10Num);

    // 1. Predictor Mixto de Alta Probabilidad (Normal × Base 10)
    try {
      if (window.AstroMixto && typeof window.AstroMixto.compute === 'function') {
        const mix = window.AstroMixto.compute(arr, { targetIdx: 1, loteria, otra, signoModo: '8x_top' });
        if (mix) {
          (mix.bloque1 || []).forEach(it =>
            registrarSiAcierto(it.numero, 'TODOS', 'Predictor Mixto', `Bloque 1 Consenso #${it.rank}`, 'mixto', 'numeros', it.rank)
          );
          (mix.bloque2 || []).forEach(it =>
            registrarSiAcierto(it.numero, 'TODOS', 'Predictor Mixto', `Bloque 2 Base 10 #${it.rank}`, 'mixto', 'numeros', it.rank)
          );
          (mix.bloque3_8x || []).forEach(it =>
            registrarSiAcierto(it.numero, it.signo, 'Predictor Mixto', `Bloque 3 Directo (8×) #${it.rank}`, 'mixto', 'numeros', it.rank)
          );
          (mix.bloque3_2x4 || []).forEach(it =>
            registrarSiAcierto(it.numero, it.signo, 'Predictor Mixto', `Bloque 3 Estrella (2×4) #${it.rank}`, 'mixto', 'numeros', it.rank)
          );
        }
      }
    } catch (err) {
      console.warn('Error auditando AstroMixto:', err);
    }

    // 2. Predictor Secuencial (Estrella+Alt, 8 Números de Oro, Diamante, Platino, Fusión N×B10) — Normal & Base 10
    try {
      const secN = Engine.computePredictorSecuencial(arr, 1, 7);
      if (secN && secN.consolidado) {
        registrarSiAcierto(secN.consolidado.numeroEstrella, '', 'Secuencial', 'Pronóstico Estrella', 'secuencial', 'numeros', 1);
        (secN.consolidado.alternativos || []).forEach((n, i) =>
          registrarSiAcierto(n, '', 'Secuencial', `Alternativo #${i + 1}`, 'secuencial', 'numeros', i + 2)
        );
      }
      const secB = Engine.computePredictorSecuencial(serieB10All, 1, 7);
      if (secB && secB.consolidado) {
        registrarSiAcierto(proyB10(secB.consolidado.numeroEstrella), '', 'Secuencial (B10)', 'Estrella Base 10', 'secuencial', 'base10', 1);
        (secB.consolidado.alternativos || []).forEach((n, i) =>
          registrarSiAcierto(proyB10(n), '', 'Secuencial (B10)', `Alternativo B10 #${i + 1}`, 'secuencial', 'base10', i + 2)
        );
      }
      const oroN = Engine.computeConvergenciaEntropica(arr, 1) || [];
      oroN.forEach((it, i) =>
        registrarSiAcierto(it.numero, it.signo, 'Secuencial Oro', `8 Números de Oro #${i + 1}`, 'secuencial', 'numeros', i + 1)
      );
      const oroB = Engine.computeConvergenciaEntropica(serieB10All, 1) || [];
      oroB.forEach((it, i) =>
        registrarSiAcierto(proyB10(it.numero), it.signo, 'Secuencial Oro (B10)', `8 Números de Oro B10 #${i + 1}`, 'secuencial', 'base10', i + 1)
      );
      if (typeof Engine.computeDiamanteEntropico === 'function') {
        const diaN = Engine.computeDiamanteEntropico(arr, 1, { isBase10Series: false });
        if (diaN && Array.isArray(diaN.items)) {
          diaN.items.forEach(it =>
            registrarSiAcierto(it.numero, it.signo, 'Secuencial Diamante', `8 Números de Diamante #${it.rank}`, 'secuencial', 'numeros', it.rank)
          );
        }
        const diaB = Engine.computeDiamanteEntropico(serieB10All, 1, { isBase10Series: true });
        if (diaB && Array.isArray(diaB.items)) {
          diaB.items.forEach(it =>
            registrarSiAcierto(proyB10(it.numero), it.signo, 'Secuencial Diamante (B10)', `8 Diamante B10 #${it.rank}`, 'secuencial', 'base10', it.rank)
          );
        }
      }
      if (typeof Engine.computePlatinoAutocalibrado === 'function') {
        const plaN = Engine.computePlatinoAutocalibrado(arr, 1, { modo: 'numeros', skipBacktestTop8: true });
        if (plaN && Array.isArray(plaN.items)) {
          plaN.items.forEach(it =>
            registrarSiAcierto(it.numero, it.signo, 'Secuencial Platino', `8 Números de Platino #${it.rank}`, 'secuencial', 'numeros', it.rank)
          );
        }
        const plaB = Engine.computePlatinoAutocalibrado(arr, 1, { modo: 'base10', skipBacktestTop8: true });
        if (plaB && Array.isArray(plaB.items)) {
          plaB.items.forEach(it =>
            registrarSiAcierto(proyB10(it.numero), it.signo, 'Secuencial Platino (B10)', `8 Platino B10 #${it.rank}`, 'secuencial', 'base10', it.rank)
          );
        }
      }
      const fus = Engine.computeFusionSecuencialNormalYBase10(arr, 1);
      if (fus && Array.isArray(fus.items)) {
        fus.items.forEach(it =>
          registrarSiAcierto(it.numero, it.signo, 'Secuencial Fusión', `Fusión Normal×B10 #${it.rank}`, 'secuencial', 'base10', it.rank)
        );
      }
    } catch (err) {
      console.warn('Error auditando Secuencial:', err);
    }

    // 3. Predictor Polinómico (5 Fórmulas F1–F5 + Consenso) — Normal & Base 10
    try {
      if (window.AstroPolynomial && typeof window.AstroPolynomial.evaluarVentana === 'function') {
        const polyN = window.AstroPolynomial.evaluarVentana(arr, 1, 5, true);
        if (polyN) {
          (polyN.predicciones || []).forEach((p, i) =>
            registrarSiAcierto(p.numero, '', 'Polinómico', `${p.code} ${p.nombre}`, 'polinomico', 'numeros', i + 1)
          );
          if (polyN.numeroConsenso) {
            registrarSiAcierto(polyN.numeroConsenso, '', 'Polinómico', 'Consenso F1–F5', 'polinomico', 'numeros', 1);
          }
        }
        const polyB = window.AstroPolynomial.evaluarVentana(serieB10All, 1, 5, true);
        if (polyB) {
          (polyB.predicciones || []).forEach((p, i) =>
            registrarSiAcierto(proyB10(p.numero), '', 'Polinómico (B10)', `${p.code} Base 10`, 'polinomico', 'base10', i + 1)
          );
          if (polyB.numeroConsenso) {
            registrarSiAcierto(proyB10(polyB.numeroConsenso), '', 'Polinómico (B10)', 'Consenso Base 10', 'polinomico', 'base10', 1);
          }
        }
      }
    } catch (err) {
      console.warn('Error auditando Polinómico:', err);
    }

    // 4. Pronósticos IA (Super Combinaciones Top 5 & Proyecciones 4C) — Normal & Base 10
    try {
      const iaN = Engine.computePronosticos(sinFuga) || [];
      iaN.slice(0, 8).forEach((p, i) =>
        registrarSiAcierto(p.num, '', 'Pronósticos IA', `Proyección 4C #${i + 1}`, 'pronosticos', 'numeros', i + 1)
      );
      const iaB = Engine.computePronosticos(sinFugaB10) || [];
      iaB.slice(0, 8).forEach((p, i) =>
        registrarSiAcierto(proyB10(p.num), '', 'Pronósticos IA (B10)', `Proyección 4C B10 #${i + 1}`, 'pronosticos', 'base10', i + 1)
      );
      const jevSig = Engine.computePronosticosJEVSignos(sinFuga) || [];
      const top5N = (Engine.computeCombinacionesTop5(
        sinFuga,
        Engine.computePronosticosJEVPrimeras(sinFuga) || [],
        Engine.computePronosticosJEV(sinFuga) || [],
        jevSig
      ) || []).slice(0, 5);
      top5N.forEach((c, i) =>
        registrarSiAcierto(c.numero, c.signo, 'Pronósticos IA', `Super Comb. Top #${i + 1}`, 'pronosticos', 'numeros', i + 1)
      );
      const top5B = (Engine.computeCombinacionesTop5(
        sinFugaB10,
        Engine.computePronosticosJEVPrimeras(sinFugaB10) || [],
        Engine.computePronosticosJEV(sinFugaB10) || [],
        jevSig
      ) || []).slice(0, 5);
      top5B.forEach((c, i) =>
        registrarSiAcierto(proyB10(c.numero), c.signo, 'Pronósticos IA (B10)', `Super Comb. B10 #${i + 1}`, 'pronosticos', 'base10', i + 1)
      );
    } catch (err) {
      console.warn('Error auditando Pronósticos IA:', err);
    }

    // 5. Predictor Adaptativo (Estrella + Top 8 4C) — se ejecuta en fase 2 asíncrona para no bloquear la UI
    if (incluirAdaptativo) {
      try {
        if (window.AstroAdaptive && typeof window.AstroAdaptive.compute === 'function' && arr.length >= 65) {
          const adpN = window.AstroAdaptive.compute(arr, { targetIdx: 1, loteria, otra, horizonte: 7 });
          if (adpN) {
            const topSig = adpN.signo && adpN.signo.ranking && adpN.signo.ranking[0] ? adpN.signo.ranking[0].signo : '';
            registrarSiAcierto(adpN.numeroEstrella, topSig, 'Adaptativo', 'Estrella 10 Expertos', 'adaptativo', 'numeros', 1);
            (adpN.top4C || []).slice(0, 8).forEach((it, i) =>
              registrarSiAcierto(it.numero, it.signoSugerido || '', 'Adaptativo', `Top 8 4C #${i + 1}`, 'adaptativo', 'numeros', i + 1)
            );
          }
          const adpB = window.AstroAdaptive.compute(serieB10All, { targetIdx: 1, loteria, otra: null, horizonte: 7 });
          if (adpB) {
            registrarSiAcierto(proyB10(adpB.numeroEstrella), '', 'Adaptativo (B10)', 'Estrella Base 10', 'adaptativo', 'base10', 1);
            (adpB.top4C || []).slice(0, 8).forEach((it, i) =>
              registrarSiAcierto(proyB10(it.numero), '', 'Adaptativo (B10)', `Top 8 Base 10 #${i + 1}`, 'adaptativo', 'base10', i + 1)
            );
          }
        }
      } catch (err) {
        console.warn('Error auditando Adaptativo:', err);
      }
    }

    hits.sort((a, b) => {
      const pa = (a.es4C ? 20 : (a.es3C ? 10 : (a.es2Ini1Fin ? 7 : 4))) + (a.esSigno ? 2 : 0);
      const pb = (b.es4C ? 20 : (b.es3C ? 10 : (b.es2Ini1Fin ? 7 : 4))) + (b.esSigno ? 2 : 0);
      if (pb !== pa) return pb - pa;
      return (a.rank || 99) - (b.rank || 99);
    });

    return {
      loteria,
      nombreLoteria: loteria === 'luna' ? 'Astro Luna' : 'Astro Sol',
      icono: loteria === 'luna' ? '🌙' : '☀️',
      real: { n: realNum, s: real.s || '', f: real.f || '' },
      base: { n: baseNum, f: base.f || '' },
      hits
    };
  }

  function evaluarAciertosAdaptativoSolo(loteria, arr, otra) {
    if (!Array.isArray(arr) || arr.length < 65 || !window.AstroAdaptive || !window.AstroEngine) return [];
    const Engine = window.AstroEngine;
    const real = arr[0];
    const base = arr[1];
    const realNum = String(real.n || '').padStart(4, '0').slice(0, 4);
    const baseNum = String(base.n || '').padStart(4, '0').slice(0, 4);
    const realSigNorm = normSignoAcierto(real.s);
    const serieB10All = Engine.construirSerieBase10(arr);
    const proyB10 = (db10Num) => Engine.sumarDB10ANumero(baseNum, db10Num);
    const out = [];
    const check = (numRaw, signo, predictor, bloque, modo, rank) => {
      const num = String(numRaw || '').replace(/[^0-9]/g, '').padStart(4, '0').slice(0, 4);
      if (num.length !== 4) return;
      const es4C = num === realNum;
      const es3C = !es4C && num.slice(1, 4) === realNum.slice(1, 4);
      const es2Ini1Fin = !es4C && !es3C && num.slice(0, 2) === realNum.slice(0, 2) && num[3] === realNum[3];
      const es2C = !es4C && !es3C && !es2Ini1Fin && num.slice(2, 4) === realNum.slice(2, 4);
      if (!es4C && !es3C && !es2Ini1Fin && !es2C) return;
      const sigNorm = normSignoAcierto(signo);
      const esSigno = Boolean(sigNorm && sigNorm !== 'TODOS' && realSigNorm && sigNorm === realSigNorm);
      out.push({ loteria, numero: num, signo: signo || '', es4C, es3C, es2Ini1Fin, es2C, esSigno, predictor, bloque, tabId: 'adaptativo', modo, rank });
    };
    try {
      const adpN = window.AstroAdaptive.compute(arr, { targetIdx: 1, loteria, otra, horizonte: 7 });
      if (adpN) {
        const topSig = adpN.signo && adpN.signo.ranking && adpN.signo.ranking[0] ? adpN.signo.ranking[0].signo : '';
        check(adpN.numeroEstrella, topSig, 'Adaptativo', 'Estrella 10 Expertos', 'numeros', 1);
        (adpN.top4C || []).slice(0, 8).forEach((it, i) => check(it.numero, it.signoSugerido || '', 'Adaptativo', `Top 8 4C #${i + 1}`, 'numeros', i + 1));
      }
      const adpB = window.AstroAdaptive.compute(serieB10All, { targetIdx: 1, loteria, otra: null, horizonte: 7 });
      if (adpB) {
        check(proyB10(adpB.numeroEstrella), '', 'Adaptativo (B10)', 'Estrella Base 10', 'base10', 1);
        (adpB.top4C || []).slice(0, 8).forEach((it, i) => check(proyB10(it.numero), '', 'Adaptativo (B10)', `Top 8 Base 10 #${i + 1}`, 'base10', i + 1));
      }
    } catch (err) {
      console.warn('Error en fase 2 Adaptativo:', err);
    }
    return out;
  }

  function renderPanelAciertosUltimosDOM(panel, gruposConAciertos, firmaActual) {
    if (!gruposConAciertos.length) {
      panel.style.display = 'none';
      panel.innerHTML = '';
      return;
    }

    try {
      if (localStorage.getItem('astro_hits_banner_dismissed_sig') === firmaActual) {
        panel.style.display = 'none';
        return;
      }
    } catch (e) {}

    let total4C = 0;
    let total3C = 0;
    let total2Ini1Fin = 0;
    let total2C = 0;
    gruposConAciertos.forEach(g => {
      g.hits.forEach(h => {
        if (h.es4C) total4C++;
        else if (h.es3C) total3C++;
        else if (h.es2Ini1Fin) total2Ini1Fin++;
        else if (h.es2C) total2C++;
      });
    });

    panel.classList.toggle('has-pleno4c', total4C > 0);
    panel.classList.toggle('only-2c', total4C === 0 && total3C === 0 && total2Ini1Fin === 0 && total2C > 0);
    const tituloBanner = total4C > 0
      ? '🏆 ¡PLENO DE 4 CIFRAS ACERTADO EN EL ÚLTIMO RESULTADO!'
      : (total3C > 0
        ? '🎯 ¡Acierto de 3 Cifras Directas en el Último Resultado!'
        : (total2Ini1Fin > 0
          ? '⚡ ¡Acierto de 2 Iniciales + Última en el Último Resultado!'
          : '✨ ¡Acierto de 2 Últimas Cifras (2C) en el Último Resultado!'));
    const iconoBanner = total4C > 0 ? '🏆' : (total3C > 0 ? '🎯' : (total2Ini1Fin > 0 ? '⚡' : '✨'));

    const resumenPartes = [];
    if (total4C > 0) resumenPartes.push(`<strong style="color:var(--accent-amber);">${total4C} pleno(s) 4C</strong>`);
    if (total3C > 0) resumenPartes.push(`<strong style="color:var(--accent-emerald);">${total3C} acierto(s) 3C directas</strong>`);
    if (total2Ini1Fin > 0) resumenPartes.push(`<strong style="color:#c084fc;">${total2Ini1Fin} acierto(s) 2 ini + últ</strong>`);
    if (total2C > 0) resumenPartes.push(`<strong style="color:var(--accent-cyan);">${total2C} acierto(s) 2C finales</strong>`);

    const gruposHtml = gruposConAciertos.map(g => {
      const chipsHtml = g.hits.map(h => {
        const numFormatted = h.es4C
          ? `<span class="hit-match">${h.numero}</span>`
          : (h.es3C
            ? `<span>${h.numero[0]}</span><span class="hit-match">${h.numero.slice(1, 4)}</span>`
            : (h.es2Ini1Fin
              ? `<span class="hit-match">${h.numero.slice(0, 2)}</span><span>${h.numero[2]}</span><span class="hit-match">${h.numero[3]}</span>`
              : `<span>${h.numero.slice(0, 2)}</span><span class="hit-match">${h.numero.slice(2, 4)}</span>`));
        const tipoBadge = h.es4C
          ? '<span class="badge badge-warning" style="font-size:0.66rem;padding:0.12rem 0.42rem;">🏆 4C EXACTAS</span>'
          : (h.es3C
            ? '<span class="badge badge-success" style="font-size:0.66rem;padding:0.12rem 0.42rem;">🎯 3C DIRECTAS</span>'
            : (h.es2Ini1Fin
              ? '<span class="badge badge-primary" style="font-size:0.66rem;padding:0.12rem 0.42rem;">⚡ 2 INI + ÚLT</span>'
              : '<span class="badge badge-info" style="font-size:0.66rem;padding:0.12rem 0.42rem;">✨ 2C FINALES</span>'));
        const sigBadge = h.esSigno
          ? `<span class="badge badge-primary" style="font-size:0.64rem;padding:0.12rem 0.4rem;">+ ${h.signo} ✓</span>`
          : '';
        const chipCls = h.es4C ? 'is-4c' : (h.es2Ini1Fin ? 'is-2i1f' : (h.es2C ? 'is-2c' : ''));
        const canJump = !h.noJump && ['mixto', 'secuencial', 'polinomico', 'adaptativo', 'pronosticos'].includes(h.tabId);
        return `
          <div class="predictor-hit-chip ${chipCls}">
            <span class="predictor-hit-num">${numFormatted}</span>
            ${tipoBadge}
            ${sigBadge}
            <span style="color:var(--text-main);font-weight:700;">${h.predictor}</span>
            <span style="color:var(--text-muted);font-size:0.73rem;">· ${h.bloque}</span>
            ${canJump ? `<button type="button" class="predictor-hit-go" data-hit-jump-tab="${h.tabId}" data-hit-jump-lot="${g.loteria}" data-hit-jump-modo="${h.modo}" title="Abrir este predictor en la simulación del sorteo anterior para ver el detalle">Ver →</button>` : ''}
          </div>
        `;
      }).join('');

      return `
        <div class="predictor-hits-lot-group">
          <div class="predictor-hits-lot-head">
            <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
              <strong>${g.icono} ${g.nombreLoteria}</strong>
              <span class="badge badge-info col-mono" style="font-size:0.72rem;">${formatearFechaHumana(g.real.f)}</span>
              <span>Resultado oficial: <strong class="col-mono" style="font-size:0.95rem;color:var(--accent-cyan);">#${g.real.n}</strong> ${g.real.s ? renderSignoWithIcon(g.real.s, 14) : ''}</span>
            </div>
            <span style="font-size:0.72rem;color:var(--text-muted);">${g.baseTxt ? g.baseTxt : `Calculado previamente desde base #${g.base.n} (${g.base.f})`}</span>
          </div>
          <div class="predictor-hits-grid">${chipsHtml}</div>
        </div>
      `;
    }).join('');

    panel.innerHTML = `
      <div class="predictor-hits-header">
        <div class="predictor-hits-title-wrap">
          <span style="font-size:1.55rem;">${iconoBanner}</span>
          <div>
            <div style="font-size:0.98rem;font-weight:800;color:var(--text-main);">${tituloBanner}</div>
            <div style="font-size:0.76rem;color:var(--text-muted);margin-top:0.1rem;">
              Verificación causal sin fuga de datos (calculado antes de conocer el resultado actual):
              ${resumenPartes.join(' · ')}
            </div>
          </div>
        </div>
        <button type="button" id="btnCerrarPanelAciertos" class="predictor-hits-close" title="Cerrar este aviso hasta el próximo resultado nuevo">
          ✕ Cerrar
        </button>
      </div>
      ${gruposHtml}
    `;
    panel.style.display = 'block';

    const btnCerrar = document.getElementById('btnCerrarPanelAciertos');
    if (btnCerrar) {
      btnCerrar.addEventListener('click', () => {
        panel.style.display = 'none';
        try { localStorage.setItem('astro_hits_banner_dismissed_sig', firmaActual); } catch (e) {}
      });
    }

    panel.querySelectorAll('[data-hit-jump-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-hit-jump-tab');
        const lot = btn.getAttribute('data-hit-jump-lot');
        const modo = btn.getAttribute('data-hit-jump-modo') || 'numeros';
        const setModoUi = (predKey, m) => {
          const grp = document.querySelector(`[data-pred-modo-group="${predKey}"]`);
          if (grp) {
            grp.querySelectorAll('[data-pred-modo]').forEach(b => {
              b.classList.toggle('active', b.getAttribute('data-modo-val') === m);
            });
          }
        };
        if (lot === 'luna' || lot === 'sol') {
          setLoteria(lot);
        }
        if (tab === 'secuencial') {
          state.secuencial.targetIdx = 1;
          state.secuencial.modo = modo;
          setModoUi('secuencial', modo);
        } else if (tab === 'polinomico') {
          state.polinomico.targetIdx = 1;
          state.polinomico.modo = modo;
          setModoUi('polinomico', modo);
        } else if (tab === 'adaptativo') {
          state.adaptativo.targetIdx = 1;
          state.adaptativo.modo = modo;
          setModoUi('adaptativo', modo);
        } else if (tab === 'mixto') {
          state.mixto.targetIdx = 1;
        } else if (tab === 'pronosticos') {
          state.pronosticos.targetIdx = 1;
          state.pronosticos.modo = modo;
          setModoUi('pronosticos', modo);
          delete state.calculos.pronosticos;
          delete state.calculos.pronosticosJEV;
          delete state.calculos.pronosticosJEVPrimeras;
          delete state.calculos.pronosticosJEVSignos;
          delete state.calculos.combinacionesTop5;
        }
        state.calculos.secuencial = null;
        state.calculos.polinomico = null;
        state.calculos.adaptativo = null;
        state.calculos.mixto = null;
        setTab(tab);
        recalcularYRenderizar();
      });
    });
  }

  function evaluarYMostrarAciertosUltimos(forzarMostrar = false) {
    const panel = document.getElementById('panelAciertosUltimos');
    if (!panel || !state.data) return;

    const lunaArr = state.data.luna || [];
    const solArr = state.data.sol || [];
    const sigLuna = lunaArr[0] ? `${lunaArr[0].f}:${lunaArr[0].n}` : '';
    const sigSol = solArr[0] ? `${solArr[0].f}:${solArr[0].n}` : '';
    const firmaActual = `L:${sigLuna}|S:${sigSol}`;

    if (!forzarMostrar) {
      try {
        if (localStorage.getItem('astro_hits_banner_dismissed_sig') === firmaActual) {
          panel.style.display = 'none';
          return;
        }
      } catch (e) {}
    } else {
      try { localStorage.removeItem('astro_hits_banner_dismissed_sig'); } catch (e) {}
    }

    // Fase 1 rápida (< 400ms): Mixto, Secuencial (Oro + Fusión), Polinómico y Pronósticos IA (Normal y Base 10)
    const resLuna = evaluarAciertosPredictoresParaLoteria('luna', lunaArr, solArr, false);
    const resSol = evaluarAciertosPredictoresParaLoteria('sol', solArr, lunaArr, false);
    const gruposActuales = [resLuna, resSol].filter(g => g && g.hits && g.hits.length > 0);
    const extrasCombinado = [];
    const gruposVisibles = () => [resLuna, resSol].concat(extrasCombinado).filter(g => g && g.hits && g.hits.length > 0);
    renderPanelAciertosUltimosDOM(panel, gruposActuales, firmaActual);

    // Fase 2 en segundo plano: Predictor Adaptativo (Luna y Sol) sin congelar la carga inicial
    const mergeAdaptativo = (grupoObj, nuevosHits) => {
      if (!grupoObj || !nuevosHits.length) return false;
      const existentes = new Set(grupoObj.hits.map(h => `${h.tabId}|${h.modo}|${h.bloque}|${h.numero}`));
      let added = false;
      nuevosHits.forEach(h => {
        const k = `${h.tabId}|${h.modo}|${h.bloque}|${h.numero}`;
        if (!existentes.has(k)) {
          existentes.add(k);
          grupoObj.hits.push(h);
          added = true;
        }
      });
      if (added) {
        grupoObj.hits.sort((a, b) => {
          const pa = (a.es4C ? 20 : (a.es3C ? 10 : (a.es2Ini1Fin ? 7 : 4))) + (a.esSigno ? 2 : 0);
          const pb = (b.es4C ? 20 : (b.es3C ? 10 : (b.es2Ini1Fin ? 7 : 4))) + (b.esSigno ? 2 : 0);
          return pb !== pa ? pb - pa : (a.rank || 99) - (b.rank || 99);
        });
      }
      return added;
    };

    setTimeout(() => {
      if (!state.data || state.data.luna !== lunaArr) return;
      const adpHitsL = evaluarAciertosAdaptativoSolo('luna', lunaArr, solArr);
      if (mergeAdaptativo(resLuna, adpHitsL)) {
        renderPanelAciertosUltimosDOM(panel, gruposVisibles(), firmaActual);
      }
      setTimeout(() => {
        if (!state.data || state.data.sol !== solArr) return;
        const adpHitsS = evaluarAciertosAdaptativoSolo('sol', solArr, lunaArr);
        if (mergeAdaptativo(resSol, adpHitsS)) {
          renderPanelAciertosUltimosDOM(panel, gruposVisibles(), firmaActual);
        }
      }, 150);
    }, 250);

    // Fase 3: serie COMBINADA (Luna + Sol intercaladas). Para validar el ultimo resultado de cada loteria se
    // evaluan las predicciones generadas con la base inmediata anterior (offset 1) y tambien las generadas
    // ANTES del ultimo sorteo de la otra loteria (offset 2), que ya fueron reemplazadas por una nueva combinacion.
    setTimeout(() => {
      if (!state.data || state.data.luna !== lunaArr) return;
      let serie = [];
      try {
        const raw = construirCombinadosDesdeBase(state.data) || [];
        serie = (state.combinadoDistEnConjunto && window.AstroEngine && typeof window.AstroEngine.recalcularMetricasEnConjunto === 'function')
          ? window.AstroEngine.recalcularMetricasEnConjunto(raw)
          : raw;
      } catch (e) { serie = []; }
      if (!Array.isArray(serie) || serie.length < 45) return;

      const tareas = [];
      ['luna', 'sol'].forEach(lot => {
        const idx = serie.findIndex(r => r && r.l === lot);
        if (idx < 0) return;
        [1, 2].forEach(offset => tareas.push({ lot, idx, offset }));
      });

      const icono = (l) => (l === 'sol' ? '☀️' : '🌙');
      const nombre = (l) => (l === 'sol' ? 'Astro Sol' : 'Astro Luna');
      const correr = (k) => {
        if (k >= tareas.length) return;
        if (!state.data || state.data.luna !== lunaArr) return;
        const { lot, idx, offset } = tareas[k];
        try {
          const arrC = offset === 1
            ? serie.slice(idx)
            : [serie[idx]].concat(serie.slice(idx + 2));
          const otraLot = lot === 'luna' ? solArr : lunaArr;
          const res = evaluarAciertosPredictoresParaLoteria(lot, arrC, otraLot, false);
          if (res && res.hits && res.hits.length) {
            const baseReg = arrC[1] || {};
            const baseLot = baseReg.l === 'sol' ? 'sol' : 'luna';
            const desc = offset === 1
              ? `base inmediata ${icono(baseLot)} ${nombre(baseLot)} #${res.base.n}`
              : `base previa a ${nombre(serie[idx + 1] && serie[idx + 1].l === 'sol' ? 'sol' : 'luna')} ${icono(baseLot)} #${res.base.n}`;
            res.nombreLoteria = `${nombre(lot)} · ⚡ Combinado (${offset === 1 ? 'combinación vigente' : 'combinación anterior'})`;
            res.baseTxt = `Serie combinada · calculado desde ${desc} (${res.base.f})`;
            res.esCombinado = true;
            res.hits.forEach(h => {
              h.noJump = true;
              h.predictor = `${h.predictor} ⚡Comb.`;
            });
            extrasCombinado.push(res);
            renderPanelAciertosUltimosDOM(panel, gruposVisibles(), firmaActual);
          }
        } catch (err) {
          console.warn('Error auditando serie combinada:', err);
        }
        setTimeout(() => correr(k + 1), 120);
      };
      correr(0);
    }, 700);
  }

  // ============================================================================
  // ACCIONES REMOTAS (SINCRONIZACIÓN Y EXPORTACIÓN)
  // ============================================================================

  async function sincronizarResultados() {
    if (!dom.btnSync) return;
    dom.btnSync.classList.add('loading');
    dom.btnSync.disabled = true;
    mostrarToast('Sincronizando resultados desde astroluna.co hacia Supabase...', 'info');

    try {
      const res = await apiFetch('/api/actualizar', { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.ok) {
        const nuevos = data.resultado && typeof data.resultado.total_insertados === 'number'
          ? data.resultado.total_insertados
          : null;
        const msg = nuevos !== null && nuevos > 0
          ? `¡Supabase sincronizado con éxito! (+${nuevos} nuevos registros)`
          : '¡Supabase sincronizado con éxito! Ya estás al día.';
        mostrarToast(msg, 'success');
        await cargarDatos({ forzarPanelAciertos: true });
      } else {
        throw new Error(data.detail || data.error || 'Fallo en la actualización');
      }
    } catch (err) {
      mostrarToast(`No se pudo sincronizar: ${err.message}`, 'error');
    } finally {
      dom.btnSync.classList.remove('loading');
      dom.btnSync.disabled = false;
    }
  }

  async function exportarExcel() {
    mostrarToast('Generando libro Excel (.xlsx) en el servidor...', 'info');
    try {
      const res = await apiFetch('/api/exportar_excel?loteria=all', { method: 'GET' });
      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          msg = errJson.detail || errJson.error || msg;
        } catch (e) {}
        throw new Error(msg);
      }
      const blob = await res.blob();
      const disp = res.headers.get('Content-Disposition') || '';
      const match = disp.match(/filename="?([^"]+)"?/i);
      const filename = match ? match[1] : `astro_resultados_${new Date().toISOString().slice(0, 10)}.xlsx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      mostrarToast(`¡Excel descargado (${filename})!`, 'success');
    } catch (err) {
      mostrarToast(`Error al descargar Excel: ${err.message}`, 'error');
    }
  }

  function mostrarToast(mensaje, tipo = 'info') {
    if (!dom.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${tipo}`;
    const icono = tipo === 'success' ? '✓' : tipo === 'error' ? '✕' : 'ℹ';
    toast.innerHTML = `<span>${icono}</span> <span>${mensaje}</span>`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

})();

