'use client'

import { useMemo, useState } from 'react'
import { useModelStore } from '@/lib/store'
import { DropZone, ModelInfo } from '@/components/drop-zone'
import { ModelViewer } from '@/components/model-viewer'
import { Toolbar } from '@/components/toolbar'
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
  } = useModelStore()

  const [panelOpen, setPanelOpen] = useState(true)

  const explorationScore = useMemo(() => {
    if (!modelUrl) return 0
    let score = 40
    if (autoRotate) score += 20
    if (showGrid) score += 20
    if (showStats) score += 20
    return Math.min(score, 100)
  }, [autoRotate, modelUrl, showGrid, showStats])

  return (
    <Box component="main" sx={{ position: 'relative', height: '100vh', width: '100%', overflow: 'hidden' }}>
      <ModelViewer />

      {!modelUrl && <DropZone />}

      <Snackbar
        open={Boolean(error)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        message={error}
      />

      {/* Floating toggle button for sidebar */}
      {modelUrl && !panelOpen && (
        <Fab
          size="small"
          onClick={() => setPanelOpen(true)}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 20,
            bgcolor: 'rgba(10, 10, 10, 0.85)',
            color: '#ffffff',
            backdropFilter: 'blur(12px)',
            '&:hover': { bgcolor: 'rgba(10, 10, 10, 0.95)' },
          }}
        >
          <MenuRoundedIcon fontSize="small" />
        </Fab>
      )}

      {/* Dark Floating Sidebar */}
      {modelUrl && panelOpen && (
        <Box
          sx={{
            position: 'absolute',
            top: { xs: 'auto', sm: 0 },
            right: 0,
            bottom: 0,
            left: { xs: 0, sm: 'auto' },
            zIndex: 10,
            p: { xs: 1, sm: 1.5 },
            width: { xs: '100%', sm: 340 },
            maxHeight: { xs: '55vh', sm: '100%' },
            display: 'flex',
            pointerEvents: 'none',
          }}
        >
          <Box
            sx={{
              width: '100%',
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              overflowY: 'auto',
              pointerEvents: 'auto',
              bgcolor: 'rgba(10, 10, 10, 0.82)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              borderRadius: 3,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#ffffff',
              '&::-webkit-scrollbar': { width: 4 },
              '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
              '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.15)', borderRadius: 2 },
            }}
          >
            {/* Header */}
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 1.2, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', fontSize: '0.6rem' }}>
                NOOCHIEVERSE
              </Typography>
              <IconButton size="small" onClick={() => setPanelOpen(false)} sx={{ color: 'rgba(255,255,255,0.4)', '&:hover': { color: '#fff' } }}>
                <CloseRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Stack>

            {/* Model Info */}
            <ModelInfo />

            {/* Toolbar */}
            <Toolbar />

            {/* Stats Section */}
            <Stack spacing={1.5} sx={{ mt: 0.5 }}>
              <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 1.5, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', fontSize: '0.55rem' }}>
                WORLD PROTOCOL
              </Typography>

              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.6, fontSize: '0.7rem' }}>
                High-performance interactive WebGL world. Monochrome exploration is the core brand mechanic.
              </Typography>

              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                <Chip
                  size="small"
                  label={backgroundPreset.toUpperCase()}
                  sx={{
                    height: 22,
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    bgcolor: 'rgba(255,255,255,0.06)',
                    color: 'rgba(255,255,255,0.6)',
                    border: '1px solid rgba(255,255,255,0.1)',
                  }}
                />
                <Chip
                  size="small"
                  label={`${modelStats?.meshes ?? 0} meshes`}
                  sx={{
                    height: 22,
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    bgcolor: 'rgba(255,255,255,0.06)',
                    color: 'rgba(255,255,255,0.6)',
                    border: '1px solid rgba(255,255,255,0.1)',
                  }}
                />
                <Chip
                  size="small"
                  label={`${(modelStats?.triangles ?? 0).toLocaleString()} tris`}
                  sx={{
                    height: 22,
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    bgcolor: 'rgba(255,255,255,0.06)',
                    color: 'rgba(255,255,255,0.6)',
                    border: '1px solid rgba(255,255,255,0.1)',
                  }}
                />
              </Stack>

              {/* Progress */}
              <Stack spacing={0.5}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography variant="caption" sx={{ fontWeight: 700, color: 'rgba(255,255,255,0.7)', fontSize: '0.65rem' }}>
                    Exploration Readiness
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 800, color: '#ffffff', fontSize: '0.7rem' }}>
                    {explorationScore}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={explorationScore}
                  sx={{
                    height: 4,
                    borderRadius: 999,
                    bgcolor: 'rgba(255,255,255,0.08)',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: '#ffffff',
                      borderRadius: 999,
                    },
                  }}
                />
              </Stack>
            </Stack>

            {/* Upload Button */}
            <Button
              variant="contained"
              component="label"
              startIcon={<CloudUploadRoundedIcon sx={{ fontSize: 16 }} />}
              fullWidth
              sx={{
                mt: 0.5,
                py: 1,
                bgcolor: 'rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.8)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: 'none',
                borderRadius: 2,
                fontWeight: 700,
                fontSize: '0.7rem',
                letterSpacing: 1,
                textTransform: 'uppercase',
                '&:hover': {
                  bgcolor: 'rgba(255,255,255,0.14)',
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
                  if (file) {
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
                }}
                hidden
              />
            </Button>
          </Box>
        </Box>
      )}

      {!modelUrl && (
        <Box sx={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)' }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1.1 }}>
            Black & White / Supports .glb and .gltf
          </Typography>
        </Box>
      )}
    </Box>
  )
}
