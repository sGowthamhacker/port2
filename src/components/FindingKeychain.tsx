import React, { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  playKeychainArmSound,
  playKeychainPickupSound,
  playKeychainTargetLockSound,
  playKeychainReleaseSound,
} from '../utils/cyberAudio';
import {
  measureViewportMapping,
  viewportPointToPortal,
  portalPointToViewport,
  elementRectToViewport,
  ViewportMapping,
} from '../utils/viewportScale';

interface FindingKeychainProps {
  isKeyArmed: boolean;
  onToggleArm: () => void;
  lockedCount: number;
  onUnlockTarget: (findingId: string) => void;
  onHoverTargetChange?: (findingId: string | null) => void;
  unlockNotice?: string | null;
}

function SecurityKeySvg({
  glow = false,
  armed = false,
  className = '',
}: {
  glow?: boolean;
  armed?: boolean;
  className?: string;
}) {
  const strokeColor = glow ? '#34d399' : armed ? '#fbbf24' : '#f59e0b';
  const fillAccent = glow ? '#10b981' : armed ? '#f59e0b' : '#d97706';

  return (
    <svg
      viewBox="0 0 36 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Keychain split ring (center at 18, 9) */}
      <circle cx="18" cy="9" r="6.5" stroke="#d4d4d8" strokeWidth="2.4" />
      <circle
        cx="18"
        cy="9"
        r="6.5"
        stroke="#71717a"
        strokeWidth="1"
        strokeDasharray="6 4"
      />

      {/* Key bow (head) */}
      <path
        d="M18 14C11.925 14 7 18.477 7 24C7 28.4 10.1 32.1 14.4 33.4L15 35.5H21L21.6 33.4C25.9 32.1 29 28.4 29 24C29 18.477 24.075 14 18 14Z"
        fill="#18181b"
        stroke={strokeColor}
        strokeWidth="2.2"
      />
      <polygon
        points="18,18.5 22.5,21.2 22.5,26.8 18,29.5 13.5,26.8 13.5,21.2"
        fill={fillAccent}
        fillOpacity="0.22"
        stroke={strokeColor}
        strokeWidth="1.4"
      />
      <circle cx="18" cy="24" r="1.8" fill={strokeColor} />

      {/* Key shaft & precision teeth */}
      <path
        d="M16 35.5V59L18.5 61.5L21 59V55.5H25.5V52.5H21V49H24.5V46H21V42.5H26V39.5H21V35.5H16Z"
        fill="#27272a"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line
        x1="18.2"
        y1="37"
        x2="18.2"
        y2="57"
        stroke={strokeColor}
        strokeOpacity="0.6"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const FindingKeychain = memo(function FindingKeychain({
  isKeyArmed,
  onToggleArm,
  lockedCount,
  onUnlockTarget,
  onHoverTargetChange,
  unlockNotice,
}: FindingKeychainProps) {
  const anchorRef = useRef<HTMLButtonElement>(null);

  const ropeOuterRef = useRef<SVGPathElement>(null);
  const ropeInnerRef = useRef<SVGPathElement>(null);
  const keyGroupRef = useRef<HTMLDivElement>(null);

  const bodyProbeRef = useRef<HTMLDivElement>(null);
  const portalOverlayRef = useRef<HTMLDivElement>(null);
  const portalProbeRef = useRef<HTMLDivElement>(null);
  const portalRopeOuterRef = useRef<SVGPathElement>(null);
  const portalRopeInnerRef = useRef<SVGPathElement>(null);
  const portalAnchorDotRef = useRef<SVGCircleElement>(null);
  const portalKeyWrapRef = useRef<HTMLDivElement>(null);
  const lastClientRef = useRef({ x: 0, y: 0 });
  const downClientRef = useRef({ x: 0, y: 0 });
  const downRopeRef = useRef({ rad: 0, len: 46 });
  const grabOffsetRef = useRef({ x: 0, y: 0 });
  const needsPortalSyncRef = useRef(false);

  const getMetrics = (): ViewportMapping =>
    measureViewportMapping(bodyProbeRef.current, portalProbeRef.current);

  const toPortalCoords = (clientX: number, clientY: number, m = getMetrics()) =>
    viewportPointToPortal(clientX, clientY, m);

  const getAnchorPortalPos = (m = getMetrics()) => {
    const anchorEl = anchorRef.current;
    if (!anchorEl) return null;
    const anchorRect = elementRectToViewport(anchorEl, m);
    if (anchorRect.width === 0 && anchorRect.height === 0) return null;
    const pt = viewportPointToPortal(
      anchorRect.left + anchorRect.width / 2,
      anchorRect.bottom - 2 * m.appZoom,
      m
    );
    return {
      x: pt.x,
      y: pt.y,
      keyScaleRatio: m.keyScaleRatio,
    };
  };

  const [portalMode, setPortalMode] = useState<'idle' | 'dragging' | 'recoiling'>('idle');
  const [hoveredTargetId, setHoveredTargetId] = useState<string | null>(null);
  const [unlockBurstPos, setUnlockBurstPos] = useState<{ x: number; y: number } | null>(null);

  // Heavy, natural pendulum + elastic jump physics
  const physRef = useRef({
    ropeAngle: 0,
    ropeVel: 0,
    keyAngle: 0,
    keyVel: 0,
    stretch: 0,
    stretchVel: 0,
    targetLength: 46,
    currentLength: 46,
    lastHoverX: null as number | null,
    swingDir: 1,
  });

  // Smooth filtered drag & elastic recoil state
  const dragPhysRef = useRef({
    anchorX: 0,
    anchorY: 0,
    restX: 0,
    restY: 0,
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    tilt: 0,
    tiltVel: 0,
    scale: 1,
    keyScaleRatio: 1,
    releaseDist: 0,
    releaseOffsetX: 0,
    mode: 'idle' as 'idle' | 'dragging' | 'recoiling',
  });

  const hoverTargetRef = useRef<string | null>(null);
  const isKeyArmedRef = useRef(isKeyArmed);
  const onUnlockRef = useRef(onUnlockTarget);
  const onToggleArmRef = useRef(onToggleArm);
  const onHoverChangeRef = useRef(onHoverTargetChange);
  isKeyArmedRef.current = isKeyArmed;
  onUnlockRef.current = onUnlockTarget;
  onToggleArmRef.current = onToggleArm;
  onHoverChangeRef.current = onHoverTargetChange;

  useEffect(() => {
    physRef.current.targetLength = 46;
  }, [isKeyArmed]);

  useEffect(() => {
    if (!unlockBurstPos) return;
    const t = setTimeout(() => setUnlockBurstPos(null), 950);
    return () => clearTimeout(t);
  }, [unlockBurstPos]);

  const paintIdleFrame = () => {
    const p = physRef.current;
    const len = Math.max(22, p.currentLength + p.stretch);
    const rad = (p.ropeAngle * Math.PI) / 180;
    const endX = 18 + Math.sin(rad) * len;
    const endY = Math.cos(rad) * len;
    // Slight natural bow when cord goes slack on upward bounce
    const slackBow = p.stretch < 0 ? Math.min(8, -p.stretch * 0.65) : 0;
    const ctrlX = 18 + Math.sin(rad) * (len * 0.48) + Math.sign(p.ropeAngle || 1) * slackBow;
    const ctrlY = Math.cos(rad) * (len * 0.5);
    const ropePath = `M 18 0 Q ${ctrlX.toFixed(2)} ${ctrlY.toFixed(2)} ${endX.toFixed(2)} ${endY.toFixed(2)}`;

    if (ropeOuterRef.current) ropeOuterRef.current.setAttribute('d', ropePath);
    if (ropeInnerRef.current) ropeInnerRef.current.setAttribute('d', ropePath);

    if (keyGroupRef.current) {
      const totalKeyAngle = p.ropeAngle * 0.72 + p.keyAngle;
      keyGroupRef.current.style.transform = `translate3d(${(endX - 18).toFixed(2)}px, ${(endY - 5).toFixed(2)}px, 0) rotate(${totalKeyAngle.toFixed(2)}deg)`;
    }
  };

  const paintPortalFrame = () => {
    const d = dragPhysRef.current;
    const kScale = d.keyScaleRatio || 1;
    const ax = d.anchorX;
    const ay = d.anchorY;
    const attachX = d.x;
    const attachY = d.y - 4 * kScale;
    const dist = Math.hypot(attachX - ax, attachY - ay);

    // Smooth catenary slack when close, pulls taut when stretched far
    const slack = Math.max(0, 20 * kScale - dist * 0.042);
    const ctrlX = (ax + attachX) / 2;
    const ctrlY = (ay + attachY) / 2 + slack;
    const pathD = `M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${attachX.toFixed(1)} ${attachY.toFixed(1)}`;

    if (portalRopeOuterRef.current) {
      portalRopeOuterRef.current.setAttribute('d', pathD);
      portalRopeOuterRef.current.setAttribute('stroke-width', (5 * kScale).toFixed(2));
    }
    if (portalRopeInnerRef.current) {
      portalRopeInnerRef.current.setAttribute('d', pathD);
      portalRopeInnerRef.current.setAttribute('stroke-width', (2 * kScale).toFixed(2));
      portalRopeInnerRef.current.setAttribute(
        'stroke-dasharray',
        `${(6 * kScale).toFixed(1)} ${(5 * kScale).toFixed(1)}`
      );
    }
    if (portalAnchorDotRef.current) {
      portalAnchorDotRef.current.setAttribute('cx', ax.toFixed(1));
      portalAnchorDotRef.current.setAttribute('cy', ay.toFixed(1));
      portalAnchorDotRef.current.setAttribute('r', (4 * kScale).toFixed(2));
    }
    if (portalKeyWrapRef.current) {
      portalKeyWrapRef.current.style.transform = `translate3d(${(d.x - 18).toFixed(2)}px, ${(d.y - 9).toFixed(2)}px, 0) rotate(${d.tilt.toFixed(2)}deg) scale(${(d.scale * kScale).toFixed(3)})`;
    }
  };

  useLayoutEffect(() => {
    paintIdleFrame();
    if (portalMode !== 'idle') {
      if (needsPortalSyncRef.current && portalProbeRef.current) {
        needsPortalSyncRef.current = false;
        const d = dragPhysRef.current;
        const m = getMetrics();
        const anchorPt = getAnchorPortalPos(m);
        if (anchorPt) {
          d.keyScaleRatio = anchorPt.keyScaleRatio;
          d.anchorX = anchorPt.x;
          d.anchorY = anchorPt.y;
          d.restX = d.anchorX;
          d.restY = d.anchorY + (physRef.current.currentLength + 4) * anchorPt.keyScaleRatio;
          const downPt = toPortalCoords(downClientRef.current.x, downClientRef.current.y, m);
          const ringX =
            anchorPt.x +
            Math.sin(downRopeRef.current.rad) * downRopeRef.current.len * anchorPt.keyScaleRatio;
          const ringY =
            anchorPt.y +
            (Math.cos(downRopeRef.current.rad) * downRopeRef.current.len + 4) *
              anchorPt.keyScaleRatio;
          const maxDx = 18 * anchorPt.keyScaleRatio;
          const minDy = -16 * anchorPt.keyScaleRatio;
          const maxDy = 54 * anchorPt.keyScaleRatio;
          grabOffsetRef.current = {
            x: Math.max(-maxDx, Math.min(maxDx, downPt.x - ringX)),
            y: Math.max(minDy, Math.min(maxDy, downPt.y - ringY)),
          };
        }
        const ptrPt = toPortalCoords(lastClientRef.current.x, lastClientRef.current.y, m);
        d.targetX = ptrPt.x - grabOffsetRef.current.x;
        d.targetY = ptrPt.y - grabOffsetRef.current.y;
        d.x = d.targetX;
        d.y = d.targetY;
      }
      paintPortalFrame();
    }
  });

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let breezePhase = Math.random() * Math.PI * 2;

    const tick = (now: number) => {
      const dtMs = Math.min(32, Math.max(4, now - lastTime));
      const dt = dtMs / 16.667;
      lastTime = now;
      breezePhase += 0.011 * dt;

      const p = physRef.current;
      const d = dragPhysRef.current;

      p.currentLength += (p.targetLength - p.currentLength) * Math.min(1, 0.12 * dt);

      // Weighty vertical elastic bounce (~1.7Hz, smooth visible rebound after long drag)
      const stretchForce = -0.032 * p.stretch - 0.085 * p.stretchVel;
      p.stretchVel += stretchForce * dt;
      p.stretch += p.stretchVel * dt;
      p.stretch = Math.max(-18, Math.min(24, p.stretch));

      const ambientBreeze = Math.sin(breezePhase) * 0.0022;
      const ropeForce = -0.009 * p.ropeAngle - 0.018 * p.ropeVel + ambientBreeze;
      p.ropeVel += ropeForce * dt;
      p.ropeAngle += p.ropeVel * dt;

      const keyForce = -0.018 * p.keyAngle - 0.028 * p.keyVel - ropeForce * 0.58;
      p.keyVel += keyForce * dt;
      p.keyAngle += p.keyVel * dt;

      p.ropeAngle = Math.max(-36, Math.min(36, p.ropeAngle));
      p.keyAngle = Math.max(-44, Math.min(44, p.keyAngle));

      if (d.mode === 'idle') {
        paintIdleFrame();
      } else if (d.mode === 'dragging') {
        const anchorPt = getAnchorPortalPos();
        if (anchorPt) {
          d.keyScaleRatio = anchorPt.keyScaleRatio;
          d.anchorX = anchorPt.x;
          d.anchorY = anchorPt.y;
          d.restX = d.anchorX;
          d.restY = d.anchorY + (p.currentLength + 4) * anchorPt.keyScaleRatio;
        }

        // Frame-rate independent smooth follow + filtered velocity
        const prevX = d.x;
        const prevY = d.y;
        const follow = 1 - Math.pow(0.12, dt);
        d.x += (d.targetX - d.x) * follow;
        d.y += (d.targetY - d.y) * follow;

        const stepVx = (d.x - prevX) / Math.max(0.25, dt);
        const stepVy = (d.y - prevY) / Math.max(0.25, dt);
        const velAlpha = 1 - Math.pow(0.28, dt);
        d.vx += (stepVx - d.vx) * velAlpha;
        d.vy += (stepVy - d.vy) * velAlpha;

        const targetScale = hoverTargetRef.current ? 1.12 : 1.05;
        d.scale += (targetScale - d.scale) * Math.min(1, 0.22 * dt);

        const invK = 1 / Math.max(0.1, d.keyScaleRatio);
        const ropeAngleDeg =
          Math.atan2(d.x - d.anchorX, Math.max(36 * d.keyScaleRatio, d.y - d.anchorY)) *
          (180 / Math.PI);
        const targetTilt = Math.max(
          -26,
          Math.min(26, -ropeAngleDeg * 0.28 - d.vx * invK * 0.55)
        );
        const tiltForce = (targetTilt - d.tilt) * 0.09 - d.tiltVel * 0.3;
        d.tiltVel += tiltForce * dt;
        d.tilt += d.tiltVel * dt;

        paintPortalFrame();
      } else if (d.mode === 'recoiling') {
        const anchorPt = getAnchorPortalPos();
        if (anchorPt) {
          d.keyScaleRatio = anchorPt.keyScaleRatio;
          d.anchorX = anchorPt.x;
          d.anchorY = anchorPt.y;
          d.restX = d.anchorX;
          d.restY = d.anchorY + (p.currentLength + 4) * anchorPt.keyScaleRatio;
        }

        // Snappy elastic cord retraction back to hook
        const SUB_STEPS = 4;
        const subDt = dt / SUB_STEPS;
        const springK = 0.095;
        const springC = 2 * 0.84 * Math.sqrt(springK);
        const invK = 1 / Math.max(0.1, d.keyScaleRatio);

        for (let s = 0; s < SUB_STEPS; s++) {
          const rx = d.restX - d.x;
          const ry = d.restY - d.y;
          const axForce = rx * springK - d.vx * springC;
          const ayForce = ry * springK - d.vy * springC;
          d.vx += axForce * subDt;
          d.vy += ayForce * subDt;
          d.x += d.vx * subDt;
          d.y += d.vy * subDt;

          const ropeAngleDeg =
            Math.atan2(d.x - d.anchorX, Math.max(36 * d.keyScaleRatio, d.y - d.anchorY)) *
            (180 / Math.PI);
          const targetTilt = Math.max(
            -30,
            Math.min(30, -ropeAngleDeg * 0.36 - d.vx * invK * 0.25)
          );
          const tiltForce = (targetTilt - d.tilt) * 0.1 - d.tiltVel * 0.32;
          d.tiltVel += tiltForce * subDt;
          d.tilt += d.tiltVel * subDt;
        }

        d.scale += (1 - d.scale) * Math.min(1, 0.22 * dt);
        paintPortalFrame();

        const dist = Math.hypot(d.restX - d.x, d.restY - d.y) * invK;
        const speed = Math.hypot(d.vx, d.vy) * invK;
        if (dist < 7 && speed < 4.5) {
          // Proportional elastic jump + weighty pendulum swing when long-dragged!
          const pullRatio = Math.max(0, Math.min(1, (d.releaseDist * invK - 85) / 340));
          const finalRopeRad = Math.atan2(
            d.x - d.anchorX,
            Math.max(24 * d.keyScaleRatio, d.y - d.anchorY - 4 * d.keyScaleRatio)
          );
          const finalRopeDeg = (finalRopeRad * 180) / Math.PI;
          const swingDir =
            Math.abs(d.releaseOffsetX * invK) > 18
              ? Math.sign(d.releaseOffsetX)
              : d.vx !== 0
                ? -Math.sign(d.vx)
                : 1;

          // Zero-snap handoff into smooth upward elastic jump + downward taut rebound
          const exactStretchOffset = Math.max(-8, Math.min(8, (d.y - d.restY) * invK));
          p.stretch = exactStretchOffset;
          p.stretchVel = -4.4 * pullRatio;

          // Carry real swing momentum through center to the opposite side + key jingle
          const angularVelFromVx =
            ((d.vx * invK) / Math.max(40, p.currentLength)) * (180 / Math.PI) * 0.38;
          const swingImpulse = -swingDir * (1.1 + 2.3 * pullRatio);
          const keyJingleImpulse = swingDir * (1.6 + 3.4 * pullRatio);

          p.ropeAngle = Math.max(-18, Math.min(18, finalRopeDeg));
          p.keyAngle = Math.max(-22, Math.min(22, d.tilt - p.ropeAngle * 0.72));
          p.ropeVel = Math.max(-3.6, Math.min(3.6, angularVelFromVx + swingImpulse));
          p.keyVel = Math.max(-4.8, Math.min(4.8, keyJingleImpulse));

          paintIdleFrame();
          d.mode = 'idle';
          setPortalMode('idle');
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const findLockedTargetAtPoint = (clientX: number, clientY: number): string | null => {
    const targets = document.querySelectorAll<HTMLElement>('[data-locked-finding-id]');
    const m = getMetrics();
    const d = dragPhysRef.current;
    const kScale = d.keyScaleRatio || m.keyScaleRatio;
    const keyCenterVp = portalPointToViewport(d.x, d.y + 24 * kScale, m);
    let bestId: string | null = null;
    let bestArea = Infinity;
    const hitPad = 14 * m.appZoom;

    const pointHitsRect = (x: number, y: number, rect: ReturnType<typeof elementRectToViewport>) =>
      x >= rect.left - hitPad &&
      x <= rect.right + hitPad &&
      y >= rect.top - hitPad &&
      y <= rect.bottom + hitPad;

    targets.forEach((el) => {
      const rect = elementRectToViewport(el, m);
      if (rect.width === 0 || rect.height === 0) return;
      if (
        pointHitsRect(clientX, clientY, rect) ||
        pointHitsRect(keyCenterVp.x, keyCenterVp.y, rect)
      ) {
        const area = rect.width * rect.height;
        if (area < bestArea) {
          bestArea = area;
          bestId = el.dataset.lockedFindingId || null;
        }
      }
    });

    return bestId;
  };

  const triggerRopeTugImpulse = () => {
    const p = physRef.current;
    p.swingDir *= -1;
    p.ropeVel = Math.max(-2.2, Math.min(2.2, p.ropeVel + p.swingDir * 1.15));
    p.keyVel = Math.max(-2.8, Math.min(2.8, p.keyVel - p.swingDir * 1.65));
  };

  const handleKeyPointerMove = (e: React.PointerEvent) => {
    if (dragPhysRef.current.mode !== 'idle' || e.pointerType !== 'mouse') return;
    const p = physRef.current;
    if (p.lastHoverX === null) {
      p.lastHoverX = e.clientX;
      return;
    }
    const dx = e.clientX - p.lastHoverX;
    p.lastHoverX = e.clientX;
    if (Math.abs(dx) < 1) return;
    const clampedDx = Math.max(-14, Math.min(14, dx));
    p.ropeVel = Math.max(-2, Math.min(2, p.ropeVel + clampedDx * 0.045));
    p.keyVel = Math.max(-2.6, Math.min(2.6, p.keyVel - clampedDx * 0.075));
  };

  const handleKeyPointerLeave = () => {
    physRef.current.lastHoverX = null;
  };

  const handleKeyPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();

    const captureTarget = e.currentTarget as HTMLElement | null;
    const pointerId = e.pointerId;
    try {
      captureTarget?.setPointerCapture?.(pointerId);
    } catch {
      // Ignore if pointer capture is unavailable for synthetic events
    }

    const m = getMetrics();
    const ptrStart = toPortalCoords(e.clientX, e.clientY, m);
    const anchorPt = getAnchorPortalPos(m);
    const kScale = anchorPt ? anchorPt.keyScaleRatio : m.keyScaleRatio;
    const ax = anchorPt ? anchorPt.x : ptrStart.x;
    const ay = anchorPt ? anchorPt.y : ptrStart.y - 54 * kScale;

    // Preserve grab offset from the key's split ring so pickup never jumps
    const p = physRef.current;
    const rad = (p.ropeAngle * Math.PI) / 180;
    const len = Math.max(22, p.currentLength + p.stretch);
    const ringX = ax + Math.sin(rad) * len * kScale;
    const ringY = ay + (Math.cos(rad) * len + 4) * kScale;
    const maxDx = 18 * kScale;
    const minDy = -16 * kScale;
    const maxDy = 54 * kScale;
    grabOffsetRef.current = {
      x: Math.max(-maxDx, Math.min(maxDx, ptrStart.x - ringX)),
      y: Math.max(minDy, Math.min(maxDy, ptrStart.y - ringY)),
    };

    downClientRef.current = { x: e.clientX, y: e.clientY };
    downRopeRef.current = { rad, len };
    lastClientRef.current = { x: e.clientX, y: e.clientY };

    const d = dragPhysRef.current;
    d.keyScaleRatio = kScale;
    d.anchorX = ax;
    d.anchorY = ay;
    d.restX = ax;
    d.restY = ay + (p.currentLength + 4) * kScale;
    d.targetX = ringX;
    d.targetY = ringY;
    d.x = ringX;
    d.y = ringY;
    d.vx = 0;
    d.vy = 0;
    d.tilt = p.ropeAngle * 0.72 + p.keyAngle;
    d.tiltVel = 0;
    d.scale = 1;

    const startX = e.clientX;
    const startY = e.clientY;
    const dragThreshold = e.pointerType === 'touch' ? 8 : 6;
    let hasDragged = false;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId && e.pointerType === 'touch') return;
      lastClientRef.current = { x: moveEvent.clientX, y: moveEvent.clientY };
      const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
      if (!hasDragged && dist >= dragThreshold) {
        hasDragged = true;
        needsPortalSyncRef.current = true;
        playKeychainPickupSound();
        const pt = toPortalCoords(moveEvent.clientX, moveEvent.clientY);
        const kx = pt.x - grabOffsetRef.current.x;
        const ky = pt.y - grabOffsetRef.current.y;
        d.mode = 'dragging';
        d.targetX = kx;
        d.targetY = ky;
        d.x = kx;
        d.y = ky;
        setPortalMode('dragging');
      }

      if (hasDragged) {
        const pt = toPortalCoords(moveEvent.clientX, moveEvent.clientY);
        d.targetX = pt.x - grabOffsetRef.current.x;
        d.targetY = pt.y - grabOffsetRef.current.y;

        const hitId = findLockedTargetAtPoint(moveEvent.clientX, moveEvent.clientY);
        if (hitId !== hoverTargetRef.current) {
          hoverTargetRef.current = hitId;
          setHoveredTargetId(hitId);
          onHoverChangeRef.current?.(hitId);
          if (hitId) {
            playKeychainTargetLockSound();
          }
        }
      }
    };

    const handleTouchMovePrevent = (touchEvent: TouchEvent) => {
      if (touchEvent.cancelable) {
        touchEvent.preventDefault();
      }
    };

    const cleanup = () => {
      try {
        if (captureTarget?.hasPointerCapture?.(pointerId)) {
          captureTarget.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release errors
      }
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('touchmove', handleTouchMovePrevent);
    };

    const handlePointerUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== pointerId && e.pointerType === 'touch') return;
      cleanup();

      if (!hasDragged) {
        triggerRopeTugImpulse();
        playKeychainArmSound(!isKeyArmedRef.current);
        onToggleArmRef.current();
        return;
      }

      const dropTargetId =
        hoverTargetRef.current || findLockedTargetAtPoint(upEvent.clientX, upEvent.clientY);

      const releaseDist = Math.hypot(d.restX - d.x, d.restY - d.y);
      playKeychainReleaseSound({
        hitTarget: Boolean(dropTargetId),
        isLongDrag: releaseDist > 160 * (d.keyScaleRatio || 1),
      });

      if (dropTargetId) {
        setUnlockBurstPos(toPortalCoords(upEvent.clientX, upEvent.clientY));
        onUnlockRef.current(dropTargetId);
      }

      hoverTargetRef.current = null;
      setHoveredTargetId(null);
      onHoverChangeRef.current?.(null);

      d.releaseDist = releaseDist;
      d.releaseOffsetX = d.x - d.anchorX;
      d.mode = 'recoiling';
      setPortalMode('recoiling');
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('touchmove', handleTouchMovePrevent, { passive: false });
  };

  const isPortalVisible = portalMode !== 'idle';

  return (
    <>
      <div
        data-keychain-interactive="true"
        className="absolute top-0 right-3 sm:right-8 z-30 flex flex-col items-end select-none pointer-events-none"
      >
        <div
          ref={bodyProbeRef}
          aria-hidden="true"
          style={{ position: 'absolute', left: 0, top: 0, width: '100px', height: '100px' }}
          className="pointer-events-none opacity-0"
        />
        <div className="flex items-start gap-2.5">
          {/* Status / instruction pill */}
          <AnimatePresence mode="wait">
            {unlockNotice ? (
              <motion.div
                key="notice"
                initial={{ opacity: 0, x: 8, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 8, scale: 0.95 }}
                className="mt-2.5 px-2.5 py-1 rounded-md border border-emerald-500/50 bg-emerald-950/80 backdrop-blur-md text-emerald-300 font-mono text-[10px] font-bold uppercase tracking-wider shadow-[0_0_16px_rgba(16,185,129,0.25)] whitespace-nowrap pointer-events-auto"
              >
                {unlockNotice}
              </motion.div>
            ) : isKeyArmed ? (
              <motion.div
                key="armed"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                className="mt-2.5 px-2.5 py-1 rounded-md border border-orange-500/50 bg-zinc-950/90 backdrop-blur-md text-orange-300 font-mono text-[9.5px] uppercase tracking-wider shadow-lg whitespace-nowrap pointer-events-auto"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-1.5 align-middle" />
                <span>Drag or tap lock</span>
              </motion.div>
            ) : lockedCount > 0 ? (
              <motion.button
                key="idle-hint"
                type="button"
                data-cyber-sound="custom"
                onClick={() => {
                  triggerRopeTugImpulse();
                  playKeychainArmSound(!isKeyArmed);
                  onToggleArm();
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="hidden sm:flex mt-2.5 items-center gap-1.5 px-2 py-1 rounded border border-zinc-800 bg-zinc-950/80 hover:border-orange-500/40 text-zinc-400 hover:text-orange-300 font-mono text-[9.5px] uppercase tracking-wider transition-colors whitespace-nowrap pointer-events-auto"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400/80" />
                <span>Key ({lockedCount} locked)</span>
              </motion.button>
            ) : null}
          </AnimatePresence>

          {/* Top mounted eyelet + realistic physics rope + dangling key */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              ref={anchorRef}
              data-cyber-sound="custom"
              onClick={() => {
                triggerRopeTugImpulse();
                playKeychainArmSound(!isKeyArmed);
                onToggleArm();
              }}
              title={isKeyArmed ? 'Retract / disarm key' : 'Toggle & pull keychain'}
              className="relative z-10 w-8 h-3.5 rounded-b-md bg-gradient-to-b from-zinc-700 to-zinc-800 border-x border-b border-zinc-600/80 shadow-md flex items-center justify-center hover:border-orange-500/60 transition-colors cursor-pointer pointer-events-auto touch-none"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  isKeyArmed
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                    : lockedCount > 0
                      ? 'bg-orange-400'
                      : 'bg-zinc-500'
                }`}
              />
            </button>

            <div
              className={`relative w-9 h-[140px] -mt-0.5 pointer-events-none ${
                isPortalVisible ? 'opacity-0' : 'opacity-100'
              }`}
            >
              {/* Generous touch-safe rope grab strip for mobile */}
              <div
                onPointerDown={handleKeyPointerDown}
                className={`absolute top-0 -left-1 w-11 h-[54px] touch-none cursor-grab active:cursor-grabbing ${
                  portalMode === 'recoiling' ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
              />

              <svg
                width="36"
                height="96"
                viewBox="0 0 36 96"
                className="absolute top-0 left-0 overflow-visible pointer-events-none"
              >
                <path
                  ref={ropeOuterRef}
                  fill="none"
                  stroke="#3f3f46"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path
                  ref={ropeInnerRef}
                  fill="none"
                  stroke={isKeyArmed ? '#34d399' : '#f97316'}
                  strokeOpacity={isKeyArmed ? '0.88' : '0.65'}
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />
              </svg>

              {/* Key pivoted around its top split ring — transform managed purely by rAF */}
              <div
                ref={keyGroupRef}
                onPointerMove={handleKeyPointerMove}
                onPointerLeave={handleKeyPointerLeave}
                onPointerDown={handleKeyPointerDown}
                style={{ transformOrigin: '18px 9px' }}
                title="Click to arm key, or drag onto a locked finding to request access"
                className={`absolute top-0 left-0 w-9 flex justify-center cursor-grab active:cursor-grabbing touch-none will-change-transform ${
                  portalMode === 'recoiling' ? 'pointer-events-none' : 'pointer-events-auto'
                } ${
                  isKeyArmed
                    ? 'drop-shadow-[0_0_10px_rgba(52,211,153,0.65)]'
                    : 'drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]'
                }`}
              >
                <div className="p-4 -m-4 touch-none pointer-events-none">
                  <SecurityKeySvg armed={isKeyArmed} className="w-9 h-16 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Elastic Rope + Dragged / Recoiling Key Portal */}
      {typeof document !== 'undefined' &&
        isPortalVisible &&
        createPortal(
          <div
            ref={portalOverlayRef}
            className={`${
              portalMode === 'dragging' ? 'no-global-scroll' : ''
            } fixed inset-0 z-[120] pointer-events-none select-none`}
          >
            <div
              ref={portalProbeRef}
              aria-hidden="true"
              style={{ position: 'absolute', left: 0, top: 0, width: '100px', height: '100px' }}
              className="pointer-events-none opacity-0"
            />
            <svg className="absolute inset-0 w-full h-full overflow-visible">
              <path
                ref={portalRopeOuterRef}
                fill="none"
                stroke="#27272a"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                ref={portalRopeInnerRef}
                fill="none"
                stroke={hoveredTargetId ? '#34d399' : '#f97316'}
                strokeWidth="2"
                strokeDasharray="6 5"
                strokeLinecap="round"
              />
              <circle
                ref={portalAnchorDotRef}
                cx="0"
                cy="0"
                r="4"
                fill={hoveredTargetId ? '#34d399' : '#f97316'}
              />
            </svg>

            <div
              ref={portalKeyWrapRef}
              style={{ transformOrigin: '18px 9px' }}
              className={`absolute top-0 left-0 will-change-transform ${
                hoveredTargetId
                  ? 'drop-shadow-[0_0_18px_rgba(52,211,153,0.95)]'
                  : 'drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]'
              }`}
            >
              <SecurityKeySvg
                glow={Boolean(hoveredTargetId)}
                armed={true}
                className="w-9 h-16"
              />
              {portalMode === 'dragging' && hoveredTargetId && (
                <div className="mt-1 -ml-8 px-2 py-0.5 rounded bg-emerald-950/95 border border-emerald-400/70 text-emerald-300 font-mono text-[9.5px] font-bold uppercase tracking-wider whitespace-nowrap shadow-lg">
                  Release to Request
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Unlock Spark Burst Portal */}
      {typeof document !== 'undefined' &&
        unlockBurstPos &&
        createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 1, scale: 0.7, y: 0 }}
              animate={{ opacity: 0, scale: 1.25, y: -26 }}
              transition={{ duration: 0.75, ease: 'easeOut' }}
              style={{
                left: unlockBurstPos.x,
                top: unlockBurstPos.y,
                transform: 'translate(-50%, -50%)',
              }}
              className="fixed z-[130] pointer-events-none px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-mono text-xs font-bold uppercase tracking-widest shadow-[0_0_24px_rgba(52,211,153,0.6)]"
            >
              Request Access 🔑
            </motion.div>
          </AnimatePresence>,
          document.body
        )}
    </>
  );
});
