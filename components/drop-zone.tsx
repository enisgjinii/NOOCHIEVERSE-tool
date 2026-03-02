'use client'

import { useCallback, useState } from 'react'
import { Upload, X } from 'lucide-react'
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
    <div className="flex flex-col items-center justify-center h-full w-full p-8">
      <div className="max-w-lg w-full flex flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-3">
          <h1 className="text-4xl font-sans font-bold tracking-tight text-foreground text-balance text-center">
            3D Model Viewer
          </h1>
          <p className="text-muted-foreground text-sm font-mono tracking-wide uppercase">
            GLB / GLTF supported
          </p>
        </div>

        <label
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`
            relative flex flex-col items-center justify-center w-full aspect-square max-w-sm
            border-2 border-dashed rounded-xl cursor-pointer
            transition-all duration-300 ease-out
            ${
              isDragging
                ? 'border-foreground bg-accent scale-[1.02]'
                : 'border-border hover:border-muted-foreground hover:bg-accent/50'
            }
          `}
        >
          <input
            type="file"
            accept=".glb,.gltf"
            onChange={onFileChange}
            className="sr-only"
          />

          <div className="flex flex-col items-center gap-4">
            <div
              className={`
                p-4 rounded-full border border-border transition-colors duration-300
                ${isDragging ? 'bg-foreground text-background' : 'bg-secondary text-muted-foreground'}
              `}
            >
              <Upload className="w-6 h-6" />
            </div>
            <div className="flex flex-col items-center gap-1">
              <p className="text-foreground font-medium text-sm">
                {isDragging ? 'Drop your model' : 'Drag and drop your 3D model'}
              </p>
              <p className="text-muted-foreground text-xs font-mono">
                or click to browse
              </p>
            </div>
          </div>
        </label>
      </div>
    </div>
  )
}

export function ModelInfo() {
  const { fileName, clearModel } = useModelStore()

  if (!fileName) return null

  return (
    <div className="flex items-center gap-3 px-4 py-2 bg-card border border-border rounded-lg">
      <div className="w-2 h-2 rounded-full bg-foreground animate-pulse" />
      <span className="text-xs font-mono text-muted-foreground truncate max-w-48">
        {fileName}
      </span>
      <button
        onClick={clearModel}
        className="p-1 rounded-md hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
        aria-label="Remove model"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
