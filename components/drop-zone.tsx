'use client'

import { useCallback, useState } from 'react'
import UploadRoundedIcon from '@mui/icons-material/UploadRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import Link from 'next/link'
import {
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  Stack,
  Typography,
} from '@mui/material'
import { useModelStore } from '@/lib/store'

export function DropZone() {
  const { setModel, setLoading, setError } = useModelStore()
  const [isDragging, setIsDragging] = useState(false)

  const handleFile = useCallback(
    (file: File) => {
      const validExtensions = ['.glb', '.gltf']
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()

      if (!validExtensions.includes(ext)) {
        setError('Please upload a .glb or .gltf file')
        return
      }

      setLoading(true)
      setError(null)

      const url = URL.createObjectURL(file)
      setModel(url, file.name)
      setLoading(false)
    },
    [setModel, setLoading, setError]
  )

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const onFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  return (
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 4,
        display: 'grid',
        placeItems: 'center',
        p: 2.5,
      }}
    >
      <Stack sx={{ maxWidth: 700, width: '100%' }} alignItems="center" spacing={3}>
        <Stack alignItems="center" spacing={1.2}>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 900,
              textAlign: 'center',
              letterSpacing: 0.4,
              color: '#fff',
            }}
          >
            NOOCHIEVERSE
          </Typography>
          <Typography
            variant="body2"
            sx={{
              textTransform: 'uppercase',
              letterSpacing: 2,
              color: 'rgba(255,255,255,0.58)',
              textAlign: 'center',
            }}
          >
            Shader Lab · 3D Fragment Preview
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(255,255,255,0.68)',
              textAlign: 'center',
              maxWidth: 560,
              lineHeight: 1.8,
            }}
          >
            Drag a model fragment to begin. You can switch render modes, combine post-process outlines,
            and tune stylized shading for fast look-dev before production. Draco-compressed assets load
            faster when available.
          </Typography>
        </Stack>

        <Card
          component="label"
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          sx={{
            width: '100%',
            maxWidth: 520,
            minHeight: 310,
            cursor: 'pointer',
            border: '1.5px dashed',
            borderColor: isDragging ? 'rgba(255,255,255,0.62)' : 'rgba(255,255,255,0.25)',
            bgcolor: isDragging ? 'rgba(255,255,255,0.1)' : 'rgba(10,10,10,0.62)',
            backdropFilter: 'blur(14px)',
            transition: 'all 0.25s ease',
            transform: isDragging ? 'scale(1.02)' : 'scale(1)',
            '&:hover': {
              borderColor: 'rgba(255,255,255,0.65)',
              bgcolor: 'rgba(255,255,255,0.08)',
            },
            borderRadius: 2.5,
            boxShadow: '0 24px 70px rgba(0,0,0,0.4)',
          }}
        >
          <input
            type="file"
            accept=".glb,.gltf"
            onChange={onFileChange}
            hidden
          />

          <CardContent sx={{ height: '100%', display: 'flex', p: 3 }}>
            <Stack sx={{ height: '100%', width: '100%' }} alignItems="center" justifyContent="center" spacing={2}>
              <Box
                sx={{
                  width: 68,
                  height: 68,
                  borderRadius: 2,
                  border: '1px solid rgba(255,255,255,0.24)',
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: isDragging ? '#ffffff' : 'rgba(255,255,255,0.08)',
                  color: isDragging ? '#0f0f0f' : '#ffffff',
                }}
              >
                <UploadRoundedIcon sx={{ fontSize: 28 }} />
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#fff', textAlign: 'center' }}>
                {isDragging ? 'Release to Upload' : 'Drop Your Fragment Here'}
              </Typography>

              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.62)', textAlign: 'center' }}>
                or click to browse local assets
              </Typography>

              <Box
                sx={{
                  mt: 0.6,
                  px: 1.2,
                  py: 0.6,
                  borderRadius: 1.5,
                  border: '1px solid rgba(255,255,255,0.16)',
                  bgcolor: 'rgba(255,255,255,0.06)',
                }}
              >
                <Typography
                  variant="caption"
                  sx={{ color: 'rgba(255,255,255,0.78)', fontWeight: 700, letterSpacing: 0.4 }}
                >
                  Supported formats: .glb · .gltf · Draco-ready
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {/* Link to the pre-built project world */}
        <Link href="/project" style={{ textDecoration: 'none' }}>
          <Button
            sx={{
              color: 'rgba(255,255,255,0.72)',
              border: '1px solid rgba(255,255,255,0.22)',
              borderRadius: 1.5,
              fontWeight: 700,
              fontSize: '0.72rem',
              letterSpacing: 1,
              textTransform: 'uppercase',
              px: 3,
              py: 0.9,
              bgcolor: 'rgba(255,255,255,0.05)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              boxShadow: 'none',
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.13)',
                borderColor: 'rgba(255,255,255,0.55)',
                boxShadow: 'none',
              },
            }}
          >
            Enter to Sneaker Farm ↗
          </Button>
        </Link>
      </Stack>
    </Box>
  )
}

export function ModelInfo() {
  const { fileName, clearModel } = useModelStore()

  if (!fileName) return null

  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="center"
      justifyContent="space-between"
      sx={{
        px: 1.4,
        py: 0.9,
        borderRadius: 1.5,
        border: '1px solid rgba(255,255,255,0.1)',
        bgcolor: 'rgba(255,255,255,0.04)',
      }}
    >
      <Typography
        variant="caption"
        sx={{
          fontWeight: 700,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          color: 'rgba(255,255,255,0.8)',
          fontSize: '0.72rem',
        }}
      >
        {fileName}
      </Typography>
      <IconButton
        onClick={clearModel}
        aria-label="Remove model"
        size="small"
        sx={{
          color: 'rgba(255,255,255,0.45)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: 1,
          '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' },
        }}
      >
        <CloseRoundedIcon sx={{ fontSize: 14 }} />
      </IconButton>
    </Stack>
  )
}
