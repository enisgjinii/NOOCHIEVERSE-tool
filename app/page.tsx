'use client'

import { useMemo } from 'react'
import { useModelStore } from '@/lib/store'
import { DropZone, ModelInfo } from '@/components/drop-zone'
import { ModelViewer } from '@/components/model-viewer'
import { Toolbar } from '@/components/toolbar'
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded'
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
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

      {modelUrl && (
        <Box
          sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: 10,
            p: 2,
            width: { xs: '100%', sm: 370 },
            display: 'flex',
          }}
        >
          <Paper sx={{ width: '100%', p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5, overflowY: 'auto' }}>
            <Paper elevation={0} sx={{ px: 1.25, py: 0.75, borderRadius: 2 }}>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                NOOCHIEVERSE — 3D Model Viewing Tool
              </Typography>
            </Paper>

            <ModelInfo />
            <Toolbar />

            <Stack spacing={1}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, letterSpacing: 0.4 }}>
                NOOCHIEVERSE WORLD PROTOCOL
              </Typography>
              <Typography variant="caption" color="text.secondary">
                High-performance interactive WebGL world. Monochrome exploration is the core brand mechanic.
              </Typography>
              <Typography variant="caption" color="text.secondary">
                This site is a 3D model viewing tool for assets we are going to use in the Noochieverse project.
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Chip size="small" label={`Background: ${backgroundPreset.toUpperCase()}`} variant="outlined" />
                <Chip size="small" label={`Meshes: ${modelStats?.meshes ?? 0}`} variant="outlined" />
                <Chip size="small" label={`Triangles: ${(modelStats?.triangles ?? 0).toLocaleString()}`} variant="outlined" />
              </Stack>
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                Exploration Readiness: {explorationScore}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={explorationScore}
                sx={{
                  height: 8,
                  borderRadius: 999,
                  bgcolor: '#e9e9e9',
                  '& .MuiLinearProgress-bar': { bgcolor: '#0b0b0b' },
                }}
              />
            </Stack>

            <Button
              variant="outlined"
              component="label"
              startIcon={<CloudUploadRoundedIcon />}
              sx={{ bgcolor: 'background.paper', color: 'text.primary', borderColor: 'text.primary' }}
            >
              Upload New Fragment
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
          </Paper>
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
