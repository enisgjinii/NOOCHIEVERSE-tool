'use client'

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Html, OrbitControls, OrthographicCamera, useGLTF } from '@react-three/drei'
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
const WHITE = '#ffffff'
const SOFT = '#f3fbef'
const LINE = '#263824'
const BASE = '/POSSIBLE%203D%20ASSETS%20NOOCHIEVERSE'

const ASSETS = {
  armoredTruck: `${BASE}/Truck%20Armored.glb`,
  bar: `${BASE}/Bar.glb`,
  beet: `${BASE}/Beet.glb`,
  cabin: `${BASE}/Cabin.glb`,
  campfire: `${BASE}/Campfire.glb`,
  carrot: `${BASE}/Carrot.glb`,
  cloud: `${BASE}/Cumulus%20Clouds%205.glb`,
  clover: `${BASE}/Clover.glb`,
  donutWorld: `${BASE}/Donut%20World%203D%20Model.glb`,
  flowers: `${BASE}/Flowers.glb`,
  flowerBushes: `${BASE}/Flower%20Bushes.glb`,
  grass: `${BASE}/Grass.glb`,
  openTruck: `${BASE}/Open%20Truck.glb`,
  pineTrees: `${BASE}/Pine%20Trees.glb`,
  radish: `${BASE}/Radish.glb`,
  rocks: `${BASE}/Rocks.glb`,
  seed: `${BASE}/Seed.glb`,
  smiley: `${BASE}/Smiley%20Cartoon%20Character%203D%20Model.glb`,
  smallPlant: `${BASE}/Small%20Plant.glb`,
  tent1: `${BASE}/Tent%20(1).glb`,
  tent2: `${BASE}/Tent%20(2).glb`,
  tree: `${BASE}/Tree%20(2).glb`,
  treeHouse: `${BASE}/Tree%20House.glb`,
  turnip: `${BASE}/Turnip.glb`,
  vending: `${BASE}/Vending%20Macine.glb`,
}

const CORE_PRELOAD = [
  ASSETS.smiley,
  ASSETS.seed,
  ASSETS.smallPlant,
  ASSETS.carrot,
  ASSETS.tree,
  ASSETS.grass,
  ASSETS.clover,
  ASSETS.flowerBushes,
  ASSETS.cloud,
]

const MODE_PRELOAD: Record<ViewerMode, string[]> = {
  landing: [ASSETS.cabin, ASSETS.bar],
  farm: [ASSETS.openTruck, ASSETS.rocks, ASSETS.pineTrees],
  shop: [ASSETS.cabin, ASSETS.vending, ASSETS.openTruck],
  plant: [ASSETS.seed, ASSETS.smallPlant, ASSETS.carrot],
  festival: [ASSETS.bar, ASSETS.tent1, ASSETS.tent2, ASSETS.campfire],
  karma: [ASSETS.tent1, ASSETS.tent2, ASSETS.campfire],
  materials: [ASSETS.beet, ASSETS.radish, ASSETS.turnip, ASSETS.flowerBushes],
  factory: [ASSETS.armoredTruck, ASSETS.vending, ASSETS.bar],
}

const PREPARED_MODEL_CACHE = new Map<string, THREE.Object3D>()

function isActive(mode: ViewerMode, target: ViewerMode) {
  return mode === target
}

function SceneLoaderFallback() {
  return (
    <Html center>
      <div
        style={{
          padding: '8px 12px',
          borderRadius: 8,
          border: '1px solid rgba(38,56,36,0.24)',
          background: 'rgba(255,255,255,0.92)',
          color: '#172315',
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: 0.3,
        }}
      >
        Loading 3D...
      </div>
    </Html>
  )
}

function LODCulledGroup({
  center,
  radius,
  minDistance = 0,
  maxDistance = Infinity,
  children,
}: {
  center: [number, number, number]
  radius: number
  minDistance?: number
  maxDistance?: number
  children: ReactNode
}) {
  const groupRef = useRef<THREE.Group>(null)
  const localCenter = useMemo(() => new THREE.Vector3(...center), [center])
  const worldCenter = useRef(new THREE.Vector3())
  const frustum = useRef(new THREE.Frustum())
  const projectionView = useRef(new THREE.Matrix4())
  const sphere = useRef(new THREE.Sphere())

  useFrame(({ camera }) => {
    const group = groupRef.current
    if (!group) return

    worldCenter.current.copy(localCenter)
    group.parent?.localToWorld(worldCenter.current)

    const distance = camera.position.distanceTo(worldCenter.current)
    const inDistanceRange = distance >= minDistance && distance <= maxDistance

    projectionView.current.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.current.setFromProjectionMatrix(projectionView.current)

    sphere.current.center.copy(worldCenter.current)
    sphere.current.radius = radius
    const inFrustum = frustum.current.intersectsSphere(sphere.current)

    group.visible = inDistanceRange && inFrustum
  })

  return <group ref={groupRef}>{children}</group>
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
    const cacheKey = `${url}|${size}|${color}|${active ? 'active' : 'idle'}`
    const cached = PREPARED_MODEL_CACHE.get(cacheKey)
    if (cached) {
      return cached.clone(true)
    }

    const template = scene.clone(true)
    const lineColor = active ? GREEN : LINE
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.92,
      metalness: 0.02,
    })

    template.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = false
        child.receiveShadow = false
        child.material = material

        const edgeGeometry = new THREE.EdgesGeometry(child.geometry, 18)
        const edgeLines = new THREE.LineSegments(
          edgeGeometry,
          new THREE.LineBasicMaterial({
            color: lineColor,
            transparent: true,
            opacity: active ? 0.95 : 0.72,
          })
        )
        edgeLines.renderOrder = 2
        child.add(edgeLines)
      }
    })

    const bounds = new THREE.Box3().setFromObject(template)
    const dimensions = new THREE.Vector3()
    const center = new THREE.Vector3()
    bounds.getSize(dimensions)
    bounds.getCenter(center)

    const maxDimension = Math.max(dimensions.x, dimensions.y, dimensions.z) || 1
    const factor = size / maxDimension
    template.scale.setScalar(factor)
    template.position.set(-center.x * factor, -bounds.min.y * factor, -center.z * factor)

    PREPARED_MODEL_CACHE.set(cacheKey, template)
    return template.clone(true)
  }, [active, color, scene, size, url])

  return (
    <group position={position} rotation={rotation}>
      <primitive object={object} />
    </group>
  )
}

function Avatar({
  x,
  z,
  scale = 1,
  delay = 0,
  linked = false,
}: {
  x: number
  z: number
  scale?: number
  delay?: number
  linked?: boolean
}) {
  const ref = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!ref.current) return
    ref.current.position.y = Math.sin(clock.elapsedTime * 2.1 + delay) * 0.035
  })

  return (
    <group ref={ref} position={[x, 0, z]} scale={scale}>
      <StylizedModel url={ASSETS.smiley} position={[0, 0, 0]} size={linked ? 0.74 : 0.66} active={linked} />
      {linked && <StylizedModel url={ASSETS.clover} position={[0.16, 0.52, 0]} size={0.12} active color={GREEN} />}
    </group>
  )
}

function Stage({ active }: { active: boolean }) {
  return (
    <group position={[-1.4, 0, -2.6]}>
      <StylizedModel url={ASSETS.bar} position={[0, 0.2, -0.05]} size={1.6} active={active} />
      <StylizedModel url={ASSETS.tent1} position={[-1.3, 0.02, 0.35]} size={0.95} active={active} />
      <StylizedModel url={ASSETS.tent2} position={[1.2, 0.02, 0.32]} size={0.9} active={active} />
      <StylizedModel url={ASSETS.campfire} position={[0.82, 0.22, 0.42]} size={0.48} active={active} />
      {active && <StylizedModel url={ASSETS.cloud} position={[0, 2.1, -0.55]} size={0.42} color={GREEN} active />}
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
      <StylizedModel url={ASSETS.seed} position={[0, 0.03, 0]} size={0.3} active={active} />
      <StylizedModel url={ASSETS.smallPlant} position={[0.1, 0.05, 0.03]} size={0.24} active={active} color={active ? GREEN : WHITE} />
      <StylizedModel url={ASSETS.carrot} position={[-0.08, 0.03, 0.04]} size={0.18} active={active} />
    </group>
  )
}

function IntroDonut({ onDone }: { onDone: () => void }) {
  const ref = useRef<THREE.Group>(null)
  const doneRef = useRef(false)

  useFrame(({ clock }) => {
    if (doneRef.current || !ref.current) return

    const duration = 2.4
    const raw = Math.min(clock.elapsedTime / duration, 1)
    const t = 1 - (1 - raw) ** 3

    const scale = THREE.MathUtils.lerp(12.8, 0.01, t)
    const y = THREE.MathUtils.lerp(-0.02, -4.2, t)

    ref.current.scale.setScalar(scale)
    ref.current.position.y = y
    ref.current.rotation.y += 0.02

    if (raw >= 1 && !doneRef.current) {
      doneRef.current = true
      onDone()
    }
  })

  return (
    <group ref={ref}>
      <StylizedModel url={ASSETS.donutWorld} position={[0, 0, 0]} size={1} color={SOFT} />
    </group>
  )
}

function GroundDrawing({ showIntroDonut, onIntroDone }: { showIntroDonut: boolean; onIntroDone: () => void }) {
  return (
    <group>
      {showIntroDonut && <IntroDonut onDone={onIntroDone} />}

      <StylizedModel url={ASSETS.tree} position={[-4.7, 0.02, -1.5]} size={1.16} />
      <StylizedModel url={ASSETS.pineTrees} position={[-5.55, 0.02, -2.05]} size={1.28} />
      <StylizedModel url={ASSETS.treeHouse} position={[-2.3, 0.02, -3.2]} size={1.4} />
      <StylizedModel url={ASSETS.rocks} position={[1.2, 0.02, -3.05]} size={0.72} />
      <StylizedModel url={ASSETS.grass} position={[2.95, 0.02, 2.3]} size={0.56} />
      <StylizedModel url={ASSETS.flowers} position={[2.35, 0.02, 2.58]} size={0.45} />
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
      {active && <StylizedModel url={ASSETS.cloud} position={[0, 1.65, 0]} size={0.35} color={GREEN} active />}
    </group>
  )
}

function FactoryTv({ active }: { active: boolean }) {
  return (
    <group position={[2.55, 0, -2.45]}>
      <StylizedModel url={ASSETS.vending} position={[0, 0.02, 0]} size={0.9} active={active} />
      <StylizedModel url={ASSETS.bar} position={[0.92, 0.02, 0.16]} size={0.72} active={active} />
    </group>
  )
}

function MaterialGrove({ active }: { active: boolean }) {
  return (
    <group position={[5.5, 0, -0.6]}>
      <StylizedModel url={ASSETS.clover} position={[-0.7, 0.02, 0]} size={0.35} active={active} color={active ? GREEN : WHITE} />
      <StylizedModel url={ASSETS.flowerBushes} position={[0, 0.02, 0]} size={0.65} active={active} />
      <StylizedModel url={ASSETS.grass} position={[0.7, 0.02, 0]} size={0.42} active={active} />
      <StylizedModel url={ASSETS.beet} position={[0.3, 0.02, 0.32]} size={0.28} active={active} />
      <StylizedModel url={ASSETS.radish} position={[-0.28, 0.02, 0.34]} size={0.28} active={active} />
      <StylizedModel url={ASSETS.turnip} position={[0, 0.02, -0.3]} size={0.28} active={active} />
    </group>
  )
}

function Scene({ mode, planted, accountLinked }: Sneakerfarm3DViewerProps) {
  const [showIntroDonut, setShowIntroDonut] = useState(true)

  const crowd = useMemo<CrowdMember[]>(() => {
    const crowdCount = mode === 'landing' || mode === 'farm' ? 20 : 12
    return Array.from({ length: crowdCount }, (_, index) => {
      const row = Math.floor(index / 8)
      const col = index % 8
      const wave = Math.sin(index * 1.7) * 0.14
      const linked = index % 2 === 0 || index % 7 === 0
      return {
        id: index,
        x: -3 + col * 0.52 + (row % 2) * 0.18,
        z: 0.2 + row * 0.46 + wave,
        scale: 0.62 + ((index * 5) % 4) * 0.03,
        delay: index * 0.31,
        linked,
      }
    })
  }, [])

  const cropActive = planted || isActive(mode, 'plant')
  const showShop = mode === 'shop' || mode === 'plant'
  const showFestival = mode === 'festival' || mode === 'karma'
  const showFactory = mode === 'factory'
  const showMaterials = mode === 'materials'
  const showLogistics = mode === 'landing' || mode === 'farm' || mode === 'shop' || mode === 'factory'

  const cropPositions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => {
        const col = index % 4
        const row = Math.floor(index / 4)
        return [0.7 + col * 0.42, 0.04, 0.82 + row * 0.34] as [number, number, number]
      }),
    []
  )

  const cropPositionsLite = useMemo(() => cropPositions.filter((_, index) => index % 3 === 0), [cropPositions])
  const crowdLite = useMemo(() => crowd.filter((_, index) => index % 3 === 0), [crowd])

  return (
    <>
      <ambientLight intensity={1.35} />
      <directionalLight position={[6, 8, 5]} intensity={1.2} />
      <GroundDrawing showIntroDonut={showIntroDonut} onIntroDone={() => setShowIntroDonut(false)} />

      <group scale={0.9}>
        <LODCulledGroup center={[-1.4, 0.5, -2.6]} radius={2.6} maxDistance={28}>
          {showFestival && <Stage active={isActive(mode, 'festival')} />}
        </LODCulledGroup>

        <LODCulledGroup center={[-3.85, 0.5, 1.05]} radius={1.8} maxDistance={24}>
          {showShop && <Shop active={isActive(mode, 'shop')} />}
        </LODCulledGroup>

        <LODCulledGroup center={[2.55, 0.5, -2.45]} radius={1.8} maxDistance={24}>
          {showFactory && <FactoryTv active={isActive(mode, 'factory')} />}
        </LODCulledGroup>

        <LODCulledGroup center={[5.5, 0.5, -0.6]} radius={1.9} maxDistance={22}>
          {showMaterials && <MaterialGrove active={isActive(mode, 'materials')} />}
        </LODCulledGroup>

        <LODCulledGroup center={[0, 3.3, -2.2]} radius={3.2} maxDistance={32}>
          <StylizedModel url={ASSETS.cloud} position={[-1.4, 3.55, -1.9]} size={1.05} color={SOFT} />
          <StylizedModel url={ASSETS.cloud} position={[1.45, 3.15, -2.35]} size={0.9} color={SOFT} />
        </LODCulledGroup>

        <LODCulledGroup center={[1.2, 0.3, -1.4]} radius={7.8} maxDistance={34}>
          {showLogistics && (
            <>
              <StylizedModel url={ASSETS.armoredTruck} position={[-4.55, 0.02, -2.92]} size={1.75} rotation={[0, 0.08, 0]} active={isActive(mode, 'factory')} />
              <StylizedModel url={ASSETS.openTruck} position={[3.72, 0.02, -2.75]} size={1.55} rotation={[0, -0.18, 0]} active={isActive(mode, 'factory')} />
              <StylizedModel url={ASSETS.openTruck} position={[4.42, 0.02, 1.72]} size={1.45} rotation={[0, Math.PI + 0.18, 0]} active={isActive(mode, 'shop')} />
            </>
          )}
        </LODCulledGroup>

        <LODCulledGroup center={[1.35, 0.2, 1.3]} radius={2.8} maxDistance={13}>
          {cropPositions.map((position, index) => (
            <SneakerCrop key={`crop-hi-${index}`} active={cropActive} position={position} />
          ))}
        </LODCulledGroup>

        <LODCulledGroup center={[1.35, 0.2, 1.3]} radius={2.8} minDistance={13} maxDistance={24}>
          {cropPositionsLite.map((position, index) => (
            <SneakerCrop key={`crop-lo-${index}`} active={cropActive} position={position} />
          ))}
        </LODCulledGroup>

        <LODCulledGroup center={[-1.2, 0.3, 1.2]} radius={3.6} maxDistance={11}>
          {crowd.map((member) => (
            <Avatar
              key={`crowd-hi-${member.id}`}
              x={member.x}
              z={member.z}
              scale={member.scale}
              delay={member.delay}
              linked={member.linked}
            />
          ))}
        </LODCulledGroup>

        <LODCulledGroup center={[-1.2, 0.3, 1.2]} radius={3.6} minDistance={11} maxDistance={24}>
          {crowdLite.map((member) => (
            <Avatar
              key={`crowd-lo-${member.id}`}
              x={member.x}
              z={member.z}
              scale={member.scale * 0.92}
              delay={member.delay}
              linked={member.linked}
            />
          ))}
        </LODCulledGroup>

        <Avatar x={accountLinked ? -0.24 : -3.85} z={accountLinked ? 1.02 : 1.6} scale={0.8} linked={accountLinked} delay={0.2} />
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
  useEffect(() => {
    CORE_PRELOAD.forEach((url) => useGLTF.preload(url))
  }, [])

  useEffect(() => {
    MODE_PRELOAD[props.mode].forEach((url) => useGLTF.preload(url))
  }, [props.mode])

  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [6.8, 7.2, 7.4], zoom: 110, near: 0.1, far: 100 }}
    >
      <OrthographicCamera makeDefault position={[6.8, 7.2, 7.4]} zoom={110} near={0.1} far={100} />
      <Suspense fallback={<SceneLoaderFallback />}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  )
}
