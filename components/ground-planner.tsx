'use client'

import { useCallback, useRef, useState, useEffect } from 'react'
import {
  Box,
  Button,
  IconButton,
  Slider,
  Stack,
  Tooltip,
  Typography,
  Divider,
  Card,
  CardContent,
} from '@mui/material'
import PanToolRoundedIcon from '@mui/icons-material/PanToolRounded'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded'
import ZoomOutRoundedIcon from '@mui/icons-material/ZoomOutRounded'
import RotateRightRoundedIcon from '@mui/icons-material/RotateRightRounded'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'
import UndoRoundedIcon from '@mui/icons-material/UndoRounded'
import { useModelStore } from '@/lib/store'

interface GridState {
  modelX: number
  modelZ: number
  modelRotation: number
  zoom: number
  panX: number
  panY: number
}

const GRID_SIZE = 0.5 // Grid unit size in world space
const CELL_SIZE = 20 // pixels per grid unit at zoom 1
const MIN_ZOOM = 0.5
const MAX_ZOOM = 3
const GROUND_RADIUS = 10 // meters, size of ground visualization

export function GroundPlanner() {
  const { modelStats } = useModelStore()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [gridState, setGridState] = useState<GridState>({
    modelX: 0,
    modelZ: 0,
    modelRotation: 0,
    zoom: 1,
    panX: 0,
    panY: 0,
  })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [history, setHistory] = useState<GridState[]>([])

  // Update model position in store
  useEffect(() => {
    const store = useModelStore.getState()
    // Store position data for later use in 3D viewer
    if ((window as any).__modelGroundPosition === undefined) {
      (window as any).__modelGroundPosition = {}
    }
    ;(window as any).__modelGroundPosition = {
      x: gridState.modelX,
      z: gridState.modelZ,
      rotation: gridState.modelRotation,
    }
  }, [gridState.modelX, gridState.modelZ, gridState.modelRotation])

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const width = canvas.width
    const height = canvas.height
    const centerX = width / 2
    const centerY = height / 2

    // Clear canvas
    ctx.fillStyle = '#0f0f0f'
    ctx.fillRect(0, 0, width, height)

    // Calculate scaled values
    const scaledCellSize = CELL_SIZE * gridState.zoom
    const scaledRadius = GROUND_RADIUS * scaledCellSize

    // Draw ground circle
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(centerX + gridState.panX, centerY + gridState.panY, scaledRadius, 0, Math.PI * 2)
    ctx.stroke()

    // Draw grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
    ctx.lineWidth = 0.5
    const gridSpacing = scaledCellSize * GRID_SIZE
    const gridCols = Math.ceil(width / gridSpacing) + 2
    const gridRows = Math.ceil(height / gridSpacing) + 2

    for (let i = -gridCols; i < gridCols; i++) {
      for (let j = -gridRows; j < gridRows; j++) {
        const x = centerX + gridState.panX + i * gridSpacing
        const y = centerY + gridState.panY + j * gridSpacing

        // Skip if outside canvas
        if (x < -50 || x > width + 50 || y < -50 || y > height + 50) continue

        // Draw grid points
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)'
        ctx.fillRect(x - 1, y - 1, 2, 2)
      }
    }

    // Draw origin point
    ctx.fillStyle = 'rgba(100, 200, 255, 0.4)'
    ctx.fillRect(centerX + gridState.panX - 3, centerY + gridState.panY - 3, 6, 6)

    // Draw model position
    const modelScreenX = centerX + gridState.panX + gridState.modelX * scaledCellSize
    const modelScreenY = centerY + gridState.panY + gridState.modelZ * scaledCellSize

    // Draw model circle
    const modelSize = Math.max(20, Math.min(40, scaledCellSize * 1.5))
    ctx.fillStyle = 'rgba(255, 100, 100, 0.3)'
    ctx.beginPath()
    ctx.arc(modelScreenX, modelScreenY, modelSize, 0, Math.PI * 2)
    ctx.fill()

    // Draw model border
    ctx.strokeStyle = '#ff6464'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(modelScreenX, modelScreenY, modelSize, 0, Math.PI * 2)
    ctx.stroke()

    // Draw rotation indicator
    const arrowLength = modelSize + 15
    const radians = (gridState.modelRotation * Math.PI) / 180
    const arrowX = modelScreenX + Math.sin(radians) * arrowLength
    const arrowY = modelScreenY - Math.cos(radians) * arrowLength

    ctx.strokeStyle = '#ff6464'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(modelScreenX, modelScreenY)
    ctx.lineTo(arrowX, arrowY)
    ctx.stroke()

    // Draw arrow head
    const headlen = 8
    const angle = radians + Math.PI
    ctx.beginPath()
    ctx.moveTo(arrowX, arrowY)
    ctx.lineTo(arrowX - headlen * Math.cos(angle - Math.PI / 6), arrowY - headlen * Math.sin(angle - Math.PI / 6))
    ctx.lineTo(arrowX - headlen * Math.cos(angle + Math.PI / 6), arrowY - headlen * Math.sin(angle + Math.PI / 6))
    ctx.closePath()
    ctx.fillStyle = '#ff6464'
    ctx.fill()

    // Draw compass
    const compassX = width - 40
    const compassY = 40
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.fillRect(compassX - 20, compassY - 20, 40, 40)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
    ctx.lineWidth = 1
    ctx.strokeRect(compassX - 20, compassY - 20, 40, 40)

    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 10px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('N', compassX, compassY - 12)
    ctx.fillText('S', compassX, compassY + 12)
    ctx.fillText('W', compassX - 12, compassY)
    ctx.fillText('E', compassX + 12, compassY)
  }, [gridState])

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const centerX = canvas.width / 2
    const centerY = canvas.height / 2

    // Check if clicking on model
    const modelScreenX = centerX + gridState.panX + gridState.modelX * CELL_SIZE * gridState.zoom
    const modelScreenY = centerY + gridState.panY + gridState.modelZ * CELL_SIZE * gridState.zoom
    const modelSize = Math.max(20, Math.min(40, CELL_SIZE * gridState.zoom * 1.5))

    const distToModel = Math.hypot(x - modelScreenX, y - modelScreenY)

    if (distToModel < modelSize) {
      setIsDragging(true)
      setDragStart({ x, y })

      // Save history
      setHistory((h) => [...h.slice(-9), gridState])
    }
  }, [gridState])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !canvasRef.current) return

      const canvas = canvasRef.current
      const rect = canvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top

      const dx = x - dragStart.x
      const dy = y - dragStart.y

      const scaledCellSize = CELL_SIZE * gridState.zoom
      const gridDx = (dx / scaledCellSize) * GRID_SIZE
      const gridDy = (dy / scaledCellSize) * GRID_SIZE

      setGridState((prev) => ({
        ...prev,
        modelX: prev.modelX + gridDx,
        modelZ: prev.modelZ + gridDy,
      }))

      setDragStart({ x, y })
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove)
      window.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, gridState])

  const handleZoom = useCallback((newZoom: number) => {
    setGridState((prev) => ({
      ...prev,
      zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, newZoom)),
    }))
  }, [])

  const handleRotation = useCallback((delta: number) => {
    setGridState((prev) => ({
      ...prev,
      modelRotation: (prev.modelRotation + delta + 360) % 360,
    }))
  }, [])

  const handleCenter = useCallback(() => {
    setGridState((prev) => ({
      ...prev,
      modelX: 0,
      modelZ: 0,
      panX: 0,
      panY: 0,
    }))
  }, [])

  const handleReset = useCallback(() => {
    setGridState({
      modelX: 0,
      modelZ: 0,
      modelRotation: 0,
      zoom: 1,
      panX: 0,
      panY: 0,
    })
    setHistory([])
  }, [])

  const handleUndo = useCallback(() => {
    if (history.length === 0) return
    setGridState(history[history.length - 1])
    setHistory((h) => h.slice(0, -1))
  }, [history])

  return (
    <Card
      sx={{
        width: '100%',
        bgcolor: 'rgba(10, 10, 10, 0.6)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 2,
        backdropFilter: 'blur(12px)',
      }}
    >
      <CardContent sx={{ p: 2 }}>
        <Stack spacing={2}>
          {/* Title */}
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Typography
              variant="subtitle2"
              sx={{
                fontWeight: 800,
                letterSpacing: 1,
                textTransform: 'uppercase',
                fontSize: '0.75rem',
                color: 'rgba(255, 255, 255, 0.8)',
              }}
            >
              Ground Planner
            </Typography>
            <Tooltip title="Drag red circle to move model">
              <PanToolRoundedIcon sx={{ fontSize: 16, color: 'rgba(255, 255, 255, 0.4)' }} />
            </Tooltip>
          </Stack>

          {/* Canvas */}
          <Box
            sx={{
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: 1,
              cursor: isDragging ? 'grabbing' : 'grab',
              backgroundColor: '#0a0a0a',
              display: 'block',
              width: '100%',
              aspectRatio: '1',
              '& canvas': {
                width: '100%',
                height: '100%',
                display: 'block',
              },
            }}
          >
            <canvas
              ref={canvasRef}
              width={280}
              height={280}
              onMouseDown={handleCanvasMouseDown}
            />
          </Box>

          <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.1)' }} />

          {/* Position Display */}
          <Stack spacing={1}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                color: 'rgba(255, 255, 255, 0.6)',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                fontSize: '0.7rem',
              }}
            >
              Position
            </Typography>
            <Stack direction="row" spacing={1} className="font-mono">
              <Box
                sx={{
                  flex: 1,
                  p: 1,
                  borderRadius: 1,
                  bgcolor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: '#64b5f6',
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    fontFamily: 'monospace',
                  }}
                >
                  X: {gridState.modelX.toFixed(2)}
                </Typography>
              </Box>
              <Box
                sx={{
                  flex: 1,
                  p: 1,
                  borderRadius: 1,
                  bgcolor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: '#64b5f6',
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    fontFamily: 'monospace',
                  }}
                >
                  Z: {gridState.modelZ.toFixed(2)}
                </Typography>
              </Box>
            </Stack>
          </Stack>

          {/* Rotation Control */}
          <Stack spacing={1}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: 'rgba(255, 255, 255, 0.6)',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  fontSize: '0.7rem',
                }}
              >
                Rotation
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: '#ffa726',
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  fontFamily: 'monospace',
                }}
              >
                {gridState.modelRotation.toFixed(0)}°
              </Typography>
            </Stack>
            <Slider
              value={gridState.modelRotation}
              onChange={(_, val) =>
                setGridState((prev) => ({
                  ...prev,
                  modelRotation: val as number,
                }))
              }
              min={0}
              max={360}
              step={5}
              sx={{
                '& .MuiSlider-thumb': { bgcolor: '#ffa726', width: 14, height: 14 },
                '& .MuiSlider-track': { bgcolor: '#ffa726' },
                '& .MuiSlider-rail': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
              }}
            />
          </Stack>

          {/* Zoom Control */}
          <Stack spacing={1}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 700,
                  color: 'rgba(255, 255, 255, 0.6)',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  fontSize: '0.7rem',
                }}
              >
                Zoom
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: '#81c784',
                  fontWeight: 700,
                  fontSize: '0.7rem',
                  fontFamily: 'monospace',
                }}
              >
                {(gridState.zoom * 100).toFixed(0)}%
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Tooltip title="Zoom Out">
                <IconButton
                  size="small"
                  onClick={() => handleZoom(gridState.zoom - 0.2)}
                  sx={{
                    color: 'rgba(255, 255, 255, 0.6)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                  }}
                >
                  <ZoomOutRoundedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
              <Slider
                value={gridState.zoom}
                onChange={(_, val) => handleZoom(val as number)}
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.1}
                sx={{
                  flex: 1,
                  '& .MuiSlider-thumb': { bgcolor: '#81c784', width: 14, height: 14 },
                  '& .MuiSlider-track': { bgcolor: '#81c784' },
                  '& .MuiSlider-rail': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                }}
              />
              <Tooltip title="Zoom In">
                <IconButton
                  size="small"
                  onClick={() => handleZoom(gridState.zoom + 0.2)}
                  sx={{
                    color: 'rgba(255, 255, 255, 0.6)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                  }}
                >
                  <ZoomInRoundedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>

          <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.1)' }} />

          {/* Action Buttons */}
          <Stack direction="row" spacing={1}>
            <Tooltip title="Center Model">
              <IconButton
                size="small"
                onClick={handleCenter}
                sx={{
                  flex: 1,
                  color: 'rgba(255, 255, 255, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                }}
              >
                <CenterFocusStrongRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Rotate Left">
              <IconButton
                size="small"
                onClick={() => handleRotation(-45)}
                sx={{
                  flex: 1,
                  color: 'rgba(255, 255, 255, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                }}
              >
                <RotateRightRoundedIcon sx={{ fontSize: 16, transform: 'scaleX(-1)' }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Rotate Right">
              <IconButton
                size="small"
                onClick={() => handleRotation(45)}
                sx={{
                  flex: 1,
                  color: 'rgba(255, 255, 255, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                }}
              >
                <RotateRightRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Undo">
              <IconButton
                size="small"
                onClick={handleUndo}
                disabled={history.length === 0}
                sx={{
                  flex: 1,
                  color: history.length > 0 ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.3)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                }}
              >
                <UndoRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Reset">
              <IconButton
                size="small"
                onClick={handleReset}
                sx={{
                  flex: 1,
                  color: 'rgba(255, 255, 255, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: 1,
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                }}
              >
                <DeleteRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}
