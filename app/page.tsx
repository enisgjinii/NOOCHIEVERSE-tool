'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useModelStore } from '@/lib/store'
import { DropZone, ModelInfo } from '@/components/drop-zone'
import { ModelViewer } from '@/components/model-viewer'
import { Toolbar } from '@/components/toolbar'
import { GroundPlanner } from '@/components/ground-planner'
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import {
  Box,
  Button,
  Chip,
  Fab,
  IconButton,
  LinearProgress,
  Snackbar,
  Stack,
  Typography,
  Divider,
} from '@mui/material'

export default function Page() {
  const {
    modelUrl,
    error,
    autoRotate,
    showGrid,
    showStats,
    backgroundPreset,
    modelStats,
    toggleAutoRotate,
    toggleGrid,
    toggleStats,
    cycleBackgroundPreset,
    requestCameraReset,
  } = useModelStore()

  const router = useRouter()
  const [panelOpen, setPanelOpen] = useState(true)
  const [showHelp, setShowHelp] = useState(false)
  const [showGroundPlanner, setShowGroundPlanner] = useState(false)

  const explorationScore = useMemo(() => {
    if (!modelUrl) return 0
    let score = 40
    if (autoRotate) score += 20
    if (showGrid) score += 20
    if (showStats) score += 20
    return Math.min(score, 100)
  }, [autoRotate, modelUrl, showGrid, showStats])

  const handleUpload = (file: File) => {
    const { setModel, clearModel, setError } = useModelStore.getState()
    const validExtensions = ['.glb', '.gltf']
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
    if (!validExtensions.includes(ext)) {
      setError('Please upload a .glb or .gltf file')
      return
    }
    clearModel()
    const url = URL.createObjectURL(file)
    setModel(url, file.name)
  }

  // Keyboard shortcuts handler
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore if typing in an input
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return
      }

      switch (event.key.toLowerCase()) {
        case 'enter':
          event.preventDefault()
          router.push('/project')
          break
        case 'r':
          event.preventDefault()
          toggleAutoRotate()
          break
        case 'g':
          event.preventDefault()
          toggleGrid()
          break
        case 's':
          event.preventDefault()
          toggleStats()
          break
        case 'b':
          event.preventDefault()
          cycleBackgroundPreset()
          break
        case 'c':
          event.preventDefault()
          requestCameraReset()
          break
        case '?':
        case 'h':
          event.preventDefault()
          setShowHelp(!showHelp)
          break
        case 'm':
          event.preventDefault()
          setPanelOpen(!panelOpen)
          break
        case 'p':
          event.preventDefault()
          setShowGroundPlanner(!showGroundPlanner)
          break
        default:
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleAutoRotate, toggleGrid, toggleStats, cycleBackgroundPreset, requestCameraReset, router, showHelp, panelOpen, showGroundPlanner])

  return (
    <Box component="main" sx={{ position: 'relative', height: '100dvh', width: '100%', overflow: 'hidden' }}>
      <ModelViewer />

      {!modelUrl && <DropZone />}

      <Snackbar
        open={Boolean(error)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        message={error}
      />

      {modelUrl && !panelOpen && (
        <Fab
          size="medium"
          onClick={() => setPanelOpen(true)}
          sx={{
            position: 'absolute',
            top: 20,
            right: 20,
            zIndex: 20,
            bgcolor: 'rgba(10, 10, 10, 0.82)',
            color: '#ffffff',
            borderRadius: 1.25,
            border: '1px solid rgba(255,255,255,0.12)',
            backdropFilter: 'blur(16px)',
            '&:hover': { bgcolor: 'rgba(10, 10, 10, 0.95)' },
          }}
        >
          <MenuRoundedIcon />
        </Fab>
      )}

      {modelUrl && (
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{
            position: 'absolute',
            top: 20,
            left: 20,
            zIndex: 12,
            px: 1.5,
            py: 1,
            borderRadius: 2,
            border: '1px solid rgba(255,255,255,0.12)',
            bgcolor: 'rgba(8,8,8,0.68)',
            backdropFilter: 'blur(18px)',
            color: '#fff',
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.4, textTransform: 'uppercase' }}>
            Noochieverse Studio
          </Typography>
          <Chip
            size="small"
            label={`${explorationScore}%`}
            sx={{
              height: 20,
              borderRadius: 1,
              border: '1px solid rgba(255,255,255,0.18)',
              bgcolor: 'rgba(255,255,255,0.08)',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.65rem',
            }}
          />
        </Stack>
      )}

      {modelUrl && panelOpen && (
        <Box
          sx={{
            position: 'absolute',
            top: { xs: 'auto', md: 14 },
            right: { xs: 8, md: 14 },
            bottom: { xs: 8, md: 14 },
            left: { xs: 8, md: 'auto' },
            zIndex: 10,
            width: { xs: 'auto', md: 390 },
            maxHeight: { xs: '68vh', md: 'calc(100dvh - 28px)' },
            display: 'flex',
            pointerEvents: 'none',
          }}
        >
          <Box
            sx={{
              width: '100%',
              p: 2.2,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.3,
              overflowY: 'auto',
              pointerEvents: 'auto',
              bgcolor: 'rgba(10, 10, 10, 0.78)',
              backdropFilter: 'blur(22px)',
              WebkitBackdropFilter: 'blur(22px)',
              borderRadius: 2.5,
              border: '1px solid rgba(255, 255, 255, 0.11)',
              color: '#ffffff',
              boxShadow: '0 30px 70px rgba(0,0,0,0.45)',
              '&::-webkit-scrollbar': { width: 5 },
              '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.2)', borderRadius: 1 },
            }}
          >
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack spacing={0.2}>
                <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.4, color: 'rgba(255,255,255,0.66)', textTransform: 'uppercase', fontSize: '0.63rem' }}>
                  Noochieverse
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.66rem' }}>
                  Real-time fragment viewer
                </Typography>
              </Stack>

              <IconButton
                size="small"
                onClick={() => setPanelOpen(false)}
                sx={{
                  color: 'rgba(255,255,255,0.5)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 1.25,
                  '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' },
                }}
              >
                <CloseRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Stack>

            <ModelInfo />

            {modelUrl && showGroundPlanner && <GroundPlanner />}

            <Toolbar />

            <Box
              sx={{
                border: '1px solid rgba(255,255,255,0.1)',
                bgcolor: 'rgba(255,255,255,0.03)',
                borderRadius: 2,
                p: 1.2,
              }}
            >
              <Stack spacing={1}>
                <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 1.2, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase', fontSize: '0.6rem' }}>
                  Runtime Stats
                </Typography>

                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    label={`BG: ${backgroundPreset.toUpperCase()}`}
                    sx={{
                      height: 24,
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      bgcolor: 'rgba(255,255,255,0.06)',
                      color: 'rgba(255,255,255,0.7)',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}
                  />
                  <Chip
                    size="small"
                    label={`${modelStats?.meshes ?? 0} meshes`}
                    sx={{
                      height: 24,
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      bgcolor: 'rgba(255,255,255,0.06)',
                      color: 'rgba(255,255,255,0.7)',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}
                  />
                  <Chip
                    size="small"
                    label={`${(modelStats?.triangles ?? 0).toLocaleString()} tris`}
                    sx={{
                      height: 24,
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      bgcolor: 'rgba(255,255,255,0.06)',
                      color: 'rgba(255,255,255,0.7)',
                      border: '1px solid rgba(255,255,255,0.12)',
                    }}
                  />
                </Stack>

                <Stack spacing={0.5}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'rgba(255,255,255,0.75)', fontSize: '0.68rem' }}>
                      Exploration Readiness
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 900, color: '#ffffff', fontSize: '0.72rem' }}>
                      {explorationScore}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={explorationScore}
                    sx={{
                      height: 6,
                      borderRadius: 2,
                      bgcolor: 'rgba(255,255,255,0.1)',
                      '& .MuiLinearProgress-bar': {
                        bgcolor: '#ffffff',
                        borderRadius: 2,
                      },
                    }}
                  />
                </Stack>
              </Stack>
            </Box>

            <Button
              variant="contained"
              component="label"
              startIcon={<CloudUploadRoundedIcon sx={{ fontSize: 18 }} />}
              fullWidth
              sx={{
                py: 1.1,
                bgcolor: 'rgba(255,255,255,0.1)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.15)',
                boxShadow: 'none',
                borderRadius: 1.5,
                fontWeight: 800,
                fontSize: '0.73rem',
                letterSpacing: 1,
                textTransform: 'uppercase',
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.16)',
                  boxShadow: 'none',
                },
              }}
            >
              Upload Fragment
              <input
                type="file"
                accept=".glb,.gltf"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleUpload(file)
                }}
                hidden
              />
            </Button>
          </Box>
        </Box>
      )}

      {!modelUrl && (
        <Box sx={{ position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)', zIndex: 2 }}>
          <Typography
            variant="caption"
            sx={{
              color: 'rgba(255,255,255,0.65)',
              textTransform: 'uppercase',
              letterSpacing: 1.2,
              fontSize: '0.65rem',
              px: 1.2,
              py: 0.5,
              borderRadius: 1.5,
              border: '1px solid rgba(255,255,255,0.15)',
              bgcolor: 'rgba(8,8,8,0.55)',
              backdropFilter: 'blur(10px)',
            }}
          >
            Noochieverse Shader Lab · GLB / GLTF
          </Typography>
        </Box>
      )}

      {/* Keyboard Shortcuts Help Panel */}
      {showHelp && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 30,
            maxWidth: 500,
            maxHeight: '80vh',
            overflowY: 'auto',
            p: 3,
            borderRadius: 3,
            border: '1px solid rgba(255,255,255,0.2)',
            bgcolor: 'rgba(10, 10, 10, 0.95)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            boxShadow: '0 40px 100px rgba(0,0,0,0.6)',
          }}
        >
          <Stack spacing={2.5}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h6" sx={{ fontWeight: 900, color: '#fff', letterSpacing: 1.2, textTransform: 'uppercase', fontSize: '1rem' }}>
                ⌨️ Keyboard Shortcuts
              </Typography>
              <IconButton
                size="small"
                onClick={() => setShowHelp(false)}
                sx={{
                  color: 'rgba(255,255,255,0.5)',
                  '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.1)' },
                }}
              >
                <CloseRoundedIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Stack>

            <Stack spacing={1.5} divider={<Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />}>
              {[
                { key: 'Enter', action: 'Enter to Sneaker Farm' },
                { key: 'R', action: 'Toggle Auto Rotate' },
                { key: 'G', action: 'Toggle Grid' },
                { key: 'S', action: 'Toggle Stats' },
                { key: 'B', action: 'Cycle Background' },
                { key: 'C', action: 'Reset Camera' },
                { key: 'P', action: 'Toggle Ground Planner' },
                { key: 'M', action: 'Toggle Control Panel' },
                { key: '? / H', action: 'Show This Help' },
              ].map((shortcut) => (
                <Stack key={shortcut.key} direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                    {shortcut.action}
                  </Typography>
                  <Box
                    sx={{
                      px: 1.2,
                      py: 0.6,
                      borderRadius: 1,
                      border: '1px solid rgba(255,255,255,0.25)',
                      bgcolor: 'rgba(255,255,255,0.08)',
                      minWidth: 60,
                      textAlign: 'center',
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 800,
                        color: '#ffffff',
                        letterSpacing: 0.5,
                        fontSize: '0.75rem',
                        textTransform: 'uppercase',
                      }}
                    >
                      {shortcut.key}
                    </Typography>
                  </Box>
                </Stack>
              ))}
            </Stack>

            <Typography
              variant="caption"
              sx={{
                color: 'rgba(255,255,255,0.55)',
                textAlign: 'center',
                p: 1.5,
                borderRadius: 1.5,
                bgcolor: 'rgba(255,255,255,0.03)',
              }}
            >
              Press ? or H anytime to toggle this guide
            </Typography>
          </Stack>
        </Box>
      )}
    </Box>
  )
}
