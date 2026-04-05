'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type RefObject, type WheelEvent as ReactWheelEvent } from 'react'
import type { Group } from 'three'
import {
  Box,
  Chip,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded'
import MyLocationRoundedIcon from '@mui/icons-material/MyLocationRounded'

export type PlannerMapCategory = 'structure' | 'vehicle' | 'nature' | 'prop' | 'landmark'

export interface PlannerMapBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface PlannerMapDistrict {
  id: string
  label: string
  subtitle: string
  centerX: number
  centerZ: number
  width: number
  height: number
  accent: string
}

export interface PlannerMapItem {
  id: string
  label: string
  category: PlannerMapCategory
  x: number
  y?: number
  z: number
  rotation: number
  size: number
  accent: string
  description: string
  importance: number
  hotspotId?: string
  assetUrl?: string
  sceneLayer?: 'primary' | 'detail' | 'landmark'
  colliderRadius?: number
  footprint: {
    width: number
    height: number
  }
}

export interface PlannerPlacementPreset {
  id: string
  label: string
  category: PlannerMapCategory
  assetUrl: string
  size: number
  rotation?: number
  accent: string
  description: string
  sceneLayer?: 'primary' | 'detail' | 'landmark'
  colliderRadius?: number
  footprint: {
    width: number
    height: number
  }
}

export interface PlannerMapHotspot {
  id: string
  title: string
  badge: string
  description: string
  x: number
  z: number
  radius: number
  accent: string
}

export interface PlannerWorldMapData {
  bounds: PlannerMapBounds
  districts: PlannerMapDistrict[]
  items: PlannerMapItem[]
  hotspots: PlannerMapHotspot[]
}

interface NoochieverseMap2DProps {
  world: PlannerWorldMapData
  activeHotspotId?: string | null
  selectedHotspotId?: string | null
  playerRef?: RefObject<Group | null>
  onHotspotSelect?: (hotspotId: string | null) => void
  onItemsChange?: (items: PlannerMapItem[]) => void
  placementLibrary?: PlannerPlacementPreset[]
}

interface Point {
  x: number
  y: number
}

type InspectTarget =
  | { kind: 'item'; data: PlannerMapItem }
  | { kind: 'hotspot'; data: PlannerMapHotspot }
  | null

const MIN_ZOOM = 3.5
const MAX_ZOOM = 28
const PADDING = 40

const LAYER_KEYS = ['districts', 'structures', 'nature', 'props', 'hotspots'] as const

type LayerKey = (typeof LAYER_KEYS)[number]
type LayerState = Record<LayerKey, boolean>

const INITIAL_LAYERS: LayerState = {
  districts: true,
  structures: true,
  nature: true,
  props: true,
  hotspots: true,
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function worldToScreen(x: number, z: number, pan: Point, zoom: number): Point {
  return { x: x * zoom + pan.x, y: z * zoom + pan.y }
}

function screenToWorld(x: number, y: number, pan: Point, zoom: number): Point {
  return { x: (x - pan.x) / zoom, y: (y - pan.y) / zoom }
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function alpha(hex: string, opacity: number) {
  const normalized = hex.replace('#', '')
  const source = normalized.length === 3
    ? normalized.split('').map((char) => char + char).join('')
    : normalized
  const value = clamp(Math.round(opacity * 255), 0, 255).toString(16).padStart(2, '0')
  return `#${source}${value}`
}

function nextPlannerId(prefix: string) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`
}

function hitOrientedRect(
  worldX: number,
  worldZ: number,
  item: PlannerMapItem,
) {
  const dx = worldX - item.x
  const dz = worldZ - item.z
  const cos = Math.cos(-item.rotation)
  const sin = Math.sin(-item.rotation)
  const lx = dx * cos - dz * sin
  const lz = dx * sin + dz * cos

  return (
    Math.abs(lx) <= item.footprint.width / 2 + 0.55
    && Math.abs(lz) <= item.footprint.height / 2 + 0.55
  )
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pan: Point,
  zoom: number,
) {
  const baseStep = zoom < 5 ? 10 : zoom < 10 ? 5 : 2
  const step = baseStep * zoom
  if (step < 10) return

  const offsetX = ((pan.x % step) + step) % step
  const offsetY = ((pan.y % step) + step) % step

  ctx.beginPath()
  ctx.strokeStyle = 'rgba(40, 30, 10, 0.05)'
  ctx.lineWidth = 1
  for (let x = offsetX; x <= width; x += step) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, height)
  }
  for (let y = offsetY; y <= height; y += step) {
    ctx.moveTo(0, y)
    ctx.lineTo(width, y)
  }
  ctx.stroke()
}

function drawDistrict(
  ctx: CanvasRenderingContext2D,
  district: PlannerMapDistrict,
  pan: Point,
  zoom: number,
  visible: boolean,
) {
  if (!visible) return
  const topLeft = worldToScreen(
    district.centerX - district.width / 2,
    district.centerZ - district.height / 2,
    pan,
    zoom,
  )
  const width = district.width * zoom
  const height = district.height * zoom

  roundedRect(ctx, topLeft.x, topLeft.y, width, height, 18)
  ctx.fillStyle = alpha(district.accent, 0.1)
  ctx.fill()
  ctx.strokeStyle = alpha(district.accent, 0.45)
  ctx.lineWidth = 1.35
  ctx.stroke()

  ctx.fillStyle = alpha(district.accent, 0.9)
  ctx.font = '700 11px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(district.label, topLeft.x + width / 2, topLeft.y + height / 2 - 8)

  ctx.fillStyle = 'rgba(17, 17, 17, 0.55)'
  ctx.font = '600 9px system-ui, sans-serif'
  ctx.fillText(district.subtitle, topLeft.x + width / 2, topLeft.y + height / 2 + 8)
}

function drawNatureDot(
  ctx: CanvasRenderingContext2D,
  item: PlannerMapItem,
  pan: Point,
  zoom: number,
  selected: boolean,
  hovered: boolean,
) {
  const point = worldToScreen(item.x, item.z, pan, zoom)
  const radius = clamp(item.size * zoom * 0.22, 2.8, hovered || selected ? 12 : 9)

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = hovered || selected ? alpha(item.accent, 0.85) : alpha(item.accent, 0.45)
  ctx.fill()

  if (hovered || selected) {
    ctx.lineWidth = 1.4
    ctx.strokeStyle = alpha(item.accent, 0.95)
    ctx.stroke()
  }
}

function drawStructure(
  ctx: CanvasRenderingContext2D,
  item: PlannerMapItem,
  pan: Point,
  zoom: number,
  selected: boolean,
  hovered: boolean,
) {
  const point = worldToScreen(item.x, item.z, pan, zoom)
  const width = item.footprint.width * zoom
  const height = item.footprint.height * zoom

  ctx.save()
  ctx.translate(point.x, point.y)
  ctx.rotate(item.rotation)
  roundedRect(ctx, -width / 2, -height / 2, width, height, Math.min(12, Math.max(5, width * 0.12)))
  ctx.fillStyle = selected
    ? alpha(item.accent, 0.85)
    : hovered
      ? alpha(item.accent, 0.72)
      : alpha(item.accent, 0.58)
  ctx.fill()

  ctx.lineWidth = selected ? 2.4 : hovered ? 2 : 1.3
  ctx.strokeStyle = selected ? '#111111' : alpha(item.accent, 0.95)
  ctx.stroke()

  if (item.category === 'vehicle') {
    ctx.beginPath()
    ctx.moveTo(-width * 0.22, -height / 2)
    ctx.lineTo(width * 0.22, -height / 2)
    ctx.lineTo(width * 0.34, -height * 0.08)
    ctx.lineTo(-width * 0.34, -height * 0.08)
    ctx.closePath()
    ctx.fillStyle = alpha('#111111', 0.2)
    ctx.fill()
  }

  ctx.restore()

  const showLabel = selected || hovered || zoom > 8.5 || item.importance >= 5
  if (showLabel) {
    ctx.fillStyle = '#111111'
    ctx.font = '700 10px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(item.label, point.x, point.y - height / 2 - 6)
  }
}

function drawLandmark(
  ctx: CanvasRenderingContext2D,
  item: PlannerMapItem,
  pan: Point,
  zoom: number,
  selected: boolean,
  hovered: boolean,
) {
  const point = worldToScreen(item.x, item.z, pan, zoom)
  const radius = clamp(item.size * zoom * 0.2, 8, 18)

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.fillStyle = alpha(item.accent, selected ? 0.8 : hovered ? 0.7 : 0.45)
  ctx.fill()

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius * 0.62, 0, Math.PI * 2)
  ctx.fillStyle = '#f5f2e8'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius * 0.26, 0, Math.PI * 2)
  ctx.fillStyle = item.accent
  ctx.fill()

  ctx.lineWidth = selected ? 2.4 : 1.6
  ctx.strokeStyle = selected ? '#111111' : alpha(item.accent, 0.95)
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#111111'
  ctx.font = '700 10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText(item.label, point.x, point.y - radius - 6)
}

function drawHotspot(
  ctx: CanvasRenderingContext2D,
  hotspot: PlannerMapHotspot,
  pan: Point,
  zoom: number,
  pulse: number,
  active: boolean,
  selected: boolean,
  visible: boolean,
) {
  if (!visible) return
  const point = worldToScreen(hotspot.x, hotspot.z, pan, zoom)
  const radius = clamp(hotspot.radius * zoom, 12, 40)
  const pulseScale = active || selected ? 1.08 + pulse * 0.08 : 1 + pulse * 0.04

  ctx.beginPath()
  ctx.arc(point.x, point.y, radius * pulseScale, 0, Math.PI * 2)
  ctx.strokeStyle = alpha(hotspot.accent, active || selected ? 0.95 : 0.55)
  ctx.lineWidth = active || selected ? 2.4 : 1.35
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(point.x, point.y, active || selected ? 5.4 : 4.2, 0, Math.PI * 2)
  ctx.fillStyle = hotspot.accent
  ctx.fill()

  if (active || selected || zoom > 8.5) {
    ctx.fillStyle = '#111111'
    ctx.font = '800 10px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    ctx.fillText(hotspot.title, point.x, point.y - radius - 7)
  }
}

function drawPlayerTrail(
  ctx: CanvasRenderingContext2D,
  trail: Point[],
  pan: Point,
  zoom: number,
) {
  if (trail.length < 2) return

  ctx.beginPath()
  trail.forEach((point, index) => {
    const screen = worldToScreen(point.x, point.y, pan, zoom)
    if (index === 0) ctx.moveTo(screen.x, screen.y)
    else ctx.lineTo(screen.x, screen.y)
  })
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.2)'
  ctx.lineWidth = clamp(zoom * 0.16, 1.5, 4)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

function drawRouteLine(
  ctx: CanvasRenderingContext2D,
  pose: { x: number; z: number; rotation: number } | null,
  hotspot: PlannerMapHotspot | null,
  pan: Point,
  zoom: number,
) {
  if (!pose || !hotspot) return
  const start = worldToScreen(pose.x, pose.z, pan, zoom)
  const end = worldToScreen(hotspot.x, hotspot.z, pan, zoom)

  ctx.save()
  ctx.setLineDash([8, 6])
  ctx.lineWidth = clamp(zoom * 0.12, 1.5, 3)
  ctx.strokeStyle = alpha(hotspot.accent, 0.75)
  ctx.beginPath()
  ctx.moveTo(start.x, start.y)
  ctx.lineTo(end.x, end.y)
  ctx.stroke()
  ctx.restore()
}

function drawPlayerViewCone(
  ctx: CanvasRenderingContext2D,
  pose: { x: number; z: number; rotation: number } | null,
  pan: Point,
  zoom: number,
) {
  if (!pose) return
  const point = worldToScreen(pose.x, pose.z, pan, zoom)
  const length = clamp(zoom * 4.2, 28, 72)
  const spread = Math.PI / 5.4

  ctx.save()
  ctx.translate(point.x, point.y)
  ctx.rotate(pose.rotation)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, length, -spread, spread)
  ctx.closePath()
  ctx.fillStyle = 'rgba(17, 17, 17, 0.08)'
  ctx.fill()
  ctx.restore()
}

function findDistrictForPoint(districts: PlannerMapDistrict[], x: number, z: number) {
  return districts.find((district) => (
    x >= district.centerX - district.width / 2
    && x <= district.centerX + district.width / 2
    && z >= district.centerZ - district.height / 2
    && z <= district.centerZ + district.height / 2
  )) ?? null
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  pose: { x: number; z: number; rotation: number } | null,
  pan: Point,
  zoom: number,
) {
  if (!pose) return
  const point = worldToScreen(pose.x, pose.z, pan, zoom)
  const radius = clamp(zoom * 0.55, 7, 11)

  ctx.save()
  ctx.translate(point.x, point.y)
  ctx.rotate(pose.rotation)

  ctx.beginPath()
  ctx.moveTo(0, -radius)
  ctx.lineTo(radius * 0.64, radius)
  ctx.lineTo(0, radius * 0.42)
  ctx.lineTo(-radius * 0.64, radius)
  ctx.closePath()
  ctx.fillStyle = '#111111'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(0, 0, radius * 0.34, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  ctx.restore()
}

function drawNorthAndScale(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  zoom: number,
) {
  const northX = width - 30
  const northY = 28

  ctx.fillStyle = '#111111'
  ctx.font = '800 10px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText('N', northX, northY - 11)

  ctx.beginPath()
  ctx.moveTo(northX, northY - 8)
  ctx.lineTo(northX + 5, northY + 3)
  ctx.lineTo(northX - 5, northY + 3)
  ctx.closePath()
  ctx.fill()

  const units = zoom > 12 ? 5 : 10
  const pixels = units * zoom
  const scaleX = width - pixels - 26
  const scaleY = height - 22
  ctx.lineWidth = 2
  ctx.strokeStyle = '#111111'
  ctx.beginPath()
  ctx.moveTo(scaleX, scaleY)
  ctx.lineTo(scaleX + pixels, scaleY)
  ctx.moveTo(scaleX, scaleY - 4)
  ctx.lineTo(scaleX, scaleY + 4)
  ctx.moveTo(scaleX + pixels, scaleY - 4)
  ctx.lineTo(scaleX + pixels, scaleY + 4)
  ctx.stroke()

  ctx.font = '700 9px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'bottom'
  ctx.fillText(`${units} world units`, scaleX + pixels / 2, scaleY - 6)
}

export function NoochieverseMap2D({
  world,
  activeHotspotId = null,
  selectedHotspotId = null,
  playerRef,
  onHotspotSelect,
  onItemsChange,
  placementLibrary = [],
}: NoochieverseMap2DProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const panRef = useRef<Point>({ x: 0, y: 0 })
  const zoomRef = useRef(1)
  const dragStartRef = useRef<Point | null>(null)
  const dragModeRef = useRef<'pan' | 'move-item' | null>(null)
  const dragWorldStartRef = useRef<Point | null>(null)
  const draggedItemStartRef = useRef<PlannerMapItem | null>(null)
  const panStartRef = useRef<Point>({ x: 0, y: 0 })
  const interactionMovedRef = useRef(false)
  const playerPoseRef = useRef<{ x: number; z: number; rotation: number } | null>(null)
  const playerTrailRef = useRef<Point[]>([])
  const lastTrailPointRef = useRef<Point | null>(null)
  const lastHudPoseRef = useRef<{ x: number; z: number; rotation: number } | null>(null)
  const manualViewRef = useRef(false)

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 })
  const [displayZoom, setDisplayZoom] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [followPlayer, setFollowPlayer] = useState(false)
  const [showTrail, setShowTrail] = useState(true)
  const [placementPresetId, setPlacementPresetId] = useState<string | null>(null)
  const [playerSnapshot, setPlayerSnapshot] = useState<{ x: number; z: number; rotation: number } | null>(null)
  const [layers, setLayers] = useState<LayerState>(INITIAL_LAYERS)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const itemById = useMemo(
    () => Object.fromEntries(world.items.map((item) => [item.id, item])) as Record<string, PlannerMapItem>,
    [world.items],
  )
  const hotspotById = useMemo(
    () => Object.fromEntries(world.hotspots.map((hotspot) => [hotspot.id, hotspot])) as Record<string, PlannerMapHotspot>,
    [world.hotspots],
  )
  const placementPresetById = useMemo(
    () => Object.fromEntries(placementLibrary.map((preset) => [preset.id, preset])) as Record<string, PlannerPlacementPreset>,
    [placementLibrary],
  )
  const defaultGroundY = useMemo(() => {
    const samples = world.items
      .map((item) => item.y)
      .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))

    if (samples.length === 0) return 0
    return samples.reduce((sum, value) => sum + value, 0) / samples.length
  }, [world.items])

  const resolveTarget = useCallback((key: string | null): InspectTarget => {
    if (!key) return null
    if (key.startsWith('item:')) {
      const item = itemById[key.slice(5)]
      return item ? { kind: 'item', data: item } : null
    }
    if (key.startsWith('hotspot:')) {
      const hotspot = hotspotById[key.slice(8)]
      return hotspot ? { kind: 'hotspot', data: hotspot } : null
    }
    return null
  }, [hotspotById, itemById])

  const derivedSelectedKey = selectedKey ?? (selectedHotspotId ? `hotspot:${selectedHotspotId}` : null)
  const derivedSelectedTarget = resolveTarget(derivedSelectedKey)
  const selectedItem = derivedSelectedTarget?.kind === 'item' ? derivedSelectedTarget.data : null
  const inspectTarget = derivedSelectedTarget ?? resolveTarget(hoveredKey)
  const syncedHotspotId = derivedSelectedTarget?.kind === 'hotspot'
    ? derivedSelectedTarget.data.id
    : derivedSelectedTarget?.kind === 'item'
      ? (derivedSelectedTarget.data.hotspotId ?? selectedHotspotId)
      : selectedHotspotId
  const syncedHotspot = syncedHotspotId ? hotspotById[syncedHotspotId] ?? null : null
  const currentDistrict = useMemo(
    () => (playerSnapshot ? findDistrictForPoint(world.districts, playerSnapshot.x, playerSnapshot.z) : null),
    [playerSnapshot, world.districts],
  )
  const routeDistance = useMemo(
    () => (playerSnapshot && syncedHotspot ? Math.hypot(syncedHotspot.x - playerSnapshot.x, syncedHotspot.z - playerSnapshot.z) : null),
    [playerSnapshot, syncedHotspot],
  )

  useEffect(() => {
    if (selectedHotspotId) {
      setSelectedKey((current) => (current?.startsWith('item:') ? current : `hotspot:${selectedHotspotId}`))
      return
    }

    setSelectedKey((current) => (current?.startsWith('hotspot:') ? null : current))
  }, [selectedHotspotId])

  const fitToWorld = useCallback(() => {
    const { width, height } = canvasSize
    if (!width || !height) return

    const boundsWidth = world.bounds.maxX - world.bounds.minX
    const boundsHeight = world.bounds.maxZ - world.bounds.minZ
    const nextZoom = clamp(
      Math.min((width - PADDING * 2) / boundsWidth, (height - PADDING * 2) / boundsHeight),
      MIN_ZOOM,
      MAX_ZOOM,
    )

    zoomRef.current = nextZoom
    panRef.current = {
      x: PADDING + (width - PADDING * 2 - boundsWidth * nextZoom) / 2 - world.bounds.minX * nextZoom,
      y: PADDING + (height - PADDING * 2 - boundsHeight * nextZoom) / 2 - world.bounds.minZ * nextZoom,
    }
    setDisplayZoom(nextZoom)
    manualViewRef.current = false
  }, [canvasSize, world.bounds])

  const centerOnWorldPoint = useCallback((x: number, z: number) => {
    const { width, height } = canvasSize
    if (!width || !height) return

    panRef.current = {
      x: width / 2 - x * zoomRef.current,
      y: height / 2 - z * zoomRef.current,
    }
  }, [canvasSize])

  const applyItemsChange = useCallback((nextItems: PlannerMapItem[]) => {
    onItemsChange?.(nextItems)
  }, [onItemsChange])

  const updateItemById = useCallback((itemId: string, updater: (item: PlannerMapItem) => PlannerMapItem) => {
    if (!onItemsChange) return
    applyItemsChange(world.items.map((item) => (item.id === itemId ? updater(item) : item)))
  }, [applyItemsChange, onItemsChange, world.items])

  const placeItemAtPoint = useCallback((point: Point) => {
    if (!placementPresetId || !onItemsChange) return false
    const preset = placementPresetById[placementPresetId]
    if (!preset) return false

    const worldPoint = screenToWorld(point.x, point.y, panRef.current, zoomRef.current)
    const nextItem: PlannerMapItem = {
      id: nextPlannerId(preset.id),
      label: preset.label,
      category: preset.category,
      x: worldPoint.x,
      y: defaultGroundY,
      z: worldPoint.y,
      rotation: preset.rotation ?? 0,
      size: preset.size,
      accent: preset.accent,
      description: preset.description,
      importance: preset.category === 'landmark' ? 5 : preset.category === 'structure' || preset.category === 'vehicle' ? 4 : 2,
      assetUrl: preset.assetUrl,
      sceneLayer: preset.sceneLayer ?? 'primary',
      colliderRadius: preset.colliderRadius,
      footprint: { ...preset.footprint },
    }

    applyItemsChange([...world.items, nextItem])
    setSelectedKey(`item:${nextItem.id}`)
    onHotspotSelect?.(null)
    return true
  }, [applyItemsChange, defaultGroundY, onHotspotSelect, onItemsChange, placementPresetById, placementPresetId, world.items])

  useEffect(() => {
    if (!selectedHotspotId || followPlayer || isDragging) return
    const hotspot = hotspotById[selectedHotspotId]
    if (!hotspot) return
    centerOnWorldPoint(hotspot.x, hotspot.z)
  }, [centerOnWorldPoint, followPlayer, hotspotById, isDragging, selectedHotspotId])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const width = Math.max(0, Math.floor(entry.contentRect.width))
      const height = Math.max(0, Math.floor(entry.contentRect.height))
      setCanvasSize({ width, height })

      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = window.devicePixelRatio || 1
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
    })

    resizeObserver.observe(container)
    return () => resizeObserver.disconnect()
  }, [])

  useEffect(() => {
    if (!canvasSize.width || !canvasSize.height) return
    if (!manualViewRef.current) fitToWorld()
  }, [canvasSize, fitToWorld])

  const pickTarget = useCallback((screen: Point): string | null => {
    const worldPoint = screenToWorld(screen.x, screen.y, panRef.current, zoomRef.current)

    // Items are checked first so precise targets win over large hotspot zones
    const orderedItems = [...world.items].sort((a, b) => b.importance - a.importance)
    const hitExtra = Math.max(3.5 / zoomRef.current, 0.8)
    for (const item of orderedItems) {
      if (item.category === 'nature' && !layers.nature) continue
      if ((item.category === 'prop' || item.category === 'landmark') && !layers.props) continue
      if ((item.category === 'structure' || item.category === 'vehicle') && !layers.structures) continue

      if (item.category === 'structure' || item.category === 'vehicle') {
        if (hitOrientedRect(worldPoint.x, worldPoint.y, item)) return `item:${item.id}`
      } else {
        const radius = Math.max(item.size * 0.65 + hitExtra, item.category === 'landmark' ? 4.5 : 2.2)
        if (Math.hypot(worldPoint.x - item.x, worldPoint.y - item.z) <= radius) return `item:${item.id}`
      }
    }

    if (layers.hotspots) {
      const hotspotMatch = [...world.hotspots].reverse().find((hotspot) => (
        Math.hypot(worldPoint.x - hotspot.x, worldPoint.y - hotspot.z) <= Math.max(hotspot.radius, 2.4)
      ))
      if (hotspotMatch) return `hotspot:${hotspotMatch.id}`
    }

    return null
  }, [layers, world.hotspots, world.items])

  const redraw = useCallback((time = 0) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const width = canvas.width / dpr
    const height = canvas.height / dpr

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#f5f2ea'
    ctx.fillRect(0, 0, width, height)

    drawGrid(ctx, width, height, panRef.current, zoomRef.current)

    const pulse = (Math.sin(time * 0.0034) + 1) / 2

    if (showTrail) {
      drawPlayerTrail(ctx, playerTrailRef.current, panRef.current, zoomRef.current)
    }

    drawRouteLine(ctx, playerPoseRef.current, syncedHotspot, panRef.current, zoomRef.current)
    drawPlayerViewCone(ctx, playerPoseRef.current, panRef.current, zoomRef.current)

    if (layers.districts) {
      world.districts.forEach((district) => {
        drawDistrict(ctx, district, panRef.current, zoomRef.current, true)
      })

      const connectorStroke = [
        ['base', 'connector-west'],
        ['connector-west', 'second'],
        ['second', 'connector-east'],
        ['connector-east', 'third'],
        ['base', 'upper-grove'],
      ] as const
      ctx.setLineDash([6, 8])
      ctx.lineWidth = 1.2
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.18)'
      connectorStroke.forEach(([fromId, toId]) => {
        const from = world.districts.find((district) => district.id === fromId)
        const to = world.districts.find((district) => district.id === toId)
        if (!from || !to) return
        const start = worldToScreen(from.centerX, from.centerZ, panRef.current, zoomRef.current)
        const end = worldToScreen(to.centerX, to.centerZ, panRef.current, zoomRef.current)
        ctx.beginPath()
        ctx.moveTo(start.x, start.y)
        ctx.lineTo(end.x, end.y)
        ctx.stroke()
      })
      ctx.setLineDash([])
    }

    const selectedHotspotKey = selectedHotspotId ? `hotspot:${selectedHotspotId}` : null

    world.items
      .filter((item) => item.category === 'nature')
      .forEach((item) => {
        if (!layers.nature) return
        drawNatureDot(ctx, item, panRef.current, zoomRef.current, selectedKey === `item:${item.id}`, hoveredKey === `item:${item.id}`)
      })

    world.items
      .filter((item) => item.category === 'prop')
      .forEach((item) => {
        if (!layers.props) return
        drawNatureDot(ctx, item, panRef.current, zoomRef.current, selectedKey === `item:${item.id}`, hoveredKey === `item:${item.id}`)
      })

    world.items
      .filter((item) => item.category === 'structure' || item.category === 'vehicle')
      .forEach((item) => {
        if (!layers.structures) return
        drawStructure(ctx, item, panRef.current, zoomRef.current, selectedKey === `item:${item.id}`, hoveredKey === `item:${item.id}`)
      })

    world.items
      .filter((item) => item.category === 'landmark')
      .forEach((item) => {
        if (!layers.props) return
        drawLandmark(ctx, item, panRef.current, zoomRef.current, selectedKey === `item:${item.id}`, hoveredKey === `item:${item.id}`)
      })

    world.hotspots.forEach((hotspot) => {
      drawHotspot(
        ctx,
        hotspot,
        panRef.current,
        zoomRef.current,
        pulse,
        activeHotspotId === hotspot.id,
        selectedHotspotKey === `hotspot:${hotspot.id}` || selectedKey === `hotspot:${hotspot.id}`,
        layers.hotspots,
      )
    })

    drawPlayer(ctx, playerPoseRef.current, panRef.current, zoomRef.current)
    drawNorthAndScale(ctx, width, height, zoomRef.current)

    ctx.restore()
  }, [activeHotspotId, hoveredKey, layers, selectedHotspotId, selectedKey, showTrail, syncedHotspot, world.districts, world.hotspots, world.items])

  useEffect(() => {
    redraw()
  }, [redraw, canvasSize, displayZoom])

  useEffect(() => {
    let frame = 0
    const animate = (time: number) => {
      const player = playerRef?.current
      if (player) {
        const nextPose = {
          x: player.position.x,
          z: player.position.z,
          rotation: player.rotation.y,
        }

        playerPoseRef.current = nextPose

        const lastTrailPoint = lastTrailPointRef.current
        if (!lastTrailPoint || Math.hypot(nextPose.x - lastTrailPoint.x, nextPose.z - lastTrailPoint.y) > 0.8) {
          lastTrailPointRef.current = { x: nextPose.x, y: nextPose.z }
          playerTrailRef.current = [...playerTrailRef.current.slice(-159), { x: nextPose.x, y: nextPose.z }]
        }

        if (followPlayer && canvasSize.width && canvasSize.height) {
          const targetPan = {
            x: canvasSize.width / 2 - nextPose.x * zoomRef.current,
            y: canvasSize.height / 2 - nextPose.z * zoomRef.current,
          }
          panRef.current = {
            x: panRef.current.x + (targetPan.x - panRef.current.x) * 0.18,
            y: panRef.current.y + (targetPan.y - panRef.current.y) * 0.18,
          }
        }

        const lastHudPose = lastHudPoseRef.current
        if (
          !lastHudPose
          || Math.hypot(nextPose.x - lastHudPose.x, nextPose.z - lastHudPose.z) > 0.6
          || Math.abs(nextPose.rotation - lastHudPose.rotation) > 0.14
        ) {
          lastHudPoseRef.current = nextPose
          setPlayerSnapshot(nextPose)
        }
      }
      redraw(time)
      frame = window.requestAnimationFrame(animate)
    }
    frame = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frame)
  }, [canvasSize.height, canvasSize.width, followPlayer, playerRef, redraw])

  const getScreenPoint = (event: ReactMouseEvent | MouseEvent): Point => {
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const handlePointerDown = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = getScreenPoint(event)

    if (placeItemAtPoint(point)) {
      return
    }

    const pickedKey = pickTarget(point)
    dragStartRef.current = point
    panStartRef.current = { ...panRef.current }
    interactionMovedRef.current = false
    dragModeRef.current = 'pan'

    if (pickedKey?.startsWith('item:') && onItemsChange) {
      const draggedItem = world.items.find((item) => item.id === pickedKey.slice(5))
      if (draggedItem) {
        dragModeRef.current = 'move-item'
        dragWorldStartRef.current = screenToWorld(point.x, point.y, panRef.current, zoomRef.current)
        draggedItemStartRef.current = draggedItem
        setSelectedKey(pickedKey)
        onHotspotSelect?.(draggedItem.hotspotId ?? null)
      }
    }

    setIsDragging(true)
  }

  const handlePointerMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = getScreenPoint(event)

    if (dragStartRef.current) {
      const dx = point.x - dragStartRef.current.x
      const dy = point.y - dragStartRef.current.y
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) interactionMovedRef.current = true

      if (dragModeRef.current === 'move-item' && draggedItemStartRef.current && dragWorldStartRef.current && onItemsChange) {
        const worldPoint = screenToWorld(point.x, point.y, panRef.current, zoomRef.current)
        const origin = draggedItemStartRef.current
        const startWorld = dragWorldStartRef.current
        const nextX = origin.x + (worldPoint.x - startWorld.x)
        const nextZ = origin.z + (worldPoint.y - startWorld.y)

        updateItemById(origin.id, (item) => ({
          ...item,
          x: nextX,
          z: nextZ,
        }))
        redraw()
        return
      }

      panRef.current = { x: panStartRef.current.x + dx, y: panStartRef.current.y + dy }
      manualViewRef.current = true
      setFollowPlayer(false)
      redraw()
      return
    }

    const nextHovered = pickTarget(point)
    setHoveredKey((current) => (current === nextHovered ? current : nextHovered))
  }

  const handlePointerUp = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = getScreenPoint(event)
    if (!interactionMovedRef.current) {
      const nextSelectedKey = pickTarget(point)
      setSelectedKey(nextSelectedKey)

      const nextTarget = resolveTarget(nextSelectedKey)
      const nextHotspotId = nextTarget?.kind === 'hotspot'
        ? nextTarget.data.id
        : nextTarget?.kind === 'item'
          ? (nextTarget.data.hotspotId ?? null)
          : null

      onHotspotSelect?.(nextHotspotId)

      if (!followPlayer && nextHotspotId) {
        const hotspot = hotspotById[nextHotspotId]
        if (hotspot) centerOnWorldPoint(hotspot.x, hotspot.z)
      }
    }
    dragStartRef.current = null
    dragModeRef.current = null
    dragWorldStartRef.current = null
    draggedItemStartRef.current = null
    setIsDragging(false)
  }

  const handlePointerLeave = () => {
    dragStartRef.current = null
    dragModeRef.current = null
    dragWorldStartRef.current = null
    draggedItemStartRef.current = null
    setIsDragging(false)
    setHoveredKey(null)
  }

  const handleWheel = (event: ReactWheelEvent<HTMLCanvasElement>) => {
    event.preventDefault()
    const point = getScreenPoint(event)
    const nextZoom = clamp(
      zoomRef.current * (event.nativeEvent.deltaY < 0 ? 1.08 : 0.92),
      MIN_ZOOM,
      MAX_ZOOM,
    )
    const worldBefore = screenToWorld(point.x, point.y, panRef.current, zoomRef.current)
    zoomRef.current = nextZoom
    panRef.current = {
      x: point.x - worldBefore.x * nextZoom,
      y: point.y - worldBefore.y * nextZoom,
    }
    manualViewRef.current = true
    setFollowPlayer(false)
    setDisplayZoom(nextZoom)
    redraw()
  }

  const toggleLayer = (key: LayerKey) => {
    setLayers((current) => ({ ...current, [key]: !current[key] }))
  }

  const highlightedHotspotTitle = activeHotspotId ? hotspotById[activeHotspotId]?.title : null
  const inspectLinkedHotspot = inspectTarget?.kind === 'item' && inspectTarget.data.hotspotId
    ? hotspotById[inspectTarget.data.hotspotId] ?? null
    : inspectTarget?.kind === 'hotspot'
      ? inspectTarget.data
      : null

  return (
    <Box ref={containerRef} sx={{ position: 'relative', width: '100%', height: '100%', bgcolor: '#f5f2ea', overflow: 'hidden' }}>
      <Box
        component="canvas"
        ref={canvasRef}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerLeave}
        onWheel={handleWheel}
        tabIndex={0}
        sx={{
          display: 'block',
          width: '100%',
          height: '100%',
          cursor: placementPresetId ? 'copy' : isDragging ? 'grabbing' : (hoveredKey?.startsWith('item:') && onItemsChange) ? 'move' : 'grab',
          outline: 'none',
        }}
      />

      <Box sx={{ position: 'absolute', top: 14, left: 14, right: 14, zIndex: 5, pointerEvents: 'none' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1.2}>
          <Box sx={{
            pointerEvents: 'auto',
            bgcolor: 'rgba(255,255,255,0.92)',
            border: '1px solid rgba(0,0,0,0.1)',
            borderRadius: 2,
            backdropFilter: 'blur(16px)',
            boxShadow: '0 8px 26px rgba(0,0,0,0.08)',
            px: 1.4,
            py: 1,
            maxWidth: 360,
          }}>
            <Stack spacing={0.55}>
              <Stack direction="row" spacing={0.8} alignItems="center">
                <ExploreRoundedIcon sx={{ fontSize: 15, color: '#111' }} />
                <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.2, textTransform: 'uppercase', fontSize: '0.62rem', color: '#111' }}>
                  Actual 2D World Map
                </Typography>
              </Stack>
              <Typography variant="caption" sx={{ color: 'rgba(17,17,17,0.62)', fontSize: '0.68rem', lineHeight: 1.45 }}>
                Real NOOCHIEVERSE top-down layout with districts, landmarks, structures, props, nature clusters, hotspots, and a live player marker.
              </Typography>
              <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                <Chip size="small" label={`${world.items.length} map objects`} sx={{ height: 20, fontWeight: 700, fontSize: '0.58rem' }} />
                <Chip size="small" label={`${world.hotspots.length} hotspots`} sx={{ height: 20, fontWeight: 700, fontSize: '0.58rem' }} />
                <Chip size="small" label={`${Math.round(displayZoom)} px/u`} sx={{ height: 20, fontWeight: 700, fontSize: '0.58rem' }} />
                {currentDistrict && (
                  <Chip size="small" label={`District: ${currentDistrict.label}`} sx={{ height: 20, fontWeight: 800, fontSize: '0.58rem', bgcolor: 'rgba(0,0,0,0.06)' }} />
                )}
                {routeDistance !== null && syncedHotspot && (
                  <Chip size="small" label={`Route to ${syncedHotspot.title}: ${routeDistance.toFixed(1)}u`} sx={{ height: 20, fontWeight: 800, fontSize: '0.58rem', bgcolor: alpha(syncedHotspot.accent, 0.18) }} />
                )}
                {highlightedHotspotTitle && (
                  <Chip
                    size="small"
                    label={`Nearby in 3D: ${highlightedHotspotTitle}`}
                    sx={{ height: 20, fontWeight: 800, fontSize: '0.58rem', bgcolor: '#111', color: '#fff' }}
                  />
                )}
              </Stack>
            </Stack>
          </Box>

          <Stack spacing={0.8} sx={{ pointerEvents: 'auto' }}>
            <Box sx={{
              bgcolor: 'rgba(255,255,255,0.92)',
              border: '1px solid rgba(0,0,0,0.1)',
              borderRadius: 2,
              backdropFilter: 'blur(16px)',
              boxShadow: '0 8px 26px rgba(0,0,0,0.08)',
              px: 1,
              py: 0.8,
            }}>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {([
                  ['districts', 'Zones'],
                  ['structures', 'Buildings'],
                  ['nature', 'Nature'],
                  ['props', 'Props'],
                  ['hotspots', 'Hotspots'],
                ] as const).map(([key, label]) => (
                  <Chip
                    key={key}
                    size="small"
                    label={label}
                    onClick={() => toggleLayer(key)}
                    sx={{
                      height: 22,
                      fontSize: '0.6rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      bgcolor: layers[key] ? '#111' : 'rgba(0,0,0,0.06)',
                      color: layers[key] ? '#fff' : '#444',
                      '&:hover': { bgcolor: layers[key] ? '#111' : 'rgba(0,0,0,0.1)' },
                    }}
                  />
                ))}
              </Stack>
            </Box>

            <Box sx={{
              bgcolor: 'rgba(255,255,255,0.92)',
              border: '1px solid rgba(0,0,0,0.1)',
              borderRadius: 2,
              backdropFilter: 'blur(16px)',
              boxShadow: '0 8px 26px rgba(0,0,0,0.08)',
              px: 1,
              py: 0.8,
            }}>
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                <Chip
                  size="small"
                  label={followPlayer ? 'Following player' : 'Follow player'}
                  onClick={() => {
                    setFollowPlayer((value) => {
                      const next = !value
                      if (next && playerPoseRef.current) {
                        centerOnWorldPoint(playerPoseRef.current.x, playerPoseRef.current.z)
                      }
                      return next
                    })
                  }}
                  sx={{
                    height: 22,
                    fontSize: '0.6rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    bgcolor: followPlayer ? '#111' : 'rgba(0,0,0,0.06)',
                    color: followPlayer ? '#fff' : '#444',
                  }}
                />
                <Chip
                  size="small"
                  label={showTrail ? 'Trail on' : 'Trail off'}
                  onClick={() => setShowTrail((value) => !value)}
                  sx={{
                    height: 22,
                    fontSize: '0.6rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    bgcolor: showTrail ? '#111' : 'rgba(0,0,0,0.06)',
                    color: showTrail ? '#fff' : '#444',
                  }}
                />
              </Stack>
            </Box>

            {placementLibrary.length > 0 && (
              <Box sx={{
                bgcolor: 'rgba(255,255,255,0.92)',
                border: '1px solid rgba(0,0,0,0.1)',
                borderRadius: 2,
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 26px rgba(0,0,0,0.08)',
                px: 1,
                py: 0.8,
                maxWidth: 330,
              }}>
                <Stack spacing={0.55}>
                  <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1, textTransform: 'uppercase', fontSize: '0.56rem', color: 'rgba(17,17,17,0.55)' }}>
                    Place models in 2D → sync to 3D
                  </Typography>
                  <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                    {placementLibrary.map((preset) => (
                      <Chip
                        key={preset.id}
                        size="small"
                        label={preset.label}
                        onClick={() => setPlacementPresetId((current) => current === preset.id ? null : preset.id)}
                        sx={{
                          height: 22,
                          fontSize: '0.6rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          bgcolor: placementPresetId === preset.id ? '#111' : 'rgba(0,0,0,0.06)',
                          color: placementPresetId === preset.id ? '#fff' : '#444',
                        }}
                      />
                    ))}
                    {placementPresetId && (
                      <Chip
                        size="small"
                        label="Cancel place"
                        onClick={() => setPlacementPresetId(null)}
                        sx={{
                          height: 22,
                          fontSize: '0.6rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          bgcolor: '#d32f2f',
                          color: '#fff',
                        }}
                      />
                    )}
                  </Stack>
                </Stack>
              </Box>
            )}

            <Tooltip title="Fit map to world" placement="left">
              <IconButton
                onClick={() => {
                  setFollowPlayer(false)
                  setSelectedKey(null)
                  setPlacementPresetId(null)
                  onHotspotSelect?.(null)
                  fitToWorld()
                  redraw()
                }}
                sx={{
                  alignSelf: 'flex-end',
                  bgcolor: 'rgba(255,255,255,0.92)',
                  border: '1px solid rgba(0,0,0,0.1)',
                  borderRadius: 1.5,
                  boxShadow: '0 8px 26px rgba(0,0,0,0.08)',
                  '&:hover': { bgcolor: '#fff' },
                }}
              >
                <CenterFocusStrongRoundedIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </Box>

      <Box sx={{ position: 'absolute', right: 14, bottom: 14, zIndex: 5, pointerEvents: 'none' }}>
        <Box sx={{
          bgcolor: 'rgba(255,255,255,0.9)',
          border: '1px solid rgba(0,0,0,0.08)',
          borderRadius: 1.5,
          px: 1.1,
          py: 0.8,
          minWidth: 168,
          boxShadow: '0 8px 24px rgba(0,0,0,0.08)',
        }}>
          <Stack spacing={0.45}>
            <Stack direction="row" spacing={0.55} alignItems="center">
              <MyLocationRoundedIcon sx={{ fontSize: 13, color: '#111' }} />
              <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.6rem', letterSpacing: 1, textTransform: 'uppercase', color: '#111' }}>
                Map controls
              </Typography>
            </Stack>
            <Typography variant="caption" sx={{ fontSize: '0.64rem', color: 'rgba(17,17,17,0.62)', lineHeight: 1.5 }}>
              {placementPresetId
                ? `Click anywhere to place ${placementPresetById[placementPresetId]?.label ?? 'the selected asset'} in both 2D and 3D.`
                : 'Drag selected items to move them · Scroll to zoom · Click hotspots or linked buildings to sync the 3D detail panel.'}
            </Typography>
          </Stack>
        </Box>
      </Box>

      {inspectTarget && (
        <Box sx={{ position: 'absolute', left: 14, bottom: 14, zIndex: 5, maxWidth: 360, pointerEvents: 'auto' }}>
          <Box sx={{
            bgcolor: 'rgba(17,17,17,0.9)',
            color: '#fff',
            borderRadius: 2,
            border: '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(18px)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.2)',
            p: 1.5,
          }}>
            <Stack spacing={1}>
              <Stack direction="row" spacing={0.8} alignItems="center" justifyContent="space-between">
                <Stack spacing={0.25}>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.58rem', fontWeight: 900, letterSpacing: 1, textTransform: 'uppercase' }}>
                    {inspectTarget.kind === 'hotspot' ? 'Hotspot' : inspectTarget.data.category}
                  </Typography>
                  <Typography variant="subtitle2" sx={{ fontWeight: 900, fontSize: '0.92rem' }}>
                    {inspectTarget.kind === 'hotspot' ? inspectTarget.data.title : inspectTarget.data.label}
                  </Typography>
                </Stack>
                <Chip
                  size="small"
                  label={inspectTarget.kind === 'hotspot' ? inspectTarget.data.badge : inspectTarget.data.category}
                  sx={{
                    height: 22,
                    textTransform: 'capitalize',
                    fontWeight: 800,
                    bgcolor: inspectTarget.kind === 'hotspot' ? inspectTarget.data.accent : inspectTarget.data.accent,
                    color: '#111',
                  }}
                />
              </Stack>

              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.78)', fontSize: '0.72rem', lineHeight: 1.6 }}>
                {inspectTarget.data.description}
              </Typography>

              {inspectLinkedHotspot && (
                <Chip
                  size="small"
                  label={`Synced with 3D hotspot: ${inspectLinkedHotspot.title}`}
                  sx={{
                    alignSelf: 'flex-start',
                    height: 22,
                    fontSize: '0.58rem',
                    fontWeight: 900,
                    bgcolor: inspectLinkedHotspot.accent,
                    color: '#111',
                  }}
                />
              )}

              <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />

              {inspectTarget.kind === 'hotspot' ? (
                <Stack direction="row" spacing={0.7} flexWrap="wrap" useFlexGap>
                  <Chip size="small" label={`radius ${inspectTarget.data.radius.toFixed(1)}`} sx={{ height: 20, fontSize: '0.58rem', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 800 }} />
                  <Chip size="small" label={`x ${inspectTarget.data.x.toFixed(1)}`} sx={{ height: 20, fontSize: '0.58rem', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 800 }} />
                  <Chip size="small" label={`z ${inspectTarget.data.z.toFixed(1)}`} sx={{ height: 20, fontSize: '0.58rem', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 800 }} />
                </Stack>
              ) : (
                <Stack direction="row" spacing={0.7} flexWrap="wrap" useFlexGap>
                  <Chip size="small" label={`x ${inspectTarget.data.x.toFixed(1)}`} sx={{ height: 20, fontSize: '0.58rem', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 800 }} />
                  <Chip size="small" label={`z ${inspectTarget.data.z.toFixed(1)}`} sx={{ height: 20, fontSize: '0.58rem', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 800 }} />
                  <Chip size="small" label={`${inspectTarget.data.footprint.width.toFixed(1)} × ${inspectTarget.data.footprint.height.toFixed(1)}`} sx={{ height: 20, fontSize: '0.58rem', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 800 }} />
                </Stack>
              )}

              {selectedItem && inspectTarget.kind === 'item' && selectedItem.id === inspectTarget.data.id && onItemsChange && (
                <>
                  <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
                  <Stack spacing={0.7}>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.58rem', fontWeight: 900, letterSpacing: 1, textTransform: 'uppercase' }}>
                      Edit selected model
                    </Typography>
                    <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
                      <Chip
                        size="small"
                        label="Rotate -15°"
                        onClick={() => updateItemById(selectedItem.id, (item) => ({ ...item, rotation: item.rotation - Math.PI / 12 }))}
                        sx={{ height: 22, fontSize: '0.58rem', fontWeight: 800, cursor: 'pointer', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' }}
                      />
                      <Chip
                        size="small"
                        label="Rotate +15°"
                        onClick={() => updateItemById(selectedItem.id, (item) => ({ ...item, rotation: item.rotation + Math.PI / 12 }))}
                        sx={{ height: 22, fontSize: '0.58rem', fontWeight: 800, cursor: 'pointer', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' }}
                      />
                      <Chip
                        size="small"
                        label="Scale -10%"
                        onClick={() => updateItemById(selectedItem.id, (item) => {
                          const factor = 0.9
                          return {
                            ...item,
                            size: Math.max(0.3, item.size * factor),
                            footprint: { width: item.footprint.width * factor, height: item.footprint.height * factor },
                            colliderRadius: item.colliderRadius ? item.colliderRadius * factor : item.colliderRadius,
                          }
                        })}
                        sx={{ height: 22, fontSize: '0.58rem', fontWeight: 800, cursor: 'pointer', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' }}
                      />
                      <Chip
                        size="small"
                        label="Scale +10%"
                        onClick={() => updateItemById(selectedItem.id, (item) => {
                          const factor = 1.1
                          return {
                            ...item,
                            size: Math.min(40, item.size * factor),
                            footprint: { width: item.footprint.width * factor, height: item.footprint.height * factor },
                            colliderRadius: item.colliderRadius ? item.colliderRadius * factor : item.colliderRadius,
                          }
                        })}
                        sx={{ height: 22, fontSize: '0.58rem', fontWeight: 800, cursor: 'pointer', bgcolor: 'rgba(255,255,255,0.08)', color: '#fff' }}
                      />
                      <Chip
                        size="small"
                        label="Delete"
                        onClick={() => {
                          applyItemsChange(world.items.filter((item) => item.id !== selectedItem.id))
                          setSelectedKey(null)
                          if (selectedItem.hotspotId) onHotspotSelect?.(null)
                        }}
                        sx={{ height: 22, fontSize: '0.58rem', fontWeight: 900, cursor: 'pointer', bgcolor: '#d32f2f', color: '#fff' }}
                      />
                    </Stack>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.62)', fontSize: '0.64rem', lineHeight: 1.45 }}>
                      Drag this model on the map to move it. Rotation and scale update the synced 3D model too.
                    </Typography>
                  </Stack>
                </>
              )}
            </Stack>
          </Box>
        </Box>
      )}
    </Box>
  )
}
