'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF } from '@react-three/drei'
import { EffectComposer } from '@react-three/postprocessing'
import { NoochiverseEffect } from '@/lib/effects/noochieverse-effect'
import * as THREE from 'three'
import { Box, Button, Chip, CircularProgress, Stack, Typography } from '@mui/material'
import Link from 'next/link'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'

/* ── Constants ──────────────────────────────── */

const BASE = '/POSSIBLE%203D%20ASSETS%20NOOCHIEVERSE'
const GROUND_Y = -1.2

/* ── Asset definitions ──────────────────────── */

interface AssetDef {
  url: string
  pos: [number, number, number]
  size: number
  rot?: number
  cloud?: boolean
}

const SCENE_ASSETS: AssetDef[] = [
  // ─ Focal point
  { url: `${BASE}/Campfire.glb`,          pos: [0,    GROUND_Y,  0   ], size: 0.9 },

  // ─ Structures
  { url: `${BASE}/Cabin.glb`,             pos: [-4.5, GROUND_Y, -2   ], size: 4.0, rot: 0.3 },
  { url: `${BASE}/Tent%20(1).glb`,        pos: [2.6,  GROUND_Y, -2.8 ], size: 1.8, rot: -0.5 },

  // ─ Trees
  { url: `${BASE}/Tree.glb`,              pos: [3.2,  GROUND_Y,  1.2 ], size: 2.6 },
  { url: `${BASE}/Tree.glb`,              pos: [-2.2, GROUND_Y,  3.8 ], size: 2.0, rot: 0.7 },
  { url: `${BASE}/Tree.glb`,              pos: [0.8,  GROUND_Y, -4.5 ], size: 2.8, rot: -0.3 },
  { url: `${BASE}/Trees.glb`,             pos: [5.5,  GROUND_Y, -1.5 ], size: 4.5 },
  { url: `${BASE}/Pine.glb`,              pos: [-2.0, GROUND_Y, -3.2 ], size: 3.0, rot: 0.2 },
  { url: `${BASE}/Maple%20Trees.glb`,     pos: [-5.8, GROUND_Y,  1.0 ], size: 3.5, rot: -0.4 },

  // ─ Rocks
  { url: `${BASE}/Rocks.glb`,             pos: [1.4,  GROUND_Y, -1.4 ], size: 0.9,  rot: 0.6 },
  { url: `${BASE}/Rocks.glb`,             pos: [-2.6, GROUND_Y,  0.8 ], size: 0.65, rot: 1.3 },
  { url: `${BASE}/Rocks.glb`,             pos: [2.1,  GROUND_Y,  2.0 ], size: 0.55, rot: -0.8 },

  // ─ Flowers & ground cover
  { url: `${BASE}/Flowers.glb`,           pos: [0.8,  GROUND_Y,  0.9 ], size: 0.52 },
  { url: `${BASE}/Flowers.glb`,           pos: [-1.4, GROUND_Y, -0.6 ], size: 0.44, rot: 1.5 },
  { url: `${BASE}/Flowers.glb`,           pos: [-0.4, GROUND_Y,  1.8 ], size: 0.38 },
  { url: `${BASE}/Grass.glb`,             pos: [2.5,  GROUND_Y,  0.2 ], size: 0.72 },
  { url: `${BASE}/Grass.glb`,             pos: [-1.1, GROUND_Y,  2.6 ], size: 0.55, rot: 1.1 },
  { url: `${BASE}/Bushes.glb`,            pos: [-3.5, GROUND_Y, -0.3 ], size: 1.4,  rot: 0.5 },

  // ─ Clouds
  { url: `${BASE}/Cloud.glb`,             pos: [0,    5.5,      -1.0 ], size: 2.6, cloud: true },
  { url: `${BASE}/Cloud.glb`,             pos: [4.2,  6.5,       2.0 ], size: 1.9, cloud: true, rot: 0.5 },
  { url: `${BASE}/Cloud.glb`,             pos: [-3.8, 5.2,       1.0 ], size: 2.1, cloud: true, rot: -0.3 },
]

/* ── Preload unique URLs (browser-only) ─────── */

if (typeof window !== 'undefined') {
  const seen = new Set<string>()
  SCENE_ASSETS.forEach(({ url }) => {
    if (!seen.has(url)) {
      useGLTF.preload(url)
      seen.add(url)
    }
  })
}

/* ── SceneBackground ────────────────────────── */

function SceneBackground() {
  const { scene } = useThree()
  useEffect(() => {
    scene.background = new THREE.Color('#ffffff')
    return () => {
      scene.background = null
    }
  }, [scene])
  return null
}

/* ── SceneAsset ─────────────────────────────── */

function SceneAsset({ url, pos, size, rot = 0 }: Omit<AssetDef, 'cloud'>) {
  const { scene } = useGLTF(url)

  const toonGradient = useMemo(() => {
    const data = new Uint8Array([180, 218, 255])
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    tex.needsUpdate = true
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [])

  const processed = useMemo(() => {
    const clone = scene.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.scale.set(1, 1, 1)

    // Apply toon material to all meshes
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const origMat = Array.isArray(child.material) ? child.material[0] : child.material
        const origColor = (origMat as THREE.MeshStandardMaterial)?.color?.clone() ?? new THREE.Color('#ffffff')
        const origMap = (origMat as THREE.MeshStandardMaterial)?.map ?? null
        child.material = new THREE.MeshToonMaterial({
          color: origColor,
          map: origMap,
          gradientMap: toonGradient,
        })
      }
    })

    // Normalize to targetSize
    const box0 = new THREE.Box3().setFromObject(clone)
    const dim = box0.getSize(new THREE.Vector3())
    const maxDim = Math.max(dim.x, dim.y, dim.z)
    if (maxDim > 0) clone.scale.setScalar(size / maxDim)

    // Place: bottom at y=0 of the group, center XZ
    const box1 = new THREE.Box3().setFromObject(clone)
    if (!box1.isEmpty()) {
      const center = box1.getCenter(new THREE.Vector3())
      clone.position.x = -center.x
      clone.position.z = -center.z
      clone.position.y = -box1.min.y
    }

    return clone
  }, [scene, toonGradient, size])

  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <primitive object={processed} />
    </group>
  )
}

/* ── AnimatedCloud ──────────────────────────── */

function AnimatedCloud({ index, url, pos, size, rot = 0 }: AssetDef & { index: number }) {
  const groupRef = useRef<THREE.Group>(null)
  const phase = index * 2.09

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.elapsedTime
    groupRef.current.position.x = Math.sin(t * 0.07 + phase) * 0.55
    groupRef.current.position.y = Math.cos(t * 0.05 + phase) * 0.12
  })

  return (
    <group ref={groupRef}>
      <SceneAsset url={url} pos={pos} size={size} rot={rot} />
    </group>
  )
}

/* ── Ground plane ───────────────────────────── */

function GroundPlane() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]}>
      <planeGeometry args={[50, 50]} />
      <meshLambertMaterial color="#f4f4ef" />
    </mesh>
  )
}

/* ── SceneReady signal ──────────────────────── */

function SceneReady({ onReady }: { onReady: () => void }) {
  const called = useRef(false)
  useEffect(() => {
    if (!called.current) {
      called.current = true
      onReady()
    }
  }, [onReady])
  return null
}

/* ── Full scene content ─────────────────────── */

function SceneContent({ onReady }: { onReady: () => void }) {
  const groundAssets = SCENE_ASSETS.filter((a) => !a.cloud)
  const cloudAssets  = SCENE_ASSETS.filter((a) => a.cloud)

  return (
    <>
      <SceneBackground />

      {/* Lighting optimised for Noochieverse ink detection */}
      <ambientLight intensity={0.45} />
      <directionalLight position={[5, 8, 4]}   intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, 3, -2]} intensity={0.7} color="#ffffff" />

      <GroundPlane />

      {groundAssets.map((asset, i) => (
        <SceneAsset key={`ground-${i}`} {...asset} />
      ))}

      {cloudAssets.map((asset, i) => (
        <AnimatedCloud key={`cloud-${i}`} index={i} {...asset} />
      ))}

      {/* Noochieverse ink post-processing */}
      <EffectComposer>
        <NoochiverseEffect
          lineWeight={1.9}
          fillOpacity={0.22}
          detailPreserve={0.38}
          toonSteps={0}
        />
      </EffectComposer>

      <SceneReady onReady={onReady} />
    </>
  )
}

/* ── Loading overlay ────────────────────────── */

function LoadingOverlay() {
  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: '#ffffff',
        gap: 2,
      }}
    >
      <CircularProgress size={30} thickness={4} sx={{ color: '#000' }} />
      <Typography
        variant="caption"
        sx={{
          textTransform: 'uppercase',
          letterSpacing: 2,
          fontWeight: 700,
          color: '#111',
          fontSize: '0.67rem',
        }}
      >
        Rendering World…
      </Typography>
    </Box>
  )
}

/* ── Page ───────────────────────────────────── */

export default function ProjectPage() {
  const [loaded, setLoaded] = useState(false)
  const onReady = useCallback(() => setLoaded(true), [])

  return (
    <Box
      component="main"
      sx={{
        position: 'relative',
        height: '100dvh',
        width: '100%',
        overflow: 'hidden',
        bgcolor: '#ffffff',
      }}
    >
      {/* Canvas */}
      <Canvas
        camera={{ position: [7, 5, 10], fov: 45 }}
        gl={{ antialias: true, toneMapping: THREE.NoToneMapping, toneMappingExposure: 1 }}
        style={{ background: '#ffffff' }}
      >
        <Suspense fallback={null}>
          <SceneContent onReady={onReady} />
          <OrbitControls
            target={[0, 0, 0]}
            minDistance={4}
            maxDistance={22}
            maxPolarAngle={Math.PI / 2 - 0.04}
            enableDamping
            dampingFactor={0.08}
          />
        </Suspense>
      </Canvas>

      {/* Loading overlay */}
      {!loaded && <LoadingOverlay />}

      {/* Top-left: project title */}
      <Stack
        direction="row"
        spacing={1.5}
        alignItems="center"
        sx={{
          position: 'absolute',
          top: 20,
          left: 20,
          zIndex: 12,
          px: 1.6,
          py: 1,
          borderRadius: 3,
          border: '1px solid rgba(0,0,0,0.12)',
          bgcolor: 'rgba(255,255,255,0.88)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
        }}
      >
        <Typography
          variant="caption"
          sx={{ fontWeight: 900, letterSpacing: 1.4, textTransform: 'uppercase', color: '#000' }}
        >
          Noochieverse World
        </Typography>
        <Chip
          size="small"
          label="INK"
          sx={{
            height: 19,
            borderRadius: 1.5,
            bgcolor: '#000',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.59rem',
            letterSpacing: 1,
          }}
        />
      </Stack>

      {/* Top-right: back button */}
      <Box sx={{ position: 'absolute', top: 20, right: 20, zIndex: 12 }}>
        <Link href="/" style={{ textDecoration: 'none' }}>
          <Button
            startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 15 }} />}
            sx={{
              color: '#111',
              border: '1px solid rgba(0,0,0,0.18)',
              bgcolor: 'rgba(255,255,255,0.88)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              borderRadius: 2.5,
              fontWeight: 700,
              fontSize: '0.72rem',
              letterSpacing: 1,
              textTransform: 'uppercase',
              px: 2,
              py: 0.85,
              boxShadow: 'none',
              '&:hover': { bgcolor: '#fff', boxShadow: 'none' },
            }}
          >
            Studio
          </Button>
        </Link>
      </Box>

      {/* Bottom: interaction hint */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 22,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 12,
          pointerEvents: 'none',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: 'rgba(0,0,0,0.50)',
            textTransform: 'uppercase',
            letterSpacing: 1.2,
            fontSize: '0.63rem',
            px: 1.3,
            py: 0.55,
            borderRadius: 99,
            border: '1px solid rgba(0,0,0,0.10)',
            bgcolor: 'rgba(255,255,255,0.80)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
          }}
        >
          Drag to orbit · Scroll to zoom · Noochieverse Ink Shader
        </Typography>
      </Box>
    </Box>
  )
}
