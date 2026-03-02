'use client'

import { Suspense, useRef, useEffect, useMemo, useCallback } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, useGLTF, Grid } from '@react-three/drei'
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

  const toonGradient3 = useMemo(() => {
    const data = new Uint8Array([40, 180, 255])
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    tex.needsUpdate = true
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [])

  const toonGradient2 = useMemo(() => {
    const data = new Uint8Array([0, 255])
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    tex.needsUpdate = true
    tex.magFilter = THREE.NearestFilter
    tex.minFilter = THREE.NearestFilter
    return tex
  }, [])

  const toonGradient4 = useMemo(() => {
    const data = new Uint8Array([20, 80, 160, 255])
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
        } else if (viewMode === 'silhouette') {
          child.material = new THREE.MeshBasicMaterial({ color: '#000000' })
        } else if (viewMode === 'charcoal') {
          child.material = new THREE.MeshLambertMaterial({ color: '#c8c8c8', emissive: '#1a1a1a' })
        } else if (viewMode === 'clay') {
          child.material = new THREE.MeshPhongMaterial({
            color: '#e0e0e0',
            specular: '#555555',
            shininess: 30,
            emissive: '#0a0a0a',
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
          let edgeThreshold = 15
          let showEdges = true
          let edgeColor = '#000000'

          if (viewMode === 'ink') {
            gradientMap = toonGradient2
            edgeThreshold = 10
          } else if (viewMode === 'manga') {
            gradientMap = toonGradient4
            edgeThreshold = 18
          } else if (viewMode === 'sketch') {
            gradientMap = toonGradient3
            edgeThreshold = 8
          } else if (viewMode === 'stencil') {
            gradientMap = toonGradient2
            edgeThreshold = 12
          }
          // cel is the default toonGradient3/15

          const customToonMat = new THREE.MeshToonMaterial({
            color: '#ffffff',
            wireframe: false,
            emissive: '#000000',
            emissiveIntensity: 0,
            gradientMap,
          })

          if (viewMode === 'cel' || viewMode === 'manga' || viewMode === 'ink') {
            customToonMat.onBeforeCompile = (shader) => {
              shader.fragmentShader = shader.fragmentShader.replace(
                '#include <output_fragment>',
                `
                #include <output_fragment>
                vec3 viewDir = normalize(vViewPosition);
                // Calculate rim lighting based on view direction and surface normal
                float rimDot = 1.0 - max(0.0, dot(viewDir, normal));
                // Hard crisp step for the toon rim light
                float rimAmount = smoothstep(0.65, 0.68, rimDot);
                // Apply subtle white rim lighting to give it a premium anime pop
                vec3 rimColor = vec3(1.0, 1.0, 1.0);
                gl_FragColor.rgb += rimColor * rimAmount * 0.45;
                `
              )
            }
          }

          child.material = customToonMat

          if (showEdges) {
            const edges = new THREE.EdgesGeometry(child.geometry, edgeThreshold)
            const edgeLines = new THREE.LineSegments(
              edges,
              new THREE.LineBasicMaterial({ color: edgeColor })
            )
            edgeLines.userData.__edgeOverlay = true
            edgeLines.renderOrder = 2
            child.add(edgeLines)
          }
        }
      }
    })
  }, [clonedScene, viewMode, toonGradient2, toonGradient3, toonGradient4])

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
  const { modelUrl, isLoading, cameraResetTick, backgroundPreset } = useModelStore()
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
        style={{ background: backgroundByPreset[backgroundPreset] }}
      >
        <Suspense fallback={null}>
          {/* Low ambient so shadows stay dark, key light drives the toon bands */}
          <ambientLight intensity={0.12} />
          <directionalLight position={[4, 6, 3]} intensity={1.6} color="#ffffff" />
          <directionalLight position={[-3, 2, -2]} intensity={0.25} color="#ffffff" />

          <Model url={modelUrl} onFit={setCameraFromFit} />

          <SceneGrid />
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
        </Suspense>
      </Canvas>
    </Box>
  )
}
