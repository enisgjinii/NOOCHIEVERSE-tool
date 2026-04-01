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
  uniform float uDetailPreserve;
  uniform float uToonSteps;

  /* ── helpers ──────────────────────────────────── */

  float luma(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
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

  /* ── Laplacian edge detection ────────────────── */
  float laplacian(vec2 uv, vec2 px) {
    float c  = sampleLuma(uv);
    float t  = sampleLuma(uv + vec2( 0.0, -1.0) * px);
    float b  = sampleLuma(uv + vec2( 0.0,  1.0) * px);
    float l  = sampleLuma(uv + vec2(-1.0,  0.0) * px);
    float r  = sampleLuma(uv + vec2( 1.0,  0.0) * px);
    return abs(t + b + l + r - 4.0 * c);
  }

  /* ── Colour-aware edge detection ─────────────── */
  /* Catches edges that luminance alone misses
     (e.g. coloured eyes on similar-brightness skin) */
  vec3 sampleRGB(vec2 uv) {
    return texture2D(inputBuffer, uv).rgb;
  }

  float colorEdge(vec2 uv, vec2 px) {
    vec3 c  = sampleRGB(uv);
    vec3 t  = sampleRGB(uv + vec2( 0.0, -1.0) * px);
    vec3 b  = sampleRGB(uv + vec2( 0.0,  1.0) * px);
    vec3 l  = sampleRGB(uv + vec2(-1.0,  0.0) * px);
    vec3 r  = sampleRGB(uv + vec2( 1.0,  0.0) * px);
    float diff = length(t - b) + length(l - r);
    return diff * 0.5;
  }

  /* ── main ────────────────────────────────────── */

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 px = 1.0 / resolution;
    vec3 origColor = inputColor.rgb;
    float lum = luma(origColor);

    /* ── EDGES — multi-method detection ────────── */
    float e1 = sobel(uv, px * 1.0);
    float e2 = sobel(uv, px * 2.0);
    float e3 = laplacian(uv, px * 1.5);
    float e4 = colorEdge(uv, px * 1.2);
    float rawEdge = max(max(e1, e2 * 0.5), max(e3 * 0.8, e4 * 0.6));

    /* Darker, bolder ink edge for monochrome storybook style */
    float edge = smoothstep(0.05, 0.05 + 0.09 / max(uLineWeight, 0.001), rawEdge);

    /* ── BASE COLOUR — paper ↔ scene blend ─────── */
    vec3 paper = vec3(0.98);
    float grain = (hash12(uv * resolution * 0.35) - 0.5) * 0.012;
    paper = clamp(paper + vec3(grain), 0.0, 1.0);
    vec3 sceneColor = origColor;
    float mono = luma(sceneColor);
    sceneColor = mix(vec3(mono), sceneColor, 0.08 * uDetailPreserve);

    /* ── OPTIONAL TOON QUANTIZATION ────────────── */
    if (uToonSteps >= 2.0) {
      float steps = uToonSteps;
      float quantized = floor(lum * steps + 0.5) / steps;
      float ratio = quantized / max(lum, 0.01);
      sceneColor = clamp(sceneColor * ratio, 0.0, 1.0);
    }

    vec3 baseColor = mix(paper, sceneColor, mix(0.25, 0.72, uDetailPreserve));

    /* ── SHADOW FILL (fades as detail increases) ── */
    float shadow = 1.0 - lum;
    float fillStrength = smoothstep(0.58, 0.92, shadow)
                       * uFillOpacity
                       * (1.0 - uDetailPreserve * 0.45);

    /* ── COMPOSITE ────────────────────────────── */
    vec3 result = baseColor;
    vec3 shadowInk = vec3(0.24);
    vec3 lineInk = vec3(0.0);
    result = mix(result, shadowInk, fillStrength);
    result = mix(result, lineInk, edge);

    vec2 centered = uv - 0.5;
    float radial = dot(centered, centered);
    float vignette = smoothstep(0.34, 0.08, radial);
    result *= mix(0.93, 1.0, vignette);

    outputColor = vec4(result, 1.0);
  }
`

/* ── types ──────────────────────────────── */

interface NoochiverseEffectOptions {
  lineWeight?: number
  fillOpacity?: number
  detailPreserve?: number
  toonSteps?: number
}

/* ── Effect class ──────────────────────────────── */

class NoochiverseEffectImpl extends Effect {
  constructor({
    lineWeight = 1.5,
    fillOpacity = 0.3,
    detailPreserve = 0.35,
    toonSteps = 0,
  }: NoochiverseEffectOptions = {}) {
    super('NoochiverseEffect', fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ['uLineWeight', new Uniform(lineWeight)],
        ['uFillOpacity', new Uniform(fillOpacity)],
        ['uDetailPreserve', new Uniform(detailPreserve)],
        ['uToonSteps', new Uniform(toonSteps)],
      ]),
    })
  }
}

/* ── React wrapper ─────────────────────────────── */

export const NoochiverseEffect = forwardRef<Effect, NoochiverseEffectOptions>(
  (props, ref) => {
    const effect = useMemo(
      () => new NoochiverseEffectImpl(props),
      [props.lineWeight, props.fillOpacity, props.detailPreserve, props.toonSteps],
    )
    return <primitive ref={ref} object={effect} dispose={null} />
  },
)

NoochiverseEffect.displayName = 'NoochiverseEffect'
