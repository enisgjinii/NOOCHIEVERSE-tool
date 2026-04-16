'use client'

import { Suspense, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Edges, OrbitControls, OrthographicCamera, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

type ViewerMode = 'landing' | 'farm' | 'shop' | 'plant' | 'festival' | 'karma' | 'materials' | 'factory'

interface Sneakerfarm3DViewerProps {
  mode: ViewerMode
  planted: boolean
  accountLinked: boolean
}

interface CrowdMember {
  id: number
  x: number
  z: number
  scale: number
  delay: number
  linked: boolean
}

const GREEN = '#39ff14'
const INK = '#172315'
const WHITE = '#ffffff'
const SOFT = '#f3fbef'
const TILE = '#e7efe4'
const LINE = '#263824'
const BASE = '/POSSIBLE%203D%20ASSETS%20NOOCHIEVERSE'

const ASSETS = {
  armoredTruck: `${BASE}/Truck%20Armored.glb`,
  bar: `${BASE}/Bar.glb`,
  cabin: `${BASE}/Cabin.glb`,
  campfire: `${BASE}/Campfire.glb`,
  clover: `${BASE}/Clover.glb`,
  flowerBushes: `${BASE}/Flower%20Bushes.glb`,
  openTruck: `${BASE}/Open%20Truck.glb`,
  seed: `${BASE}/Seed.glb`,
  smiley: `${BASE}/Smiley%20Cartoon%20Character%203D%20Model.glb`,
  smallPlant: `${BASE}/Small%20Plant.glb`,
  tree: `${BASE}/Tree%20(2).glb`,
  vending: `${BASE}/Vending%20Macine.glb`,
}

function isActive(mode: ViewerMode, target: ViewerMode) {
  return mode === target
}

function StylizedModel({
  url,
  position,
  size,
  rotation = [0, 0, 0],
  active = false,
  color = WHITE,
}: {
  url: string
  position: [number, number, number]
  size: number
  rotation?: [number, number, number]
  active?: boolean
  color?: string
}) {
  const { scene } = useGLTF(url)
  const object = useMemo(() => {
    const clone = scene.clone(true)
    const lineColor = active ? GREEN : LINE
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.92,
      metalness: 0.02,
    })

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true
        child.receiveShadow = true
        child.material = material

        const edgeGeometry = new THREE.EdgesGeometry(child.geometry, 18)
        const edgeLines = new THREE.LineSegments(
          edgeGeometry,
          new THREE.LineBasicMaterial({ color: lineColor, transparent: true, opacity: active ? 0.96 : 0.72 })
        )
        edgeLines.renderOrder = 2
        child.add(edgeLines)
      }
    })

    const bounds = new THREE.Box3().setFromObject(clone)
    const dimensions = new THREE.Vector3()
    const center = new THREE.Vector3()
    bounds.getSize(dimensions)
    bounds.getCenter(center)

    const maxDimension = Math.max(dimensions.x, dimensions.y, dimensions.z) || 1
    const factor = size / maxDimension
    clone.scale.setScalar(factor)
    clone.position.set(-center.x * factor, -bounds.min.y * factor, -center.z * factor)

    return clone
  }, [active, color, scene, size])

  return (
    <group position={position} rotation={rotation}>
      <primitive object={object} />
    </group>
  )
}

function WireBox({
  position,
  scale,
  color = WHITE,
  line = LINE,
  rotation = [0, 0, 0],
}: {
  position: [number, number, number]
  scale: [number, number, number]
  color?: string
  line?: string
  rotation?: [number, number, number]
}) {
  return (
    <mesh position={position} scale={scale} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} roughness={0.86} metalness={0.02} />
      <Edges color={line} threshold={15} />
    </mesh>
  )
}

function WireCylinder({
  position,
  radius,
  depth,
  color = WHITE,
  line = LINE,
  rotation = [Math.PI / 2, 0, 0],
}: {
  position: [number, number, number]
  radius: number
  depth: number
  color?: string
  line?: string
  rotation?: [number, number, number]
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <cylinderGeometry args={[radius, radius, depth, 18]} />
      <meshStandardMaterial color={color} roughness={0.9} />
      <Edges color={line} threshold={12} />
    </mesh>
  )
}

function NeonHeart({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const ref = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 3 + position[0]) * 0.08
  })

  return (
    <group ref={ref} position={position} scale={scale} rotation={[0, Math.PI / 4, Math.PI / 4]}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.16, 0.16, 0.04]} />
        <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[-0.06, 0.08, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0.06, 0.08, 0]}>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={1.5} />
      </mesh>
    </group>
  )
}

function Avatar({
  x,
  z,
  scale = 1,
  delay = 0,
  linked = false,
  model = false,
}: {
  x: number
  z: number
  scale?: number
  delay?: number
  linked?: boolean
  model?: boolean
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = Math.sin(clock.elapsedTime * 2.2 + delay) * 0.035
  })

  return (
    <group ref={ref} position={[x, 0, z]} scale={scale}>
      {model ? (
        <StylizedModel url={ASSETS.smiley} position={[0, 0, 0]} size={0.68} active={linked} />
      ) : (
        <>
          <WireCylinder position={[0, 0.3, 0]} radius={0.09} depth={0.25} color={WHITE} line={linked ? GREEN : LINE} />
          <mesh position={[0, 0.56, 0]} castShadow>
            <sphereGeometry args={[0.13, 14, 14]} />
            <meshStandardMaterial color={WHITE} roughness={0.9} />
            <Edges color={linked ? GREEN : LINE} threshold={14} />
          </mesh>
          <WireBox position={[-0.07, 0.1, 0]} scale={[0.05, 0.18, 0.05]} color={WHITE} line={linked ? GREEN : LINE} />
          <WireBox position={[0.07, 0.1, 0]} scale={[0.05, 0.18, 0.05]} color={WHITE} line={linked ? GREEN : LINE} />
        </>
      )}
      <NeonHeart position={[0, linked ? 0.98 : 0.88, 0]} scale={linked ? 0.92 : 0.68} />
    </group>
  )
}

function Stage({ active }: { active: boolean }) {
  const line = active ? GREEN : LINE

  return (
    <group position={[-1.4, 0, -2.6]}>
      <WireBox position={[0, 0.22, 0]} scale={[2.8, 0.44, 1.35]} color={WHITE} line={line} />
      <WireBox position={[-1.48, 0.9, -0.55]} scale={[0.18, 1.35, 0.18]} color={WHITE} line={line} />
      <WireBox position={[1.48, 0.9, -0.55]} scale={[0.18, 1.35, 0.18]} color={WHITE} line={line} />
      <WireBox position={[0, 1.52, -0.55]} scale={[3.2, 0.16, 0.16]} color={WHITE} line={line} />
      <WireBox position={[-1.12, 0.7, 0.75]} scale={[0.34, 0.72, 0.28]} color={SOFT} line={line} />
      <WireBox position={[1.12, 0.7, 0.75]} scale={[0.34, 0.72, 0.28]} color={SOFT} line={line} />
      <WireCylinder position={[0, 0.62, 0.1]} radius={0.18} depth={0.7} color={WHITE} line={line} rotation={[0, 0, Math.PI / 2]} />
      <StylizedModel url={ASSETS.bar} position={[0, 0.34, -0.05]} size={1.6} active={active} />
      <StylizedModel url={ASSETS.campfire} position={[0.84, 0.34, 0.42]} size={0.46} active={active} />
      {active && <NeonHeart position={[0, 2.15, -0.55]} scale={1.25} />}
    </group>
  )
}

function Fence({ z, xStart, count }: { z: number; xStart: number; count: number }) {
  return (
    <group>
      {Array.from({ length: count }, (_, index) => {
        const x = xStart + index * 0.62
        return (
          <group key={`${z}-${index}`} position={[x, 0, z]}>
            <WireBox position={[0, 0.27, 0]} scale={[0.04, 0.54, 0.04]} color={WHITE} />
            <WireBox position={[0.28, 0.42, 0]} scale={[0.52, 0.04, 0.04]} color={WHITE} />
          </group>
        )
      })}
    </group>
  )
}

function SneakerCrop({ position, active }: { position: [number, number, number]; active: boolean }) {
  const ref = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = Math.sin(clock.elapsedTime * 2.4 + position[0]) * 0.04
  })

  return (
    <group ref={ref} position={position}>
      <StylizedModel url={ASSETS.seed} position={[0, 0.03, 0]} size={0.32} active={active} />
      <StylizedModel url={ASSETS.smallPlant} position={[0.12, 0.05, 0.03]} size={0.24} active={active} color={active ? GREEN : WHITE} />
    </group>
  )
}

function GroundDrawing() {
  const dots = useMemo(() => {
    return Array.from({ length: 170 }, (_, index) => {
      const x = ((index * 1.73) % 13) - 6.5
      const z = ((index * 2.19) % 8) - 3.8
      return [x, 0.012, z] as [number, number, number]
    })
  }, [])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[13.2, 8.2]} />
        <meshStandardMaterial color={WHITE} roughness={0.96} />
      </mesh>

      {Array.from({ length: 10 }, (_, index) => (
        <WireBox key={`path-a-${index}`} position={[-4.5 + index, 0.02, 1.35]} scale={[0.66, 0.02, 0.66]} color={index % 2 ? SOFT : TILE} line="#d7e3d3" />
      ))}
      {Array.from({ length: 6 }, (_, index) => (
        <WireBox key={`path-b-${index}`} position={[-1.05, 0.025, -2.05 + index * 0.68]} scale={[0.66, 0.02, 0.66]} color={index % 2 ? SOFT : TILE} line="#d7e3d3" />
      ))}

      {dots.map((dot, index) => (
        <mesh key={index} position={dot}>
          <sphereGeometry args={[0.025, 6, 6]} />
          <meshBasicMaterial color={index % 5 === 0 ? GREEN : '#9baa94'} />
        </mesh>
      ))}

      <StylizedModel url={ASSETS.tree} position={[-4.7, 0.02, -1.5]} size={1.16} />
      <StylizedModel url={ASSETS.flowerBushes} position={[4.12, 0.02, 1.72]} size={0.74} />
      <StylizedModel url={ASSETS.clover} position={[3.55, 0.02, 2.15]} size={0.38} />
    </group>
  )
}

function Shop({ active }: { active: boolean }) {
  return (
    <group position={[-3.85, 0, 1.05]}>
      <StylizedModel url={ASSETS.cabin} position={[0, 0, 0]} size={1.34} active={active} />
      <StylizedModel url={ASSETS.vending} position={[0.66, 0.02, -0.42]} size={0.58} active={active} />
      {active && <NeonHeart position={[0, 1.65, 0]} />}
    </group>
  )
}

function FactoryTv({ active }: { active: boolean }) {
  return (
    <group position={[2.55, 0, -2.45]}>
      <WireBox position={[0, 0.82, 0]} scale={[1.15, 0.78, 0.16]} color={WHITE} line={active ? GREEN : LINE} />
      <WireBox position={[0, 0.2, 0]} scale={[0.18, 0.4, 0.14]} color={WHITE} line={active ? GREEN : LINE} />
      <WireBox position={[0, 0.02, 0.02]} scale={[0.76, 0.08, 0.18]} color={WHITE} line={active ? GREEN : LINE} />
    </group>
  )
}

function MaterialGrove({ active }: { active: boolean }) {
  return (
    <group position={[5.5, 0, -0.6]}>
      {[-0.7, 0, 0.7].map((x, index) => (
        <group key={x} position={[x, 0, 0]}>
          <WireCylinder position={[0, 0.52, 0]} radius={0.06} depth={0.95} color={WHITE} line={active ? GREEN : LINE} rotation={[0, 0, 0]} />
          <mesh position={[0, 1.04, 0]}>
            <sphereGeometry args={[0.24 + index * 0.04, 16, 16]} />
            <meshStandardMaterial color={index === 1 && active ? GREEN : SOFT} roughness={0.85} />
            <Edges color={active ? GREEN : LINE} threshold={14} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Scene({ mode, planted, accountLinked }: Sneakerfarm3DViewerProps) {
  const crowd = useMemo<CrowdMember[]>(() => {
    return Array.from({ length: 38 }, (_, index) => {
      const row = Math.floor(index / 10)
      const col = index % 10
      const wave = Math.sin(index * 1.7) * 0.16
      return {
        id: index,
        x: -3.2 + col * 0.46 + (row % 2) * 0.16,
        z: 0.14 + row * 0.34 + wave,
        scale: 0.62 + ((index * 7) % 5) * 0.032,
        delay: index * 0.31,
        linked: index % 2 === 0 || index % 7 === 0,
      }
    })
  }, [])

  const cropActive = planted || isActive(mode, 'plant')

  return (
    <>
      <ambientLight intensity={1.65} />
      <directionalLight position={[6, 8, 5]} intensity={1.45} castShadow />
      <GroundDrawing />

      <group scale={0.9}>
      <Stage active={isActive(mode, 'festival')} />
      <Shop active={isActive(mode, 'shop')} />
      <FactoryTv active={isActive(mode, 'factory')} />
      <MaterialGrove active={isActive(mode, 'materials')} />

      <StylizedModel url={ASSETS.armoredTruck} position={[-4.55, 0.02, -2.92]} size={1.75} rotation={[0, 0.08, 0]} active={isActive(mode, 'factory')} />
      <StylizedModel url={ASSETS.openTruck} position={[3.72, 0.02, -2.75]} size={1.55} rotation={[0, -0.18, 0]} active={isActive(mode, 'factory')} />
      <StylizedModel url={ASSETS.openTruck} position={[4.42, 0.02, 1.72]} size={1.45} rotation={[0, Math.PI + 0.18, 0]} active={isActive(mode, 'shop')} />

      <Fence z={-0.92} xStart={-5.1} count={14} />
      <Fence z={2.24} xStart={-4.65} count={12} />

      {Array.from({ length: 12 }, (_, index) => {
        const col = index % 4
        const row = Math.floor(index / 4)
        return (
          <SneakerCrop
            key={index}
            active={cropActive}
            position={[0.7 + col * 0.42, 0.04, 0.82 + row * 0.34]}
          />
        )
      })}

      {crowd.map((member) => (
        <Avatar
          key={member.id}
          x={member.x}
          z={member.z}
          scale={member.scale}
          delay={member.delay}
          linked={member.linked}
          model={member.id < 6}
        />
      ))}

      <Avatar x={accountLinked ? -0.24 : -3.85} z={accountLinked ? 1.02 : 1.6} scale={0.8} linked={accountLinked} delay={0.2} model />
      </group>

      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        minZoom={78}
        maxZoom={164}
        minPolarAngle={0.55}
        maxPolarAngle={1.22}
        target={[0, 0.55, 0]}
      />
    </>
  )
}

export function Sneakerfarm3DViewer(props: Sneakerfarm3DViewerProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      shadows
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      camera={{ position: [6.8, 7.2, 7.4], zoom: 110, near: 0.1, far: 100 }}
    >
      <OrthographicCamera makeDefault position={[6.8, 7.2, 7.4]} zoom={110} near={0.1} far={100} />
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  )
}

Object.values(ASSETS).forEach((url) => useGLTF.preload(url))
