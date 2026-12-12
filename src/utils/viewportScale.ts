export interface ViewportMapping {
  appZoom: number;
  rectToViewportX: number;
  rectToViewportY: number;
  portalOriginX: number;
  portalOriginY: number;
  portalScaleX: number;
  portalScaleY: number;
  keyScaleRatio: number;
}

export interface ViewportRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export function getAppZoom(): number {
  if (typeof document === 'undefined') return 1;
  const raw = (document.body.style as unknown as { zoom?: string }).zoom || '1';
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Empirically measures the relationship between:
 * 1) Browser viewport/pointer space (PointerEvent/Touch.clientX, clientY)
 * 2) Non-fixed DOM element getBoundingClientRect() inside document.body
 * 3) Fixed portal overlay coordinate space
 *
 * Works consistently across Chrome 128+ standardized CSS zoom, legacy Blink zoom,
 * and mobile WebKit/Safari where fixed containers may not inherit body zoom.
 */
export function measureViewportMapping(
  bodyProbeEl?: HTMLElement | null,
  portalProbeEl?: HTMLElement | null
): ViewportMapping {
  const appZoom = getAppZoom();

  let rectToViewportX = 1;
  let rectToViewportY = 1;

  if (bodyProbeEl) {
    const br = bodyProbeEl.getBoundingClientRect();
    if (br.width > 0 && br.height > 0) {
      const bodyRatioX = br.width / 100;
      const bodyRatioY = br.height / 100;
      rectToViewportX = appZoom / bodyRatioX;
      rectToViewportY = appZoom / bodyRatioY;
    }
  }

  let portalOriginX = 0;
  let portalOriginY = 0;
  let portalScaleX = appZoom;
  let portalScaleY = appZoom;

  if (portalProbeEl) {
    const pr = portalProbeEl.getBoundingClientRect();
    if (pr.width > 0 && pr.height > 0) {
      portalOriginX = pr.left * rectToViewportX;
      portalOriginY = pr.top * rectToViewportY;
      portalScaleX = (pr.width / 100) * rectToViewportX;
      portalScaleY = (pr.height / 100) * rectToViewportY;
    }
  }

  const keyScaleRatio = portalScaleX > 0 ? appZoom / portalScaleX : 1;

  return {
    appZoom,
    rectToViewportX,
    rectToViewportY,
    portalOriginX,
    portalOriginY,
    portalScaleX,
    portalScaleY,
    keyScaleRatio,
  };
}

export function viewportPointToPortal(
  clientX: number,
  clientY: number,
  m: ViewportMapping
): { x: number; y: number } {
  return {
    x: (clientX - m.portalOriginX) / m.portalScaleX,
    y: (clientY - m.portalOriginY) / m.portalScaleY,
  };
}

export function portalPointToViewport(
  px: number,
  py: number,
  m: ViewportMapping
): { x: number; y: number } {
  return {
    x: m.portalOriginX + px * m.portalScaleX,
    y: m.portalOriginY + py * m.portalScaleY,
  };
}

export function elementRectToViewport(
  el: HTMLElement,
  m: ViewportMapping
): ViewportRect {
  const r = el.getBoundingClientRect();
  return {
    left: r.left * m.rectToViewportX,
    top: r.top * m.rectToViewportY,
    right: r.right * m.rectToViewportX,
    bottom: r.bottom * m.rectToViewportY,
    width: r.width * m.rectToViewportX,
    height: r.height * m.rectToViewportY,
  };
}
