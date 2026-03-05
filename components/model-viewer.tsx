'use client'

import { Suspense, useRef, useEffect, useMemo, useCallback } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, useGLTF, Grid } from '@react-three/drei'
import { EffectComposer } from '@react-three/postprocessing'
import { NoochiverseEffect } from '@/lib/effects/noochieverse-effect'
import * as THREE from 'three'
import { Box, CircularProgress, Stack, Typography } from '@mui/material'
import { useModelStore } from '@/lib/store'

const GROUND_Y = -1.2

function LoadingSpinner() {
  return (
    <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', zIndex: 5 }}>
      <Stack spacing={1.5} alignItems="center">
        <CircularProgress size={30} thickness={4} />
        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1.1 }}>
          Loading model
        </Typography>
      </Stack>
    </Box>
  )
}

function Model({
  url,
  onFit,
}: {
  url: string
  onFit: (center: THREE.Vector3, radius: number) => void
}) {
  const { scene } = useGLTF(url)
  const groupRef = useRef<THREE.Group>(null)
  const viewMode = useModelStore((s) => s.viewMode)
  const setModelStats = useModelStore((s) => s.setModelStats)

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true)
    return clone
  }, [scene])

  /* White / light-grey toon gradients — bright palette, black outlines only */
  const toonGradient3 = useMemo(() => {
    const data = new Uint8Array([180, 220, 255])
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    tex.needsUpdate = true
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [])

  const toonGradient2 = useMemo(() => {
    const data = new Uint8Array([200, 255])
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    tex.needsUpdate = true
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [])

  const toonGradient4 = useMemo(() => {
    const data = new Uint8Array([160, 195, 230, 255])
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    tex.needsUpdate = true
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [])

  /* Clay gradient — pure white to ~10% grey */
  const clayGradient = useMemo(() => {
    const data = new Uint8Array([230, 255])
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    tex.needsUpdate = true
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [])

  useEffect(() => {
    clonedScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.children
          .filter((nestedChild) => nestedChild.userData.__edgeOverlay)
          .forEach((nestedChild) => {
            if (nestedChild instanceof THREE.LineSegments) {
              nestedChild.geometry.dispose()
              if (nestedChild.material instanceof THREE.Material) {
                nestedChild.material.dispose()
              }
            }
            child.remove(nestedChild)
          })

        if (viewMode === 'normals') {
          child.material = new THREE.MeshNormalMaterial()
        } else if (viewMode === 'noochieverse') {
          /* Preserve original texture/color info for detail detection.
             MeshToonMaterial with the original albedo map creates luminance
             variation that the post-FX Sobel filter uses to detect internal
             detail edges (eyes, mouth, creases, clothing seams, etc.). */
          const origMat = Array.isArray(child.material) ? child.material[0] : child.material
          const origMap = (origMat as any)?.map || null
          const origColor = (origMat as any)?.color?.clone?.() || new THREE.Color('#ffffff')
          child.material = new THREE.MeshToonMaterial({
            color: origColor,
            map: origMap,
            gradientMap: toonGradient3,
          })
        } else if (viewMode === 'silhouette') {
          child.material = new THREE.MeshBasicMaterial({ color: '#000000' })
        } else if (viewMode === 'charcoal') {
          child.material = new THREE.MeshLambertMaterial({ color: '#c8c8c8', emissive: '#1a1a1a' })
        } else if (viewMode === 'clay') {
          child.material = new THREE.MeshToonMaterial({
            color: '#ffffff',
            gradientMap: clayGradient,
          })
        } else if (viewMode === 'xray') {
          child.material = new THREE.MeshBasicMaterial({
            color: '#ffffff',
            transparent: true,
            opacity: 0.18,
            depthWrite: false,
            side: THREE.DoubleSide,
          })
          // X-Ray always shows edges
          const edges = new THREE.EdgesGeometry(child.geometry, 20)
          const edgeLines = new THREE.LineSegments(
            edges,
            new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 })
          )
          edgeLines.userData.__edgeOverlay = true
          edgeLines.renderOrder = 2
          child.add(edgeLines)
        } else if (viewMode === 'wireframe') {
          child.material = new THREE.MeshToonMaterial({
            color: '#ffffff',
            wireframe: true,
            emissive: '#000000',
            emissiveIntensity: 0,
            gradientMap: toonGradient3,
          })
        } else if (viewMode === 'contour') {
          child.material = new THREE.MeshBasicMaterial({
            color: '#000000',
            wireframe: true,
            wireframeLinewidth: 1,
          })
        } else {
          // Toon-based modes: cel, ink, manga, sketch, stencil
          let gradientMap = toonGradient3
          let showEdges = false
          let edgeThreshold = 30
          let edgeColor = '#000000'

          if (viewMode === 'ink') {
            gradientMap = toonGradient2
          } else if (viewMode === 'manga') {
            gradientMap = toonGradient4
          } else if (viewMode === 'sketch') {
            gradientMap = toonGradient3
            showEdges = true
            edgeThreshold = 40
          } else if (viewMode === 'stencil') {
            gradientMap = toonGradient2
            showEdges = true
            edgeThreshold = 40
          }
          // cel is the default — clean toon, no edges

          const customToonMat = new THREE.MeshToonMaterial({
            color: '#ffffff',
            wireframe: false,
            emissive: '#000000',
            emissiveIntensity: 0,
            gradientMap,
          })

          // Inject rim lighting for the premium anime look
          customToonMat.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <output_fragment>',
              `
              #include <output_fragment>
              vec3 viewDir = normalize(vViewPosition);
              float rimDot = 1.0 - max(0.0, dot(viewDir, normal));
              float rimAmount = smoothstep(0.6, 0.65, rimDot);
              vec3 rimColor = vec3(1.0, 1.0, 1.0);
              gl_FragColor.rgb += rimColor * rimAmount * 0.5;
              `
            )
          }

          child.material = customToonMat

          if (showEdges) {
            const edges = new THREE.EdgesGeometry(child.geometry, edgeThreshold)
            const edgeLines = new THREE.LineSegments(
              edges,
              new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.5 })
            )
            edgeLines.userData.__edgeOverlay = true
            edgeLines.renderOrder = 2
            child.add(edgeLines)
          }
        }
      }
    })
  }, [clonedScene, viewMode, toonGradient2, toonGradient3, toonGradient4, clayGradient])

  // Auto-size, auto-center, auto-place on ground
  useEffect(() => {
    clonedScene.position.set(0, 0, 0)

    const box = new THREE.Box3().setFromObject(clonedScene)
    if (box.isEmpty()) return

    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const targetWorldSize = 2.4
    const scale = maxDim > 0 ? targetWorldSize / maxDim : 1
    clonedScene.scale.setScalar(scale)

    const scaledBox = new THREE.Box3().setFromObject(clonedScene)
    const center = scaledBox.getCenter(new THREE.Vector3())
    const minY = scaledBox.min.y

    clonedScene.position.x -= center.x
    clonedScene.position.z -= center.z
    clonedScene.position.y += GROUND_Y - minY

    const finalBox = new THREE.Box3().setFromObject(clonedScene)
    const finalCenter = finalBox.getCenter(new THREE.Vector3())
    const finalSize = finalBox.getSize(new THREE.Vector3())
    const radius = Math.max(finalSize.x, finalSize.y, finalSize.z) * 0.5

    onFit(finalCenter, radius)
  }, [clonedScene, onFit])

  useEffect(() => {
    let meshes = 0
    let vertices = 0
    let triangles = 0
    const materialNames = new Set<string>()

    clonedScene.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return

      meshes += 1

      const geometry = child.geometry
      if (geometry?.attributes?.position) {
        vertices += geometry.attributes.position.count
      }

      if (geometry?.index) {
        triangles += Math.floor(geometry.index.count / 3)
      } else if (geometry?.attributes?.position) {
        triangles += Math.floor(geometry.attributes.position.count / 3)
      }

      if (Array.isArray(child.material)) {
        child.material.forEach((mat) => materialNames.add(mat.uuid))
      } else if (child.material) {
        materialNames.add(child.material.uuid)
      }
    })

    setModelStats({
      meshes,
      vertices,
      triangles,
      materials: materialNames.size,
    })

    return () => {
      setModelStats(null)
    }
  }, [clonedScene, setModelStats])

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  )
}

/** Post-processing wrapper — active in Noochieverse mode OR when outline is toggled on */
function NoochiversePostFX() {
  const viewMode = useModelStore((s) => s.viewMode)
  const outlineEnabled = useModelStore((s) => s.outlineEnabled)
  const outlineWeight = useModelStore((s) => s.outlineWeight)
  const detailLevel = useModelStore((s) => s.detailLevel)
  const toonShadeSteps = useModelStore((s) => s.toonShadeSteps)

  const isNoochieverse = viewMode === 'noochieverse'

  // Render post-FX in Noochieverse mode OR when outline is toggled on
  if (!isNoochieverse && !outlineEnabled) return null

  // In outline-only mode: full scene colour preservation, no paper fill
  const effectDetail = isNoochieverse ? detailLevel : 1.0
  const fillOpacity = isNoochieverse ? 0.3 : 0.0

  return (
    <EffectComposer>
      <NoochiverseEffect
        lineWeight={outlineWeight}
        fillOpacity={fillOpacity}
        detailPreserve={effectDetail}
        toonSteps={toonShadeSteps}
      />
    </EffectComposer>
  )
}

/** Forces the Three.js scene clear-color to white in Noochieverse mode
 *  so the framebuffer background is white (not black). */
function SceneBackground() {
  const viewMode = useModelStore((s) => s.viewMode)
  const backgroundPreset = useModelStore((s) => s.backgroundPreset)

  /* We need useFrame's parent (the Canvas) to have mounted so
     useThree works, but we can just use a primitive scene prop. */
  const { scene } = useThree()

  useEffect(() => {
    if (viewMode === 'noochieverse') {
      scene.background = new THREE.Color('#ffffff')
    } else {
      const presetColors: Record<string, string> = {
        light: '#ffffff',
        soft: '#f2f2f2',
        dark: '#121212',
      }
      scene.background = new THREE.Color(presetColors[backgroundPreset] ?? '#f2f2f2')
    }
  }, [viewMode, backgroundPreset, scene])

  return null
}

function SceneGrid() {
  const showGrid = useModelStore((s) => s.showGrid)
  if (!showGrid) return null

  return (
    <Grid
      args={[20, 20]}
      cellSize={0.5}
      cellThickness={0.5}
      cellColor="#8c8c8c"
      sectionSize={2}
      sectionThickness={1}
      sectionColor="#111111"
      fadeDistance={12}
      fadeStrength={1}
      followCamera={false}
      infiniteGrid
      position={[0, -1.2, 0]}
    />
  )
}

function AutoRotate() {
  const autoRotate = useModelStore((s) => s.autoRotate)
  const groupRef = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += delta * 0.3
    }
  })

  return <group ref={groupRef} />
}

export function ModelViewer() {
  const { modelUrl, isLoading, cameraResetTick, backgroundPreset, viewMode } = useModelStore()
  const controlsRef = useRef<any>(null)

  const setCameraFromFit = useCallback((center: THREE.Vector3, radius: number) => {
    const controls = controlsRef.current
    if (!controls?.object) return

    const distance = Math.max(3, radius * 3.4)
    controls.target.copy(center)
    controls.object.position.set(
      center.x + distance,
      center.y + distance * 0.65,
      center.z + distance,
    )
    controls.update()
    controls.saveState()
  }, [])

  useEffect(() => {
    const controls = controlsRef.current
    if (controls) {
      controls.reset()
      controls.update()
    }
  }, [cameraResetTick])

  if (!modelUrl) return null

  const backgroundByPreset = {
    light: '#ffffff',
    soft: '#f2f2f2',
    dark: '#121212',
  }

  /* Noochieverse always renders on pure white */
  const bgColor =
    viewMode === 'noochieverse'
      ? '#ffffff'
      : backgroundByPreset[backgroundPreset]

  return (
    <Box sx={{ position: 'absolute', inset: 0 }}>
      {isLoading && <LoadingSpinner />}
      <Canvas
        camera={{ position: [3, 2, 5], fov: 45 }}
        gl={{
          antialias: true,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
        }}
        style={{ background: bgColor }}
      >
        <Suspense fallback={null}>
          <SceneBackground />

          {/* Lighting — boosted in Noochieverse mode for clear edge detection */}
          <ambientLight intensity={viewMode === 'noochieverse' ? 0.5 : 0.12} />
          <directionalLight
            position={[4, 6, 3]}
            intensity={viewMode === 'noochieverse' ? 2.0 : 1.6}
            color="#ffffff"
          />
          <directionalLight
            position={[-3, 2, -2]}
            intensity={viewMode === 'noochieverse' ? 0.8 : 0.25}
            color="#ffffff"
          />

          <Model url={modelUrl} onFit={setCameraFromFit} />

          {viewMode !== 'noochieverse' && <SceneGrid />}
          <AutoRotate />

          {/* No environment IBL — it adds grey wash to toon materials */}

          <OrbitControls
            ref={controlsRef}
            makeDefault
            enableDamping
            dampingFactor={0.05}
            minDistance={1}
            maxDistance={20}
            enablePan
          />

          <NoochiversePostFX />
        </Suspense>
      </Canvas>
    </Box>
  )
}
