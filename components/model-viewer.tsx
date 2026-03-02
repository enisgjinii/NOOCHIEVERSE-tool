'use client'

import { Suspense, useRef, useEffect, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, useGLTF, Environment, Grid, Center } from '@react-three/drei'
import * as THREE from 'three'
import { useModelStore } from '@/lib/store'

function LoadingSpinner() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-muted-foreground border-t-foreground rounded-full animate-spin" />
        <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
          Loading model
        </span>
      </div>
    </div>
  )
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url)
  const groupRef = useRef<THREE.Group>(null)
  const viewMode = useModelStore((s) => s.viewMode)

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true)
    return clone
  }, [scene])

  useEffect(() => {
    clonedScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (viewMode === 'normals') {
          child.material = new THREE.MeshNormalMaterial()
        } else {
          child.material = new THREE.MeshStandardMaterial({
            color: '#d4d4d4',
            wireframe: viewMode === 'wireframe',
            metalness: 0.1,
            roughness: 0.6,
          })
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
      cellColor="#333333"
      sectionSize={2}
      sectionThickness={1}
      sectionColor="#444444"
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
  const { modelUrl, isLoading } = useModelStore()

  if (!modelUrl) return null

  return (
    <div className="absolute inset-0">
      {isLoading && <LoadingSpinner />}
      <Canvas
        camera={{ position: [3, 2, 5], fov: 45 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.8,
        }}
        style={{ background: '#0a0a0a' }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 5, 5]} intensity={0.8} color="#ffffff" />
          <directionalLight position={[-3, 3, -3]} intensity={0.3} color="#cccccc" />
          <pointLight position={[0, 5, 0]} intensity={0.2} color="#ffffff" />

          <Center>
            <Model url={modelUrl} />
          </Center>

          <SceneGrid />
          <AutoRotate />

          <Environment preset="studio" />

          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.05}
            minDistance={1}
            maxDistance={20}
            enablePan
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
