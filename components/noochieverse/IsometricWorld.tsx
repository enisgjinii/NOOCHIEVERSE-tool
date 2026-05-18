'use client'

import { memo, useMemo } from 'react'
import type {
  Avatar,
  DistrictId,
  FarmPlot,
  MapObjectLayout,
  MaterialStory,
  Point,
  SelectedTarget,
  WorldDistrict,
} from '@/types/noochieverse'

interface IsometricWorldProps {
  districts: WorldDistrict[]
  materials: MaterialStory[]
  avatars: Avatar[]
  plots: FarmPlot[]
  guestPosition: Point | null
  selected: SelectedTarget
  zoom: number
  pan: Point
  editMode: boolean
  routeActive: boolean
  layouts: MapObjectLayout[]
  onWorldPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void
  onWheel: (event: React.WheelEvent<HTMLDivElement>) => void
  onDistrictSelect: (id: DistrictId) => void
  onMaterialSelect: (id: string) => void
  onAvatarSelect: (id: string) => void
  onPlotSelect: (id: string) => void
  onObjectPointerDown: (event: React.PointerEvent<HTMLElement>, id: string) => void
}

const treePoints = [
  [13, 31], [17, 38], [23, 27], [31, 24], [38, 19], [58, 20], [64, 24], [78, 34],
  [84, 45], [82, 56], [67, 79], [56, 77], [46, 80], [17, 61], [13, 70], [25, 78],
  [37, 77], [88, 64], [72, 18], [45, 38], [40, 44], [53, 37], [61, 42], [76, 74],
]

const citizenDots = Array.from({ length: 46 }, (_, index) => ({
  id: `dot-${index}`,
  x: 28 + ((index * 13) % 48),
  y: 31 + ((index * 17) % 42),
  delay: `${(index % 9) * 0.28}s`,
}))

function getLayout(layouts: MapObjectLayout[] | null | undefined, id: string, fallback: Point) {
  if (!Array.isArray(layouts)) return fallback
  return layouts.find((layout) => layout.id === id)?.position ?? fallback
}

function toStyle(position: Point): React.CSSProperties {
  return { left: `${position.x}%`, top: `${position.y}%` }
}

function districtClass(id: DistrictId) {
  return `nv-district nv-district-${id}`
}

function DistrictObject({
  district,
  position,
  selected,
  editMode,
  onSelect,
  onPointerDown,
}: {
  district: WorldDistrict
  position: Point
  selected: boolean
  editMode: boolean
  onSelect: (id: DistrictId) => void
  onPointerDown: (event: React.PointerEvent<HTMLElement>, id: string) => void
}) {
  return (
    <button
      type="button"
      className={`${districtClass(district.id)} ${selected ? 'is-selected' : ''} ${editMode ? 'is-editable' : ''}`}
      style={toStyle(position)}
      onClick={(event) => {
        event.stopPropagation()
        onSelect(district.id)
      }}
      onPointerDown={(event) => onPointerDown(event, district.id)}
      aria-label={`Open ${district.label}`}
    >
      <span className="nv-object-art" aria-hidden="true">
        <span />
      </span>
      <span className="nv-map-label">{district.label}</span>
      <span className="nv-floating-sign">
        <strong>{district.sign ?? district.label.toUpperCase()}</strong>
        {district.stat ? <small>{district.stat}</small> : null}
      </span>
    </button>
  )
}

const MemoDistrictObject = memo(DistrictObject)

export function IsometricWorld({
  districts,
  materials,
  avatars,
  plots,
  guestPosition,
  selected,
  zoom,
  pan,
  editMode,
  routeActive,
  layouts,
  onWorldPointerDown,
  onWheel,
  onDistrictSelect,
  onMaterialSelect,
  onAvatarSelect,
  onPlotSelect,
  onObjectPointerDown,
}: IsometricWorldProps) {
  const transform = useMemo(
    () => `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
    [pan.x, pan.y, zoom],
  )

  return (
    <section
      className="nv-world-viewport"
      aria-label="Interactive isometric Noochieverse map"
      onPointerDown={onWorldPointerDown}
      onWheel={onWheel}
    >
      <div className="nv-weather" aria-hidden="true">
        {Array.from({ length: 28 }, (_, index) => <span key={index} style={{ left: `${(index * 31) % 100}%`, animationDelay: `${index * 0.2}s` }} />)}
      </div>
      <div className="nv-world-stage" style={{ transform }}>
        <div className="nv-island" />
        <div className="nv-river" aria-hidden="true" />
        <div className="nv-path nv-path-main" aria-hidden="true" />
        <div className="nv-path nv-path-festival" aria-hidden="true" />
        <div className="nv-path nv-path-impact" aria-hidden="true" />
        {routeActive ? <div className="nv-route-highlight" aria-hidden="true" /> : null}

        <div className="nv-zone nv-zone-farm" aria-hidden="true" />
        <div className="nv-zone nv-zone-festival" aria-hidden="true" />
        <div className="nv-zone nv-zone-impact" aria-hidden="true" />
        <div className="nv-zone nv-zone-grove" aria-hidden="true" />

        {treePoints.map(([x, y], index) => (
          <span key={`${x}-${y}`} className={`nv-tree nv-tree-${index % 4}`} style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true" />
        ))}

        {plots.map((plot) => (
          <button
            key={plot.id}
            type="button"
            className={`nv-plot is-${plot.state} ${selected?.kind === 'plot' && selected.id === plot.id ? 'is-selected' : ''}`}
            style={toStyle(plot.position)}
            onClick={(event) => {
              event.stopPropagation()
              onPlotSelect(plot.id)
            }}
            aria-label={`${plot.id} ${plot.state}`}
          >
            <span />
          </button>
        ))}

        {materials.map((material) => {
          const position = getLayout(layouts, material.id, material.position)
          return (
            <button
              key={material.id}
              type="button"
              className={`nv-material-node ${selected?.kind === 'material' && selected.id === material.id ? 'is-selected' : ''} ${editMode ? 'is-editable' : ''}`}
              style={toStyle(position)}
              onClick={(event) => {
                event.stopPropagation()
                onMaterialSelect(material.id)
              }}
              onPointerDown={(event) => onObjectPointerDown(event, material.id)}
              aria-label={`Open material story for ${material.name}`}
            >
              <span aria-hidden="true" />
              <strong>{material.name}</strong>
            </button>
          )
        })}

        {districts.map((district) => (
          <MemoDistrictObject
            key={district.id}
            district={district}
            position={getLayout(layouts, district.id, district.position)}
            selected={selected?.kind === 'district' && selected.id === district.id}
            editMode={editMode}
            onSelect={onDistrictSelect}
            onPointerDown={onObjectPointerDown}
          />
        ))}

        {citizenDots.map((dot) => (
          <span key={dot.id} className="nv-citizen-dot" style={{ left: `${dot.x}%`, top: `${dot.y}%`, animationDelay: dot.delay }} aria-hidden="true" />
        ))}

        {avatars.map((avatar) => (
          <button
            key={avatar.id}
            type="button"
            className={`nv-avatar is-${avatar.type} ${selected?.kind === 'avatar' && selected.id === avatar.id ? 'is-selected' : ''}`}
            style={toStyle(avatar.position)}
            onClick={(event) => {
              event.stopPropagation()
              onAvatarSelect(avatar.id)
            }}
            aria-label={`Open ${avatar.name} avatar`}
          >
            {avatar.type === 'participant' || avatar.type === 'impactSupporter' ? <span className="nv-heart" aria-hidden="true" /> : null}
            <span className="nv-avatar-body" aria-hidden="true" />
            <strong>{avatar.batch}</strong>
          </button>
        ))}

        {guestPosition ? (
          <button
            type="button"
            className={`nv-avatar nv-guest ${selected?.kind === 'avatar' && selected.id === 'guest' ? 'is-selected' : ''}`}
            style={toStyle(guestPosition)}
            onClick={(event) => {
              event.stopPropagation()
              onAvatarSelect('guest')
            }}
            aria-label="Open guest visitor avatar"
          >
            <span className="nv-avatar-body" aria-hidden="true" />
            <strong>GUEST</strong>
          </button>
        ) : null}

        <div className="nv-minimap" aria-label="World legend">
          <span>Farm</span>
          <span>Shop</span>
          <span>Grove</span>
          <span>Festival</span>
          <span>Impact</span>
        </div>
      </div>
    </section>
  )
}
