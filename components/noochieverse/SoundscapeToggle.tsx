'use client'

interface SoundscapeToggleProps {
  enabled: boolean
  onToggle: () => void
}

export function SoundscapeToggle({ enabled, onToggle }: SoundscapeToggleProps) {
  return (
    <button type="button" className={`nv-sound-toggle ${enabled ? 'is-active' : ''}`} onClick={onToggle} aria-pressed={enabled}>
      <span aria-hidden="true" />
      {enabled ? 'FOREST SOUNDS PLAYING' : 'SOUND OFF'}
    </button>
  )
}
