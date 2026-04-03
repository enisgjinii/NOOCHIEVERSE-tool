'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import {
  Box, Chip, Divider, IconButton, Stack, Tooltip, Typography,
} from '@mui/material'
import NearMeRoundedIcon from '@mui/icons-material/NearMeRounded'
import HorizontalRuleRoundedIcon from '@mui/icons-material/HorizontalRuleRounded'
import CropSquareRoundedIcon from '@mui/icons-material/CropSquareRounded'
import MeetingRoomRoundedIcon from '@mui/icons-material/MeetingRoomRounded'
import WeekendRoundedIcon from '@mui/icons-material/WeekendRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import UndoRoundedIcon from '@mui/icons-material/UndoRounded'
import DeleteForeverRoundedIcon from '@mui/icons-material/DeleteForeverRounded'
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded'
import ZoomOutRoundedIcon from '@mui/icons-material/ZoomOutRounded'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import RotateRightRoundedIcon from '@mui/icons-material/RotateRightRounded'

/* ─── Constants ────────────────────────────────────────────── */
const CELL = 20          // px per grid unit at zoom=1; 1 unit = 0.5 m
const MIN_ZOOM = 0.3
const MAX_ZOOM = 5

const ROOM_COLORS = [
  '#dbeafe99', '#dcfce799', '#fef9c399', '#fce7f399',
  '#ede9fe99', '#ffedd599', '#cffafe99', '#f0fdf499',
]

const ROOM_NAMES = [
  'Living Room', 'Bedroom', 'Kitchen', 'Bathroom',
  'Dining Room', 'Office', 'Hallway', 'Study', 'Garage', 'Pantry',
]

const FURNITURE_PRESETS = [
  { kind: 'sofa',      label: 'Sofa',     w: 4, h: 2, color: '#c8a882' },
  { kind: 'bed-d',     label: 'Bed (D)',  w: 4, h: 5, color: '#8090b0' },
  { kind: 'bed-s',     label: 'Bed (S)',  w: 3, h: 5, color: '#8090b0' },
  { kind: 'dining',    label: 'Dining',   w: 5, h: 3, color: '#a89860' },
  { kind: 'desk',      label: 'Desk',     w: 5, h: 2, color: '#b89070' },
  { kind: 'bath',      label: 'Bathtub',  w: 3, h: 6, color: '#60a0b8' },
  { kind: 'wc',        label: 'WC',       w: 2, h: 3, color: '#9090a0' },
  { kind: 'sink',      label: 'Sink',     w: 2, h: 2, color: '#88a0b0' },
  { kind: 'stove',     label: 'Stove',    w: 3, h: 2, color: '#707070' },
  { kind: 'fridge',    label: 'Fridge',   w: 2, h: 3, color: '#90a090' },
  { kind: 'wardrobe',  label: 'Wardrobe', w: 5, h: 2, color: '#a06030' },
  { kind: 'chair',     label: 'Chair',    w: 2, h: 2, color: '#909090' },
  { kind: 'tv',        label: 'TV',       w: 4, h: 1, color: '#303040' },
  { kind: 'counter',   label: 'Counter',  w: 5, h: 1, color: '#c0b090' },
  { kind: 'stairs',    label: 'Stairs',   w: 4, h: 5, color: '#a0a0a0' },
]

/* ─── Types ─────────────────────────────────────────────────── */
type Tool = 'select' | 'wall' | 'room' | 'door' | 'furniture' | 'erase'

type Interaction =
  | { mode: 'idle' }
  | { mode: 'pan';       startScreen: Pt; initPan: Pt }
  | { mode: 'draw-wall'; startWorld: Pt }
  | { mode: 'draw-room'; startWorld: Pt }
  | { mode: 'drag';      snap: PlanElement; startWorld: Pt }

interface Pt { x: number; y: number }

interface Wall      { id: string; x1: number; y1: number; x2: number; y2: number }
interface Room      { id: string; x: number; y: number; w: number; h: number; color: string; label: string }
interface Door      { id: string; x: number; y: number; rotation: number }
interface Furniture { id: string; x: number; y: number; w: number; h: number; kind: string; label: string; color: string }

type PlanElement =
  | { kind: 'wall';      data: Wall }
  | { kind: 'room';      data: Room }
  | { kind: 'door';      data: Door }
  | { kind: 'furniture'; data: Furniture }

interface Preview {
  kind: 'wall' | 'room' | 'furniture' | 'door'
  x1?: number; y1?: number; x2?: number; y2?: number
  x?: number; y?: number; w?: number; h?: number
  color?: string
}

/* ─── Math helpers ──────────────────────────────────────────── */
const snap = (v: number) => Math.round(v)

function w2s(wx: number, wy: number, pan: Pt, zoom: number): [number, number] {
  return [wx * CELL * zoom + pan.x, wy * CELL * zoom + pan.y]
}

function s2w(sx: number, sy: number, pan: Pt, zoom: number): [number, number] {
  return [(sx - pan.x) / (CELL * zoom), (sy - pan.y) / (CELL * zoom)]
}

function distSeg(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1
  if (!dx && !dy) return Math.hypot(px - x1, py - y1)
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

function hitEl(el: PlanElement, wx: number, wy: number): boolean {
  switch (el.kind) {
    case 'room':
    case 'furniture':
      return wx >= el.data.x && wx <= el.data.x + el.data.w &&
             wy >= el.data.y && wy <= el.data.y + el.data.h
    case 'wall':
      return distSeg(wx, wy, el.data.x1, el.data.y1, el.data.x2, el.data.y2) < 0.7
    case 'door':
      return Math.hypot(wx - el.data.x, wy - el.data.y) < 1.8
  }
}

const uid = () => Math.random().toString(36).slice(2, 9)

/* ─── Canvas drawing ────────────────────────────────────────── */
function drawGrid(ctx: CanvasRenderingContext2D, W: number, H: number, pan: Pt, zoom: number) {
  const step = CELL * zoom
  const major = step * 4

  const oX = ((pan.x % step) + step) % step
  const oY = ((pan.y % step) + step) % step
  ctx.beginPath()
  ctx.strokeStyle = 'rgba(80,70,50,0.07)'
  ctx.lineWidth = 0.5
  for (let x = oX; x <= W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H) }
  for (let y = oY; y <= H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y) }
  ctx.stroke()

  const mX = ((pan.x % major) + major) % major
  const mY = ((pan.y % major) + major) % major
  ctx.beginPath()
  ctx.strokeStyle = 'rgba(80,70,50,0.16)'
  ctx.lineWidth = 1
  for (let x = mX; x <= W; x += major) { ctx.moveTo(x, 0); ctx.lineTo(x, H) }
  for (let y = mY; y <= H; y += major) { ctx.moveTo(0, y); ctx.lineTo(W, y) }
  ctx.stroke()
}

function drawRoom(ctx: CanvasRenderingContext2D, r: Room, pan: Pt, zoom: number, sel: boolean) {
  const [sx, sy] = w2s(r.x, r.y, pan, zoom)
  const sw = r.w * CELL * zoom, sh = r.h * CELL * zoom

  ctx.fillStyle = r.color
  ctx.fillRect(sx, sy, sw, sh)

  ctx.strokeStyle = sel ? '#1565c0' : '#374151'
  ctx.lineWidth = sel ? 2 : 1.5
  ctx.strokeRect(sx, sy, sw, sh)

  if (sw > 28 && sh > 18) {
    const fs = Math.min(13, Math.max(9, Math.min(sw / Math.max(r.label.length, 4) * 1.1, sh * 0.22)))
    ctx.fillStyle = '#111827'
    ctx.font = `600 ${fs}px system-ui, sans-serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(r.label, sx + sw / 2, sy + sh / 2)
    if (sel && sw > 60 && sh > 32) {
      ctx.fillStyle = '#1565c0'
      ctx.font = `500 ${Math.max(8, fs - 2)}px system-ui, sans-serif`
      ctx.fillText(`${(r.w * 0.5).toFixed(1)} m × ${(r.h * 0.5).toFixed(1)} m`, sx + sw / 2, sy + sh / 2 + fs + 3)
    }
  }
}

function drawWall(ctx: CanvasRenderingContext2D, wl: Wall, pan: Pt, zoom: number, sel: boolean) {
  const [sx1, sy1] = w2s(wl.x1, wl.y1, pan, zoom)
  const [sx2, sy2] = w2s(wl.x2, wl.y2, pan, zoom)
  const lw = Math.max(3, 3.5 * zoom)

  ctx.strokeStyle = sel ? '#1565c0' : '#1c1c1c'
  ctx.lineWidth = lw
  ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(sx1, sy1); ctx.lineTo(sx2, sy2); ctx.stroke()

  // endpoint dots
  ctx.fillStyle = sel ? '#1565c0' : '#1c1c1c'
  for (const [ex, ey] of [[sx1, sy1], [sx2, sy2]] as [number, number][]) {
    ctx.beginPath(); ctx.arc(ex, ey, Math.max(3, lw * 0.55), 0, Math.PI * 2); ctx.fill()
  }

  if (sel) {
    const len = Math.hypot(wl.x2 - wl.x1, wl.y2 - wl.y1) * 0.5
    const mx = (sx1 + sx2) / 2, my = (sy1 + sy2) / 2
    ctx.fillStyle = '#1565c0'
    ctx.font = 'bold 10px system-ui, sans-serif'
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'
    ctx.fillText(`${len.toFixed(1)} m`, mx, my - 5)
  }
}

function drawFurniture(ctx: CanvasRenderingContext2D, f: Furniture, pan: Pt, zoom: number, sel: boolean) {
  const [sx, sy] = w2s(f.x, f.y, pan, zoom)
  const sw = f.w * CELL * zoom, sh = f.h * CELL * zoom

  ctx.fillStyle = f.color + '99'
  ctx.fillRect(sx, sy, sw, sh)

  ctx.strokeStyle = sel ? '#1565c0' : f.color
  ctx.lineWidth = sel ? 2 : 1.2
  ctx.strokeRect(sx, sy, sw, sh)

  ctx.strokeStyle = f.color + '66'
  ctx.lineWidth = 0.7
  ctx.beginPath()
  ctx.moveTo(sx, sy); ctx.lineTo(sx + sw, sy + sh)
  ctx.moveTo(sx + sw, sy); ctx.lineTo(sx, sy + sh)
  ctx.stroke()

  if (sw > 16 && sh > 12) {
    const fs = Math.min(10, Math.max(7, Math.min(sw, sh) * 0.26))
    ctx.fillStyle = '#1a1a1a'
    ctx.font = `700 ${fs}px system-ui, sans-serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(f.label, sx + sw / 2, sy + sh / 2)
  }
}

function drawDoor(ctx: CanvasRenderingContext2D, d: Door, pan: Pt, zoom: number, sel: boolean) {
  const [sx, sy] = w2s(d.x, d.y, pan, zoom)
  const dw = 3 * CELL * zoom

  ctx.save()
  ctx.translate(sx, sy)
  ctx.rotate(d.rotation * Math.PI / 180)

  ctx.strokeStyle = sel ? '#1565c0' : '#374151'
  ctx.lineWidth = 2; ctx.lineCap = 'square'
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dw, 0); ctx.stroke()

  ctx.fillStyle = sel ? '#1565c0' : '#374151'
  ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill()

  ctx.strokeStyle = sel ? '#1565c055' : '#37415155'
  ctx.lineWidth = 1
  ctx.setLineDash([5, 3])
  ctx.beginPath(); ctx.arc(0, 0, dw, 0, -Math.PI / 2, true); ctx.stroke()
  ctx.setLineDash([])

  ctx.restore()
}

function drawPreview(ctx: CanvasRenderingContext2D, p: Preview, pan: Pt, zoom: number) {
  ctx.save()
  ctx.globalAlpha = 0.58

  if (p.kind === 'wall' && p.x1 !== undefined && p.x2 !== undefined) {
    const [sx1, sy1] = w2s(p.x1, p.y1!, pan, zoom)
    const [sx2, sy2] = w2s(p.x2, p.y2!, pan, zoom)
    ctx.strokeStyle = '#1976d2'; ctx.lineWidth = Math.max(3, 3.5 * zoom); ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(sx1, sy1); ctx.lineTo(sx2, sy2); ctx.stroke()
    // length hint
    const len = Math.hypot(p.x2 - p.x1, p.y2! - p.y1!) * 0.5
    if (len > 0) {
      ctx.globalAlpha = 0.85
      ctx.fillStyle = '#1565c0'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'
      ctx.fillText(`${len.toFixed(1)} m`, (sx1 + sx2) / 2, (sy1 + sy2) / 2 - 5)
    }
  } else if (p.kind === 'room' && p.x !== undefined) {
    const [sx, sy] = w2s(p.x, p.y!, pan, zoom)
    const sw = (p.w ?? 0) * CELL * zoom, sh = (p.h ?? 0) * CELL * zoom
    ctx.fillStyle = '#1976d222'; ctx.fillRect(sx, sy, sw, sh)
    ctx.strokeStyle = '#1976d2'; ctx.lineWidth = 1.5; ctx.strokeRect(sx, sy, sw, sh)
    if (sw > 30 && sh > 20) {
      ctx.globalAlpha = 0.9
      ctx.fillStyle = '#1565c0'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText(`${((p.w ?? 0) * 0.5).toFixed(1)} m × ${((p.h ?? 0) * 0.5).toFixed(1)} m`, sx + sw / 2, sy + sh / 2)
    }
  } else if ((p.kind === 'furniture' || p.kind === 'door') && p.x !== undefined) {
    const [sx, sy] = w2s(p.x, p.y!, pan, zoom)
    const sw = (p.w ?? 3) * CELL * zoom, sh = (p.h ?? 3) * CELL * zoom
    ctx.fillStyle = (p.color ?? '#888') + '55'; ctx.fillRect(sx, sy, sw, sh)
    ctx.strokeStyle = '#1976d2'; ctx.lineWidth = 1.5; ctx.strokeRect(sx, sy, sw, sh)
  }
  ctx.restore()
}

function renderCanvas(
  canvas: HTMLCanvasElement,
  elements: PlanElement[],
  selectedId: string | null,
  pan: Pt,
  zoom: number,
  preview: Preview | null,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  const W = canvas.width / dpr
  const H = canvas.height / dpr

  ctx.save()
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, W, H)

  ctx.fillStyle = '#f4f2ed'
  ctx.fillRect(0, 0, W, H)

  drawGrid(ctx, W, H, pan, zoom)

  for (const el of elements) if (el.kind === 'room')      drawRoom(ctx, el.data, pan, zoom, el.data.id === selectedId)
  for (const el of elements) if (el.kind === 'wall')      drawWall(ctx, el.data, pan, zoom, el.data.id === selectedId)
  for (const el of elements) if (el.kind === 'furniture') drawFurniture(ctx, el.data, pan, zoom, el.data.id === selectedId)
  for (const el of elements) if (el.kind === 'door')      drawDoor(ctx, el.data, pan, zoom, el.data.id === selectedId)

  if (preview) drawPreview(ctx, preview, pan, zoom)

  // scale bar (bottom-right of canvas content)
  const barM = 1 // 1m
  const barPx = barM * 2 * CELL * zoom // 1m = 2 units * CELL * zoom px
  const bx = W - 20 - barPx, by = H - 20
  ctx.strokeStyle = '#374151'; ctx.lineWidth = 2; ctx.lineCap = 'square'
  ctx.beginPath()
  ctx.moveTo(bx, by - 5); ctx.lineTo(bx, by)
  ctx.lineTo(bx + barPx, by)
  ctx.lineTo(bx + barPx, by - 5)
  ctx.stroke()
  ctx.fillStyle = '#374151'; ctx.font = '700 9px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'
  ctx.fillText('1 m', bx + barPx / 2, by + 3)

  ctx.restore()
}

/* ─── Component ─────────────────────────────────────────────── */
export function FloorPlanner2D() {
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  /* Stable refs – never cause re-renders */
  const panRef          = useRef<Pt>({ x: 0, y: 0 })
  const zoomRef         = useRef(1)
  const interactionRef  = useRef<Interaction>({ mode: 'idle' })
  const previewRef      = useRef<Preview | null>(null)

  /* React state – drives UI only */
  const [elements,     setElements]     = useState<PlanElement[]>([])
  const [selectedId,   setSelectedId]   = useState<string | null>(null)
  const [tool,         setTool]         = useState<Tool>('room')
  const [fIdx,         setFIdx]         = useState(0)
  const [roomCount,    setRoomCount]    = useState(0)
  const [history,      setHistory]      = useState<PlanElement[][]>([[]])
  const [displayZoom,  setDisplayZoom]  = useState(1)
  const [canvasSize,   setCanvasSize]   = useState({ w: 0, h: 0 })

  /* Refs that need to stay in sync with React state for use in event handlers */
  const elementsRef    = useRef(elements)
  const selectedIdRef  = useRef(selectedId)
  const toolRef        = useRef(tool)
  const fIdxRef        = useRef(fIdx)
  const roomCountRef   = useRef(roomCount)

  useEffect(() => { elementsRef.current   = elements },   [elements])
  useEffect(() => { selectedIdRef.current = selectedId }, [selectedId])
  useEffect(() => { toolRef.current       = tool },       [tool])
  useEffect(() => { fIdxRef.current       = fIdx },       [fIdx])
  useEffect(() => { roomCountRef.current  = roomCount },  [roomCount])

  /* ── Redraw ─────────────────────────────────────────────── */
  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    renderCanvas(canvas, elementsRef.current, selectedIdRef.current, panRef.current, zoomRef.current, previewRef.current)
  }, [])

  /* ── Resize observer ────────────────────────────────────── */
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(entries => {
      const { width: W, height: H } = entries[0].contentRect
      const canvas = canvasRef.current
      if (!canvas) return
      const dpr = window.devicePixelRatio || 1
      canvas.width  = W * dpr
      canvas.height = H * dpr
      setCanvasSize({ w: W, h: H })
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  /* Initial pan: center of canvas */
  useEffect(() => {
    const c = containerRef.current
    if (!c) return
    const { width, height } = c.getBoundingClientRect()
    panRef.current = { x: width / 2, y: height / 2 }
  }, [])

  /* Redraw whenever elements or canvas size changes */
  useEffect(() => { redraw() }, [redraw, elements, selectedId, canvasSize])

  /* ── History helpers ────────────────────────────────────── */
  const pushHistory = useCallback((prev: PlanElement[]) => {
    setHistory(h => [...h.slice(-29), prev])
  }, [])

  const commit = useCallback((next: PlanElement[]) => {
    pushHistory(elementsRef.current)
    setElements(next)
  }, [pushHistory])

  /* ── Canvas coordinate helpers ──────────────────────────── */
  const getXY = (e: MouseEvent | { clientX: number; clientY: number }): Pt => {
    const r = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const toSnapped = (screen: Pt): Pt => {
    const [wx, wy] = s2w(screen.x, screen.y, panRef.current, zoomRef.current)
    return { x: snap(wx), y: snap(wy) }
  }

  const toWorld = (screen: Pt): Pt => {
    const [wx, wy] = s2w(screen.x, screen.y, panRef.current, zoomRef.current)
    return { x: wx, y: wy }
  }

  /* ── Mouse Down ─────────────────────────────────────────── */
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    canvasRef.current?.focus()
    if (e.button === 2) return

    const screen = getXY(e)

    /* Middle mouse → pan */
    if (e.button === 1) {
      e.preventDefault()
      interactionRef.current = { mode: 'pan', startScreen: screen, initPan: { ...panRef.current } }
      return
    }

    if (e.button !== 0) return

    const world  = toWorld(screen)
    const snapped = toSnapped(screen)
    const currentTool = toolRef.current
    const els = elementsRef.current

    if (currentTool === 'erase') {
      const idx = [...els].reverse().findIndex(el => hitEl(el, world.x, world.y))
      if (idx >= 0) {
        const realIdx = els.length - 1 - idx
        commit(els.filter((_, i) => i !== realIdx))
        setSelectedId(null)
      }
      return
    }

    if (currentTool === 'door') {
      const d: Door = { id: uid(), x: snapped.x, y: snapped.y, rotation: 0 }
      const next: PlanElement[] = [...els, { kind: 'door', data: d }]
      commit(next)
      setSelectedId(d.id)
      return
    }

    if (currentTool === 'furniture') {
      const p = FURNITURE_PRESETS[fIdxRef.current]
      const f: Furniture = { id: uid(), x: snapped.x, y: snapped.y, w: p.w, h: p.h, kind: p.kind, label: p.label, color: p.color }
      const pr: Preview = { kind: 'furniture', x: snapped.x, y: snapped.y, w: p.w, h: p.h, color: p.color }
      previewRef.current = pr
      const next: PlanElement[] = [...els, { kind: 'furniture', data: f }]
      commit(next)
      setSelectedId(f.id)
      return
    }

    if (currentTool === 'select') {
      const hit = [...els].reverse().find(el => hitEl(el, world.x, world.y))
      if (hit) {
        setSelectedId(hit.data.id)
        interactionRef.current = { mode: 'drag', snap: JSON.parse(JSON.stringify(hit)), startWorld: world }
      } else {
        setSelectedId(null)
        interactionRef.current = { mode: 'pan', startScreen: screen, initPan: { ...panRef.current } }
      }
      return
    }

    /* wall / room – start drawing */
    if (currentTool === 'wall') {
      interactionRef.current = { mode: 'draw-wall', startWorld: snapped }
    } else if (currentTool === 'room') {
      interactionRef.current = { mode: 'draw-room', startWorld: snapped }
    }
  }, [commit])

  /* ── Global mouse handlers (registered on window) ────────── */
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const screen = getXY(e)
      const ia = interactionRef.current

      if (ia.mode === 'pan') {
        panRef.current = {
          x: ia.initPan.x + screen.x - ia.startScreen.x,
          y: ia.initPan.y + screen.y - ia.startScreen.y,
        }
        redraw()
        return
      }

      if (ia.mode === 'drag') {
        const world = toWorld(screen)
        const sn = ia.snap

        setElements(prev => prev.map(el => {
          if (el.data.id !== sn.data.id) return el

          const dx = snap(world.x - ia.startWorld.x)
          const dy = snap(world.y - ia.startWorld.y)

          if (el.kind === 'room') {
            return { ...el, data: { ...el.data, x: (sn.data as Room).x + dx, y: (sn.data as Room).y + dy } }
          }
          if (el.kind === 'furniture') {
            return { ...el, data: { ...el.data, x: (sn.data as Furniture).x + dx, y: (sn.data as Furniture).y + dy } }
          }
          if (el.kind === 'door') {
            return { ...el, data: { ...el.data, x: (sn.data as Door).x + dx, y: (sn.data as Door).y + dy } }
          }
          if (el.kind === 'wall') {
            const w = sn.data as Wall
            return { ...el, data: { ...el.data, x1: w.x1 + dx, y1: w.y1 + dy, x2: w.x2 + dx, y2: w.y2 + dy } }
          }
          return el
        }))
        return
      }

      const snapped = toSnapped(screen)

      if (ia.mode === 'draw-wall') {
        previewRef.current = { kind: 'wall', x1: ia.startWorld.x, y1: ia.startWorld.y, x2: snapped.x, y2: snapped.y }
        redraw()
      } else if (ia.mode === 'draw-room') {
        const x = Math.min(ia.startWorld.x, snapped.x)
        const y = Math.min(ia.startWorld.y, snapped.y)
        const w = Math.abs(snapped.x - ia.startWorld.x)
        const h = Math.abs(snapped.y - ia.startWorld.y)
        previewRef.current = { kind: 'room', x, y, w: Math.max(1, w), h: Math.max(1, h) }
        redraw()
      }
    }

    const onUp = (e: MouseEvent) => {
      const ia = interactionRef.current

      if (ia.mode === 'drag') {
        pushHistory(elementsRef.current)
        interactionRef.current = { mode: 'idle' }
        return
      }

      if (ia.mode === 'pan') {
        interactionRef.current = { mode: 'idle' }
        return
      }

      const screen = getXY(e)
      const snapped = toSnapped(screen)

      if (ia.mode === 'draw-wall') {
        previewRef.current = null
        const { startWorld: s } = ia
        if (snapped.x !== s.x || snapped.y !== s.y) {
          const wall: Wall = { id: uid(), x1: s.x, y1: s.y, x2: snapped.x, y2: snapped.y }
          const next: PlanElement[] = [...elementsRef.current, { kind: 'wall', data: wall }]
          commit(next)
          setSelectedId(wall.id)
        }
      } else if (ia.mode === 'draw-room') {
        previewRef.current = null
        const { startWorld: s } = ia
        const x = Math.min(s.x, snapped.x)
        const y = Math.min(s.y, snapped.y)
        const w = Math.abs(snapped.x - s.x)
        const h = Math.abs(snapped.y - s.y)
        if (w >= 2 && h >= 2) {
          const c  = roomCountRef.current
          const color = ROOM_COLORS[c % ROOM_COLORS.length]
          const label = ROOM_NAMES[c % ROOM_NAMES.length]
          const room: Room = { id: uid(), x, y, w, h, color, label }
          const next: PlanElement[] = [...elementsRef.current, { kind: 'room', data: room }]
          commit(next)
          setRoomCount(rc => rc + 1)
          setSelectedId(room.id)
        }
      }

      interactionRef.current = { mode: 'idle' }
      redraw()
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup',   onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup',   onUp)
    }
  }, [commit, pushHistory, redraw])

  /* ── Scroll zoom ────────────────────────────────────────── */
  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const screen = getXY(e as unknown as MouseEvent)
    const factor = e.deltaY < 0 ? 1.12 : 0.9
    const next   = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomRef.current * factor))
    panRef.current = {
      x: screen.x - (screen.x - panRef.current.x) * (next / zoomRef.current),
      y: screen.y - (screen.y - panRef.current.y) * (next / zoomRef.current),
    }
    zoomRef.current = next
    setDisplayZoom(next)
    redraw()
  }, [redraw])

  /* ── Keyboard shortcuts ─────────────────────────────────── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return

      if (e.key === 'Escape') {
        interactionRef.current = { mode: 'idle' }
        previewRef.current = null
        setSelectedId(null)
        redraw()
        return
      }

      /* Ctrl/Cmd+Z undo */
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault()
        setHistory(h => {
          if (h.length < 2) return h
          const prev = h.slice(0, -1)
          setElements(prev[prev.length - 1])
          return prev
        })
        return
      }

      /* Delete / Backspace – remove selected */
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIdRef.current) {
        commit(elementsRef.current.filter(el => el.data.id !== selectedIdRef.current))
        setSelectedId(null)
        return
      }

      /* R – rotate selected door */
      if (e.key === 'r' && selectedIdRef.current) {
        setElements(prev => prev.map(el =>
          el.kind === 'door' && el.data.id === selectedIdRef.current
            ? { ...el, data: { ...el.data, rotation: (el.data.rotation + 90) % 360 } }
            : el,
        ))
        return
      }

      /* Quick tool shortcuts */
      const shortcuts: Record<string, Tool> = { s: 'select', r: 'room', w: 'wall', d: 'door', f: 'furniture', e: 'erase' }
      if (!e.ctrlKey && !e.metaKey && shortcuts[e.key]) setTool(shortcuts[e.key])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [commit, redraw])

  /* ── Zoom helpers ───────────────────────────────────────── */
  const zoomBy = (factor: number) => {
    const c = canvasRef.current
    if (!c) return
    const cx = c.offsetWidth / 2, cy = c.offsetHeight / 2
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomRef.current * factor))
    panRef.current = {
      x: cx - (cx - panRef.current.x) * (next / zoomRef.current),
      y: cy - (cy - panRef.current.y) * (next / zoomRef.current),
    }
    zoomRef.current = next
    setDisplayZoom(next)
    redraw()
  }

  const resetView = () => {
    const c = canvasRef.current; if (!c) return
    panRef.current  = { x: c.offsetWidth / 2, y: c.offsetHeight / 2 }
    zoomRef.current = 1
    setDisplayZoom(1)
    redraw()
  }

  const undo = () => {
    setHistory(h => {
      if (h.length < 2) return h
      const prev = h.slice(0, -1)
      setElements(prev[prev.length - 1])
      return prev
    })
  }

  /* ── Cursor ─────────────────────────────────────────────── */
  const CURSORS: Record<Tool, string> = {
    select: 'default', room: 'crosshair', wall: 'crosshair',
    door: 'copy', furniture: 'copy', erase: 'not-allowed',
  }

  const selectedEl = elements.find(el => el.data.id === selectedId)

  /* ── Toolbar definitions ────────────────────────────────── */
  const toolDefs: { id: Tool; icon: React.ReactNode; tip: string; shortcut: string }[] = [
    { id: 'select',    icon: <NearMeRoundedIcon        sx={{ fontSize: 18 }} />, tip: 'Select & Move', shortcut: 'S' },
    { id: 'room',      icon: <CropSquareRoundedIcon    sx={{ fontSize: 18 }} />, tip: 'Draw Room',     shortcut: 'R' },
    { id: 'wall',      icon: <HorizontalRuleRoundedIcon sx={{ fontSize: 18 }} />, tip: 'Draw Wall',    shortcut: 'W' },
    { id: 'door',      icon: <MeetingRoomRoundedIcon   sx={{ fontSize: 18 }} />, tip: 'Place Door',    shortcut: 'D' },
    { id: 'furniture', icon: <WeekendRoundedIcon       sx={{ fontSize: 18 }} />, tip: 'Place Furniture',shortcut: 'F' },
    { id: 'erase',     icon: <DeleteRoundedIcon        sx={{ fontSize: 18 }} />, tip: 'Erase',         shortcut: 'E' },
  ]

  return (
    <Box
      ref={containerRef}
      sx={{ position: 'relative', width: '100%', height: '100%', bgcolor: '#f4f2ed', overflow: 'hidden' }}
    >
      {/* ── Canvas ── */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        style={{ display: 'block', width: '100%', height: '100%', cursor: CURSORS[tool], outline: 'none' }}
        onMouseDown={onMouseDown}
        onWheel={onWheel}
        onMouseLeave={() => {
          if (interactionRef.current.mode === 'draw-wall' || interactionRef.current.mode === 'draw-room') {
            previewRef.current = null
            redraw()
          }
        }}
        onContextMenu={e => e.preventDefault()}
      />

      {/* ── Header ── */}
      <Box sx={{ position: 'absolute', top: 12, left: 60, right: 60, zIndex: 10, pointerEvents: 'none' }}>
        <Stack direction="row" justifyContent="center">
          <Box sx={{
            bgcolor: 'rgba(255,255,255,0.93)',
            border: '1px solid rgba(0,0,0,0.1)',
            borderRadius: 1.5,
            px: 1.6, py: 0.65,
            backdropFilter: 'blur(16px)',
            boxShadow: '0 4px 18px rgba(0,0,0,0.08)',
            pointerEvents: 'auto',
          }}>
            <Stack direction="row" spacing={1.2} alignItems="center">
              <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.3, textTransform: 'uppercase', fontSize: '0.62rem', color: '#111' }}>
                2D Floor Planner
              </Typography>
              <Chip size="small" label="1 grid = 0.5 m" sx={{ height: 18, fontSize: '0.56rem', fontWeight: 700, bgcolor: 'rgba(0,0,0,0.06)', color: '#555' }} />
              {selectedEl?.kind === 'door' && (
                <Chip
                  size="small"
                  label="R — rotate door"
                  onClick={() => setElements(prev => prev.map(el =>
                    el.kind === 'door' && el.data.id === selectedId
                      ? { ...el, data: { ...el.data, rotation: (el.data.rotation + 90) % 360 } }
                      : el,
                  ))}
                  icon={<RotateRightRoundedIcon style={{ fontSize: 11 }} />}
                  sx={{ height: 18, fontSize: '0.56rem', fontWeight: 700, bgcolor: '#111', color: '#fff', cursor: 'pointer', '& .MuiChip-icon': { color: '#fff' } }}
                />
              )}
            </Stack>
          </Box>
        </Stack>
      </Box>

      {/* ── Left tool palette ── */}
      <Box sx={{ position: 'absolute', top: '50%', left: 12, transform: 'translateY(-50%)', zIndex: 10 }}>
        <Stack spacing={0.45} sx={{
          bgcolor: 'rgba(255,255,255,0.94)',
          border: '1px solid rgba(0,0,0,0.1)',
          borderRadius: 2,
          p: 0.65,
          backdropFilter: 'blur(14px)',
          boxShadow: '0 4px 22px rgba(0,0,0,0.1)',
        }}>
          {toolDefs.map(({ id, icon, tip, shortcut }) => (
            <Tooltip key={id} title={`${tip} [${shortcut}]`} placement="right" arrow>
              <IconButton
                size="small"
                onClick={() => setTool(id)}
                sx={{
                  width: 36, height: 36,
                  bgcolor: tool === id ? '#111' : 'transparent',
                  color:   tool === id ? '#fff' : '#444',
                  borderRadius: 1.25,
                  transition: 'background 0.15s',
                  '&:hover': { bgcolor: tool === id ? '#111' : 'rgba(0,0,0,0.07)' },
                }}
              >
                {icon}
              </IconButton>
            </Tooltip>
          ))}

          <Divider sx={{ my: 0.2 }} />

          <Tooltip title="Undo [Ctrl+Z]" placement="right" arrow>
            <span>
              <IconButton
                size="small"
                onClick={undo}
                disabled={history.length < 2}
                sx={{ width: 36, height: 36, borderRadius: 1.25, color: '#555', '&:hover': { bgcolor: 'rgba(0,0,0,0.07)' } }}
              >
                <UndoRoundedIcon sx={{ fontSize: 17 }} />
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Clear All" placement="right" arrow>
            <IconButton
              size="small"
              onClick={() => { pushHistory(elements); setElements([]); setSelectedId(null) }}
              sx={{ width: 36, height: 36, borderRadius: 1.25, color: '#c62828', '&:hover': { bgcolor: 'rgba(198,40,40,0.07)' } }}
            >
              <DeleteForeverRoundedIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* ── Furniture picker (bottom center) ── */}
      {tool === 'furniture' && (
        <Box sx={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}>
          <Box sx={{
            bgcolor: 'rgba(255,255,255,0.95)',
            border: '1px solid rgba(0,0,0,0.1)',
            borderRadius: 2,
            p: 1,
            backdropFilter: 'blur(14px)',
            boxShadow: '0 4px 22px rgba(0,0,0,0.1)',
          }}>
            <Typography variant="caption" sx={{
              display: 'block', mb: 0.7, textAlign: 'center',
              color: 'rgba(0,0,0,0.45)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: 1.1, fontSize: '0.56rem',
            }}>
              Furniture — click to place
            </Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.5} justifyContent="center" sx={{ maxWidth: 460 }}>
              {FURNITURE_PRESETS.map((p, i) => (
                <Chip
                  key={p.kind}
                  size="small"
                  label={p.label}
                  onClick={() => setFIdx(i)}
                  sx={{
                    height: 24,
                    fontSize: '0.63rem',
                    fontWeight: 700,
                    bgcolor:      fIdx === i ? '#111'                : 'rgba(0,0,0,0.05)',
                    color:        fIdx === i ? '#fff'                : '#333',
                    border: `1px solid ${fIdx === i ? '#111' : 'transparent'}`,
                    cursor: 'pointer',
                    '&:hover': { bgcolor: fIdx === i ? '#111' : 'rgba(0,0,0,0.09)' },
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Box>
      )}

      {/* ── Zoom controls (bottom-right) ── */}
      <Box sx={{ position: 'absolute', bottom: 16, right: 16, zIndex: 10 }}>
        <Stack spacing={0.4} sx={{
          bgcolor: 'rgba(255,255,255,0.94)',
          border: '1px solid rgba(0,0,0,0.1)',
          borderRadius: 2, p: 0.6,
          backdropFilter: 'blur(14px)',
          boxShadow: '0 4px 22px rgba(0,0,0,0.1)',
        }}>
          <Tooltip title="Zoom In" placement="left" arrow>
            <IconButton size="small" onClick={() => zoomBy(1.25)} sx={{ width: 30, height: 30, borderRadius: 1.2, '&:hover': { bgcolor: 'rgba(0,0,0,0.07)' } }}>
              <ZoomInRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Typography variant="caption" sx={{ textAlign: 'center', fontWeight: 700, fontSize: '0.58rem', color: '#666', lineHeight: 1 }}>
            {Math.round(displayZoom * 100)}%
          </Typography>
          <Tooltip title="Zoom Out" placement="left" arrow>
            <IconButton size="small" onClick={() => zoomBy(0.8)} sx={{ width: 30, height: 30, borderRadius: 1.2, '&:hover': { bgcolor: 'rgba(0,0,0,0.07)' } }}>
              <ZoomOutRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Divider sx={{ my: 0.2 }} />
          <Tooltip title="Reset View" placement="left" arrow>
            <IconButton size="small" onClick={resetView} sx={{ width: 30, height: 30, borderRadius: 1.2, '&:hover': { bgcolor: 'rgba(0,0,0,0.07)' } }}>
              <CenterFocusStrongRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* ── Hint bar (no furniture picker shown) ── */}
      {tool !== 'furniture' && (
        <Box sx={{ position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 10, pointerEvents: 'none' }}>
          <Box sx={{
            bgcolor: 'rgba(255,255,255,0.88)',
            border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: 1.5,
            px: 1.4, py: 0.55,
          }}>
            <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.6rem', color: '#555', whiteSpace: 'nowrap' }}>
              {{
                select:    'Click to select · Drag to move · Scroll to zoom',
                room:      'Click & drag to draw a room',
                wall:      'Click & drag to draw a wall',
                door:      'Click to place a door · R to rotate',
                furniture: '',
                erase:     'Click an element to erase',
              }[tool]}
            </Typography>
          </Box>
        </Box>
      )}
    </Box>
  )
}
