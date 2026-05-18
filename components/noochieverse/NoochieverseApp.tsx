'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  batchData,
  defaultLayouts,
  impactItems,
  initialAvatars,
  initialChat,
  initialPlots,
  materialStories,
  productData,
  SHOPIFY_PRODUCT_URL,
  timelinePhases,
  worldDistricts,
} from '@/lib/noochieverse-data'
import type {
  Avatar,
  ChatMessage,
  DistrictId,
  FarmPlot,
  ImpactItem,
  MapObjectLayout,
  Point,
  SelectedTarget,
} from '@/types/noochieverse'
import { BatchProgress } from './BatchProgress'
import { BottomCommandBar } from './BottomCommandBar'
import { IsometricWorld } from './IsometricWorld'
import { RightDetailPanel } from './RightDetailPanel'
import { SocialPresence } from './SocialPresence'
import { SoundscapeToggle } from './SoundscapeToggle'
import { TopStatusBar } from './TopStatusBar'

const STORAGE_KEY = 'noochieverse-sneakerfarm-state-v1'
const LAYOUT_KEY = 'noochieverse-sneakerfarm-layout-v2'
const MIN_ZOOM = 0.72
const MAX_ZOOM = 1.55

interface PersistedState {
  entered: boolean
  joined: boolean
  plantedPlotId: string | null
  wateredPlotId: string | null
  impactItemId: string | null
  guestPosition: Point | null
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function isPoint(value: unknown): value is Point {
  return typeof value === 'object'
    && value !== null
    && typeof (value as { x?: unknown }).x === 'number'
    && typeof (value as { y?: unknown }).y === 'number'
}

function isPersistedState(value: unknown): value is Partial<PersistedState> {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<PersistedState>
  return (
    (candidate.entered === undefined || typeof candidate.entered === 'boolean')
    && (candidate.joined === undefined || typeof candidate.joined === 'boolean')
    && (candidate.plantedPlotId === undefined || candidate.plantedPlotId === null || typeof candidate.plantedPlotId === 'string')
    && (candidate.wateredPlotId === undefined || candidate.wateredPlotId === null || typeof candidate.wateredPlotId === 'string')
    && (candidate.impactItemId === undefined || candidate.impactItemId === null || typeof candidate.impactItemId === 'string')
    && (candidate.guestPosition === undefined || candidate.guestPosition === null || isPoint(candidate.guestPosition))
  )
}

function isMapObjectLayout(value: unknown): value is MapObjectLayout {
  return typeof value === 'object'
    && value !== null
    && typeof (value as { id?: unknown }).id === 'string'
    && isPoint((value as { position?: unknown }).position)
}

function loadObjectJson<T extends object>(key: string, fallback: T, isValid: (value: unknown) => value is Partial<T>): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    return isValid(parsed) ? { ...fallback, ...parsed } : fallback
  } catch {
    return fallback
  }
}

function loadArrayJson<T>(key: string, fallback: T[], isValid: (value: unknown) => value is T): T[] {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return fallback
    const validItems = parsed.filter(isValid)
    return validItems.length > 0 ? validItems : fallback
  } catch {
    return fallback
  }
}

function initialPersistedState(): PersistedState {
  return {
    entered: false,
    joined: false,
    plantedPlotId: null,
    wateredPlotId: null,
    impactItemId: null,
    guestPosition: null,
  }
}

function makePlots(plantedPlotId: string | null, wateredPlotId: string | null): FarmPlot[] {
  return initialPlots.map((plot) => {
    if (plot.id === wateredPlotId) return { ...plot, state: 'growing', batch: 'Batch #4' }
    if (plot.id === plantedPlotId) return { ...plot, state: 'planted', batch: 'Batch #4' }
    return plot
  })
}

export function NoochieverseApp() {
  const [hydrated, setHydrated] = useState(false)
  const [persisted, setPersisted] = useState<PersistedState>(initialPersistedState)
  const [selected, setSelected] = useState<SelectedTarget>({ kind: 'welcome', id: 'entry' })
  const [activeNav, setActiveNav] = useState('THE CURRENT CYCLE')
  const [selectedSize, setSelectedSize] = useState(productData.sizes[5])
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState<Point>({ x: 0, y: 0 })
  const [editMode, setEditMode] = useState(false)
  const [layouts, setLayouts] = useState<MapObjectLayout[]>(defaultLayouts)
  const [chatDraft, setChatDraft] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>(initialChat)
  const dragRef = useRef<{
    mode: 'pan' | 'object'
    startX: number
    startY: number
    startPan: Point
    objectId?: string
    objectStart?: Point
  } | null>(null)
  const audioRef = useRef<{ context: AudioContext; oscillators: OscillatorNode[]; gain: GainNode } | null>(null)

  useEffect(() => {
    setPersisted(loadObjectJson(STORAGE_KEY, initialPersistedState(), isPersistedState))
    setLayouts(loadArrayJson(LAYOUT_KEY, defaultLayouts, isMapObjectLayout))
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
  }, [hydrated, persisted])

  useEffect(() => {
    if (!hydrated) return
    window.localStorage.setItem(LAYOUT_KEY, JSON.stringify(layouts))
  }, [hydrated, layouts])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelected({ kind: 'welcome', id: 'entry' })
        setEditMode(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => () => {
    audioRef.current?.oscillators.forEach((oscillator) => oscillator.stop())
    void audioRef.current?.context.close()
  }, [])

  const impactBonus = useMemo(() => {
    const item = impactItems.find((entry) => entry.id === persisted.impactItemId)
    return item?.statDelta ?? 0
  }, [persisted.impactItemId])

  const plots = useMemo(() => makePlots(persisted.plantedPlotId, persisted.wateredPlotId), [persisted.plantedPlotId, persisted.wateredPlotId])

  const avatars = useMemo<Avatar[]>(() => {
    const userAvatar: Avatar[] = persisted.joined
      ? [{
        id: 'user-participant',
        name: 'You',
        batch: 'NV-042',
        type: persisted.impactItemId ? 'impactSupporter' : 'participant',
        position: persisted.guestPosition ?? { x: 30, y: 56 },
        message: 'You joined Batch #4. Real life mirrored in the Noochieverse.',
        perk: impactItems.find((item) => item.id === persisted.impactItemId)?.perk,
        online: true,
      }]
      : []
    return [...initialAvatars, ...userAvatar]
  }, [persisted.guestPosition, persisted.impactItemId, persisted.joined])

  const selectedPlot = selected.kind === 'plot' ? plots.find((plot) => plot.id === selected.id) : undefined
  const canPlant = Boolean(persisted.joined && selectedPlot?.state === 'empty')
  const canWater = Boolean(persisted.joined && selectedPlot && ['selected', 'planted'].includes(selectedPlot.state))
  const routeActive = persisted.joined && !persisted.plantedPlotId

  const selectDistrict = useCallback((id: DistrictId) => {
    if (id === 'shoebox-shop') setSelected({ kind: 'shop', id })
    else if (id === 'factory-tv') setSelected({ kind: 'factory', id })
    else if (id === 'harvest-festival') setSelected({ kind: 'festival', id })
    else if (id === 'carbon-killer') setSelected({ kind: 'karma', id })
    else setSelected({ kind: 'district', id })
  }, [])

  const enterWorld = useCallback(() => {
    setPersisted((current) => ({
      ...current,
      entered: true,
      guestPosition: current.guestPosition ?? { x: 19, y: 59 },
    }))
    setSelected({ kind: 'district', id: 'shoebox-shop' })
    setMessages((current) => [...current.slice(-4), { id: String(Date.now()), name: 'Noochie', text: 'Click the shoebox shop to join Batch #4.' }])
  }, [])

  const joinBatch = useCallback(() => {
    setPersisted((current) => ({
      ...current,
      entered: true,
      joined: true,
      guestPosition: { x: 25, y: 53 },
    }))
    setSelected({ kind: 'district', id: 'sneaker-farm' })
    setMessages((current) => [
      ...current.slice(-4),
      { id: String(Date.now()), name: 'You', text: 'You joined Batch #4 as an early bird.' },
      { id: `${Date.now()}-noochie`, name: 'Noochie', text: 'Real life mirrored in the Noochieverse. Plant your sneaker seed.' },
    ])
  }, [])

  const openShopify = useCallback(() => {
    window.open(SHOPIFY_PRODUCT_URL, '_blank', 'noopener,noreferrer')
  }, [])

  const plantPlot = useCallback((plotId?: string) => {
    const id = plotId ?? selectedPlot?.id
    if (!id || !persisted.joined) return
    const plot = plots.find((item) => item.id === id)
    setPersisted((current) => ({
      ...current,
      plantedPlotId: id,
      guestPosition: plot?.position ?? current.guestPosition,
    }))
    setSelected({ kind: 'plot', id })
    setMessages((current) => [...current.slice(-4), { id: String(Date.now()), name: 'Noochie', text: 'Sneaker seed planted. Community is made visible.' }])
  }, [persisted.joined, plots, selectedPlot?.id])

  const waterPlot = useCallback((plotId?: string) => {
    const id = plotId ?? selectedPlot?.id
    if (!id || !persisted.joined) return
    setPersisted((current) => ({ ...current, wateredPlotId: id }))
    setMessages((current) => [...current.slice(-4), { id: String(Date.now()), name: 'You', text: 'Watered Batch #4 sneaker seed.' }])
  }, [persisted.joined, selectedPlot?.id])

  const claimImpact = useCallback((item: ImpactItem) => {
    setPersisted((current) => ({ ...current, impactItemId: item.id, joined: current.joined || true }))
    setMessages((current) => [...current.slice(-4), { id: String(Date.now()), name: 'Karma Shop', text: `${item.perk} claimed.` }])
  }, [])

  const toggleSound = useCallback(async () => {
    if (audioRef.current) {
      audioRef.current.oscillators.forEach((oscillator) => oscillator.stop())
      await audioRef.current.context.close()
      audioRef.current = null
      setSoundEnabled(false)
      return
    }
    const AudioContextClass = window.AudioContext
    const context = new AudioContextClass()
    const gain = context.createGain()
    gain.gain.value = 0.018
    gain.connect(context.destination)
    const oscillators = [146.83, 220, 293.66].map((frequency, index) => {
      const oscillator = context.createOscillator()
      oscillator.frequency.value = frequency
      oscillator.type = index === 1 ? 'triangle' : 'sine'
      oscillator.connect(gain)
      oscillator.start()
      return oscillator
    })
    audioRef.current = { context, oscillators, gain }
    setSoundEnabled(true)
  }, [])

  const handleWorldPointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return
    dragRef.current = {
      mode: 'pan',
      startX: event.clientX,
      startY: event.clientY,
      startPan: pan,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    const handleMove = (moveEvent: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || drag.mode !== 'pan') return
      setPan({ x: drag.startPan.x + moveEvent.clientX - drag.startX, y: drag.startPan.y + moveEvent.clientY - drag.startY })
    }
    const handleUp = () => {
      dragRef.current = null
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }, [pan])

  const handleObjectPointerDown = useCallback((event: React.PointerEvent<HTMLElement>, objectId: string) => {
    if (!editMode) {
      event.stopPropagation()
      return
    }
    const object = layouts.find((layout) => layout.id === objectId)
    if (!object || object.locked) return
    event.stopPropagation()
    dragRef.current = {
      mode: 'object',
      startX: event.clientX,
      startY: event.clientY,
      startPan: pan,
      objectId,
      objectStart: object.position,
    }
    const handleMove = (moveEvent: PointerEvent) => {
      const drag = dragRef.current
      if (!drag || drag.mode !== 'object' || !drag.objectId || !drag.objectStart) return
      const dx = (moveEvent.clientX - drag.startX) / (11 * zoom)
      const dy = (moveEvent.clientY - drag.startY) / (8 * zoom)
      setLayouts((current) => current.map((layout) => (
        layout.id === drag.objectId
          ? { ...layout, position: { x: clamp(drag.objectStart!.x + dx, 8, 92), y: clamp(drag.objectStart!.y + dy, 12, 84) } }
          : layout
      )))
    }
    const handleUp = () => {
      dragRef.current = null
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }, [editMode, layouts, pan, zoom])

  const handleWheel = useCallback((event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    setZoom((current) => clamp(current - event.deltaY * 0.001, MIN_ZOOM, MAX_ZOOM))
  }, [])

  const submitChat = useCallback(() => {
    const text = chatDraft.trim()
    if (!text) return
    setMessages((current) => [...current.slice(-4), { id: String(Date.now()), name: persisted.joined ? 'NV-042' : 'Guest', text }])
    setChatDraft('')
  }, [chatDraft, persisted.joined])

  const walkHere = useCallback(() => {
    const target = selected.kind === 'plot'
      ? plots.find((plot) => plot.id === selected.id)?.position
      : selected.kind === 'district'
        ? worldDistricts.find((district) => district.id === selected.id)?.position
        : null
    setPersisted((current) => ({ ...current, entered: true, guestPosition: target ?? current.guestPosition ?? { x: 45, y: 52 } }))
  }, [plots, selected])

  return (
    <main className="nv-shell">
      <TopStatusBar batch={batchData} activeNav={activeNav} onNavSelect={setActiveNav} />
      <IsometricWorld
        districts={worldDistricts}
        materials={materialStories}
        avatars={avatars}
        plots={plots}
        guestPosition={persisted.guestPosition}
        selected={selected}
        zoom={zoom}
        pan={pan}
        editMode={editMode}
        routeActive={routeActive}
        layouts={layouts}
        onWorldPointerDown={handleWorldPointerDown}
        onWheel={handleWheel}
        onDistrictSelect={selectDistrict}
        onMaterialSelect={(id) => setSelected({ kind: 'material', id })}
        onAvatarSelect={(id) => setSelected({ kind: 'avatar', id })}
        onPlotSelect={(id) => {
          setSelected({ kind: 'plot', id })
          setPersisted((current) => ({ ...current, guestPosition: current.guestPosition ?? { x: 19, y: 59 } }))
        }}
        onObjectPointerDown={handleObjectPointerDown}
      />
      <div className="nv-left-stack">
        <BatchProgress batch={batchData} timeline={timelinePhases} plantedCount={persisted.plantedPlotId ? 1 : 0} impactBonus={impactBonus} />
        <SocialPresence
          avatars={avatars}
          messages={messages}
          draft={chatDraft}
          joined={persisted.joined}
          onDraftChange={setChatDraft}
          onSubmit={submitChat}
          onAvatarSelect={(id) => setSelected({ kind: 'avatar', id })}
        />
      </div>
      <SoundscapeToggle enabled={soundEnabled} onToggle={toggleSound} />
      {persisted.entered || selected.kind !== 'welcome' ? (
        <RightDetailPanel
          selected={selected}
          districts={worldDistricts}
          materials={materialStories}
          avatars={avatars}
          plots={plots}
          product={productData}
          batch={batchData}
          joined={persisted.joined}
          selectedSize={selectedSize}
          selectedImpact={persisted.impactItemId}
          onClose={() => setSelected({ kind: 'welcome', id: 'entry' })}
          onJoinBatch={joinBatch}
          onOpenShopify={openShopify}
          onSizeChange={setSelectedSize}
          onPlant={plantPlot}
          onWater={waterPlot}
          onClaimImpact={claimImpact}
          onSelectDistrict={selectDistrict}
          impactItems={impactItems}
        />
      ) : null}
      {!persisted.entered ? (
        <section className="nv-entry-card">
          <span>Live entry</span>
          <h1>Noochieverse Sneakerfarm</h1>
          <p>Our collective sneaker production is in process. Sneakers are planted, grown, harvested, together.</p>
          <button type="button" onClick={enterWorld}>Enter the Sneakerfarm</button>
        </section>
      ) : null}
      {persisted.joined && !persisted.plantedPlotId ? (
        <div className="nv-onboarding" role="status">
          <strong>You joined Batch #4</strong>
          <span>Click a glowing plot, then plant your sneaker seed.</span>
        </div>
      ) : null}
      <BottomCommandBar
        selected={selected}
        entered={persisted.entered}
        joined={persisted.joined}
        soundEnabled={soundEnabled}
        editMode={editMode}
        zoom={zoom}
        canPlant={canPlant}
        canWater={canWater}
        onEnter={enterWorld}
        onInspect={() => setSelected(selected)}
        onWalkHere={walkHere}
        onVisitShop={() => selectDistrict('shoebox-shop')}
        onJoinBatch={joinBatch}
        onPlant={() => plantPlot()}
        onWater={() => waterPlot()}
        onWatchFactory={() => selectDistrict('factory-tv')}
        onOpenFestival={() => selectDistrict('harvest-festival')}
        onOpenKarma={() => selectDistrict('carbon-killer')}
        onZoomIn={() => setZoom((current) => clamp(current + 0.1, MIN_ZOOM, MAX_ZOOM))}
        onZoomOut={() => setZoom((current) => clamp(current - 0.1, MIN_ZOOM, MAX_ZOOM))}
        onToggleSound={toggleSound}
        onToggleEdit={() => setEditMode((current) => !current)}
        onResetLayout={() => setLayouts(defaultLayouts)}
      />
    </main>
  )
}
