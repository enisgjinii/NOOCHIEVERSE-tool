'use client'

import { Suspense, useRef, useEffect, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, useGLTF, Environment, Grid, Center } from '@react-three/drei'
import * as THREE from 'three'
import { Box, CircularProgress, Stack, Typography } from '@mui/material'
import { useModelStore } from '@/lib/store'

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

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const groupRef = useRef<THREE.Group>(null)
  const viewMode = useModelStore((s) => s.viewMode)
  const setModelStats = useModelStore((s) => s.setModelStats)

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true)
    return clone
  }, [scene])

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
        } else {
          child.material = new THREE.MeshToonMaterial({
            color: '#fdfdfd',
            wireframe: viewMode === 'wireframe',
            emissive: '#000000',
            flatShading: true,
          })

          if (viewMode === 'solid') {
            const edges = new THREE.EdgesGeometry(child.geometry, 22)
            const edgeLines = new THREE.LineSegments(
              edges,
              new THREE.LineBasicMaterial({ color: '#0b0b0b' })
            )
            edgeLines.userData.__edgeOverlay = true
            edgeLines.renderOrder = 2
            child.add(edgeLines)
          }
        }
      }
    })
  }, [clonedScene, viewMode])

  // Auto-scale and center
  useEffect(() => {
    const box = new THREE.Box3().setFromObject(clonedScene)
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const scale = 2 / maxDim
    clonedScene.scale.setScalar(scale)

    const scaledBox = new THREE.Box3().setFromObject(clonedScene)
    const center = scaledBox.getCenter(new THREE.Vector3())
    clonedScene.position.sub(center)
  }, [clonedScene])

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

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.reset()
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
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.8,
        }}
        style={{ background: backgroundByPreset[backgroundPreset] }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[5, 5, 5]} intensity={0.75} color="#ffffff" />
          <directionalLight position={[-3, 3, -3]} intensity={0.4} color="#f1f1f1" />
          <pointLight position={[0, 5, 0]} intensity={0.2} color="#ffffff" />

          <Center>
            <Model url={modelUrl} />
          </Center>

          <SceneGrid />
          <AutoRotate />

          <Environment preset="studio" />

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
