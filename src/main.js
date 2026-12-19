import { readOrigin, originUrl, renderMiralinCard } from './miralin.js?v=corners-v1';
import { renderConvenis } from './convenis.js?v=historic-list-v1';
import { renderVendaDiners } from './venda-diners.js?v=venda-v1';
import { renderObjectes } from './objectes.js?v=objectes-v1';
import { renderFarmacioles } from './farmacioles.js?v=farmacioles-v1';
import { renderAtencio } from './atencio.js?v=atencio-v2';
import { callAdmin, launcherHeartbeat, recordOpen, renderAdministration } from './administration.js?v=activity-v2';
let canAdmin = false;
import { renderMap } from './map.js?v=image-gestures-v1';
import { modules } from './modules.js?v=vaga-admin-v1';
import { renderCalendaris, renderTramits, renderCobraments, renderRC } from './miniapps.js?v=calendaris-v3';
import { renderTMobilitat } from './tmobilitat.js?v=image-gestures-v1';
import { renderAscensors } from './ascensors.js?v=ascensors-v1';
import { renderPAE } from './pae.js?v=pae-v3';
import { renderDossiers } from './dossiers.js?v=dossiers-v1';
import { renderPermisos } from './permisos.js?v=permisos-v4';
import { checkSession, loginUrl, SESSION_KEY } from './session.js';
import { getUnreadCounts } from './cquadre.js?v=cquadre-manual-v1';
import { renderCQuadre } from './cquadre-view.js?v=cquadre-open-read-v4';
import { renderBustia } from './bustia.js?v=administracio-v1';

const content = document.querySelector('main');
const MODULE_ORDER_KEY = 'tmb-agent-module-order-v1';

function orderedModules() {
  let saved = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(MODULE_ORDER_KEY) || '[]');
    if (Array.isArray(parsed)) saved = parsed.filter(id => typeof id === 'string');
  } catch {}

  const byId = new Map(modules.map(module => [module.id, module]));
  const ordered = saved.map(id => byId.get(id)).filter(Boolean);
  const known = new Set(ordered.map(module => module.id));
  return [...ordered, ...modules.filter(module => !known.has(module.id))];
}

function saveModuleOrder(grid) {
  const order = [...grid.querySelectorAll('.card[data-module]')].map(card => card.dataset.module);
  localStorage.setItem(MODULE_ORDER_KEY, JSON.stringify(order));
}

function enableModuleReorder(grid) {
  let timer = 0;
  let active = null;
  let startX = 0;
  let startY = 0;
  let suppressClick = false;

  const clearTimer = () => {
    if (timer) window.clearTimeout(timer);
    timer = 0;
  };

  const begin = (card) => {
    active = card;
    suppressClick = true;
    grid.classList.add('reordering');
    card.classList.add('card-dragging');
    if (navigator.vibrate) navigator.vibrate(25);
  };

  const moveActive = (x, y) => {
    if (!active) return;
    const target = document.elementFromPoint(x, y)?.closest('.card[data-module]');
    if (!target || target === active || target.parentElement !== grid) return;

    const rect = target.getBoundingClientRect();
    const before = y < rect.top + rect.height / 2 ||
      (Math.abs(y - (rect.top + rect.height / 2)) < rect.height * 0.25 &&
       x < rect.left + rect.width / 2);

    grid.insertBefore(active, before ? target : target.nextSibling);
  };

  const finish = () => {
    clearTimer();
    if (!active) return;
    saveModuleOrder(grid);
    active.classList.remove('card-dragging');
    grid.classList.remove('reordering');
    active = null;
    window.setTimeout(() => { suppressClick = false; }, 120);
  };

  // Mòbil: Touch Events permeten mantenir l'scroll normal fins que
  // la pulsació llarga activa realment el mode de reordenació.
  grid.addEventListener('touchstart', event => {
    if (event.touches.length !== 1) return;
    const card = event.target.closest('.card[data-module]');
    if (!card) return;

    clearTimer();
    active = null;
    const touch = event.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
    timer = window.setTimeout(() => begin(card), 500);
  }, { passive: true });

  grid.addEventListener('touchmove', event => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];

    if (!active) {
      if (Math.hypot(touch.clientX - startX, touch.clientY - startY) > 12) clearTimer();
      return;
    }

    event.preventDefault();
    moveActive(touch.clientX, touch.clientY);
  }, { passive: false });

  grid.addEventListener('touchend', () => {
    if (active) finish();
    else clearTimer();
  }, { passive: true });

  grid.addEventListener('touchcancel', () => {
    if (active) finish();
    else clearTimer();
  }, { passive: true });

  // PC: ratolí amb el mateix gest de pulsació mantinguda.
  grid.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    const card = event.target.closest('.card[data-module]');
    if (!card) return;

    clearTimer();
    active = null;
    startX = event.clientX;
    startY = event.clientY;
    timer = window.setTimeout(() => begin(card), 350);
  });

  grid.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    if (!active) {
      if (timer && Math.hypot(event.clientX - startX, event.clientY - startY) > 10) clearTimer();
      return;
    }
    event.preventDefault();
    moveActive(event.clientX, event.clientY);
  });

  grid.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') return;
    if (active) finish();
    else clearTimer();
  });

  grid.addEventListener('click', event => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  grid.addEventListener('dragstart', event => event.preventDefault());
  grid.addEventListener('contextmenu', event => {
    if (active || timer) event.preventDefault();
  });
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
function icon(module) {
  if (module.icon) {
    const img = element('img', 'module-icon');
    img.src = module.icon;
    img.alt = '';
    return img;
  }
  const placeholder = element('span', 'module-icon placeholder', module.initials);
  placeholder.setAttribute('aria-hidden', 'true');
  return placeholder;
}
function setCQuadreBadge(kind, count) {
  const card = document.querySelector('[data-module="cquadre"]');
  if (!card) return;

  const badge = card.querySelector(`.cquadre-overlay-badge[data-kind="${kind}"]`);
  if (!badge) return;

  badge.replaceChildren();

  if (count > 0) {
    badge.hidden = false;
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.setAttribute('aria-label', `${kind === 'cquadre' ? 'C.Quadre' : 'Avisos'}: ${count} pendents`);
  } else {
    badge.hidden = true;
  }
}

function setCQuadreBadges(counts) {
  setCQuadreBadge('cquadre', Number(counts?.cquadre) || 0);
  setCQuadreBadge('avisos', Number(counts?.avisos) || 0);
}

async function refreshCQuadreBadges() {
  try { setCQuadreBadges(await getUnreadCounts()); } catch {}
}

function render() {
  const route = location.hash.slice(1) || '/';
  const cquadreView = route === '/cquadre/cquadre'
    ? 'cquadre'
    : route === '/cquadre/avisos'
      ? 'avisos'
      : 'all';
  const moduleRoute = route.startsWith('/miralin') ? '/miralin' : route.startsWith('/cquadre/') ? '/cquadre' : route;
  const shortcutModule = modules.find(module => moduleRoute === `/${module.id}`);
  const miniapps = { calendaris: renderCalendaris, tramits: renderTramits, cobraments: renderCobraments, rc: renderRC };
  if (shortcutModule && miniapps[shortcutModule.id]) {
    document.title = `${shortcutModule.name} · TMB Agent`;
    document.body.classList.remove('home');
    content.replaceChildren(miniapps[shortcutModule.id]());
    return;
  }
  if (route === '/administracio') {
    document.title = 'Administració · TMB Agent';
    document.body.classList.remove('home');
    content.replaceChildren();
    if (canAdmin) content.append(renderAdministration());
    else content.append(element('p', 'notice', 'Accés denegat'));
    return;
  }
  if (shortcutModule?.id === 'miralin') {
    const board = originUrl(readOrigin() || '413');
    recordOpen('miralin');
    // Android can resume this document when its external browser tab is closed.
    history.replaceState(history.state, '', '#/');
    render();
    location.assign(board);
    return;
  }
  const destination = shortcutModule?.appUrl || shortcutModule?.externalUrl;
  if (destination) { recordOpen(shortcutModule.id); location.replace(destination); return; }
  document.body.classList.toggle('home', route === '/' || location.hash === '#content');
  content.replaceChildren();
  if (route === '/' || location.hash === '#content') {
    document.title = 'TMB Agent';
    const grid = element('nav', 'grid');
    grid.setAttribute('aria-label', 'Mòduls');
    orderedModules().filter(module => !module.adminOnly || canAdmin).forEach(module => {
      if (module.id === 'miralin') { grid.append(renderMiralinCard(module, icon(module))); return; }
      const isCQuadre = module.id === 'cquadre';

      if (isCQuadre) {
        const card = element('div', 'card card-cquadre');
        card.dataset.module = module.id;

        const visual = element('div', 'cquadre-visual');

        const imageLink = element('a', 'cquadre-image-link');
        imageLink.href = '#/cquadre';
        imageLink.append(icon(module));

        const cq = element('a', 'cquadre-overlay-badge cquadre-overlay-badge-cquadre');
        cq.dataset.kind = 'cquadre';
        cq.href = '#/cquadre/cquadre';
        cq.setAttribute('aria-label', 'Obrir C.Quadre pendents');

        const avisos = element('a', 'cquadre-overlay-badge cquadre-overlay-badge-avisos');
        avisos.dataset.kind = 'avisos';
        avisos.href = '#/cquadre/avisos';
        avisos.setAttribute('aria-label', 'Obrir Avisos pendents');

        visual.append(imageLink, cq, avisos);

        const titleLink = element('a', 'card-copy cquadre-title-link');
        titleLink.href = '#/cquadre';
        titleLink.append(element('h2', '', module.name));

        card.append(visual, titleLink);
        grid.append(card);
        return;
      }

      const card = element('a', 'card');
      card.dataset.module = module.id;
      card.href = module.id === 'miralin' ? (readOrigin() ? originUrl(readOrigin()) : '#/miralin') : module.appUrl || module.externalUrl || `#/${module.id}`;
      if (module.externalUrl && (module.id !== 'miralin' || readOrigin())) {
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }

      const copy = element('div', 'card-copy');
      copy.append(element('h2', '', module.name));
      card.append(icon(module), copy);
      if (module.id === 'computo' && canAdmin) {
        try {
          const session = JSON.parse(localStorage.getItem(SESSION_KEY));
          if (session?.user?.app_metadata?.computo_sap_admin === true && session.expires_at * 1000 > Date.now()) {
            const badge = element('span', 'computo-pilot-badge', 'NOU');
            card.style.position = 'relative';
            badge.style.cssText = 'position:absolute;top:3px;right:3px;z-index:2;pointer-events:none;border-radius:20px;padding:3px 7px;background:#b91c3b;color:white;font:800 11px/1.2 system-ui;box-shadow:0 1px 4px #0005';
            card.append(badge);
          }
        } catch { /* Missing session metadata leaves the standard icon intact. */ }
      }
      grid.append(card);
    });
    const hero = element('div', 'metro-hero');
    hero.setAttribute('aria-hidden', 'true');
    const lines = element('img', 'metro-lines');
    lines.src = './assets/metro-lines.svg'; lines.alt = '';
    hero.append(lines);
    content.append(hero, grid);
    enableModuleReorder(grid);
    grid.addEventListener('click', event => {
      const card = event.target.closest('[data-module]');
      const module = modules.find(item => item.id === card?.dataset.module);
      if (!event.defaultPrevented && card && card.dataset.module !== 'administracio' && module?.trackOpens !== false) recordOpen(card.dataset.module);
    });
    const schedule = window.requestIdleCallback || ((callback) => window.setTimeout(callback, 0));
    schedule(refreshCQuadreBadges);
  } else {
    const module = modules.find(item => moduleRoute === `/${item.id}`);
    if (module?.id === 'cquadre') {
      const title = cquadreView === 'cquadre'
        ? 'C.Quadre'
        : cquadreView === 'avisos'
          ? 'Avisos'
          : module.name;
      const subtitle = cquadreView === 'cquadre'
        ? 'Complements de Quadre pendents de llegir'
        : cquadreView === 'avisos'
          ? 'Avisos pendents de llegir'
          : module.description;

      document.title = `${title} · TMB Agent`;
      const panel = element('section', 'panel cquadre-panel');
      panel.append(
        icon(module),
        element('p', 'eyebrow', 'TMB AGENT'),
        element('h1', '', title),
        element('p', 'subtitle', subtitle),
      );
      content.append(panel);
      renderCQuadre(setCQuadreBadge, cquadreView).then(view => panel.append(view));
      return;
    }
    if (module?.id === 't-mobilitat') {
      document.title = 'T-mobilitat · TMB Agent';
      content.append(renderTMobilitat());
      return;
    }
    if (module?.id === 'convenis') {
      document.title = 'Convenis · TMB Agent';
      content.append(renderConvenis());
      return;
    }
    if (module?.id === 'venda-diners') {
      document.title = 'Incidències de venda i diners trobats · TMB Agent';
      content.append(renderVendaDiners());
      return;
    }
    if (module?.id === 'objectes-perduts') {
      document.title = 'Objectes perduts · TMB Agent';
      content.append(renderObjectes());
      return;
    }
    if (module?.id === 'farmacioles') {
      document.title = 'Farmacioles i material d’estació · TMB Agent';
      content.append(renderFarmacioles());
      return;
    }
    if (module?.id === 'atencio') {
      document.title = 'Atenció al viatger · TMB Agent';
      content.append(renderAtencio());
      return;
    }
    if (module?.id === 'dossiers') {
      document.title = 'Dossiers d’emergència · TMB Agent';
      content.append(renderDossiers());
      return;
    }
    if (module?.id === 'pae') {
      document.title = 'PAE (EPAM) · TMB Agent';
      content.append(renderPAE());
      return;
    }
    if (module?.id === 'ascensors') {
      document.title = 'Rescat ascensors · TMB Agent';
      content.append(renderAscensors());
      return;
    }
    if (module?.id === 'permisos') {
      document.title = 'Permisos TMB · TMB Agent';
      content.append(renderPermisos());
      return;
    }
    if (module?.id === 'mapa-metro') {
      document.title = 'Mapa Metro · TMB Agent';
      content.append(renderMap());
      return;
    }
    if (module?.id === 'bustia') {
      document.title = 'Bústia · TMB Agent';
      const panel = element('section', 'panel bustia-panel');
      panel.append(
        icon(module),
        element('p', 'eyebrow', 'TMB AGENT'),
        element('h1', '', module.name),
        element('p', 'subtitle', module.description),
        renderBustia(),
      );
      content.append(panel);
      return;
    }
    const panel = element('section', 'panel');
    document.title = `${module?.name || 'Pàgina no trobada'} · TMB Agent`;
    if (module) {
      panel.append(icon(module), element('p', 'eyebrow', 'TMB AGENT'), element('h1', '', module.name), element('p', 'subtitle', module.description));
      let external;
      try { const url = new URL(module.externalUrl); if (url.protocol === 'https:') external = url.href; } catch {}
      if (external) {
        const link = element('a', 'button', `Obrir ${module.name} ↗`);
        link.href = external; link.target = '_blank'; link.rel = 'noopener noreferrer';
        panel.append(link);
      } else {
        panel.append(element('span', 'badge', 'Properament'), element('p', 'notice', 'Aquest espai està preparat. El contingut estarà disponible més endavant.'));
      }
    } else {
      panel.append(element('h1', '', 'Pàgina no trobada'), element('p', 'subtitle', 'Torna a l’inici per triar un mòdul.'));
    }
    content.append(back, panel);
  }
}

let checking = 0;
let renderedRoute = null;
async function authorizedRender() {
  const requestId = ++checking;
  const route = location.hash;
  const preserveView = renderedRoute !== null && renderedRoute === route;
  if (!preserveView) {
    renderedRoute = null;
    content.replaceChildren(element('p', 'notice', 'Comprovant el teu accés…'));
  }
  try {
    const state = await checkSession();
    if (requestId !== checking) return;
    if (state !== 'approved') {
      renderedRoute = null;
      content.replaceChildren();
      location.replace(loginUrl(location));
      return;
    }
    // La portada debe conocer si el usuario puede ver las herramientas privadas.
    // La autorización sigue haciéndose en servidor; aquí solo se obtiene la capacidad.
    try { canAdmin = (await callAdmin({ action: 'capabilities' })).can_manage === true; } catch { canAdmin = false; }
    if (requestId !== checking) return;
    launcherHeartbeat(!document.hidden);
    if (!preserveView || (route === '#/administracio' && !canAdmin)) {
      render();
      renderedRoute = location.hash;
    }
  } catch {
    if (requestId !== checking) return;
    if (preserveView) return;
    const retry = element('button', 'button', 'Tornar-ho a provar');
    retry.addEventListener('click', authorizedRender);
    content.replaceChildren(element('p', 'notice', 'No s’ha pogut comprovar la sessió. Revisa la connexió i torna-ho a provar.'), retry);
  }
}

function startApp() {
  setInterval(() => { if (!document.hidden) launcherHeartbeat(true); }, 25000);
  authorizedRender();
  window.addEventListener('hashchange', () => { authorizedRender(); content.focus(); window.scrollTo(0, 0); });
  window.addEventListener('storage', event => { if (event.key === SESSION_KEY || event.key === null) authorizedRender(); });
  window.addEventListener('pageshow', event => { if (event.persisted) authorizedRender(); });
  window.addEventListener('pagehide', () => { launcherHeartbeat(false); ++checking; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { launcherHeartbeat(false); ++checking; }
    else authorizedRender();
  });
  setInterval(() => { if (!document.hidden) authorizedRender(); }, 3600000);

}
startApp();
