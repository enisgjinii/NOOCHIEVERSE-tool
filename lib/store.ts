import { create } from 'zustand'

export type ViewMode = 'wireframe' | 'solid' | 'normals'

interface ModelState {
  modelUrl: string | null
  fileName: string | null
  isLoading: boolean
  viewMode: ViewMode
  autoRotate: boolean
  showGrid: boolean
  error: string | null
  setModel: (url: string, name: string) => void
  clearModel: () => void
  setLoading: (loading: boolean) => void
  setViewMode: (mode: ViewMode) => void
  toggleAutoRotate: () => void
  toggleGrid: () => void
  setError: (error: string | null) => void
}

export const useModelStore = create<ModelState>((set) => ({
  modelUrl: null,
  fileName: null,
  isLoading: false,
  viewMode: 'solid',
  autoRotate: true,
  showGrid: true,
  error: null,
  setModel: (url, name) => set({ modelUrl: url, fileName: name, error: null }),
  clearModel: () => {
    set((state) => {
      if (state.modelUrl) {
        URL.revokeObjectURL(state.modelUrl)
      }
      return { modelUrl: null, fileName: null, error: null }
    })
  },
  setLoading: (loading) => set({ isLoading: loading }),
  setViewMode: (mode) => set({ viewMode: mode }),
  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  setError: (error) => set({ error }),
}))
