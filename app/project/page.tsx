'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import { EffectComposer } from '@react-three/postprocessing'
import { NoochiverseEffect } from '@/lib/effects/noochieverse-effect'
import * as THREE from 'three'
import {
  Box, Button, Chip, CircularProgress, Divider,
  IconButton, Slider, Stack, Tooltip, Typography,
} from '@mui/material'
import Link from 'next/link'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded'

/* ── Constants ──────────────────────────────── */

const BASE = '/POSSIBLE%203D%20ASSETS%20NOOCHIEVERSE'
const DONUT_WORLD_URL = `${BASE}/Donut%20World%203D%20Model.glb`
const GROUND_Y = -1.2
const INTRO_DURATION = 12.4
const INTRO_WORLD_OVERVIEW_CAMERA = new THREE.Vector3(-18, 12.5, 34)
const INTRO_WORLD_OVERVIEW_TARGET = new THREE.Vector3(0, GROUND_Y + 1.0, 0)
const INTRO_WORLD_CORNER_CAMERA = new THREE.Vector3(13.8, 6.2, 18.8)
const INTRO_WORLD_CORNER_TARGET = new THREE.Vector3(0, GROUND_Y + 1.0, 0)
const INTRO_FARM_REVEAL_CAMERA = new THREE.Vector3(16.8, 9.1, 22.8)
const INTRO_FARM_REVEAL_TARGET = new THREE.Vector3(0, GROUND_Y + 0.7, 0)
const INTRO_END_CAMERA = new THREE.Vector3(14, 8.4, 19)
const INTRO_END_TARGET = new THREE.Vector3(0, 0.2, 0)

/* ── Asset definitions ──────────────────────── */

type AssetKind = 'ground' | 'cloud' | 'bird'

interface AssetDef {
  url: string
  pos: [number, number, number]
  size: number
  rot?: number
  kind?: AssetKind
  bobFreq?: number   // vertical bob frequency override
}

/* Every GLB from the public folder is placed somewhere */
const PRIMARY_SCENE_ASSETS: AssetDef[] = [
  // ── Structures ──────────────────────────────
  { url: `${BASE}/Cabin.glb`,                          pos: [-8.4, GROUND_Y, -4.8 ], size: 4.2, rot: 0.32 },
  { url: `${BASE}/Tree%20House.glb`,                   pos: [ 9.8, GROUND_Y, -1.8 ], size: 5.0, rot: -0.2 },
  { url: `${BASE}/Tent%20(1).glb`,                     pos: [ 2.8, GROUND_Y, -3.9 ], size: 1.95, rot: -0.5 },
  { url: `${BASE}/Tent%20(2).glb`,                     pos: [ 5.4, GROUND_Y, -1.2 ], size: 1.8, rot:  1.1 },
  { url: `${BASE}/Bar.glb`,                            pos: [-12.2, GROUND_Y,  5.2 ], size: 3.8, rot:  0.6 },
  { url: `${BASE}/Vending%20Macine.glb`,               pos: [-6.3, GROUND_Y, -7.0 ], size: 1.2, rot: -0.9 },

  // ── Vehicles ────────────────────────────────
  { url: `${BASE}/Open%20Truck.glb`,                   pos: [ 12.0, GROUND_Y,  5.6 ], size: 3.0, rot: -0.7 },
  { url: `${BASE}/Truck%20Armored.glb`,                pos: [-13.6, GROUND_Y, -1.8 ], size: 3.5, rot:  1.8 },

  // ── Focal elements ───────────────────────────
  { url: `${BASE}/Campfire.glb`,                       pos: [ 0,   GROUND_Y,  0   ], size: 0.9 },

  // ── Trees ────────────────────────────────────
  { url: `${BASE}/Tree.glb`,                           pos: [ 4.8, GROUND_Y,  2.6 ], size: 2.9 },
  { url: `${BASE}/Tree.glb`,                           pos: [-3.5, GROUND_Y,  5.8 ], size: 2.35, rot:  0.7 },
  { url: `${BASE}/Tree.glb`,                           pos: [ 1.4, GROUND_Y, -6.6 ], size: 3.0, rot: -0.3 },
  { url: `${BASE}/Tree%20(2).glb`,                     pos: [-8.8, GROUND_Y,  8.0 ], size: 3.6, rot:  0.5 },
  { url: `${BASE}/Tree%20(6).glb`,                     pos: [ 13.0, GROUND_Y,  1.8 ], size: 3.0, rot: -1.0 },
  { url: `${BASE}/Trees.glb`,                          pos: [ 7.4, GROUND_Y, -4.8 ], size: 5.2 },
  { url: `${BASE}/Pine.glb`,                           pos: [-3.4, GROUND_Y, -5.4 ], size: 3.2, rot:  0.2 },
  { url: `${BASE}/Pine%20(1).glb`,                     pos: [ 2.4, GROUND_Y,  7.9 ], size: 2.9, rot:  0.9 },
  { url: `${BASE}/Pine%20Trees.glb`,                   pos: [-11.2, GROUND_Y, -5.5 ], size: 6.1 },
  { url: `${BASE}/Birch%20Trees.glb`,                  pos: [ 9.2, GROUND_Y,  8.0 ], size: 4.6, rot: -0.3 },
  { url: `${BASE}/Maple%20Trees.glb`,                  pos: [-7.4, GROUND_Y,  2.6 ], size: 3.9, rot: -0.4 },
  { url: `${BASE}/Palm%20Trees.glb`,                   pos: [14.4, GROUND_Y, -3.8 ], size: 5.1, rot:  0.2 },
  { url: `${BASE}/Dead%20Trees.glb`,                   pos: [-14.6,GROUND_Y,  3.9 ], size: 4.0, rot:  0.8 },
  { url: `${BASE}/Dead%20Trees-F5I0Q7TwO5.glb`,        pos: [ 12.4, GROUND_Y, -8.4 ], size: 4.5, rot: -0.5 },

  // ── Vegetation / props ───────────────────────
  { url: `${BASE}/Rocks.glb`,                          pos: [ 1.8, GROUND_Y, -2.1 ], size: 0.95, rot:  0.6 },
  { url: `${BASE}/Rocks.glb`,                          pos: [-3.6, GROUND_Y,  1.6 ], size: 0.65, rot:  1.3 },
  { url: `${BASE}/Rocks.glb`,                          pos: [ 3.0, GROUND_Y,  3.0 ], size: 0.55, rot: -0.8 },
  { url: `${BASE}/Rocks.glb`,                          pos: [-7.8, GROUND_Y, -2.9 ], size: 1.2,  rot:  2.1 },
  { url: `${BASE}/Rocks.glb`,                          pos: [ 6.6, GROUND_Y,  6.4 ], size: 0.8,  rot:  0.3 },

  { url: `${BASE}/Flowers.glb`,                        pos: [ 1.0, GROUND_Y,  1.3 ], size: 0.56 },
  { url: `${BASE}/Flowers.glb`,                        pos: [-1.9, GROUND_Y, -1.0 ], size: 0.48, rot:  1.5 },
  { url: `${BASE}/Flowers.glb`,                        pos: [-0.8, GROUND_Y,  2.8 ], size: 0.44 },
  { url: `${BASE}/Flowers.glb`,                        pos: [ 4.5, GROUND_Y,  4.6 ], size: 0.52, rot:  0.8 },
  { url: `${BASE}/Flower%20Bushes.glb`,                pos: [-2.6, GROUND_Y,  2.0 ], size: 0.95, rot: -0.4 },
  { url: `${BASE}/Flower%20Bushes.glb`,                pos: [ 5.9, GROUND_Y, -5.3 ], size: 1.10, rot:  0.7 },
  { url: `${BASE}/generic%20flower%203.glb`,           pos: [ 7.0, GROUND_Y,  0.8 ], size: 0.62, rot:  1.2 },
  { url: `${BASE}/generic%20flower%203.glb`,           pos: [-4.8, GROUND_Y,  3.6 ], size: 0.52, rot: -0.3 },

  { url: `${BASE}/Grass.glb`,                          pos: [ 3.1, GROUND_Y,  0.5 ], size: 0.72 },
  { url: `${BASE}/Grass.glb`,                          pos: [-1.8, GROUND_Y,  3.7 ], size: 0.58, rot:  1.1 },
  { url: `${BASE}/Grass.glb`,                          pos: [ 0.0, GROUND_Y,  4.3 ], size: 0.66, rot:  0.4 },
  { url: `${BASE}/Grass2.glb`,                         pos: [-5.6, GROUND_Y,  0.3 ], size: 0.84, rot: -0.6 },
  { url: `${BASE}/Grass2.glb`,                         pos: [ 4.8, GROUND_Y, -1.1 ], size: 0.69, rot:  1.8 },
  { url: `${BASE}/Clover.glb`,                         pos: [-1.2, GROUND_Y,  1.7 ], size: 0.37 },
  { url: `${BASE}/Clover.glb`,                         pos: [ 2.0, GROUND_Y,  2.2 ], size: 0.34, rot:  0.9 },

  { url: `${BASE}/Bushes.glb`,                         pos: [-4.8, GROUND_Y, -0.6 ], size: 1.55, rot:  0.5 },
  { url: `${BASE}/Bushes.glb`,                         pos: [ 6.8, GROUND_Y,  3.6 ], size: 1.35, rot: -1.2 },
  { url: `${BASE}/Small%20Plant.glb`,                  pos: [-1.4, GROUND_Y, -1.6 ], size: 0.44 },
  { url: `${BASE}/Small%20Plant.glb`,                  pos: [ 3.8, GROUND_Y,  1.2 ], size: 0.40, rot:  2.0 },
  { url: `${BASE}/Green%20Succulent.glb`,              pos: [ 0.6, GROUND_Y, -1.2 ], size: 0.36 },
  { url: `${BASE}/Green%20Succulent.glb`,              pos: [-4.2, GROUND_Y,  4.8 ], size: 0.47, rot:  0.6 },
  { url: `${BASE}/Seed.glb`,                           pos: [ 1.6, GROUND_Y, -0.7 ], size: 0.27 },
  { url: `${BASE}/Seed.glb`,                           pos: [-0.9, GROUND_Y,  0.8 ], size: 0.24, rot:  1.4 },

  // ── Veggies (scattered like a garden) ───────
  { url: `${BASE}/Carrot.glb`,                         pos: [-8.8, GROUND_Y,  9.3 ], size: 0.58 },
  { url: `${BASE}/Beet.glb`,                           pos: [-8.0, GROUND_Y,  10.0], size: 0.53, rot:  0.3 },
  { url: `${BASE}/Radish.glb`,                         pos: [-9.6, GROUND_Y,  10.3], size: 0.52, rot: -0.5 },
  { url: `${BASE}/Turnip.glb`,                         pos: [-8.2, GROUND_Y,  11.0], size: 0.58, rot:  1.0 },

  // ── Clouds ───────────────────────────────────
  { url: `${BASE}/Cloud.glb`,              pos: [  0.0, 6.7, -3.0 ], size: 3.1, kind: 'cloud' },
  { url: `${BASE}/Cloud.glb`,              pos: [  7.2, 7.8,  3.8 ], size: 2.3, kind: 'cloud', rot: 0.5 },
  { url: `${BASE}/Cloud.glb`,              pos: [ -7.4, 6.3,  2.2 ], size: 2.7, kind: 'cloud', rot: -0.3 },
  { url: `${BASE}/Cumulus%20Clouds%202.glb`, pos: [  4.0, 8.2, -6.8 ], size: 3.8, kind: 'cloud' },
  { url: `${BASE}/Cumulus%20Clouds%205.glb`, pos: [ -10.8, 7.3,  4.2 ], size: 4.3, kind: 'cloud', rot: 0.4 },
  { url: `${BASE}/Cumulus%20Clouds6.glb`,   pos: [  11.6, 8.8, -4.2 ], size: 3.4, kind: 'cloud', rot: -0.6 },
]

const DETAIL_ASSETS: AssetDef[] = [
  { url: `${BASE}/Rocks.glb`,                pos: [-1.6, GROUND_Y, -2.8], size: 0.48, rot: 0.3 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 2.7, GROUND_Y, -3.0], size: 0.42, rot: 1.1 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 4.9, GROUND_Y, -2.2], size: 0.36, rot: 2.1 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 6.4, GROUND_Y, -0.9], size: 0.38, rot: 0.7 },
  { url: `${BASE}/Rocks.glb`,                pos: [-5.8, GROUND_Y, -4.8], size: 0.55, rot: 0.5 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 8.5, GROUND_Y,  3.5], size: 0.46, rot: 1.9 },
  { url: `${BASE}/Flowers.glb`,              pos: [-2.6, GROUND_Y, -2.0], size: 0.34, rot: 0.4 },
  { url: `${BASE}/Flowers.glb`,              pos: [ 1.6, GROUND_Y, -2.4], size: 0.32, rot: 1.0 },
  { url: `${BASE}/Flowers.glb`,              pos: [ 3.8, GROUND_Y, -2.7], size: 0.30, rot: 1.7 },
  { url: `${BASE}/Flowers.glb`,              pos: [ 5.8, GROUND_Y, -1.6], size: 0.33, rot: 0.6 },
  { url: `${BASE}/Flower%20Bushes.glb`,      pos: [-6.5, GROUND_Y, -3.8], size: 0.82, rot: 1.4 },
  { url: `${BASE}/Flower%20Bushes.glb`,      pos: [ 8.2, GROUND_Y,  2.4], size: 0.86, rot: -0.8 },
  { url: `${BASE}/Grass.glb`,                pos: [-2.2, GROUND_Y,  4.8], size: 0.46, rot: 0.9 },
  { url: `${BASE}/Grass.glb`,                pos: [ 2.4, GROUND_Y,  5.2], size: 0.44, rot: 0.2 },
  { url: `${BASE}/Grass2.glb`,               pos: [ 6.9, GROUND_Y,  4.8], size: 0.56, rot: -0.4 },
  { url: `${BASE}/Grass2.glb`,               pos: [-7.4, GROUND_Y,  4.6], size: 0.58, rot: 0.7 },
  { url: `${BASE}/Clover.glb`,               pos: [-0.4, GROUND_Y, -1.8], size: 0.25, rot: 0.5 },
  { url: `${BASE}/Clover.glb`,               pos: [ 0.9, GROUND_Y,  2.6], size: 0.26, rot: 1.1 },
  { url: `${BASE}/Small%20Plant.glb`,        pos: [-4.5, GROUND_Y,  5.6], size: 0.34, rot: 0.9 },
  { url: `${BASE}/Small%20Plant.glb`,        pos: [ 6.1, GROUND_Y, -4.2], size: 0.36, rot: 1.8 },
  { url: `${BASE}/Green%20Succulent.glb`,    pos: [ 4.4, GROUND_Y,  1.8], size: 0.31, rot: 1.7 },
  { url: `${BASE}/Green%20Succulent.glb`,    pos: [-2.8, GROUND_Y,  3.6], size: 0.33, rot: 0.4 },
  { url: `${BASE}/Bushes.glb`,               pos: [-9.0, GROUND_Y,  0.8], size: 1.02, rot: 0.3 },
  { url: `${BASE}/Bushes.glb`,               pos: [ 10.2, GROUND_Y,  0.4], size: 0.94, rot: -0.6 },
  { url: `${BASE}/Carrot.glb`,               pos: [-9.4, GROUND_Y,  8.9], size: 0.34, rot: 0.6 },
  { url: `${BASE}/Turnip.glb`,               pos: [-7.3, GROUND_Y,  10.7], size: 0.36, rot: 0.2 },
  { url: `${BASE}/Cloud.glb`,                pos: [ 13.6, 7.4,  2.8], size: 1.8, kind: 'cloud', rot: 0.2 },
  { url: `${BASE}/Cloud.glb`,                pos: [-13.8, 7.0, -1.4], size: 1.9, kind: 'cloud', rot: -0.4 },
]

const SCENE_ASSETS: AssetDef[] = [...PRIMARY_SCENE_ASSETS, ...DETAIL_ASSETS]

/* ── Campfire light positions ───────────────── */
const CAMPFIRE_POS = new THREE.Vector3(0, GROUND_Y + 0.3, 0)

/* ── Preload unique URLs ────────────────────── */
if (typeof window !== 'undefined') {
  const seen = new Set<string>()
  useGLTF.preload(DONUT_WORLD_URL)
  SCENE_ASSETS.forEach(({ url }) => {
    if (!seen.has(url)) { useGLTF.preload(url); seen.add(url) }
  })
}

/* ── Toon gradient factory ──────────────────── */
function makeToonGradient(steps: number[]): THREE.DataTexture {
  const data = new Uint8Array(steps)
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
  tex.needsUpdate = true
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  return tex
}

function setObjectOpacity(object: THREE.Object3D, opacity: number) {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    const applyMaterial = (material: THREE.Material) => {
      const next = material as THREE.Material & { opacity: number; transparent: boolean; depthWrite: boolean }
      next.transparent = opacity < 0.999
      next.opacity = opacity
      next.depthWrite = opacity > 0.96
      next.needsUpdate = true
    }

    if (Array.isArray(child.material)) child.material.forEach(applyMaterial)
    else if (child.material) applyMaterial(child.material)
  })
}

/* ── SceneBackground ────────────────────────── */
interface SceneBgProps { nightMode: boolean }
function SceneBackground({ nightMode }: SceneBgProps) {
  const { scene } = useThree()
  useEffect(() => {
    scene.background = new THREE.Color(nightMode ? '#101522' : '#f4eee1')
    scene.fog = new THREE.FogExp2(nightMode ? '#101522' : '#ece3d2', nightMode ? 0.014 : 0.011)
    return () => { scene.background = null; scene.fog = null }
  }, [scene, nightMode])
  return null
}

/* ── SceneAsset ─────────────────────────────── */
function SceneAsset({
  url, pos, size, rot = 0, nightMode, opacity = 1,
}: Omit<AssetDef, 'kind'> & { nightMode: boolean; opacity?: number }) {
  const { scene } = useGLTF(url)

  const toonGradient = useMemo(() => makeToonGradient([142, 176, 208, 236, 250]), [])
  const nightGradient = useMemo(() => makeToonGradient([72, 108, 150, 190, 228]), [])

  const processed = useMemo(() => {
    const clone = scene.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.scale.set(1, 1, 1)

    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const origMat = Array.isArray(child.material) ? child.material[0] : child.material
      const origColor = (origMat as THREE.MeshStandardMaterial)?.color?.clone() ?? new THREE.Color('#ffffff')
      const origMap = (origMat as THREE.MeshStandardMaterial)?.map ?? null
      const grad = nightMode ? nightGradient : toonGradient
      child.material = new THREE.MeshToonMaterial({
        color: origColor,
        map: origMap,
        gradientMap: grad,
        transparent: true,
        opacity: 1,
      })
    })

    const box0 = new THREE.Box3().setFromObject(clone)
    const dim = box0.getSize(new THREE.Vector3())
    const maxDim = Math.max(dim.x, dim.y, dim.z)
    if (maxDim > 0) clone.scale.setScalar(size / maxDim)

    const box1 = new THREE.Box3().setFromObject(clone)
    if (!box1.isEmpty()) {
      const center = box1.getCenter(new THREE.Vector3())
      clone.position.x = -center.x
      clone.position.z = -center.z
      clone.position.y = -box1.min.y
    }
    return clone
  }, [scene, toonGradient, nightGradient, size, nightMode])

  useEffect(() => {
    setObjectOpacity(processed, opacity)
  }, [processed, opacity])

  return (
    <group position={pos} rotation={[0, rot, 0]} visible={opacity > 0.001}>
      <primitive object={processed} />
    </group>
  )
}

/* ── AnimatedCloud ──────────────────────────── */
function AnimatedCloud({ index, url, pos, size, rot = 0, nightMode, opacity = 1 }: AssetDef & { index: number; nightMode: boolean; opacity?: number }) {
  const groupRef = useRef<THREE.Group>(null)
  const phase = index * 2.09

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.elapsedTime
    groupRef.current.position.x = Math.sin(t * 0.055 + phase) * 0.8
    groupRef.current.position.y = Math.cos(t * 0.04 + phase) * 0.15
  })

  return (
    <group ref={groupRef} visible={opacity > 0.001}>
      <SceneAsset url={url} pos={pos} size={size} rot={rot} nightMode={nightMode} opacity={opacity} />
    </group>
  )
}

/* ── Campfire glow light ────────────────────── */
function CampfireGlow({ nightMode }: { nightMode: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    if (!lightRef.current) return
    const t = clock.elapsedTime
    const flicker = Math.sin(t * 12.3) * 0.08 + Math.sin(t * 7.7) * 0.06 + Math.sin(t * 21.1) * 0.04
    lightRef.current.intensity = (nightMode ? 2.4 : 0.52) + flicker * (nightMode ? 1 : 0.35)
    lightRef.current.color.setHSL(0.065 + Math.sin(t * 5) * 0.01, 1.0, 0.55)
  })

  return (
    <pointLight
      ref={lightRef}
      position={[CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.6, CAMPFIRE_POS.z]}
      distance={nightMode ? 8 : 5.5}
      decay={2}
      castShadow={false}
    />
  )
}

/* ── Floating particles (fireflies / dust) ─── */
const PARTICLE_COUNT = 60
function Particles({ nightMode, opacity = 1 }: { nightMode: boolean; opacity?: number }) {
  const meshRef = useRef<THREE.Points>(null)

  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3)
    const ph  = new Float32Array(PARTICLE_COUNT)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const r = 5 + Math.random() * 6
      const angle = Math.random() * Math.PI * 2
      pos[i * 3 + 0] = Math.cos(angle) * r
      pos[i * 3 + 1] = GROUND_Y + 0.3 + Math.random() * 3.5
      pos[i * 3 + 2] = Math.sin(angle) * r
      ph[i] = Math.random() * Math.PI * 2
    }
    return { positions: pos, phases: ph }
  }, [])

  const basePositions = useMemo(() => new Float32Array(positions), [positions])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.elapsedTime
    const attr = (meshRef.current.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      attr.array[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.8 + phases[i]) * 0.35
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={meshRef} visible={opacity > 0.001}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={nightMode ? 0.045 : 0.025}
        color={nightMode ? '#ffd95e' : '#c8e0ff'}
        transparent
        opacity={(nightMode ? 0.85 : 0.55) * opacity}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

/* ── Flying birds (simple V arcs) ───────────── */
function Birds({ nightMode, opacity = 1 }: { nightMode: boolean; opacity?: number }) {
  const groupRef = useRef<THREE.Group>(null)

  const birdMeshes = useMemo(() => {
    const items: { offset: number; height: number; radius: number; speed: number }[] = []
    for (let i = 0; i < 5; i++) {
      items.push({ offset: (i / 5) * Math.PI * 2, height: 5.5 + i * 0.5, radius: 8 + i, speed: 0.12 + i * 0.018 })
    }
    return items
  }, [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.elapsedTime
    groupRef.current.children.forEach((child, i) => {
      const b = birdMeshes[i]
      const ang = t * b.speed + b.offset
      child.position.x = Math.cos(ang) * b.radius
      child.position.y = b.height + Math.sin(t * 0.5 + b.offset) * 0.25
      child.position.z = Math.sin(ang) * b.radius
      child.rotation.y = -ang + Math.PI / 2
      // flap wings
      const flapT = t * 5 + b.offset
      const leftWing  = child.children[0]
      const rightWing = child.children[1]
      if (leftWing)  leftWing.rotation.z  =  Math.sin(flapT) * 0.4
      if (rightWing) rightWing.rotation.z = -Math.sin(flapT) * 0.4
    })
  })

  if (nightMode || opacity <= 0.001) return null // birds only in day mode

  const birdColor = '#2a2a2a'
  return (
    <group ref={groupRef}>
      {birdMeshes.map((_, i) => (
        <group key={i}>
          {/* body */}
          <mesh>
            <sphereGeometry args={[0.07, 4, 4]} />
            <meshToonMaterial color={birdColor} transparent opacity={opacity} />
          </mesh>
          {/* left wing */}
          <mesh position={[-0.12, 0.02, 0]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.22, 0.02, 0.08]} />
            <meshToonMaterial color={birdColor} transparent opacity={opacity} />
          </mesh>
          {/* right wing */}
          <mesh position={[0.12, 0.02, 0]} rotation={[0, 0, -0.3]}>
            <boxGeometry args={[0.22, 0.02, 0.08]} />
            <meshToonMaterial color={birdColor} transparent opacity={opacity} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ── Moon (night only) ──────────────────────── */
function Moon() {
  return (
    <mesh position={[12, 14, -8]}>
      <sphereGeometry args={[1.2, 20, 20]} />
      <meshToonMaterial color="#e8e8d8" emissive="#fffbe0" emissiveIntensity={0.35} />
    </mesh>
  )
}

/* ── Ground plane ───────────────────────────── */
function GroundPlane({ nightMode, opacity = 1 }: { nightMode: boolean; opacity?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} visible={opacity > 0.001}>
      <planeGeometry args={[100, 100]} />
      <meshLambertMaterial color={nightMode ? '#1a1f2e' : '#e6dfcf'} transparent opacity={opacity} />
    </mesh>
  )
}

/* ── Intro helpers ──────────────────────────── */
function easeInOutCubic(t: number) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function fadeOutRange(progress: number, start: number, end: number) {
  const normalized = THREE.MathUtils.clamp((progress - start) / (end - start), 0, 1)
  return 1 - easeInOutCubic(normalized)
}

function fadeInRange(progress: number, start: number, end: number) {
  const normalized = THREE.MathUtils.clamp((progress - start) / (end - start), 0, 1)
  return easeInOutCubic(normalized)
}

function IntroDonutWorld({ progress, nightMode }: { progress: number; nightMode: boolean }) {
  const { scene } = useGLTF(DONUT_WORLD_URL)
  const opacity = fadeOutRange(progress, 0.84, 0.985)
  const toonGradient = useMemo(() => makeToonGradient([148, 180, 210, 236, 250]), [])
  const nightGradient = useMemo(() => makeToonGradient([72, 108, 150, 190, 228]), [])

  const processed = useMemo(() => {
    const clone = scene.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.scale.set(1, 1, 1)

    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const origMat = Array.isArray(child.material) ? child.material[0] : child.material
      const origColor = (origMat as THREE.MeshStandardMaterial)?.color?.clone() ?? new THREE.Color('#ffffff')
      const origMap = (origMat as THREE.MeshStandardMaterial)?.map ?? null
      child.material = new THREE.MeshToonMaterial({
        color: origColor,
        map: origMap,
        gradientMap: nightMode ? nightGradient : toonGradient,
        transparent: true,
        opacity: 1,
      })
    })

    const box0 = new THREE.Box3().setFromObject(clone)
    const dim = box0.getSize(new THREE.Vector3())
    const maxDim = Math.max(dim.x, dim.y, dim.z)
    if (maxDim > 0) clone.scale.setScalar(18.5 / maxDim)

    const box1 = new THREE.Box3().setFromObject(clone)
    if (!box1.isEmpty()) {
      const center = box1.getCenter(new THREE.Vector3())
      clone.position.x = -center.x
      clone.position.z = -center.z
      clone.position.y = -center.y
    }

    return clone
  }, [scene, nightMode, toonGradient, nightGradient])

  useEffect(() => {
    setObjectOpacity(processed, opacity)
  }, [processed, opacity])

  if (opacity <= 0.001) return null

  return (
    <group position={[0, GROUND_Y + 1.2, 0]} visible={opacity > 0.001}>
      <primitive object={processed} />
    </group>
  )
}

function IntroCameraRig({
  active,
  onComplete,
  onProgress,
}: {
  active: boolean
  onComplete: () => void
  onProgress: (progress: number) => void
}) {
  const { camera } = useThree()
  const doneRef = useRef(false)
  const elapsedRef = useRef(0)
  const currentTarget = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    if (!active) return
    doneRef.current = false
    elapsedRef.current = 0
    camera.position.copy(INTRO_WORLD_OVERVIEW_CAMERA)
    camera.lookAt(INTRO_WORLD_OVERVIEW_TARGET)
    onProgress(0)
  }, [active, camera, onProgress])

  useFrame((_, delta) => {
    if (!active || doneRef.current) return

    elapsedRef.current += delta
    const progress = THREE.MathUtils.clamp(elapsedRef.current / INTRO_DURATION, 0, 1)
    if (progress < 0.3) {
      const local = easeInOutCubic(progress / 0.3)
      camera.position.lerpVectors(INTRO_WORLD_OVERVIEW_CAMERA, INTRO_WORLD_OVERVIEW_CAMERA, local)
      currentTarget.lerpVectors(INTRO_WORLD_OVERVIEW_TARGET, INTRO_WORLD_OVERVIEW_TARGET, local)
    } else if (progress < 0.68) {
      const local = easeInOutCubic((progress - 0.3) / 0.38)
      camera.position.lerpVectors(INTRO_WORLD_OVERVIEW_CAMERA, INTRO_WORLD_CORNER_CAMERA, local)
      currentTarget.lerpVectors(INTRO_WORLD_OVERVIEW_TARGET, INTRO_WORLD_CORNER_TARGET, local)
    } else if (progress < 0.82) {
      const local = easeInOutCubic((progress - 0.68) / 0.14)
      camera.position.lerpVectors(INTRO_WORLD_CORNER_CAMERA, INTRO_WORLD_CORNER_CAMERA, local)
      currentTarget.lerpVectors(INTRO_WORLD_CORNER_TARGET, INTRO_WORLD_CORNER_TARGET, local)
    } else if (progress < 0.94) {
      const local = easeInOutCubic((progress - 0.82) / 0.12)
      camera.position.lerpVectors(INTRO_WORLD_CORNER_CAMERA, INTRO_FARM_REVEAL_CAMERA, local)
      currentTarget.lerpVectors(INTRO_WORLD_CORNER_TARGET, INTRO_FARM_REVEAL_TARGET, local)
    } else {
      const local = easeInOutCubic((progress - 0.94) / 0.06)
      camera.position.lerpVectors(INTRO_FARM_REVEAL_CAMERA, INTRO_END_CAMERA, local)
      currentTarget.lerpVectors(INTRO_FARM_REVEAL_TARGET, INTRO_END_TARGET, local)
    }

    camera.lookAt(currentTarget)
    onProgress(progress)

    if (progress >= 1) {
      doneRef.current = true
      onComplete()
    }
  })

  return null
}

/* ── Stars (night only) ─────────────────────── */
function Stars() {
  const geo = useMemo(() => {
    const positions = new Float32Array(600 * 3)
    for (let i = 0; i < 600; i++) {
      const r = 50 + Math.random() * 30
      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI
      positions[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 5
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }
    return positions
  }, [])

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[geo, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.08} color="#ffffff" transparent opacity={0.9} sizeAttenuation depthWrite={false} />
    </points>
  )
}

/* ── SceneReady ─────────────────────────────── */
function SceneReady({ onReady }: { onReady: () => void }) {
  const called = useRef(false)
  useEffect(() => {
    if (!called.current) { called.current = true; onReady() }
  }, [onReady])
  return null
}

/* ── Full scene ─────────────────────────────── */
interface SceneContentProps {
  onReady: () => void
  nightMode: boolean
  lineWeight: number
  fillOpacity: number
  detailPreserve: number
  introProgress: number
  introActive: boolean
  onIntroComplete: () => void
  onIntroProgress: (progress: number) => void
}

function SceneContent({
  onReady,
  nightMode,
  lineWeight,
  fillOpacity,
  detailPreserve,
  introProgress,
  introActive,
  onIntroComplete,
  onIntroProgress,
}: SceneContentProps) {
  const primaryGroundAssets = PRIMARY_SCENE_ASSETS.filter((a) => !a.kind || a.kind === 'ground')
  const detailGroundAssets = DETAIL_ASSETS.filter((a) => !a.kind || a.kind === 'ground')
  const primaryCloudAssets = PRIMARY_SCENE_ASSETS.filter((a) => a.kind === 'cloud')
  const detailCloudAssets = DETAIL_ASSETS.filter((a) => a.kind === 'cloud')
  const groundOpacity = fadeInRange(introProgress, 0.9, 0.965)
  const primaryOpacity = fadeInRange(introProgress, 0.935, 0.985)
  const detailOpacity = fadeInRange(introProgress, 0.965, 1)
  const skyOpacity = fadeInRange(introProgress, 0.925, 0.98)
  const birdsOpacity = fadeInRange(introProgress, 0.985, 1)

  return (
    <>
      <IntroCameraRig active={introActive} onComplete={onIntroComplete} onProgress={onIntroProgress} />
      <SceneBackground nightMode={nightMode} />

      {/* ── Lighting ── */}
      {nightMode ? (
        <>
          <ambientLight intensity={0.08} color="#3040a0" />
          <directionalLight position={[12, 14, -8]} intensity={0.4} color="#c8d4ff" />
        </>
      ) : (
        <>
          <ambientLight intensity={0.9} color="#f6efdc" />
          <directionalLight position={[7, 10, 6]} intensity={1.2} color="#fff5dd" castShadow={false} />
          <directionalLight position={[-6, 5, -3]} intensity={0.38} color="#dae5ef" />
          <hemisphereLight args={['#f7f0df', '#d5ccb7', 0.92]} />
        </>
      )}

      <CampfireGlow nightMode={nightMode} />

      {nightMode && <Moon />}
      {nightMode && <Stars />}

      <IntroDonutWorld progress={introProgress} nightMode={nightMode} />
      <GroundPlane nightMode={nightMode} opacity={groundOpacity} />
      <Particles nightMode={nightMode} opacity={primaryOpacity} />
      <Birds nightMode={nightMode} opacity={birdsOpacity} />

      {primaryGroundAssets.map((asset, i) => (
        <SceneAsset key={`pg${i}`} {...asset} nightMode={nightMode} opacity={primaryOpacity} />
      ))}

      {detailGroundAssets.map((asset, i) => (
        <SceneAsset key={`dg${i}`} {...asset} nightMode={nightMode} opacity={detailOpacity} />
      ))}

      {primaryCloudAssets.map((asset, i) => (
        <AnimatedCloud key={`pc${i}`} index={i} url={asset.url} pos={asset.pos} size={asset.size} rot={asset.rot} nightMode={nightMode} opacity={skyOpacity} />
      ))}

      {detailCloudAssets.map((asset, i) => (
        <AnimatedCloud key={`dc${i}`} index={i + primaryCloudAssets.length} url={asset.url} pos={asset.pos} size={asset.size} rot={asset.rot} nightMode={nightMode} opacity={detailOpacity} />
      ))}

      <EffectComposer>
        <NoochiverseEffect
          lineWeight={lineWeight}
          fillOpacity={nightMode ? fillOpacity * 0.5 : fillOpacity}
          detailPreserve={detailPreserve}
          toonSteps={0}
        />
      </EffectComposer>

      <SceneReady onReady={onReady} />
    </>
  )
}

/* ── Loading overlay ────────────────────────── */
function LoadingOverlay({ nightMode }: { nightMode: boolean }) {
  return (
    <Box sx={{
      position: 'absolute', inset: 0, zIndex: 20,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      bgcolor: nightMode ? '#0a0c1a' : '#f4eee1', gap: 2,
    }}>
      <CircularProgress size={32} thickness={4} sx={{ color: nightMode ? '#8898dd' : '#000' }} />
      <Typography variant="caption" sx={{
        textTransform: 'uppercase', letterSpacing: 2.2, fontWeight: 700,
        color: nightMode ? '#8898dd' : '#111', fontSize: '0.66rem',
      }}>
        Building World…
      </Typography>
    </Box>
  )
}

/* ── Shader controls panel ──────────────────── */
interface ControlsPanelProps {
  lineWeight: number; setLineWeight: (v: number) => void
  fillOpacity: number; setFillOpacity: (v: number) => void
  detailPreserve: number; setDetailPreserve: (v: number) => void
  nightMode: boolean; onClose: () => void
}
function ControlsPanel({ lineWeight, setLineWeight, fillOpacity, setFillOpacity, detailPreserve, setDetailPreserve, nightMode, onClose }: ControlsPanelProps) {
  const glass = nightMode
    ? { bgcolor: 'rgba(12,14,30,0.90)', border: '1px solid rgba(100,120,220,0.22)', color: '#c8d0ee' }
    : { bgcolor: 'rgba(255,255,255,0.92)', border: '1px solid rgba(0,0,0,0.12)', color: '#111' }

  const labelColor = nightMode ? 'rgba(180,190,230,0.7)' : 'rgba(0,0,0,0.55)'
  const sliderSx = {
    color: nightMode ? '#6878cc' : '#111',
    '& .MuiSlider-thumb': { width: 12, height: 12 },
    '& .MuiSlider-rail': { opacity: 0.25 },
    py: 0,
  }

  return (
    <Box sx={{
      ...glass, borderRadius: 3.5,
      backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      p: 2.2, minWidth: 300,
      boxShadow: nightMode ? '0 8px 40px rgba(0,0,0,0.6)' : '0 8px 40px rgba(0,0,0,0.14)',
    }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
        <Stack direction="row" spacing={0.8} alignItems="center">
          <TuneRoundedIcon sx={{ fontSize: 15, opacity: 0.7 }} />
          <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.2, textTransform: 'uppercase', fontSize: '0.62rem' }}>
            Ink Controls
          </Typography>
        </Stack>
        <IconButton size="small" onClick={onClose} sx={{ p: 0.3, color: 'inherit', opacity: 0.6, '&:hover': { opacity: 1 } }}>
          <CloseRoundedIcon sx={{ fontSize: 14 }} />
        </IconButton>
      </Stack>
      <Divider sx={{ borderColor: nightMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', mb: 1.5 }} />

      <Typography variant="caption" sx={{ display: 'block', mb: 2.1, color: labelColor, lineHeight: 1.55, fontSize: '0.68rem' }}>
        Fine-tune the ink pass so the scene feels softer, richer, and easier to read from a distance.
      </Typography>

      {([
        {
          label: 'Line Weight',
          description: 'Controls how bold and graphic the outer ink contour feels.',
          value: lineWeight, set: setLineWeight, min: 0.5, max: 4, step: 0.1,
        },
        {
          label: 'Fill Opacity',
          description: 'Lets more of the base color show through so forms feel less stark.',
          value: fillOpacity, set: setFillOpacity, min: 0, max: 0.8, step: 0.02,
        },
        {
          label: 'Detail',
          description: 'Preserves smaller foliage shapes, texture edges, and tiny prop silhouettes.',
          value: detailPreserve, set: setDetailPreserve, min: 0, max: 1, step: 0.05,
        },
      ] as {
        label: string
        description: string
        value: number
        set: (v: number) => void
        min: number
        max: number
        step: number
      }[]).map(({ label, description, value, set, min, max, step }) => (
        <Stack key={label} spacing={0.55} mb={2.1}>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 700, color: labelColor, textTransform: 'uppercase', letterSpacing: 0.8 }}>
              {label}
            </Typography>
            <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 700 }}>
              {value.toFixed(2)}
            </Typography>
          </Stack>
          <Typography variant="caption" sx={{ color: labelColor, lineHeight: 1.45, fontSize: '0.64rem' }}>
            {description}
          </Typography>
          <Slider min={min} max={max} step={step} value={value} onChange={(_, v) => set(v as number)} sx={sliderSx} size="small" />
        </Stack>
      ))}
    </Box>
  )
}

/* ── Asset counter badge ────────────────────── */
function AssetBadge({ nightMode, count }: { nightMode: boolean; count: number }) {
  const glass = nightMode
    ? { bgcolor: 'rgba(12,14,30,0.88)', border: '1px solid rgba(100,120,220,0.22)', color: '#c8d0ee' }
    : { bgcolor: 'rgba(255,255,255,0.88)', border: '1px solid rgba(0,0,0,0.12)', color: '#111' }
  return (
    <Box sx={{ ...glass, borderRadius: 2.5, backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', px: 1.4, py: 0.7 }}>
      <Stack direction="row" spacing={0.8} alignItems="center">
        <ExploreRoundedIcon sx={{ fontSize: 13, opacity: 0.6 }} />
        <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.63rem', letterSpacing: 0.8 }}>
          {count} assets · Noochieverse Ink
        </Typography>
      </Stack>
    </Box>
  )
}

/* ── Page ───────────────────────────────────── */

export default function ProjectPage() {
  const [loaded, setLoaded]             = useState(false)
  const [showPanel, setShowPanel]       = useState(false)
  const [lineWeight, setLineWeight]     = useState(1.35)
  const [fillOpacity, setFillOpacity]   = useState(0.34)
  const [detailPreserve, setDetailPreserve] = useState(0.72)
  const [introActive, setIntroActive]   = useState(true)
  const [introProgress, setIntroProgress] = useState(0)
  const onReady = useCallback(() => setLoaded(true), [])
  const nightMode = false

  const bgStyle = '#f4eee1'

  return (
    <Box component="main" sx={{ position: 'relative', height: '100dvh', width: '100%', overflow: 'hidden', bgcolor: bgStyle }}>

      <Canvas
        camera={{ position: [14, 8.4, 19], fov: 42 }}
        gl={{ antialias: true, toneMapping: THREE.NoToneMapping, toneMappingExposure: 1 }}
        style={{ background: bgStyle }}
      >
        <Suspense fallback={null}>
          <SceneContent
            onReady={onReady}
            nightMode={nightMode}
            lineWeight={lineWeight}
            fillOpacity={fillOpacity}
            detailPreserve={detailPreserve}
            introProgress={introProgress}
            introActive={introActive}
            onIntroComplete={() => {
              setIntroActive(false)
              setIntroProgress(1)
            }}
            onIntroProgress={setIntroProgress}
          />
          {!introActive && (
            <OrbitControls
              target={[0, 0.2, 0]}
              minDistance={7}
              maxDistance={46}
              maxPolarAngle={Math.PI / 2 - 0.03}
              enableDamping
              dampingFactor={0.07}
            />
          )}
        </Suspense>
      </Canvas>

      {!loaded && <LoadingOverlay nightMode={nightMode} />}

      {/* ── Top-left: title + asset count ── */}
      <Stack direction="row" spacing={1.2} alignItems="center" sx={{ position: 'absolute', top: 20, left: 20, zIndex: 12 }}>
        {(() => {
          const glass = nightMode
            ? { bgcolor: 'rgba(12,14,30,0.88)', border: '1px solid rgba(100,120,220,0.22)', color: '#c8d0ee' }
            : { bgcolor: 'rgba(255,255,255,0.88)', border: '1px solid rgba(0,0,0,0.12)', color: '#111' }
          return (
            <Stack direction="row" spacing={1.2} alignItems="center" sx={{ ...glass, borderRadius: 3, backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', px: 1.6, py: 1 }}>
              <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.4, textTransform: 'uppercase', fontSize: '0.7rem' }}>
                Noochieverse World
              </Typography>
              <Chip size="small" label={nightMode ? 'NIGHT' : 'SOFT DAY'} sx={{
                height: 18, borderRadius: 1.5,
                bgcolor: nightMode ? '#3040a0' : '#27241f',
                color: '#fff', fontWeight: 700, fontSize: '0.58rem', letterSpacing: 1,
              }} />
            </Stack>
          )
        })()}
        <AssetBadge nightMode={nightMode} count={SCENE_ASSETS.length} />
      </Stack>

      {/* ── Top-right: controls ── */}
      <Stack direction="row" spacing={1} sx={{ position: 'absolute', top: 20, right: 20, zIndex: 12 }} alignItems="flex-start">
        {/* Ink controls toggle */}
        <Tooltip title="Ink Controls" placement="bottom">
          <IconButton
            onClick={() => setShowPanel((v) => !v)}
            sx={{
              bgcolor: showPanel
                ? (nightMode ? '#3040a0' : '#111')
                : (nightMode ? 'rgba(12,14,30,0.88)' : 'rgba(255,255,255,0.88)'),
              border: nightMode ? '1px solid rgba(100,120,220,0.3)' : '1px solid rgba(0,0,0,0.15)',
              color: showPanel ? '#fff' : (nightMode ? '#c8d0ee' : '#111'),
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 2.5,
              '&:hover': { bgcolor: nightMode ? 'rgba(20,25,55,0.95)' : '#fff' },
            }}
          >
            <TuneRoundedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>

        {/* Back to studio */}
        <Link href="/" style={{ textDecoration: 'none' }}>
          <Button
            startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 15 }} />}
            sx={{
              bgcolor: nightMode ? 'rgba(12,14,30,0.88)' : 'rgba(255,255,255,0.88)',
              border: nightMode ? '1px solid rgba(100,120,220,0.25)' : '1px solid rgba(0,0,0,0.15)',
              color: nightMode ? '#c8d0ee' : '#111',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 2.5,
              fontWeight: 700, fontSize: '0.72rem', letterSpacing: 1,
              textTransform: 'uppercase', px: 2, py: 0.85, boxShadow: 'none',
              '&:hover': { bgcolor: nightMode ? 'rgba(20,25,55,0.95)' : '#fff', boxShadow: 'none' },
            }}
          >
            Studio
          </Button>
        </Link>
      </Stack>

      {/* ── Ink controls panel (slides in below top-right) ── */}
      {showPanel && (
        <Box sx={{ position: 'absolute', top: 76, right: 20, zIndex: 12 }}>
          <ControlsPanel
            lineWeight={lineWeight} setLineWeight={setLineWeight}
            fillOpacity={fillOpacity} setFillOpacity={setFillOpacity}
            detailPreserve={detailPreserve} setDetailPreserve={setDetailPreserve}
            nightMode={nightMode}
            onClose={() => setShowPanel(false)}
          />
        </Box>
      )}

      {/* ── Bottom hint ── */}
      <Box sx={{ position: 'absolute', bottom: 22, left: '50%', transform: 'translateX(-50%)', zIndex: 12, pointerEvents: 'none' }}>
        <Typography variant="caption" sx={{
          color: nightMode ? 'rgba(180,190,230,0.6)' : 'rgba(0,0,0,0.48)',
          textTransform: 'uppercase', letterSpacing: 1.2, fontSize: '0.62rem',
          px: 1.4, py: 0.6, borderRadius: 99,
          border: nightMode ? '1px solid rgba(100,120,220,0.2)' : '1px solid rgba(0,0,0,0.09)',
          bgcolor: nightMode ? 'rgba(10,12,26,0.75)' : 'rgba(255,255,255,0.80)',
          backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
        }}>
          {introActive ? 'Entering the donut world · zooming into camp' : 'Drag to orbit · Scroll to zoom · Soft daylight ink scene'}
        </Typography>
      </Box>
    </Box>
  )
}
