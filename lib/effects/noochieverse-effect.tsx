'use client'

import { forwardRef, useMemo } from 'react'
import { Effect, BlendFunction } from 'postprocessing'
import { Uniform } from 'three'

/**
 * Noochieverse post-processing effect — v2
 *
 * Converts the 3D scene into a hand-drawn ink-on-paper illustration:
 *  ─ Clean black outlines via Sobel edge detection (primary visual)
 *  ─ Gentle stipple dots for mid-tone surfaces
 *  ─ Fine cross-hatch lines for shadow areas
 *  ─ Pure white paper background with subtle grain
 *
 * IMPORTANT: The Three.js scene.background MUST be set to white
 * so the framebuffer contains white where there's no geometry.
 */

const fragmentShader = /* glsl */ `
  uniform float uLineWeight;
  uniform float uFillOpacity;

  /* ── helpers ──────────────────────────────────── */

  float luma(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
  }

  /* ── Sobel edge detection ────────────────────── */

  float sampleLuma(vec2 uv) {
    return luma(texture2D(inputBuffer, uv).rgb);
  }

  float sobel(vec2 uv, vec2 px) {
    float tl = sampleLuma(uv + vec2(-1.0, -1.0) * px);
    float t  = sampleLuma(uv + vec2( 0.0, -1.0) * px);
    float tr = sampleLuma(uv + vec2( 1.0, -1.0) * px);
    float l  = sampleLuma(uv + vec2(-1.0,  0.0) * px);
    float r  = sampleLuma(uv + vec2( 1.0,  0.0) * px);
    float bl = sampleLuma(uv + vec2(-1.0,  1.0) * px);
    float b  = sampleLuma(uv + vec2( 0.0,  1.0) * px);
    float br = sampleLuma(uv + vec2( 1.0,  1.0) * px);

    float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
    float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
    return length(vec2(gx, gy));
  }

  /* ── Depth-based edge detection (from luminance) ── */
  /* Laplacian detects edges the Sobel might miss on flat surfaces */
  float laplacian(vec2 uv, vec2 px) {
    float c  = sampleLuma(uv);
    float t  = sampleLuma(uv + vec2( 0.0, -1.0) * px);
    float b  = sampleLuma(uv + vec2( 0.0,  1.0) * px);
    float l  = sampleLuma(uv + vec2(-1.0,  0.0) * px);
    float r  = sampleLuma(uv + vec2( 1.0,  0.0) * px);
    return abs(t + b + l + r - 4.0 * c);
  }

  /* ── main ────────────────────────────────────── */

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 px = 1.0 / resolution;
    float lum = luma(inputColor.rgb);

    /* ── EDGES — the primary visual ────────────── */
    /* Multi-scale Sobel for consistent line weight */
    float e1 = sobel(uv, px * 1.0);
    float e2 = sobel(uv, px * 2.0);
    float e3 = laplacian(uv, px * 1.5);
    float rawEdge = max(max(e1, e2 * 0.5), e3 * 0.8);

    /* Sharp threshold → clean black lines */
    float edge = smoothstep(0.02, 0.02 + 0.08 / uLineWeight, rawEdge);

    /* ── VERY SUBTLE shadow fill ───────────────── */
    /* Only the darkest recesses get a gentle grey, not black */
    float shadow = 1.0 - lum;
    /* Only kick in for genuinely dark pixels (shadow > 0.7) */
    float fill = smoothstep(0.7, 0.95, shadow) * uFillOpacity;

    /* ── COMPOSITE ────────────────────────────── */
    /* Edges are black (0.02), fill is a light grey (0.6) */
    float paper = 0.98;
    vec3 paperColor = vec3(paper);
    vec3 inkColor = vec3(0.02);
    vec3 fillColor = vec3(0.6);

    vec3 result = paperColor;
    result = mix(result, fillColor, fill);
    result = mix(result, inkColor, edge);

    outputColor = vec4(result, 1.0);
  }
`

/* ── types ──────────────────────────────── */

interface NoochiverseEffectOptions {
  lineWeight?: number
  fillOpacity?: number
}

/* ── Effect class ──────────────────────────────── */

class NoochiverseEffectImpl extends Effect {
  constructor({
    lineWeight = 1.5,
    fillOpacity = 0.3,
  }: NoochiverseEffectOptions = {}) {
    super('NoochiverseEffect', fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ['uLineWeight', new Uniform(lineWeight)],
        ['uFillOpacity', new Uniform(fillOpacity)],
      ]),
    })
  }
}

/* ── React wrapper ─────────────────────────────── */

export const NoochiverseEffect = forwardRef<Effect, NoochiverseEffectOptions>(
  (props, ref) => {
    const effect = useMemo(
      () => new NoochiverseEffectImpl(props),
      [props.lineWeight, props.fillOpacity],
    )
    return <primitive ref={ref} object={effect} dispose={null} />
  },
)

NoochiverseEffect.displayName = 'NoochiverseEffect'
