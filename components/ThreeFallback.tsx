'use client';

import { motion } from 'framer-motion';
import { useId, type ReactNode } from 'react';
import { COUNTRIES } from '@/lib/countries';
import { COUNTRY_MAP_SHAPES, getSceneLabel, SCENE_META, type SceneZone } from '@/lib/threeConfig';
import type { CountryCode, SceneVisualProps } from '@/lib/types';

const VIEW_W = 960;
const VIEW_H = 460;

/** Isometric projection: x runs from China (left) to destination (right), y is height, z is depth. */
function iso(x: number, z: number, y = 0): [number, number] {
  return [490 + (x - z) * 24.5, 258 + (x + z) * 10.3 - y * 23.5];
}

function screenPoint(x: number, z: number, y = 0): string {
  const [sx, sy] = iso(x, z, y);
  return `${sx.toFixed(1)},${sy.toFixed(1)}`;
}

function toPoints(points: Array<[number, number]>): string {
  return points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function parseHex(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '');
  const value = cleaned.length === 3 ? cleaned.split('').map((character) => character + character).join('') : cleaned;
  return [parseInt(value.slice(0, 2), 16), parseInt(value.slice(2, 4), 16), parseInt(value.slice(4, 6), 16)];
}

function mixColor(hex: string, target: string, weight: number): string {
  const [r1, g1, b1] = parseHex(hex);
  const [r2, g2, b2] = parseHex(target);
  const channel = (a: number, b: number) => Math.round(a + (b - a) * weight).toString(16).padStart(2, '0');
  return `#${channel(r1, r2)}${channel(g1, g2)}${channel(b1, b2)}`;
}

function lighten(hex: string, amount: number): string {
  return mixColor(hex, '#ffffff', amount);
}

function darken(hex: string, amount: number): string {
  return mixColor(hex, '#061724', amount);
}

interface IsoBoxProps {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  y0?: number;
  color: string;
  top?: string;
  left?: string;
  right?: string;
  opacity?: number;
  stroke?: string;
}

function IsoBox({ x, z, w, d, h, y0 = 0, color, top, left, right, opacity = 1, stroke = 'rgba(11,34,56,.10)' }: IsoBoxProps) {
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z0 = z - d / 2;
  const z1 = z + d / 2;
  const yb = y0;
  const yt = y0 + h;

  const topFace = [iso(x0, z0, yt), iso(x1, z0, yt), iso(x1, z1, yt), iso(x0, z1, yt)];
  const rightFace = [iso(x1, z0, yt), iso(x1, z1, yt), iso(x1, z1, yb), iso(x1, z0, yb)];
  const leftFace = [iso(x0, z1, yt), iso(x1, z1, yt), iso(x1, z1, yb), iso(x0, z1, yb)];

  return (
    <g opacity={opacity}>
      <polygon points={toPoints(rightFace)} fill={right ?? darken(color, 0.18)} stroke={stroke} strokeWidth="0.45" strokeLinejoin="round" />
      <polygon points={toPoints(leftFace)} fill={left ?? color} stroke={stroke} strokeWidth="0.45" strokeLinejoin="round" />
      <polygon points={toPoints(topFace)} fill={top ?? lighten(color, 0.2)} stroke={stroke} strokeWidth="0.45" strokeLinejoin="round" />
    </g>
  );
}

function groundPad(x0: number, x1: number, z0: number, z1: number, fill: string, opacity = 1): ReactNode {
  return (
    <polygon
      points={toPoints([iso(x0, z0, 0.02), iso(x1, z0, 0.02), iso(x1, z1, 0.02), iso(x0, z1, 0.02)])}
      fill={fill}
      opacity={opacity}
    />
  );
}

function linePath(points: Array<[number, number]>): string {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
}

const ROUTE_WORLD: Array<[number, number]> = [
  [-13.4, 2.92],
  [-9.1, 2.92],
  [-5.2, 2.92],
  [-1.5, 2.92],
  [2.9, 2.92],
  [6.9, 2.92],
  [11.1, 2.92]
];

const ZONE_SPOT: Record<SceneZone, { x: number; y: number }> = {
  factory: { x: iso(-12.4, 0.2, 0.02)[0], y: iso(-12.4, 0.2, 0.02)[1] },
  origin: { x: iso(-8.4, 0.6, 0.02)[0], y: iso(-8.4, 0.6, 0.02)[1] },
  container: { x: iso(-5.0, 1.3, 0.02)[0], y: iso(-5.0, 1.3, 0.02)[1] },
  port: { x: iso(-1.4, 0.9, 0.02)[0], y: iso(-1.4, 0.9, 0.02)[1] },
  ship: { x: iso(3.0, 0.35, 0.02)[0], y: iso(3.0, 0.35, 0.02)[1] },
  customs: { x: iso(6.8, 1.2, 0.02)[0], y: iso(6.8, 1.2, 0.02)[1] },
  destination: { x: iso(10.5, 1.1, 0.02)[0], y: iso(10.5, 1.1, 0.02)[1] }
};

function mapScreen(countryCode: CountryCode, u: number, v: number, y = 0.25): [number, number] {
  return iso(10.8 + u * 1.05, -1.9 + v * 0.82, y);
}

interface ThreeFallbackProps extends SceneVisualProps {
  className?: string;
}

export function ThreeFallback({ scenario, step, playing, reducedMotion = false, className = '' }: ThreeFallbackProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const country = COUNTRIES[scenario.country];
  const meta = SCENE_META[step.threeSceneKey];
  const zone = meta.zone;
  const sceneLabel = getSceneLabel(step, scenario, country.name);
  const spot = ZONE_SPOT[zone];
  const isTwist = Boolean(meta.isTwist);
  const accent = isTwist ? '#C87816' : zone === 'destination' ? country.accent : '#0C8475';
  const animationsOn = playing && !reducedMotion;
  const isDelivery = step.threeSceneKey === 'final-delivery';
  const isOcean = zone === 'ship';

  const routeScreen = ROUTE_WORLD.map(([x, z]) => iso(x, z, 0.04));
  const routePath = linePath(routeScreen);
  const trailPath = linePath(routeScreen.slice(0, meta.routeIndex + 1));
  const activeRoutePoint = routeScreen[meta.routeIndex] ?? routeScreen[0];
  const mapShape = COUNTRY_MAP_SHAPES[scenario.country];
  const [markerX, markerY] = mapScreen(scenario.country, mapShape.marker[0], mapShape.marker[1], 0.3);
  const focusTransition = reducedMotion ? { duration: 0 } : { duration: 0.5, ease: 'easeInOut' as const };
  const hoverTransition = reducedMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeInOut' as const };

  return (
    <div className={`three-fallback ${className}`.trim()} data-testid="three-fallback">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="three-fallback__svg"
        role="img"
        aria-labelledby={`${uid}-title ${uid}-desc`}
        preserveAspectRatio="xMidYMid meet"
      >
        <title id={`${uid}-title`}>{`Lite animated FCL journey: ${sceneLabel.scene}`}</title>
        <desc id={`${uid}-desc`}>
          {`Isometric logistics illustration for step ${step.order}: ${step.title}. Container route from ${sceneLabel.origin} to ${sceneLabel.destination}.`}
        </desc>
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#F9FCFA" />
            <stop offset="0.55" stopColor="#F2F8F5" />
            <stop offset="1" stopColor="#E8F1ED" />
          </linearGradient>
          <linearGradient id={`${uid}-platform`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FCFCF8" />
            <stop offset="1" stopColor="#EEF3EE" />
          </linearGradient>
          <linearGradient id={`${uid}-water`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#DAEFF0" />
            <stop offset="1" stopColor="#BFE0E3" />
          </linearGradient>
          <radialGradient id={`${uid}-spot`} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor={accent} stopOpacity="0.26" />
            <stop offset="1" stopColor={accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-skyGlow`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#BFE7DC" stopOpacity="0.55" />
            <stop offset="1" stopColor="#BFE7DC" stopOpacity="0" />
          </linearGradient>
          <filter id={`${uid}-blur`} x="-40%" y="-80%" width="180%" height="260%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <rect width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-bg)`} />
        <circle cx="135" cy="50" r="145" fill={`url(#${uid}-skyGlow)`} />
        <circle cx="855" cy="86" r="160" fill={country.accent} opacity="0.055" />

        <ellipse cx="486" cy="418" rx="420" ry="28" fill="#0B2238" opacity="0.12" filter={`url(#${uid}-blur)`} />

        {/* Platform */}
        <polygon
          points={toPoints([
            iso(12.6, -4.4, 0),
            iso(12.6, 4.4, 0),
            iso(12.6, 4.4, -0.48),
            iso(12.6, -4.4, -0.48)
          ])}
          fill="#D7DFDA"
        />
        <polygon
          points={toPoints([
            iso(-14.6, 4.4, 0),
            iso(12.6, 4.4, 0),
            iso(12.6, 4.4, -0.48),
            iso(-14.6, 4.4, -0.48)
          ])}
          fill="#C6D2CB"
        />
        <polygon
          points={toPoints([iso(-14.6, -4.4, 0), iso(12.6, -4.4, 0), iso(12.6, 4.4, 0), iso(-14.6, 4.4, 0)])}
          fill={`url(#${uid}-platform)`}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />

        {/* Zone pads */}
        {groundPad(-14.3, -4.2, -3.9, 2.25, '#DDF2EB', 0.78)}
        {groundPad(-3.5, 0.55, -3.4, 1.85, '#E4E9E5', 0.9)}
        {groundPad(0.65, 6.55, -4.1, 2.25, `url(#${uid}-water)`, 0.96)}
        {groundPad(5.65, 8.5, -3.2, 0.8, '#F8ECDC', 0.82)}
        {groundPad(8.85, 12.35, -3.5, 0.55, country.accent, 0.12)}
        {groundPad(-14.3, 12.35, 2.32, 3.55, '#E8ECE7', 0.92)}

        {/* Fine grid lines */}
        <g opacity="0.55">
          {[-14, -12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12].map((x) => (
            <line
              key={`gx-${x}`}
              x1={iso(x, -4.35, 0.03)[0]}
              y1={iso(x, -4.35, 0.03)[1]}
              x2={iso(x, 4.35, 0.03)[0]}
              y2={iso(x, 4.35, 0.03)[1]}
              stroke="#0B2238"
              strokeOpacity="0.07"
              strokeWidth="0.7"
            />
          ))}
          {[-4, -2, 0, 2, 4].map((z) => (
            <line
              key={`gz-${z}`}
              x1={iso(-14.5, z, 0.03)[0]}
              y1={iso(-14.5, z, 0.03)[1]}
              x2={iso(12.5, z, 0.03)[0]}
              y2={iso(12.5, z, 0.03)[1]}
              stroke="#0B2238"
              strokeOpacity="0.06"
              strokeWidth="0.7"
            />
          ))}
        </g>

        {/* Water ripples */}
        <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
          <motion.path
            d={`M ${screenPoint(0.95, -2.95, 0.04)} L ${screenPoint(2.1, -2.95, 0.04)}`}
            strokeWidth="2.2"
            strokeDasharray="5 8"
            strokeOpacity="0.75"
            animate={animationsOn ? { strokeDashoffset: [0, -26] } : { strokeDashoffset: 0 }}
            transition={animationsOn ? { repeat: Infinity, duration: 2.2, ease: 'linear' } : undefined}
          />
          <motion.path
            d={`M ${screenPoint(4.9, -2.2, 0.04)} L ${screenPoint(6.05, -2.2, 0.04)}`}
            strokeWidth="2"
            strokeDasharray="4 9"
            strokeOpacity="0.65"
            animate={animationsOn ? { strokeDashoffset: [0, -26] } : { strokeDashoffset: 0 }}
            transition={animationsOn ? { repeat: Infinity, duration: 2.6, ease: 'linear' } : undefined}
          />
          <path
            d={`M ${screenPoint(0.95, 1.5, 0.04)} Q ${screenPoint(2.6, 1.1, 0.04)} ${screenPoint(5.9, 1.5, 0.04)}`}
            strokeWidth="1.5"
            strokeOpacity="0.5"
          />
        </g>

        {/* Base route on the ground */}
        <path d={routePath} fill="none" stroke="#FDFDFB" strokeWidth="13" strokeLinecap="round" opacity="0.85" />
        <path d={routePath} fill="none" stroke="#9BB3AC" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" />
        {meta.routeIndex > 0 ? (
          <path d={trailPath} fill="none" stroke={accent} strokeOpacity="0.3" strokeWidth="6" strokeLinecap="round" />
        ) : null}

        {/* Active zone spotlight */}
        <motion.g initial={false} animate={{ x: spot.x, y: spot.y }} transition={focusTransition} style={{ pointerEvents: 'none' }}>
          <ellipse rx="112" ry="34" fill={`url(#${uid}-spot)`} />
          <motion.ellipse
            rx="66"
            ry="20"
            fill="none"
            stroke={accent}
            strokeWidth="2"
            strokeDasharray="4 7"
            animate={animationsOn ? { opacity: [0.7, 0.25, 0.7] } : { opacity: 0.5 }}
            transition={animationsOn ? { repeat: Infinity, duration: 2.4, ease: 'easeInOut' } : undefined}
          />
        </motion.g>

        {/* 1. Factory */}
        <g opacity={zone === 'factory' ? 1 : 0.94}>
          <IsoBox x={-13.2} z={-2.3} w={3.0} d={2.4} h={2.0} color="#EFE9DC" top="#F8F4EA" />
          <IsoBox x={-13.2} z={-2.3} w={3.2} d={2.6} h={0.22} y0={2.0} color="#173C59" top="#27536F" />
          <IsoBox x={-14.1} z={-3.0} w={0.26} d={0.26} h={0.85} y0={2.22} color="#D8D1C3" />
          <IsoBox x={-12.4} z={-2.6} w={0.42} d={0.42} h={0.26} y0={2.22} color="#C9D2CC" />
          <IsoBox x={-11.72} z={-2.3} w={0.1} d={1.05} h={1.26} y0={0.1} color="#1D425E" />
          <IsoBox x={-11.55} z={-2.3} w={0.42} d={1.5} h={0.1} y0={1.62} color="#0E8C7D" />
          <IsoBox x={-11.0} z={-2.2} w={0.85} d={1.8} h={0.16} color="#D8D0C1" />
          <IsoBox x={-10.95} z={-2.55} w={0.5} d={0.42} h={0.44} y0={0.16} color="#D6862A" />
          <IsoBox x={-10.95} z={-2.0} w={0.52} d={0.45} h={0.32} y0={0.16} color="#F3EFE4" />
          <IsoBox x={-10.95} z={-2.55} w={0.45} d={0.36} h={0.3} y0={0.6} color="#F5F1E6" />
          <IsoBox x={-12.7} z={-0.98} w={0.52} d={0.14} h={0.78} y0={0.62} color="#F4F9F8" top="#FFFFFF" />
          <IsoBox x={-13.65} z={-0.98} w={0.52} d={0.14} h={0.78} y0={0.62} color="#F4F9F8" top="#FFFFFF" />
        </g>

        {/* 2. Warehouse */}
        <g opacity={zone === 'origin' ? 1 : 0.95}>
          <IsoBox x={-9.0} z={-2.1} w={3.5} d={2.5} h={1.9} color="#EDE8DC" top="#F9F5EC" />
          <IsoBox x={-9.0} z={-2.1} w={3.72} d={2.72} h={0.22} y0={1.9} color="#173C59" top="#285773" />
          <IsoBox x={-7.2} z={-2.72} w={0.1} d={0.82} h={1.24} y0={0.08} color="#123753" />
          <IsoBox x={-7.2} z={-1.52} w={0.1} d={0.82} h={1.24} y0={0.08} color="#0E7B70" />
          <IsoBox x={-7.05} z={-2.72} w={0.36} d={1.02} h={0.1} y0={1.4} color="#E7A441" />
          <IsoBox x={-7.05} z={-1.52} w={0.36} d={1.02} h={0.1} y0={1.4} color="#E7A441" />
          <IsoBox x={-9.5} z={-3.38} w={0.36} d={0.3} h={0.32} y0={2.12} color="#CBD4CE" />
          <IsoBox x={-8.5} z={-3.38} w={0.36} d={0.3} h={0.32} y0={2.12} color="#CBD4CE" />
          {/* Racks at the front-left of the warehouse */}
          <IsoBox x={-10.62} z={0.42} w={0.9} d={0.12} h={1.5} color="#0E756C" />
          <IsoBox x={-10.62} z={0.42} w={0.9} d={0.55} h={0.08} y0={0.55} color="#0B5F59" />
          <IsoBox x={-10.62} z={0.42} w={0.9} d={0.55} h={0.08} y0={1.02} color="#0B5F59" />
          <IsoBox x={-10.9} z={0.46} w={0.28} d={0.3} h={0.3} y0={0.6} color="#F0B24B" />
          <IsoBox x={-10.46} z={0.46} w={0.26} d={0.3} h={0.3} y0={0.6} color="#F7F3E8" />
          <IsoBox x={-10.72} z={0.46} w={0.3} d={0.3} h={0.28} y0={1.07} color="#F7F3E8" />
          <IsoBox x={-10.28} z={0.46} w={0.28} d={0.3} h={0.28} y0={1.07} color="#48B5A6" />
          {/* Pallets waiting for loading */}
          <IsoBox x={-8.45} z={0.35} w={0.55} d={0.55} h={0.4} color="#D9A555" />
          <IsoBox x={-7.82} z={0.35} w={0.55} d={0.55} h={0.4} color="#E9E3D6" />
          <IsoBox x={-8.45} z={0.35} w={0.48} d={0.48} h={0.3} y0={0.4} color="#E8E2D4" />
          <IsoBox x={-7.82} z={0.35} w={0.48} d={0.48} h={0.3} y0={0.4} color="#53B7A8" />
          <IsoBox x={-8.15} z={0.98} w={0.6} d={0.5} h={0.36} color="#E9A33C" />
        </g>

        {/* 3. Container truck at the origin */}
        <g data-active={zone === 'container' ? 'true' : 'false'}>
          <IsoBox x={-4.9} z={0.55} w={4.35} d={0.93} h={0.18} y0={0.1} color="#263A46" top="#3E5562" />
          <IsoBox x={-5.3} z={0.55} w={3.0} d={1.24} h={1.3} y0={0.37} color="#0E8B7C" top="#35BCA9" />
          {[-6.5, -6.05, -5.6, -5.15, -4.7, -4.25, -3.9].map((x) => (
            <IsoBox key={`rib-${x}`} x={x} z={1.185} w={0.055} d={0.045} h={1.08} y0={0.47} color="#4CC6B6" top="#7BD8CC" stroke="none" />
          ))}
          <IsoBox x={-3.47} z={0.55} w={0.055} d={0.86} h={1.0} y0={0.5} color="#F6F4EC" />
          <IsoBox x={-3.0} z={0.55} w={1.0} d={1.08} h={0.94} y0={0.25} color="#F7F4EC" top="#FFFFFF" />
          <IsoBox x={-2.48} z={0.55} w={0.06} d={0.82} h={0.34} y0={0.74} color="#173C59" />
          <IsoBox x={-2.95} z={1.11} w={0.54} d={0.06} h={0.34} y0={0.72} color="#173C59" />
          <IsoBox x={-5.3} z={0.55} w={3.0} d={1.3} h={0.07} y0={1.67} color="#E8D6B3" opacity={0.95} />
          <ellipse cx={iso(-6.55, 1.14, 0.28)[0]} cy={iso(-6.55, 1.14, 0.28)[1]} rx="7.4" ry="9.2" fill="#0B2238" />
          <ellipse cx={iso(-4.0, 1.14, 0.28)[0]} cy={iso(-4.0, 1.14, 0.28)[1]} rx="7.4" ry="9.2" fill="#0B2238" />
          <ellipse cx={iso(-2.98, 1.12, 0.28)[0]} cy={iso(-2.98, 1.12, 0.28)[1]} rx="7" ry="8.6" fill="#0B2238" />
          <ellipse cx={iso(-6.55, 1.14, 0.28)[0]} cy={iso(-6.55, 1.14, 0.28)[1]} rx="3" ry="3.8" fill="#8FA3A8" />
          <ellipse cx={iso(-4.0, 1.14, 0.28)[0]} cy={iso(-4.0, 1.14, 0.28)[1]} rx="3" ry="3.8" fill="#8FA3A8" />
          <ellipse cx={iso(-2.98, 1.12, 0.28)[0]} cy={iso(-2.98, 1.12, 0.28)[1]} rx="2.8" ry="3.5" fill="#8FA3A8" />
        </g>

        {/* 4. Port quay and crane */}
        <g>
          <IsoBox x={-1.4} z={-0.85} w={3.5} d={2.8} h={0.22} y0={0.05} color="#D4DDD9" top="#E9EFEB" />
          <IsoBox x={-2.3} z={-1.2} w={0.3} d={0.3} h={4.7} y0={0.27} color="#0E5060" top="#2A6F7B" />
          <IsoBox x={-2.45} z={-1.2} w={0.6} d={0.6} h={0.32} y0={0.27} color="#0B3B49" />
          <IsoBox x={-0.55} z={-1.2} w={4.0} d={0.22} h={0.2} y0={4.82} color="#0F5162" top="#33707C" />
          <IsoBox x={-2.65} z={-1.2} w={0.7} d={0.2} h={0.2} y0={4.82} color="#0F5162" />
          <IsoBox x={-2.98} z={-1.2} w={0.46} d={0.5} h={0.42} y0={4.5} color="#C87816" top="#E7A044" />
          <IsoBox x={-2.3} z={-1.2} w={0.2} d={0.2} h={0.48} y0={5.02} color="#D28B27" top="#EDB75B" />
          <IsoBox x={-0.15} z={-1.2} w={0.36} d={0.4} h={0.22} y0={4.6} color="#F7F4ED" />
          <line
            x1={iso(-0.15, -1.2, 4.6)[0]}
            y1={iso(-0.15, -1.2, 4.6)[1]}
            x2={iso(0.08, -1.2, 4.1)[0]}
            y2={iso(0.08, -1.2, 4.1)[1]}
            stroke="#35515F"
            strokeWidth="1.2"
          />
          <line
            x1={iso(0.12, -1.2, 4.6)[0]}
            y1={iso(0.12, -1.2, 4.6)[1]}
            x2={iso(0.5, -1.2, 4.1)[0]}
            y2={iso(0.5, -1.2, 4.1)[1]}
            stroke="#35515F"
            strokeWidth="1.2"
          />
          <motion.g
            initial={false}
            animate={animationsOn ? { y: [0, -3, 0] } : { y: 0 }}
            transition={animationsOn ? { repeat: Infinity, duration: 4.4, ease: 'easeInOut' } : undefined}
          >
            <IsoBox x={0.3} z={-1.2} w={1.0} d={0.5} h={0.5} y0={3.58} color="#E2833C" top="#F0A665" />
            <IsoBox x={0.3} z={-0.94} w={0.84} d={0.04} h={0.35} y0={3.66} color="#F7F1E4" />
          </motion.g>
        </g>

        {/* 5. Ship */}
        <motion.g
          initial={false}
          animate={animationsOn && isOcean ? { y: [0, -3.2, 0] } : { y: 0 }}
          transition={animationsOn && isOcean ? { repeat: Infinity, duration: 4.8, ease: 'easeInOut' } : hoverTransition}
        >
          <IsoBox x={3.05} z={-1.55} w={4.1} d={1.55} h={0.62} y0={0.08} color="#173E5B" top="#285B7A" />
          <IsoBox x={5.06} z={-1.55} w={0.42} d={1.28} h={0.48} y0={0.14} color="#173E5B" />
          <IsoBox x={5.28} z={-1.55} w={0.2} d={0.76} h={0.34} y0={0.22} color="#1A4665" />
          <IsoBox x={3.0} z={-1.55} w={3.98} d={1.4} h={0.16} y0={0.7} color="#F3F0E7" top="#FBFAF5" />
          <IsoBox x={1.46} z={-1.55} w={0.74} d={1.12} h={1.0} y0={0.86} color="#EEEBE2" top="#FAF8F2" />
          <IsoBox x={1.46} z={-0.97} w={0.54} d={0.08} h={0.2} y0={1.45} color="#173C59" />
          <IsoBox x={1.46} z={-1.76} w={0.28} d={0.28} h={0.56} y0={1.86} color="#D57438" top="#EB9B60" />
          <IsoBox x={1.46} z={-1.55} w={0.74} d={1.12} h={0.08} y0={1.86} color="#0F5060" />
          {/* Deck containers */}
          {[
            [2.25, -1.82, 0.86, '#0F8B7C'],
            [2.85, -1.82, 0.86, '#D88734'],
            [3.45, -1.82, 0.86, '#EFE9DD'],
            [4.03, -1.82, 0.86, '#2E6D86'],
            [2.25, -1.3, 0.86, '#E7E2D6'],
            [2.85, -1.3, 0.86, '#0E756C'],
            [4.03, -1.3, 0.86, '#D88734'],
            [2.25, -1.82, 1.3, '#D88734'],
            [3.45, -1.82, 1.3, '#0F8B7C'],
            [2.85, -1.3, 1.3, '#2E6D86']
          ].map(([x, z, y0, color], index) => (
            <IsoBox key={`ship-c-${index}`} x={x as number} z={z as number} w={0.56} d={0.46} h={0.42} y0={y0 as number} color={color as string} />
          ))}
          <line x1={iso(1.9, -2.34, 0.5)[0]} y1={iso(1.9, -2.34, 0.5)[1]} x2={iso(5.2, -2.34, 0.5)[0]} y2={iso(5.2, -2.34, 0.5)[1]} stroke="#FFFFFF" strokeWidth="2" strokeOpacity="0.55" />
        </motion.g>

        {/* 6. Customs gate */}
        <g>
          <IsoBox x={7.0} z={-1.0} w={3.0} d={2.2} h={0.12} y0={0.02} color="#E5E0D5" top="#F7F3EA" />
          <IsoBox x={6.6} z={-2.1} w={0.28} d={0.34} h={2.1} y0={0.14} color="#173C59" top="#2D5874" />
          <IsoBox x={6.6} z={-0.12} w={0.3} d={0.36} h={2.1} y0={0.14} color="#173C59" top="#2D5874" />
          <IsoBox x={6.72} z={-1.11} w={0.92} d={2.64} h={0.24} y0={2.22} color="#0E5060" top="#2F6B78" />
          <IsoBox x={7.2} z={-1.11} w={0.2} d={2.72} h={0.1} y0={2.46} color="#F0B24B" opacity={0.92} />
          <IsoBox x={6.93} z={-0.02} w={0.74} d={0.08} h={0.26} y0={2.18} color="#F5F1E8" />
          <IsoBox x={7.62} z={-2.02} w={0.72} d={0.82} h={1.16} y0={0.14} color="#F3EFE6" top="#FCFAF5" />
          <IsoBox x={7.62} z={-1.59} w={0.5} d={0.08} h={0.3} y0={0.86} color="#173C59" />
          <IsoBox x={7.62} z={-2.02} w={0.8} d={0.9} h={0.1} y0={1.3} color="#0E756C" />
          <IsoBox x={6.8} z={-1.1} w={0.1} d={1.45} h={0.1} y0={0.95} color="#F7F3E8" />
          <IsoBox x={6.8} z={-0.4} w={0.16} d={0.16} h={0.86} y0={0.15} color="#0E756C" />
        </g>

        {/* 7. Destination map tile */}
        <g>
          <IsoBox x={10.8} z={-1.9} w={2.55} d={2.05} h={0.18} y0={0.04} color="#F0ECE2" top="#FCFBF7" />
          {mapShape.shapes.map((shape, index) => (
            <polygon
              key={`map-shape-${index}`}
              points={toPoints(shape.map(([u, v]) => mapScreen(scenario.country, u, v, 0.24)))}
              fill={country.accent}
              opacity={index === 0 ? 0.84 : 0.68}
              stroke="#FFFFFF"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          ))}
          <line
            x1={mapScreen(scenario.country, -1, -1, 0.235)[0]}
            y1={mapScreen(scenario.country, -1, -1, 0.235)[1]}
            x2={mapScreen(scenario.country, 1, 1, 0.235)[0]}
            y2={mapScreen(scenario.country, 1, 1, 0.235)[1]}
            stroke="#0B2238"
            strokeOpacity="0.08"
            strokeWidth="0.8"
          />
          <motion.g
            initial={false}
            animate={animationsOn && zone === 'destination' ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={animationsOn && zone === 'destination' ? { repeat: Infinity, duration: 2.8, ease: 'easeInOut' } : undefined}
            style={{ transformOrigin: `${markerX}px ${markerY}px` }}
          >
            <line x1={markerX} y1={markerY + 2} x2={markerX} y2={markerY - 30} stroke={country.accent} strokeWidth="2" strokeLinecap="round" />
            <circle cx={markerX} cy={markerY - 36} r="13" fill="#FFFFFF" opacity="0.94" />
            <circle cx={markerX} cy={markerY - 36} r="6.2" fill={country.accent} />
            <circle cx={markerX} cy={markerY} r="4" fill={country.accent} opacity="0.45" />
          </motion.g>
        </g>

        {/* 8. Delivery van */}
        <motion.g
          initial={false}
          animate={animationsOn && isDelivery ? { x: [0, 18, 0] } : { x: 0 }}
          transition={animationsOn && isDelivery ? { repeat: Infinity, duration: 4.6, ease: 'easeInOut' } : hoverTransition}
        >
          <IsoBox x={9.95} z={2.65} w={1.3} d={0.7} h={0.72} y0={0.2} color="#F6F2E9" top="#FFFFFF" />
          <IsoBox x={10.75} z={2.65} w={0.54} d={0.68} h={0.58} y0={0.2} color="#0E8B7C" top="#30B8A6" />
          <IsoBox x={11.04} z={2.65} w={0.05} d={0.5} h={0.28} y0={0.56} color="#173C59" />
          <IsoBox x={9.72} z={2.65} w={0.06} d={0.54} h={0.46} y0={0.36} color="#0E8B7C" />
          <ellipse cx={iso(9.55, 3.0, 0.3)[0]} cy={iso(9.55, 3.0, 0.3)[1]} rx="6.4" ry="8" fill="#0B2238" />
          <ellipse cx={iso(10.55, 3.0, 0.3)[0]} cy={iso(10.55, 3.0, 0.3)[1]} rx="6.4" ry="8" fill="#0B2238" />
        </motion.g>

        {/* Active route marker */}
        <motion.g
          initial={false}
          animate={{ x: activeRoutePoint[0], y: activeRoutePoint[1] }}
          transition={focusTransition}
          style={{ pointerEvents: 'none' }}
        >
          <motion.circle
            r="13"
            fill={accent}
            opacity={0.18}
            animate={animationsOn ? { scale: [1, 1.6, 1], opacity: [0.28, 0.04, 0.28] } : { scale: 1, opacity: 0.18 }}
            transition={animationsOn ? { repeat: Infinity, duration: 2.6, ease: 'easeInOut' } : undefined}
          />
          <circle r="6.5" fill="#FFFFFF" stroke={accent} strokeWidth="2.6" />
        </motion.g>

        {/* Active zone beacon */}
        <motion.g initial={false} animate={{ x: spot.x, y: spot.y }} transition={focusTransition} style={{ pointerEvents: 'none' }}>
          <line x1="0" y1="-20" x2="0" y2="-62" stroke={accent} strokeWidth="1.6" strokeDasharray="3 5" opacity="0.55" />
          <circle cx="0" cy="-72" r="15.5" fill="#FFFFFF" stroke={accent} strokeWidth="2.6" />
          {isTwist ? (
            <g>
              <path d="M0 -80.5 V -71" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="0" cy="-65.8" r="1.6" fill={accent} />
            </g>
          ) : (
            <path d="M0 -79 L7.5 -72 L0 -65 L-7.5 -72 Z" fill={accent} />
          )}
        </motion.g>
      </svg>
    </div>
  );
}
