'use client'

import { memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { EffectComposer } from '@react-three/postprocessing'
import { NoochiverseEffect } from '@/lib/effects/noochieverse-effect'
import * as THREE from 'three'
import {
  Box, Button, Chip, CircularProgress, Divider,
  IconButton, Slider, Stack, Tooltip, Typography,
} from '@mui/material'
import Link from 'next/link'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import ExploreRoundedIcon from '@mui/icons-material/ExploreRounded'
import SaveAltRoundedIcon from '@mui/icons-material/SaveAltRounded'
import VerticalSplitRoundedIcon from '@mui/icons-material/VerticalSplitRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import DirectionsWalkRoundedIcon from '@mui/icons-material/DirectionsWalkRounded'
import {
  NoochieverseMap2D,
  type PlannerMapCategory,
  type PlannerMapItem,
  type PlannerPlacementPreset,
  type PlannerWorldMapData,
} from '@/components/noochieverse-map-2d'
import { NOOCHIEVERSE_DEFAULT_LAYOUT_JSON } from './default-layout'

/* ── Constants ──────────────────────────────── */

const BASE = '/POSSIBLE%203D%20ASSETS%20NOOCHIEVERSE'
const DONUT_WORLD_URL = `${BASE}/Donut%20World%203D%20Model.glb`
const PLAYER_MODEL_URL = `${BASE}/Smiley%20Cartoon%20Character%203D%20Model.glb`
const GROUND_Y = -1.2
const INTRO_DURATION = 10
const INTRO_ENABLED = true
const FARM_ASSET_SCALE_MULTIPLIER = 1.12
const PLAYER_START_POSITION: [number, number, number] = [0, GROUND_Y, 10.5]
const PLAYER_MODEL_HEIGHT = 1.86
const PLAYER_HEIGHT = 1.02
const PLAYER_RADIUS = 0.62
const PLAYER_WALK_SPEED = 4.6
const PLAYER_RUN_SPEED = 7.25
const PLAYER_TURN_SPEED = 2.5
const FOLLOW_CAMERA_HEIGHT = 4.2
const FOLLOW_CAMERA_DISTANCE = 8.8
const FOLLOW_CAMERA_SIDE_OFFSET = 1.15
const FOLLOW_CAMERA_LOOK_HEIGHT = 1.45
const WORLD_LIMIT_X = 138
const WORLD_LIMIT_Z_NORTH = 52
const WORLD_LIMIT_Z_SOUTH = 38
const SECOND_DISTRICT_OFFSET: [number, number, number] = [34, 0, -1.5]
const THIRD_DISTRICT_OFFSET: [number, number, number] = [68, 0, 2.4]
const UPPER_GROVE_OFFSET: [number, number, number] = [18, 0, 18.5]
const FOURTH_DISTRICT_OFFSET: [number, number, number] = [102, 0, 1.8]
const SOUTH_BEACH_OFFSET: [number, number, number] = [18, 0, -24]
const DEEP_FOREST_OFFSET: [number, number, number] = [18, 0, 38]
const LAYOUT_EXPORT_KIND = 'noochieverse-layout'
const LAYOUT_EXPORT_VERSION = 1
const LAYOUT_DRAFT_STORAGE_KEY = 'noochieverse:layout-draft:v1'

type MovementKey = 'w' | 'a' | 's' | 'd' | 'arrowup' | 'arrowleft' | 'arrowdown' | 'arrowright' | 'shift'
type MovementState = Record<MovementKey, boolean>
type HotspotId = 'campfire' | 'cabin' | 'tree-house' | 'bar' | 'commons' | 'garage' | 'orchard' | 'lookout' | 'bazaar' | 'meadow' | 'watchtower' | 'grove' | 'shore' | 'tideline' | 'forest-camp' | 'deep-pines' | 'east-market' | 'east-ridge'

const EMPTY_MOVEMENT_STATE: MovementState = {
  w: false,
  a: false,
  s: false,
  d: false,
  arrowup: false,
  arrowleft: false,
  arrowdown: false,
  arrowright: false,
  shift: false,
}

/* ── Asset definitions ──────────────────────── */

type AssetKind = 'ground' | 'cloud' | 'bird'

interface AssetDef {
  url: string
  pos: [number, number, number]
  size: number
  rot?: number
  kind?: AssetKind
  bobFreq?: number   // vertical bob frequency override
}

interface WorldCollider {
  position: [number, number, number]
  radius: number
}

interface HotspotDef {
  id: HotspotId
  title: string
  badge: string
  description: string
  prompt: string
  accent: string
  position: [number, number, number]
  radius: number
  bullets: string[]
}

function offsetTuple(position: [number, number, number], offset: [number, number, number]): [number, number, number] {
  return [position[0] + offset[0], position[1] + offset[1], position[2] + offset[2]]
}

function offsetAsset(asset: AssetDef, offset: [number, number, number], options?: { rotationOffset?: number; sizeMultiplier?: number }): AssetDef {
  return {
    ...asset,
    pos: offsetTuple(asset.pos, offset),
    size: asset.size * (options?.sizeMultiplier ?? 1),
    rot: (asset.rot ?? 0) + (options?.rotationOffset ?? 0),
  }
}

function offsetCollider(collider: WorldCollider, offset: [number, number, number], radiusMultiplier = 1): WorldCollider {
  return {
    position: offsetTuple(collider.position, offset),
    radius: collider.radius * radiusMultiplier,
  }
}

/* Every GLB from the public folder is placed somewhere */
const PRIMARY_SCENE_ASSETS: AssetDef[] = [
  // ── Structures ──────────────────────────────
  { url: `${BASE}/Cabin.glb`,                          pos: [-10.9, GROUND_Y, -4.7 ], size: 4.2, rot: 0.28 },
  { url: `${BASE}/Tree%20House.glb`,                   pos: [ 10.6, GROUND_Y, -5.4 ], size: 5.0, rot: -0.14 },
  { url: `${BASE}/Tent%20(1).glb`,                     pos: [ 3.4, GROUND_Y, -4.2 ], size: 1.95, rot: -0.45 },
  { url: `${BASE}/Tent%20(2).glb`,                     pos: [ 5.7, GROUND_Y, -2.9 ], size: 1.8, rot:  1.05 },
  { url: `${BASE}/Bar.glb`,                            pos: [-13.4, GROUND_Y,  3.4 ], size: 3.8, rot:  0.56 },
  { url: `${BASE}/Vending%20Macine.glb`,               pos: [-9.2, GROUND_Y,  1.2 ], size: 1.2, rot: -0.85 },

  // ── Vehicles ────────────────────────────────
  { url: `${BASE}/Open%20Truck.glb`,                   pos: [-9.0, GROUND_Y,  6.5 ], size: 3.0, rot: -0.45 },
  { url: `${BASE}/Truck%20Armored.glb`,                pos: [-14.6, GROUND_Y, -0.6 ], size: 3.5, rot:  1.66 },

  // ── Focal elements ───────────────────────────
  { url: `${BASE}/Campfire.glb`,                       pos: [ 0,   GROUND_Y,  0   ], size: 0.9 },

  // ── Trees ────────────────────────────────────
  { url: `${BASE}/Tree.glb`,                           pos: [ 6.2, GROUND_Y,  7.4 ], size: 2.9 },
  { url: `${BASE}/Tree.glb`,                           pos: [-5.8, GROUND_Y,  7.1 ], size: 2.35, rot:  0.7 },
  { url: `${BASE}/Tree.glb`,                           pos: [ 4.3, GROUND_Y, -8.5 ], size: 3.0, rot: -0.3 },
  { url: `${BASE}/Tree%20(2).glb`,                     pos: [-10.2, GROUND_Y,  8.8 ], size: 3.6, rot:  0.5 },
  { url: `${BASE}/Tree%20(6).glb`,                     pos: [ 13.1, GROUND_Y,  2.7 ], size: 3.0, rot: -1.0 },
  { url: `${BASE}/Trees.glb`,                          pos: [ 9.4, GROUND_Y,  8.1 ], size: 5.2 },
  { url: `${BASE}/Pine.glb`,                           pos: [-2.1, GROUND_Y, -10.4 ], size: 3.2, rot:  0.2 },
  { url: `${BASE}/Pine%20(1).glb`,                     pos: [ 2.8, GROUND_Y,  10.6 ], size: 2.9, rot:  0.9 },
  { url: `${BASE}/Pine%20Trees.glb`,                   pos: [-12.8, GROUND_Y, -8.6 ], size: 6.1 },
  { url: `${BASE}/Birch%20Trees.glb`,                  pos: [ 11.4, GROUND_Y,  10.1 ], size: 4.6, rot: -0.3 },
  { url: `${BASE}/Maple%20Trees.glb`,                  pos: [-8.8, GROUND_Y,  0.7 ], size: 3.9, rot: -0.4 },
  { url: `${BASE}/Palm%20Trees.glb`,                   pos: [14.6, GROUND_Y, -8.8 ], size: 5.1, rot:  0.2 },
  { url: `${BASE}/Dead%20Trees.glb`,                   pos: [-15.0,GROUND_Y,  7.5 ], size: 4.0, rot:  0.8 },
  { url: `${BASE}/Dead%20Trees-F5I0Q7TwO5.glb`,        pos: [ 13.8, GROUND_Y, -11.1 ], size: 4.5, rot: -0.5 },

  // ── Vegetation / props ───────────────────────
  { url: `${BASE}/Rocks.glb`,                          pos: [ 1.8, GROUND_Y, -2.8 ], size: 0.95, rot:  0.6 },
  { url: `${BASE}/Rocks.glb`,                          pos: [-2.1, GROUND_Y, -2.3 ], size: 0.65, rot:  1.3 },
  { url: `${BASE}/Rocks.glb`,                          pos: [ 3.2, GROUND_Y,  2.6 ], size: 0.55, rot: -0.8 },
  { url: `${BASE}/Rocks.glb`,                          pos: [-6.8, GROUND_Y, -3.9 ], size: 1.2,  rot:  2.1 },
  { url: `${BASE}/Rocks.glb`,                          pos: [ 7.8, GROUND_Y,  6.8 ], size: 0.8,  rot:  0.3 },

  { url: `${BASE}/Flowers.glb`,                        pos: [ 2.4, GROUND_Y,  4.8 ], size: 0.56 },
  { url: `${BASE}/Flowers.glb`,                        pos: [-3.8, GROUND_Y,  4.2 ], size: 0.48, rot:  1.5 },
  { url: `${BASE}/Flowers.glb`,                        pos: [-1.6, GROUND_Y, -3.6 ], size: 0.44 },
  { url: `${BASE}/Flowers.glb`,                        pos: [ 5.9, GROUND_Y, -6.8 ], size: 0.52, rot:  0.8 },
  { url: `${BASE}/Flower%20Bushes.glb`,                pos: [-7.2, GROUND_Y, -3.6 ], size: 0.95, rot: -0.4 },
  { url: `${BASE}/Flower%20Bushes.glb`,                pos: [ 8.0, GROUND_Y, -5.1 ], size: 1.10, rot:  0.7 },
  { url: `${BASE}/generic%20flower%203.glb`,           pos: [ 6.5, GROUND_Y,  2.2 ], size: 0.62, rot:  1.2 },
  { url: `${BASE}/generic%20flower%203.glb`,           pos: [-5.4, GROUND_Y,  1.8 ], size: 0.52, rot: -0.3 },

  { url: `${BASE}/Grass.glb`,                          pos: [ 3.2, GROUND_Y,  5.4 ], size: 0.72 },
  { url: `${BASE}/Grass.glb`,                          pos: [-2.6, GROUND_Y,  5.9 ], size: 0.58, rot:  1.1 },
  { url: `${BASE}/Grass.glb`,                          pos: [ 1.0, GROUND_Y,  6.5 ], size: 0.66, rot:  0.4 },
  { url: `${BASE}/Grass2.glb`,                         pos: [-6.2, GROUND_Y,  0.7 ], size: 0.84, rot: -0.6 },
  { url: `${BASE}/Grass2.glb`,                         pos: [ 5.4, GROUND_Y, -0.8 ], size: 0.69, rot:  1.8 },
  { url: `${BASE}/Clover.glb`,                         pos: [-1.7, GROUND_Y,  2.6 ], size: 0.37 },
  { url: `${BASE}/Clover.glb`,                         pos: [ 2.7, GROUND_Y,  3.0 ], size: 0.34, rot:  0.9 },

  { url: `${BASE}/Bushes.glb`,                         pos: [-5.1, GROUND_Y, -1.2 ], size: 1.55, rot:  0.5 },
  { url: `${BASE}/Bushes.glb`,                         pos: [ 7.1, GROUND_Y,  3.7 ], size: 1.35, rot: -1.2 },
  { url: `${BASE}/Small%20Plant.glb`,                  pos: [-2.1, GROUND_Y, -2.0 ], size: 0.44 },
  { url: `${BASE}/Small%20Plant.glb`,                  pos: [ 4.1, GROUND_Y,  1.5 ], size: 0.40, rot:  2.0 },
  { url: `${BASE}/Green%20Succulent.glb`,              pos: [ 1.2, GROUND_Y, -2.0 ], size: 0.36 },
  { url: `${BASE}/Green%20Succulent.glb`,              pos: [-4.6, GROUND_Y,  5.1 ], size: 0.47, rot:  0.6 },
  { url: `${BASE}/Seed.glb`,                           pos: [ 2.1, GROUND_Y, -1.8 ], size: 0.27 },
  { url: `${BASE}/Seed.glb`,                           pos: [-1.6, GROUND_Y,  1.1 ], size: 0.24, rot:  1.4 },

  // ── Veggies (scattered like a garden) ───────
  { url: `${BASE}/Carrot.glb`,                         pos: [-9.2, GROUND_Y,  9.7 ], size: 0.58 },
  { url: `${BASE}/Beet.glb`,                           pos: [-8.3, GROUND_Y,  10.4], size: 0.53, rot:  0.3 },
  { url: `${BASE}/Radish.glb`,                         pos: [-10.1, GROUND_Y,  10.8], size: 0.52, rot: -0.5 },
  { url: `${BASE}/Turnip.glb`,                         pos: [-8.7, GROUND_Y,  11.4], size: 0.58, rot:  1.0 },

  // ── Clouds ───────────────────────────────────
  { url: `${BASE}/Cloud.glb`,              pos: [  0.0, 5.9,  1.8 ], size: 3.9, kind: 'cloud' },
  { url: `${BASE}/Cloud.glb`,              pos: [  6.6, 6.8, -2.4 ], size: 2.9, kind: 'cloud', rot: 0.35 },
  { url: `${BASE}/Cloud.glb`,              pos: [ -6.2, 6.2, -1.0 ], size: 3.1, kind: 'cloud', rot: -0.25 },
  { url: `${BASE}/Cumulus%20Clouds%202.glb`, pos: [  3.2, 7.6, -8.8 ], size: 4.7, kind: 'cloud' },
  { url: `${BASE}/Cumulus%20Clouds%205.glb`, pos: [ -9.4, 7.0, -4.4 ], size: 4.9, kind: 'cloud', rot: 0.35 },
  { url: `${BASE}/Cumulus%20Clouds6.glb`,   pos: [  10.4, 7.5, -6.4 ], size: 4.2, kind: 'cloud', rot: -0.45 },
]

const DETAIL_ASSETS: AssetDef[] = [
  { url: `${BASE}/Rocks.glb`,                pos: [-0.9, GROUND_Y, -3.8], size: 0.48, rot: 0.3 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 2.8, GROUND_Y, -4.0], size: 0.42, rot: 1.1 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 5.1, GROUND_Y, -3.0], size: 0.36, rot: 2.1 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 7.0, GROUND_Y, -1.7], size: 0.38, rot: 0.7 },
  { url: `${BASE}/Rocks.glb`,                pos: [-7.7, GROUND_Y, -5.6], size: 0.55, rot: 0.5 },
  { url: `${BASE}/Rocks.glb`,                pos: [ 9.3, GROUND_Y,  4.7], size: 0.46, rot: 1.9 },
  { url: `${BASE}/Flowers.glb`,              pos: [-4.8, GROUND_Y,  3.1], size: 0.34, rot: 0.4 },
  { url: `${BASE}/Flowers.glb`,              pos: [ 1.9, GROUND_Y, -4.9], size: 0.32, rot: 1.0 },
  { url: `${BASE}/Flowers.glb`,              pos: [ 4.1, GROUND_Y, -5.4], size: 0.30, rot: 1.7 },
  { url: `${BASE}/Flowers.glb`,              pos: [ 6.5, GROUND_Y, -2.7], size: 0.33, rot: 0.6 },
  { url: `${BASE}/Flower%20Bushes.glb`,      pos: [-8.4, GROUND_Y, -4.9], size: 0.82, rot: 1.4 },
  { url: `${BASE}/Flower%20Bushes.glb`,      pos: [ 9.0, GROUND_Y,  3.4], size: 0.86, rot: -0.8 },
  { url: `${BASE}/Grass.glb`,                pos: [-3.5, GROUND_Y,  6.6], size: 0.46, rot: 0.9 },
  { url: `${BASE}/Grass.glb`,                pos: [ 3.9, GROUND_Y,  7.1], size: 0.44, rot: 0.2 },
  { url: `${BASE}/Grass2.glb`,               pos: [ 7.7, GROUND_Y,  5.8], size: 0.56, rot: -0.4 },
  { url: `${BASE}/Grass2.glb`,               pos: [-8.6, GROUND_Y,  5.5], size: 0.58, rot: 0.7 },
  { url: `${BASE}/Clover.glb`,               pos: [-0.2, GROUND_Y, -2.8], size: 0.25, rot: 0.5 },
  { url: `${BASE}/Clover.glb`,               pos: [ 1.4, GROUND_Y,  3.9], size: 0.26, rot: 1.1 },
  { url: `${BASE}/Small%20Plant.glb`,        pos: [-5.2, GROUND_Y,  6.8], size: 0.34, rot: 0.9 },
  { url: `${BASE}/Small%20Plant.glb`,        pos: [ 7.2, GROUND_Y, -6.0], size: 0.36, rot: 1.8 },
  { url: `${BASE}/Green%20Succulent.glb`,    pos: [ 4.8, GROUND_Y,  2.8], size: 0.31, rot: 1.7 },
  { url: `${BASE}/Green%20Succulent.glb`,    pos: [-3.6, GROUND_Y,  4.8], size: 0.33, rot: 0.4 },
  { url: `${BASE}/Bushes.glb`,               pos: [-10.3, GROUND_Y,  1.2], size: 1.02, rot: 0.3 },
  { url: `${BASE}/Bushes.glb`,               pos: [ 11.3, GROUND_Y,  0.9], size: 0.94, rot: -0.6 },
  { url: `${BASE}/Carrot.glb`,               pos: [-10.3, GROUND_Y,  9.1], size: 0.34, rot: 0.6 },
  { url: `${BASE}/Turnip.glb`,               pos: [-7.8, GROUND_Y,  11.0], size: 0.36, rot: 0.2 },
  { url: `${BASE}/Cloud.glb`,                pos: [ 12.8, 6.8,  0.8], size: 2.4, kind: 'cloud', rot: 0.2 },
  { url: `${BASE}/Cloud.glb`,                pos: [-12.4, 6.5, -3.2], size: 2.3, kind: 'cloud', rot: -0.4 },
  { url: `${BASE}/Grass.glb`,                pos: [ 8.2, GROUND_Y, -7.2], size: 0.52, rot: 1.4 },
  { url: `${BASE}/Grass2.glb`,               pos: [-9.8, GROUND_Y, -6.8], size: 0.66, rot: -0.2 },
  { url: `${BASE}/Flowers.glb`,              pos: [ 10.2, GROUND_Y, -6.5], size: 0.29, rot: 0.3 },
  { url: `${BASE}/Flowers.glb`,              pos: [-10.8, GROUND_Y, -3.3], size: 0.31, rot: 1.3 },
  { url: `${BASE}/Bushes.glb`,               pos: [ 12.4, GROUND_Y, -7.4], size: 0.82, rot: 0.8 },
  { url: `${BASE}/Clover.glb`,               pos: [-6.3, GROUND_Y,  8.0], size: 0.24, rot: 0.6 },
]

const SECONDARY_PRIMARY_ASSETS = PRIMARY_SCENE_ASSETS.map((asset) => (
  offsetAsset(asset, SECOND_DISTRICT_OFFSET, {
    rotationOffset: asset.kind === 'cloud' ? 0.12 : 0.18,
    sizeMultiplier: asset.kind === 'cloud' ? 1.06 : 1.04,
  })
))

const SECONDARY_DETAIL_ASSETS = DETAIL_ASSETS.map((asset) => (
  offsetAsset(asset, SECOND_DISTRICT_OFFSET, {
    rotationOffset: asset.kind === 'cloud' ? -0.08 : 0.22,
    sizeMultiplier: asset.kind === 'cloud' ? 1.08 : 1.03,
  })
))

const TERTIARY_PRIMARY_ASSETS = PRIMARY_SCENE_ASSETS.map((asset) => (
  offsetAsset(asset, THIRD_DISTRICT_OFFSET, {
    rotationOffset: asset.kind === 'cloud' ? 0.3 : -0.24,
    sizeMultiplier: asset.kind === 'cloud' ? 1.16 : 1.06,
  })
))

const TERTIARY_DETAIL_ASSETS = DETAIL_ASSETS.map((asset) => (
  offsetAsset(asset, THIRD_DISTRICT_OFFSET, {
    rotationOffset: asset.kind === 'cloud' ? 0.1 : -0.18,
    sizeMultiplier: asset.kind === 'cloud' ? 1.1 : 1.05,
  })
))

const CONNECTOR_ASSETS: AssetDef[] = [
  { url: `${BASE}/Trees.glb`,           pos: [18.8, GROUND_Y, 10.2], size: 4.8, rot: 0.45 },
  { url: `${BASE}/Trees.glb`,           pos: [17.5, GROUND_Y, -9.4], size: 4.4, rot: -0.4 },
  { url: `${BASE}/Bushes.glb`,          pos: [15.4, GROUND_Y, 4.7], size: 1.15, rot: 0.3 },
  { url: `${BASE}/Bushes.glb`,          pos: [22.6, GROUND_Y, 1.8], size: 1.08, rot: -0.6 },
  { url: `${BASE}/Flower%20Bushes.glb`, pos: [20.2, GROUND_Y, -2.6], size: 0.98, rot: 0.9 },
  { url: `${BASE}/Rocks.glb`,           pos: [19.4, GROUND_Y, 2.6], size: 0.72, rot: 1.2 },
  { url: `${BASE}/Rocks.glb`,           pos: [23.4, GROUND_Y, -4.4], size: 0.86, rot: 0.35 },
  { url: `${BASE}/Flowers.glb`,         pos: [21.1, GROUND_Y, 4.8], size: 0.44, rot: 0.65 },
  { url: `${BASE}/Flowers.glb`,         pos: [24.2, GROUND_Y, -0.7], size: 0.38, rot: 1.35 },
  { url: `${BASE}/Grass.glb`,           pos: [16.4, GROUND_Y, -1.4], size: 0.58, rot: 0.4 },
  { url: `${BASE}/Grass2.glb`,          pos: [24.8, GROUND_Y, 3.9], size: 0.72, rot: -0.25 },
  { url: `${BASE}/Cloud.glb`,           pos: [19.5, 6.8, -2.4], size: 2.7, kind: 'cloud', rot: 0.2 },
  { url: `${BASE}/Cloud.glb`,           pos: [23.8, 7.2, 1.9], size: 2.2, kind: 'cloud', rot: -0.35 },
]

const EAST_CONNECTOR_ASSETS: AssetDef[] = [
  { url: `${BASE}/Trees.glb`,             pos: [48.2, GROUND_Y, 11.8], size: 4.9, rot: -0.25 },
  { url: `${BASE}/Trees.glb`,             pos: [50.5, GROUND_Y, -10.6], size: 4.7, rot: 0.38 },
  { url: `${BASE}/Bushes.glb`,            pos: [43.8, GROUND_Y, 3.8], size: 1.16, rot: 0.4 },
  { url: `${BASE}/Flower%20Bushes.glb`,   pos: [46.1, GROUND_Y, -3.7], size: 1.02, rot: -0.6 },
  { url: `${BASE}/Grass2.glb`,            pos: [52.4, GROUND_Y, 4.2], size: 0.78, rot: 0.25 },
  { url: `${BASE}/Rocks.glb`,             pos: [45.7, GROUND_Y, 5.6], size: 0.82, rot: 0.75 },
  { url: `${BASE}/Rocks.glb`,             pos: [51.8, GROUND_Y, -5.8], size: 0.94, rot: -0.3 },
  { url: `${BASE}/Flowers.glb`,           pos: [49.9, GROUND_Y, 2.6], size: 0.46, rot: 1.1 },
  { url: `${BASE}/Cloud.glb`,             pos: [47.8, 7.1, -1.6], size: 2.8, kind: 'cloud', rot: 0.15 },
  { url: `${BASE}/Cloud.glb`,             pos: [52.7, 6.6, 3.5], size: 2.4, kind: 'cloud', rot: -0.2 },
]

const UPPER_GROVE_ASSETS: AssetDef[] = [
  { url: `${BASE}/Tree%20House.glb`,      pos: offsetTuple([10.6, GROUND_Y, -5.4], UPPER_GROVE_OFFSET), size: 4.7, rot: 0.42 },
  { url: `${BASE}/Cabin.glb`,             pos: offsetTuple([-10.9, GROUND_Y, -4.7], UPPER_GROVE_OFFSET), size: 3.9, rot: -0.22 },
  { url: `${BASE}/Tent%20(1).glb`,        pos: offsetTuple([2.8, GROUND_Y, -2.2], UPPER_GROVE_OFFSET), size: 1.7, rot: 0.55 },
  { url: `${BASE}/Campfire.glb`,          pos: offsetTuple([0, GROUND_Y, 0], UPPER_GROVE_OFFSET), size: 0.84 },
  { url: `${BASE}/Pine%20Trees.glb`,      pos: offsetTuple([-11.2, GROUND_Y, -8.8], UPPER_GROVE_OFFSET), size: 6.4, rot: 0.25 },
  { url: `${BASE}/Birch%20Trees.glb`,     pos: offsetTuple([11.8, GROUND_Y, 8.4], UPPER_GROVE_OFFSET), size: 4.9, rot: -0.55 },
  { url: `${BASE}/Palm%20Trees.glb`,      pos: offsetTuple([15.1, GROUND_Y, -7.3], UPPER_GROVE_OFFSET), size: 4.9, rot: 0.45 },
  { url: `${BASE}/Maple%20Trees.glb`,     pos: offsetTuple([-9.3, GROUND_Y, 2.9], UPPER_GROVE_OFFSET), size: 4.1, rot: -0.35 },
  { url: `${BASE}/Bushes.glb`,            pos: offsetTuple([-4.2, GROUND_Y, -0.2], UPPER_GROVE_OFFSET), size: 1.35, rot: 0.8 },
  { url: `${BASE}/Flower%20Bushes.glb`,   pos: offsetTuple([5.8, GROUND_Y, -3.8], UPPER_GROVE_OFFSET), size: 0.96, rot: -0.4 },
  { url: `${BASE}/Flowers.glb`,           pos: offsetTuple([3.0, GROUND_Y, 4.5], UPPER_GROVE_OFFSET), size: 0.54, rot: 0.5 },
  { url: `${BASE}/Flowers.glb`,           pos: offsetTuple([-2.8, GROUND_Y, 4.0], UPPER_GROVE_OFFSET), size: 0.5, rot: 1.4 },
  { url: `${BASE}/Grass.glb`,             pos: offsetTuple([2.2, GROUND_Y, 5.8], UPPER_GROVE_OFFSET), size: 0.7, rot: 0.25 },
  { url: `${BASE}/Grass2.glb`,            pos: offsetTuple([-3.6, GROUND_Y, 5.9], UPPER_GROVE_OFFSET), size: 0.82, rot: -0.35 },
  { url: `${BASE}/Carrot.glb`,            pos: offsetTuple([-8.8, GROUND_Y, 9.8], UPPER_GROVE_OFFSET), size: 0.52, rot: 0.4 },
  { url: `${BASE}/Turnip.glb`,            pos: offsetTuple([-7.7, GROUND_Y, 10.8], UPPER_GROVE_OFFSET), size: 0.5, rot: -0.25 },
  { url: `${BASE}/Cloud.glb`,             pos: offsetTuple([0.2, 6.8, -1.8], UPPER_GROVE_OFFSET), size: 3.0, kind: 'cloud', rot: 0.2 },
  { url: `${BASE}/Cumulus%20Clouds%202.glb`, pos: offsetTuple([8.1, 7.8, -6.6], UPPER_GROVE_OFFSET), size: 4.1, kind: 'cloud', rot: -0.12 },
]

const QUATERNARY_PRIMARY_ASSETS = PRIMARY_SCENE_ASSETS.map((asset) => (
  offsetAsset(asset, FOURTH_DISTRICT_OFFSET, {
    rotationOffset: asset.kind === 'cloud' ? -0.18 : 0.31,
    sizeMultiplier: asset.kind === 'cloud' ? 1.22 : 1.08,
  })
))

const QUATERNARY_DETAIL_ASSETS = DETAIL_ASSETS.map((asset) => (
  offsetAsset(asset, FOURTH_DISTRICT_OFFSET, {
    rotationOffset: asset.kind === 'cloud' ? 0.08 : -0.27,
    sizeMultiplier: asset.kind === 'cloud' ? 1.12 : 1.06,
  })
))

const DEEP_EAST_CONNECTOR_ASSETS: AssetDef[] = [
  { url: `${BASE}/Trees.glb`,           pos: [83.0, GROUND_Y, 10.5], size: 4.8, rot: 0.3 },
  { url: `${BASE}/Trees.glb`,           pos: [85.4, GROUND_Y, -9.8], size: 4.6, rot: -0.22 },
  { url: `${BASE}/Bushes.glb`,          pos: [80.2, GROUND_Y,  4.1], size: 1.14, rot: 0.5 },
  { url: `${BASE}/Flower%20Bushes.glb`, pos: [88.1, GROUND_Y, -3.2], size: 1.0,  rot: -0.7 },
  { url: `${BASE}/Rocks.glb`,           pos: [82.6, GROUND_Y,  6.0], size: 0.84, rot: 1.1 },
  { url: `${BASE}/Flowers.glb`,         pos: [86.4, GROUND_Y,  2.4], size: 0.44, rot: 0.9 },
  { url: `${BASE}/Grass.glb`,           pos: [81.5, GROUND_Y, -2.6], size: 0.62, rot: 0.4 },
  { url: `${BASE}/Grass2.glb`,          pos: [89.0, GROUND_Y,  4.8], size: 0.7,  rot: -0.3 },
  { url: `${BASE}/Cloud.glb`,           pos: [84.0, 7.0, -1.8], size: 2.6, kind: 'cloud', rot: 0.25 },
  { url: `${BASE}/Cloud.glb`,           pos: [87.5, 6.5,  3.6], size: 2.3, kind: 'cloud', rot: -0.18 },
]

const SOUTH_BEACH_ASSETS: AssetDef[] = [
  { url: `${BASE}/Campfire.glb`,        pos: offsetTuple([ 0,    GROUND_Y,  0   ], SOUTH_BEACH_OFFSET), size: 0.82 },
  { url: `${BASE}/Tent%20(1).glb`,      pos: offsetTuple([ 3.2,  GROUND_Y, -3.0 ], SOUTH_BEACH_OFFSET), size: 1.8,  rot:  0.6 },
  { url: `${BASE}/Tent%20(2).glb`,      pos: offsetTuple([ 6.0,  GROUND_Y, -1.8 ], SOUTH_BEACH_OFFSET), size: 1.7,  rot: -0.5 },
  { url: `${BASE}/Tent%20(1).glb`,      pos: offsetTuple([-5.4,  GROUND_Y,  2.2 ], SOUTH_BEACH_OFFSET), size: 1.65, rot:  1.2 },
  { url: `${BASE}/Vending%20Macine.glb`,pos: offsetTuple([ 9.6,  GROUND_Y,  0.8 ], SOUTH_BEACH_OFFSET), size: 1.2,  rot: -0.6 },
  { url: `${BASE}/Palm%20Trees.glb`,    pos: offsetTuple([-8.4,  GROUND_Y, -6.2 ], SOUTH_BEACH_OFFSET), size: 5.4,  rot:  0.3 },
  { url: `${BASE}/Palm%20Trees.glb`,    pos: offsetTuple([ 12.0, GROUND_Y, -5.0 ], SOUTH_BEACH_OFFSET), size: 4.9,  rot: -0.4 },
  { url: `${BASE}/Palm%20Trees.glb`,    pos: offsetTuple([-14.6, GROUND_Y,  0.8 ], SOUTH_BEACH_OFFSET), size: 4.6,  rot:  0.85 },
  { url: `${BASE}/Dead%20Trees.glb`,    pos: offsetTuple([-14.2, GROUND_Y,  6.0 ], SOUTH_BEACH_OFFSET), size: 4.2,  rot:  0.7 },
  { url: `${BASE}/Dead%20Trees-F5I0Q7TwO5.glb`, pos: offsetTuple([14.4, GROUND_Y, 7.5], SOUTH_BEACH_OFFSET), size: 3.8, rot: -0.6 },
  { url: `${BASE}/Tree%20(6).glb`,      pos: offsetTuple([ 4.8,  GROUND_Y, -9.4 ], SOUTH_BEACH_OFFSET), size: 3.4,  rot:  0.15 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([ 2.2,  GROUND_Y, -1.8 ], SOUTH_BEACH_OFFSET), size: 1.1,  rot:  0.5 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([-4.0,  GROUND_Y, -3.2 ], SOUTH_BEACH_OFFSET), size: 0.9,  rot:  1.8 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([ 8.6,  GROUND_Y,  4.8 ], SOUTH_BEACH_OFFSET), size: 0.75, rot: -0.3 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([-11.0, GROUND_Y, -2.6 ], SOUTH_BEACH_OFFSET), size: 1.3,  rot:  1.0 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([  1.0, GROUND_Y,  6.4 ], SOUTH_BEACH_OFFSET), size: 0.65, rot:  0.2 },
  { url: `${BASE}/Flowers.glb`,         pos: offsetTuple([-2.6,  GROUND_Y,  3.8 ], SOUTH_BEACH_OFFSET), size: 0.52, rot:  1.0 },
  { url: `${BASE}/Flowers.glb`,         pos: offsetTuple([ 5.4,  GROUND_Y,  4.2 ], SOUTH_BEACH_OFFSET), size: 0.48, rot:  0.4 },
  { url: `${BASE}/generic%20flower%203.glb`, pos: offsetTuple([-3.8, GROUND_Y, 5.0], SOUTH_BEACH_OFFSET), size: 0.56, rot: 0.8 },
  { url: `${BASE}/Grass.glb`,           pos: offsetTuple([ 1.8,  GROUND_Y,  5.5 ], SOUTH_BEACH_OFFSET), size: 0.68, rot:  0.6 },
  { url: `${BASE}/Grass2.glb`,          pos: offsetTuple([-3.2,  GROUND_Y,  5.0 ], SOUTH_BEACH_OFFSET), size: 0.74, rot: -0.4 },
  { url: `${BASE}/Clover.glb`,          pos: offsetTuple([ 0.6,  GROUND_Y,  3.4 ], SOUTH_BEACH_OFFSET), size: 0.34, rot:  0.7 },
  { url: `${BASE}/Bushes.glb`,          pos: offsetTuple([-6.0,  GROUND_Y,  1.2 ], SOUTH_BEACH_OFFSET), size: 1.3,  rot:  0.9 },
  { url: `${BASE}/Green%20Succulent.glb`, pos: offsetTuple([7.2, GROUND_Y, 3.0], SOUTH_BEACH_OFFSET), size: 0.44, rot: 1.2 },
  { url: `${BASE}/Small%20Plant.glb`,   pos: offsetTuple([-1.8,  GROUND_Y, -1.6 ], SOUTH_BEACH_OFFSET), size: 0.42, rot:  0.3 },
  { url: `${BASE}/Seed.glb`,            pos: offsetTuple([ 3.6,  GROUND_Y,  2.0 ], SOUTH_BEACH_OFFSET), size: 0.28, rot:  1.4 },
  { url: `${BASE}/Cloud.glb`,           pos: offsetTuple([ 0.0,  5.6, -2.0 ], SOUTH_BEACH_OFFSET), size: 3.4, kind: 'cloud', rot:  0.15 },
  { url: `${BASE}/Cumulus%20Clouds%205.glb`, pos: offsetTuple([-7.5, 6.8, -5.5], SOUTH_BEACH_OFFSET), size: 4.4, kind: 'cloud', rot: -0.3 },
  { url: `${BASE}/Cloud.glb`,           pos: offsetTuple([10.2,  6.2,  3.0 ], SOUTH_BEACH_OFFSET), size: 2.6, kind: 'cloud', rot:  0.55 },
]

const NORTH_GROVE_CONNECTOR_ASSETS: AssetDef[] = [
  { url: `${BASE}/Pine%20Trees.glb`,    pos: [18.4, GROUND_Y, 28.5], size: 5.6, rot: 0.18 },
  { url: `${BASE}/Pine%20Trees.glb`,    pos: [15.6, GROUND_Y, 31.8], size: 5.0, rot: -0.25 },
  { url: `${BASE}/Birch%20Trees.glb`,   pos: [21.8, GROUND_Y, 30.2], size: 4.4, rot: 0.4 },
  { url: `${BASE}/Bushes.glb`,          pos: [16.2, GROUND_Y, 26.8], size: 1.2,  rot: 0.6 },
  { url: `${BASE}/Bushes.glb`,          pos: [20.4, GROUND_Y, 33.4], size: 1.1,  rot: -0.4 },
  { url: `${BASE}/Rocks.glb`,           pos: [17.8, GROUND_Y, 29.4], size: 0.78, rot: 1.0 },
  { url: `${BASE}/Flowers.glb`,         pos: [19.2, GROUND_Y, 27.6], size: 0.46, rot: 0.5 },
  { url: `${BASE}/Grass2.glb`,          pos: [22.6, GROUND_Y, 28.8], size: 0.66, rot: -0.3 },
  { url: `${BASE}/Cloud.glb`,           pos: [18.0, 6.4, 30.0], size: 2.4, kind: 'cloud', rot: 0.3 },
]

const DEEP_FOREST_ASSETS: AssetDef[] = [
  { url: `${BASE}/Cabin.glb`,           pos: offsetTuple([-10.9, GROUND_Y, -4.7 ], DEEP_FOREST_OFFSET), size: 4.0,  rot: -0.18 },
  { url: `${BASE}/Campfire.glb`,        pos: offsetTuple([  0,   GROUND_Y,  0   ], DEEP_FOREST_OFFSET), size: 0.86 },
  { url: `${BASE}/Tent%20(2).glb`,      pos: offsetTuple([  4.2, GROUND_Y, -2.8 ], DEEP_FOREST_OFFSET), size: 1.75, rot:  0.4 },
  { url: `${BASE}/Pine%20Trees.glb`,    pos: offsetTuple([-12.0, GROUND_Y, -9.2 ], DEEP_FOREST_OFFSET), size: 6.8,  rot:  0.18 },
  { url: `${BASE}/Pine%20Trees.glb`,    pos: offsetTuple([ 10.5, GROUND_Y,  7.0 ], DEEP_FOREST_OFFSET), size: 6.2,  rot: -0.32 },
  { url: `${BASE}/Pine%20Trees.glb`,    pos: offsetTuple([  2.6, GROUND_Y, -12.4], DEEP_FOREST_OFFSET), size: 5.8,  rot:  0.55 },
  { url: `${BASE}/Birch%20Trees.glb`,   pos: offsetTuple([ 12.4, GROUND_Y, -7.6 ], DEEP_FOREST_OFFSET), size: 5.1,  rot:  0.55 },
  { url: `${BASE}/Maple%20Trees.glb`,   pos: offsetTuple([ -8.8, GROUND_Y,  3.2 ], DEEP_FOREST_OFFSET), size: 4.4,  rot: -0.28 },
  { url: `${BASE}/Dead%20Trees.glb`,    pos: offsetTuple([-15.4, GROUND_Y,  7.8 ], DEEP_FOREST_OFFSET), size: 4.0,  rot:  0.9 },
  { url: `${BASE}/Dead%20Trees-F5I0Q7TwO5.glb`, pos: offsetTuple([14.2, GROUND_Y, -11.4], DEEP_FOREST_OFFSET), size: 4.6, rot: -0.5 },
  { url: `${BASE}/Pine.glb`,            pos: offsetTuple([-2.4,  GROUND_Y, -10.8], DEEP_FOREST_OFFSET), size: 3.4,  rot:  0.3 },
  { url: `${BASE}/Pine%20(1).glb`,      pos: offsetTuple([ 6.8,  GROUND_Y, -10.0], DEEP_FOREST_OFFSET), size: 3.0,  rot: -0.45 },
  { url: `${BASE}/Tree.glb`,            pos: offsetTuple([ 5.4,  GROUND_Y,  8.6 ], DEEP_FOREST_OFFSET), size: 2.8,  rot:  0.65 },
  { url: `${BASE}/Bushes.glb`,          pos: offsetTuple([-4.6,  GROUND_Y, -0.4 ], DEEP_FOREST_OFFSET), size: 1.4,  rot:  0.7 },
  { url: `${BASE}/Bushes.glb`,          pos: offsetTuple([ 6.2,  GROUND_Y,  3.2 ], DEEP_FOREST_OFFSET), size: 1.2,  rot: -0.5 },
  { url: `${BASE}/Flower%20Bushes.glb`, pos: offsetTuple([-7.2,  GROUND_Y, -2.8 ], DEEP_FOREST_OFFSET), size: 1.0,  rot:  0.4 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([ 2.0,  GROUND_Y, -3.0 ], DEEP_FOREST_OFFSET), size: 1.0,  rot:  0.6 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([-3.4,  GROUND_Y, -2.5 ], DEEP_FOREST_OFFSET), size: 0.7,  rot:  1.4 },
  { url: `${BASE}/Rocks.glb`,           pos: offsetTuple([  8.4, GROUND_Y, -4.8 ], DEEP_FOREST_OFFSET), size: 0.88, rot: -0.6 },
  { url: `${BASE}/Flowers.glb`,         pos: offsetTuple([ 3.2,  GROUND_Y,  4.8 ], DEEP_FOREST_OFFSET), size: 0.5,  rot:  0.8 },
  { url: `${BASE}/Grass2.glb`,          pos: offsetTuple([-2.8,  GROUND_Y,  5.6 ], DEEP_FOREST_OFFSET), size: 0.76, rot: -0.3 },
  { url: `${BASE}/Grass.glb`,           pos: offsetTuple([  1.6, GROUND_Y,  6.8 ], DEEP_FOREST_OFFSET), size: 0.64, rot:  0.5 },
  { url: `${BASE}/Small%20Plant.glb`,   pos: offsetTuple([ 1.4,  GROUND_Y, -2.2 ], DEEP_FOREST_OFFSET), size: 0.42, rot:  1.6 },
  { url: `${BASE}/Clover.glb`,          pos: offsetTuple([-1.2,  GROUND_Y,  2.8 ], DEEP_FOREST_OFFSET), size: 0.3,  rot:  0.4 },
  { url: `${BASE}/Carrot.glb`,          pos: offsetTuple([-9.6,  GROUND_Y,  9.2 ], DEEP_FOREST_OFFSET), size: 0.5,  rot:  0.35 },
  { url: `${BASE}/Beet.glb`,            pos: offsetTuple([-8.4,  GROUND_Y, 10.0 ], DEEP_FOREST_OFFSET), size: 0.48, rot: -0.2 },
  { url: `${BASE}/Cloud.glb`,           pos: offsetTuple([ 0.4,  6.6, -2.0 ], DEEP_FOREST_OFFSET), size: 2.8, kind: 'cloud', rot:  0.22 },
  { url: `${BASE}/Cumulus%20Clouds%202.glb`, pos: offsetTuple([9.0, 7.8, -7.0], DEEP_FOREST_OFFSET), size: 4.6, kind: 'cloud', rot: -0.14 },
  { url: `${BASE}/Cloud.glb`,           pos: offsetTuple([-8.5,  6.8,  5.4 ], DEEP_FOREST_OFFSET), size: 2.4, kind: 'cloud', rot:  0.58 },
]

const SCENE_ASSETS: AssetDef[] = [
  ...PRIMARY_SCENE_ASSETS,
  ...DETAIL_ASSETS,
  ...SECONDARY_PRIMARY_ASSETS,
  ...SECONDARY_DETAIL_ASSETS,
  ...CONNECTOR_ASSETS,
  ...TERTIARY_PRIMARY_ASSETS,
  ...TERTIARY_DETAIL_ASSETS,
  ...EAST_CONNECTOR_ASSETS,
  ...QUATERNARY_PRIMARY_ASSETS,
  ...QUATERNARY_DETAIL_ASSETS,
  ...DEEP_EAST_CONNECTOR_ASSETS,
  ...UPPER_GROVE_ASSETS,
  ...NORTH_GROVE_CONNECTOR_ASSETS,
  ...SOUTH_BEACH_ASSETS,
  ...DEEP_FOREST_ASSETS,
]
const PRIMARY_GROUND_ASSETS = [
  ...PRIMARY_SCENE_ASSETS, ...SECONDARY_PRIMARY_ASSETS, ...TERTIARY_PRIMARY_ASSETS,
  ...QUATERNARY_PRIMARY_ASSETS,
  ...CONNECTOR_ASSETS, ...EAST_CONNECTOR_ASSETS, ...DEEP_EAST_CONNECTOR_ASSETS,
  ...UPPER_GROVE_ASSETS, ...NORTH_GROVE_CONNECTOR_ASSETS,
  ...SOUTH_BEACH_ASSETS, ...DEEP_FOREST_ASSETS,
].filter((asset) => !asset.kind || asset.kind === 'ground')
const DETAIL_GROUND_ASSETS = [
  ...DETAIL_ASSETS, ...SECONDARY_DETAIL_ASSETS, ...TERTIARY_DETAIL_ASSETS, ...QUATERNARY_DETAIL_ASSETS,
].filter((asset) => !asset.kind || asset.kind === 'ground')
const PRIMARY_CLOUD_ASSETS = [
  ...PRIMARY_SCENE_ASSETS, ...SECONDARY_PRIMARY_ASSETS, ...TERTIARY_PRIMARY_ASSETS, ...QUATERNARY_PRIMARY_ASSETS,
].filter((asset) => asset.kind === 'cloud')
const DETAIL_CLOUD_ASSETS = [
  ...DETAIL_ASSETS, ...SECONDARY_DETAIL_ASSETS, ...TERTIARY_DETAIL_ASSETS, ...QUATERNARY_DETAIL_ASSETS,
  ...CONNECTOR_ASSETS, ...EAST_CONNECTOR_ASSETS, ...DEEP_EAST_CONNECTOR_ASSETS,
  ...UPPER_GROVE_ASSETS, ...NORTH_GROVE_CONNECTOR_ASSETS,
  ...SOUTH_BEACH_ASSETS, ...DEEP_FOREST_ASSETS,
].filter((asset) => asset.kind === 'cloud')

/* ── Campfire light positions ───────────────── */
const CAMPFIRE_POS = new THREE.Vector3(0, GROUND_Y + 0.3, 0)
const BASE_WORLD_COLLIDERS: WorldCollider[] = [
  { position: [-10.9, GROUND_Y, -4.7], radius: 1.95 },
  { position: [10.6, GROUND_Y, -5.4], radius: 2.2 },
  { position: [3.4, GROUND_Y, -4.2], radius: 1.05 },
  { position: [5.7, GROUND_Y, -2.9], radius: 1.05 },
  { position: [-13.4, GROUND_Y, 3.4], radius: 1.8 },
  { position: [-9.2, GROUND_Y, 1.2], radius: 0.72 },
  { position: [-9.0, GROUND_Y, 6.5], radius: 1.5 },
  { position: [-14.6, GROUND_Y, -0.6], radius: 1.6 },
  { position: [0, GROUND_Y, 0], radius: 1.05 },
  { position: [6.2, GROUND_Y, 7.4], radius: 0.95 },
  { position: [-5.8, GROUND_Y, 7.1], radius: 0.92 },
  { position: [4.3, GROUND_Y, -8.5], radius: 0.98 },
  { position: [-10.2, GROUND_Y, 8.8], radius: 1.12 },
  { position: [13.1, GROUND_Y, 2.7], radius: 0.96 },
  { position: [9.4, GROUND_Y, 8.1], radius: 1.75 },
  { position: [-2.1, GROUND_Y, -10.4], radius: 1.05 },
  { position: [2.8, GROUND_Y, 10.6], radius: 0.94 },
  { position: [-12.8, GROUND_Y, -8.6], radius: 1.95 },
  { position: [11.4, GROUND_Y, 10.1], radius: 1.8 },
  { position: [-8.8, GROUND_Y, 0.7], radius: 1.55 },
  { position: [14.6, GROUND_Y, -8.8], radius: 1.75 },
  { position: [-15.0, GROUND_Y, 7.5], radius: 1.58 },
  { position: [13.8, GROUND_Y, -11.1], radius: 1.6 },
]

const CONNECTOR_COLLIDERS: WorldCollider[] = [
  { position: [18.8, GROUND_Y, 10.2], radius: 1.8 },
  { position: [17.5, GROUND_Y, -9.4], radius: 1.72 },
]

const EAST_CONNECTOR_COLLIDERS: WorldCollider[] = [
  { position: [48.2, GROUND_Y, 11.8], radius: 1.86 },
  { position: [50.5, GROUND_Y, -10.6], radius: 1.8 },
]

const UPPER_GROVE_COLLIDERS: WorldCollider[] = [
  { position: offsetTuple([10.6, GROUND_Y, -5.4], UPPER_GROVE_OFFSET), radius: 2.08 },
  { position: offsetTuple([-10.9, GROUND_Y, -4.7], UPPER_GROVE_OFFSET), radius: 1.82 },
  { position: offsetTuple([0, GROUND_Y, 0], UPPER_GROVE_OFFSET), radius: 1.02 },
  { position: offsetTuple([-11.2, GROUND_Y, -8.8], UPPER_GROVE_OFFSET), radius: 1.95 },
  { position: offsetTuple([11.8, GROUND_Y, 8.4], UPPER_GROVE_OFFSET), radius: 1.78 },
]

const DEEP_EAST_CONNECTOR_COLLIDERS: WorldCollider[] = [
  { position: [83.0, GROUND_Y, 10.5], radius: 1.82 },
  { position: [85.4, GROUND_Y, -9.8], radius: 1.76 },
]

const NORTH_GROVE_CONNECTOR_COLLIDERS: WorldCollider[] = [
  { position: [18.4, GROUND_Y, 28.5], radius: 1.9 },
  { position: [15.6, GROUND_Y, 31.8], radius: 1.7 },
]

const SOUTH_BEACH_COLLIDERS: WorldCollider[] = [
  { position: offsetTuple([ 0,    GROUND_Y,  0   ], SOUTH_BEACH_OFFSET), radius: 1.02 },
  { position: offsetTuple([ 3.2,  GROUND_Y, -3.0 ], SOUTH_BEACH_OFFSET), radius: 1.05 },
  { position: offsetTuple([ 6.0,  GROUND_Y, -1.8 ], SOUTH_BEACH_OFFSET), radius: 1.05 },
  { position: offsetTuple([-8.4,  GROUND_Y, -6.2 ], SOUTH_BEACH_OFFSET), radius: 1.9 },
  { position: offsetTuple([12.0,  GROUND_Y, -5.0 ], SOUTH_BEACH_OFFSET), radius: 1.8 },
  { position: offsetTuple([-14.6, GROUND_Y,  0.8 ], SOUTH_BEACH_OFFSET), radius: 1.7 },
]

const DEEP_FOREST_COLLIDERS: WorldCollider[] = [
  { position: offsetTuple([-10.9, GROUND_Y, -4.7 ], DEEP_FOREST_OFFSET), radius: 1.86 },
  { position: offsetTuple([  0,   GROUND_Y,  0   ], DEEP_FOREST_OFFSET), radius: 1.02 },
  { position: offsetTuple([-12.0, GROUND_Y, -9.2 ], DEEP_FOREST_OFFSET), radius: 2.0 },
  { position: offsetTuple([ 10.5, GROUND_Y,  7.0 ], DEEP_FOREST_OFFSET), radius: 1.9 },
  { position: offsetTuple([ 12.4, GROUND_Y, -7.6 ], DEEP_FOREST_OFFSET), radius: 1.82 },
  { position: offsetTuple([  2.6, GROUND_Y, -12.4], DEEP_FOREST_OFFSET), radius: 1.85 },
]

const WORLD_COLLIDERS: WorldCollider[] = [
  ...BASE_WORLD_COLLIDERS,
  ...BASE_WORLD_COLLIDERS.map((collider) => offsetCollider(collider, SECOND_DISTRICT_OFFSET, 1.02)),
  ...BASE_WORLD_COLLIDERS.map((collider) => offsetCollider(collider, THIRD_DISTRICT_OFFSET, 1.05)),
  ...BASE_WORLD_COLLIDERS.map((collider) => offsetCollider(collider, FOURTH_DISTRICT_OFFSET, 1.08)),
  ...CONNECTOR_COLLIDERS,
  ...EAST_CONNECTOR_COLLIDERS,
  ...DEEP_EAST_CONNECTOR_COLLIDERS,
  ...UPPER_GROVE_COLLIDERS,
  ...NORTH_GROVE_CONNECTOR_COLLIDERS,
  ...SOUTH_BEACH_COLLIDERS,
  ...DEEP_FOREST_COLLIDERS,
]

const EXPLORATION_HOTSPOTS: HotspotDef[] = [
  {
    id: 'campfire',
    title: 'Campfire Circle',
    badge: 'Story Hub',
    description: 'A cozy proof that the world can present content spatially: arrive somewhere, trigger a prompt, and reveal an experience right inside the scene.',
    prompt: 'Explore the campfire circle',
    accent: '#f5b74a',
    position: [0, GROUND_Y, 0],
    radius: 2.9,
    bullets: [
      'Perfect for intros, lore, welcome moments, and central navigation hubs.',
      'Use it for event popups, onboarding, or curated scene storytelling.',
      'The nearby collision volume keeps the fire readable without editing the original asset.',
    ],
  },
  {
    id: 'cabin',
    title: 'Cabin Portal',
    badge: 'Studio Room',
    description: 'This area can act like a physical menu destination: approach the cabin to enter a studio, creator room, or product showcase.',
    prompt: 'Open the cabin portal',
    accent: '#8bc6ff',
    position: [-10.9, GROUND_Y, -4.7],
    radius: 3.1,
    bullets: [
      'Great place for About, Creator Profile, or behind-the-scenes content.',
      'Could transition into an interior scene without changing the world layout.',
      'The invisible collider makes the cabin feel solid while the art stays untouched.',
    ],
  },
  {
    id: 'tree-house',
    title: 'Tree House Lookout',
    badge: 'Gallery Deck',
    description: 'A higher-energy landmark for showcasing featured worlds, collections, or visual stories with a more adventurous vibe.',
    prompt: 'Climb into the tree house',
    accent: '#8fe3b0',
    position: [10.6, GROUND_Y, -5.4],
    radius: 3.25,
    bullets: [
      'Ideal for featured collections, drops, galleries, or seasonal scenes.',
      'Can become a chapter selector or cinematic reveal point.',
      'Feels like a destination rather than a normal button, which is exactly the magic here.',
    ],
  },
  {
    id: 'bar',
    title: 'Community Bar',
    badge: 'Social Hub',
    description: 'A social hotspot that can become a lounge for updates, multiplayer meetups later, or a casual changelog / news corner now.',
    prompt: 'Step into the community bar',
    accent: '#f28bb3',
    position: [-13.4, GROUND_Y, 3.4],
    radius: 2.9,
    bullets: [
      'Excellent for announcements, events, community links, or voice spaces.',
      'Could become a multiplayer gathering area later without redoing the environment.',
      'Keeping interaction tied to place makes the whole world feel more intentional.',
    ],
  },
  {
    id: 'commons',
    title: 'Camp Commons',
    badge: 'Second Hub',
    description: 'The duplicated district now has its own central plaza, so exploring farther feels rewarding instead of just empty space.',
    prompt: 'Walk into the camp commons',
    accent: '#f3c65c',
    position: offsetTuple([0, GROUND_Y, 0], SECOND_DISTRICT_OFFSET),
    radius: 3.05,
    bullets: [
      'Great for a second chapter, seasonal area, or event landing zone.',
      'Lets the larger map feel like a real extension rather than a copy-paste void.',
      'You can later turn this into a portal, quest plaza, or marketplace hub.',
    ],
  },
  {
    id: 'garage',
    title: 'Garage Yard',
    badge: 'Vehicle Corner',
    description: 'A heavier utility zone around the trucks and bar side of the duplicate district, perfect for tools, missions, or inventory ideas later.',
    prompt: 'Check the garage yard',
    accent: '#8fb7ff',
    position: offsetTuple([-13.4, GROUND_Y, 3.4], SECOND_DISTRICT_OFFSET),
    radius: 3.15,
    bullets: [
      'Works nicely for upgrades, transport, or loadout-style UI.',
      'Adds a stronger reason to travel into the second district.',
      'The area already feels grounded because it is anchored by the larger assets.',
    ],
  },
  {
    id: 'orchard',
    title: 'Orchard Patch',
    badge: 'Garden Loop',
    description: 'The expanded side now includes a calmer garden-like region that can hold collectible moments, growth systems, or just a softer contrast to the camps.',
    prompt: 'Explore the orchard patch',
    accent: '#90e2a8',
    position: offsetTuple([-8.7, GROUND_Y, 10.8], SECOND_DISTRICT_OFFSET),
    radius: 2.8,
    bullets: [
      'Ideal for farming, crafting, collection, or peaceful story beats.',
      'Gives the larger world a different tone instead of only repeating buildings.',
      'Small props read better here because the area is less visually crowded.',
    ],
  },
  {
    id: 'lookout',
    title: 'Lookout Deck',
    badge: 'Upper District',
    description: 'A second tree-house destination helps the duplicated map feel like a full neighboring zone with its own hero landmark.',
    prompt: 'Head to the lookout deck',
    accent: '#e6a4ff',
    position: offsetTuple([10.6, GROUND_Y, -5.4], SECOND_DISTRICT_OFFSET),
    radius: 3.25,
    bullets: [
      'Perfect for featured drops, curated scenes, or panorama reveals.',
      'Can become a fast-travel point once the world gets even bigger.',
      'Makes the whole second district read clearly from a distance.',
    ],
  },
  {
    id: 'bazaar',
    title: 'Bazaar Strip',
    badge: 'Third District',
    description: 'The far east side becomes a busier strip with repeated structures and props so the world keeps unfolding instead of ending after district two.',
    prompt: 'Enter the bazaar strip',
    accent: '#ffb97f',
    position: offsetTuple([-13.4, GROUND_Y, 3.4], THIRD_DISTRICT_OFFSET),
    radius: 3.25,
    bullets: [
      'Good home for shops, creator booths, or mini experiences later.',
      'Adds a true third chapter to the map rather than just more filler space.',
      'The extra clouds and connectors help this district read from much farther away.',
    ],
  },
  {
    id: 'meadow',
    title: 'Sun Meadow',
    badge: 'Open Field',
    description: 'A softer open area in the third district gives the map breathing room and makes the new size feel intentional instead of cramped.',
    prompt: 'Cross the sun meadow',
    accent: '#ffe37f',
    position: offsetTuple([0, GROUND_Y, 0], THIRD_DISTRICT_OFFSET),
    radius: 3.2,
    bullets: [
      'Useful for events, art installations, or ambient story moments.',
      'Balances the heavier building zones with lighter walkable space.',
      'Makes long-distance travel across the map feel nicer and more varied.',
    ],
  },
  {
    id: 'watchtower',
    title: 'Watchtower Ridge',
    badge: 'Far Lookout',
    description: 'A hero landmark in the farthest district gives the player a strong endpoint to chase and a clear visual anchor on the horizon.',
    prompt: 'Reach the watchtower ridge',
    accent: '#c8a6ff',
    position: offsetTuple([10.6, GROUND_Y, -5.4], THIRD_DISTRICT_OFFSET),
    radius: 3.35,
    bullets: [
      'Could become a vista point, fast-travel node, or special reveal location.',
      'Helps the expanded map feel epic rather than endlessly flat.',
      'The extra distant donut landmark nearby makes this area pop visually.',
    ],
  },
  {
    id: 'grove',
    title: 'Upper Grove',
    badge: 'Forest Camp',
    description: 'The northern grove is a separate side-route with its own camp and foliage-heavy mood, giving the world height and branching exploration.',
    prompt: 'Take the upper grove path',
    accent: '#8fdcb7',
    position: offsetTuple([0, GROUND_Y, 0], UPPER_GROVE_OFFSET),
    radius: 3.1,
    bullets: [
      'Adds a side-biome feeling without needing brand-new art assets.',
      'Great for hidden stories, collectible trails, or quieter moments.',
      'Makes the map feel less linear because there is now a northern branch too.',
    ],
  },
  {
    id: 'shore',
    title: 'Shoreline Camp',
    badge: 'Beach District',
    description: 'A warm coastal area south of the main world — palm trees, rocks, and beach tents give this district a completely different atmosphere.',
    prompt: 'Explore the shoreline camp',
    accent: '#6ddde8',
    position: offsetTuple([0, GROUND_Y, 0], SOUTH_BEACH_OFFSET),
    radius: 3.0,
    bullets: [
      'A change of mood from the forest camps — warmer, more open, beachside.',
      'The palm trees and dead wood create natural barriers and framing.',
      'Good for seasonal events, relaxed story beats, or a social gathering area.',
    ],
  },
  {
    id: 'tideline',
    title: 'Tideline Rocks',
    badge: 'Coastal Edge',
    description: 'The palm grove and rocky outcrop at the southern coast — the farthest point from the main world, with a driftwood and sand atmosphere.',
    prompt: 'Walk the tideline',
    accent: '#f0c97f',
    position: offsetTuple([-8.4, GROUND_Y, -6.2], SOUTH_BEACH_OFFSET),
    radius: 2.9,
    bullets: [
      'Adds a sense of reaching the edge of the known world.',
      'Dead trees and rocks contrast well with the palm canopy nearby.',
      'A quiet, cinematic moment tucked away from the busier camp areas.',
    ],
  },
  {
    id: 'forest-camp',
    title: 'Forest Camp',
    badge: 'Deep North',
    description: 'A campfire and cabin hidden deep in a dense pine and birch canopy — only reachable through the Upper Grove path, giving it a secret-destination feel.',
    prompt: 'Find the forest camp',
    accent: '#9be6a4',
    position: offsetTuple([0, GROUND_Y, 0], DEEP_FOREST_OFFSET),
    radius: 3.1,
    bullets: [
      'The most remote area in the world — a reward for explorers who go north.',
      'Pine and birch canopy creates a completely different visual mood.',
      'Perfect for hidden lore, secret unlocks, or a quiet personal retreat zone.',
    ],
  },
  {
    id: 'deep-pines',
    title: 'Deep Pine Stand',
    badge: 'Pine Forest',
    description: 'The thickest tree cluster in the entire world — a pure nature zone with almost no structures, just towering pines and birch in every direction.',
    prompt: 'Enter the deep pine stand',
    accent: '#5ac485',
    position: offsetTuple([-12.0, GROUND_Y, -9.2], DEEP_FOREST_OFFSET),
    radius: 3.0,
    bullets: [
      'The densest foliage in the map — a visual contrast to the open districts.',
      'Great for ambient exploration, collectibles, or a nature/mindfulness moment.',
      'The dead trees at the edges add texture without breaking the forest mood.',
    ],
  },
  {
    id: 'east-market',
    title: 'East Market',
    badge: 'Far Bazaar',
    description: 'The fourth and furthest east district continues the bazaar strip into new territory — a full zone of structures, vehicles, and gathering spaces.',
    prompt: 'Enter the east market',
    accent: '#ffab6e',
    position: offsetTuple([-13.4, GROUND_Y, 3.4], FOURTH_DISTRICT_OFFSET),
    radius: 3.3,
    bullets: [
      'Extends the world meaningfully rather than just adding empty space.',
      'Follows the same visual language as the bazaar so it feels connected.',
      'Good home for shops, creator booths, or mini-experiences later.',
    ],
  },
  {
    id: 'east-ridge',
    title: 'East Ridge',
    badge: 'World Edge',
    description: 'The tree house landmark on the absolute eastern boundary — the furthest reachable point on the X axis, with views back across the entire world.',
    prompt: 'Reach the east ridge',
    accent: '#d4a5ff',
    position: offsetTuple([10.6, GROUND_Y, -5.4], FOURTH_DISTRICT_OFFSET),
    radius: 3.35,
    bullets: [
      'Completing this journey gives the player a real sense of the world\'s scale.',
      'Could become a fast-travel node, vista point, or special reveal location.',
      'The furthest donut world landmark sits on the horizon from here.',
    ],
  },
]

const HOTSPOT_BY_ID = Object.fromEntries(EXPLORATION_HOTSPOTS.map((hotspot) => [hotspot.id, hotspot])) as Record<HotspotId, HotspotDef>

const PLANNER_DISTRICTS = [
  {
    id: 'base',
    label: 'Starter Camp',
    subtitle: 'Original hub district',
    centerX: 0,
    centerZ: 0,
    width: 36,
    height: 30,
    accent: '#f4d79d',
  },
  {
    id: 'connector-west',
    label: 'Trail Link',
    subtitle: 'Connector corridor',
    centerX: 20,
    centerZ: 0.5,
    width: 16,
    height: 24,
    accent: '#e6ddbc',
  },
  {
    id: 'second',
    label: 'Commons District',
    subtitle: 'Second exploration zone',
    centerX: 34,
    centerZ: -1.5,
    width: 36,
    height: 30,
    accent: '#dbe9ff',
  },
  {
    id: 'connector-east',
    label: 'Bazaar Link',
    subtitle: 'Eastern connector',
    centerX: 48,
    centerZ: 0.5,
    width: 16,
    height: 24,
    accent: '#f2e2c7',
  },
  {
    id: 'third',
    label: 'Bazaar District',
    subtitle: 'Far-east expansion',
    centerX: 68,
    centerZ: 2.4,
    width: 36,
    height: 30,
    accent: '#ffe1cb',
  },
  {
    id: 'upper-grove',
    label: 'Upper Grove',
    subtitle: 'Northern forest branch',
    centerX: 18,
    centerZ: 18.5,
    width: 32,
    height: 24,
    accent: '#d8f0df',
  },
  {
    id: 'connector-deep-east',
    label: 'Far Bazaar Link',
    subtitle: 'Connector: district 3 to 4',
    centerX: 85,
    centerZ: 0.5,
    width: 16,
    height: 24,
    accent: '#f2e2c7',
  },
  {
    id: 'fourth',
    label: 'East Bazaar Extension',
    subtitle: 'Fourth far-east district',
    centerX: 102,
    centerZ: 1.8,
    width: 36,
    height: 30,
    accent: '#ffd9b8',
  },
  {
    id: 'south-beach',
    label: 'Southern Beach',
    subtitle: 'Coastal south district',
    centerX: 18,
    centerZ: -24,
    width: 40,
    height: 28,
    accent: '#c9f4f8',
  },
  {
    id: 'north-grove-connector',
    label: 'Grove Path',
    subtitle: 'Connector: Upper Grove to Deep Forest',
    centerX: 18,
    centerZ: 29,
    width: 14,
    height: 18,
    accent: '#d8f0df',
  },
  {
    id: 'deep-forest',
    label: 'Deep Forest',
    subtitle: 'Far-north forest expansion',
    centerX: 18,
    centerZ: 38,
    width: 40,
    height: 30,
    accent: '#b8e8c0',
  },
] as const

function formatPlannerAssetLabel(url: string) {
  const raw = decodeURIComponent(url.split('/').pop() ?? 'Asset').replace(/\.glb$/i, '')
  return raw
    .replace(/[-_]/g, ' ')
    .replace(/\(\d+\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function plannerCategoryForLabel(label: string) {
  const normalized = label.toLowerCase()

  if (normalized.includes('donut world') || normalized.includes('campfire')) return 'landmark' as const
  if (normalized.includes('truck')) return 'vehicle' as const
  if (
    normalized.includes('cabin')
    || normalized.includes('tree house')
    || normalized.includes('tent')
    || normalized.includes('bar')
    || normalized.includes('vending')
  ) return 'structure' as const
  if (normalized.includes('rock')) return 'prop' as const
  if (
    normalized.includes('tree')
    || normalized.includes('pine')
    || normalized.includes('birch')
    || normalized.includes('maple')
    || normalized.includes('palm')
    || normalized.includes('bush')
    || normalized.includes('flower')
    || normalized.includes('grass')
    || normalized.includes('clover')
    || normalized.includes('plant')
    || normalized.includes('succulent')
    || normalized.includes('seed')
    || normalized.includes('carrot')
    || normalized.includes('beet')
    || normalized.includes('radish')
    || normalized.includes('turnip')
  ) return 'nature' as const
  return 'prop' as const
}

function plannerAccentForLabel(label: string, category: ReturnType<typeof plannerCategoryForLabel>) {
  const normalized = label.toLowerCase()

  if (category === 'landmark') return normalized.includes('campfire') ? '#f5b74a' : '#b58cff'
  if (category === 'vehicle') return '#8da3bb'
  if (category === 'nature') return '#7fbe88'
  if (category === 'prop') return '#c79c63'
  if (normalized.includes('cabin')) return '#8bc6ff'
  if (normalized.includes('tree house')) return '#8fe3b0'
  if (normalized.includes('bar')) return '#f28bb3'
  if (normalized.includes('tent')) return '#f3c65c'
  if (normalized.includes('vending')) return '#a9b4c8'
  return '#a7b0d2'
}

function plannerFootprintForLabel(label: string, size: number, category: ReturnType<typeof plannerCategoryForLabel>) {
  const normalized = label.toLowerCase()

  if (normalized.includes('tree house')) return { width: 6.6, height: 6.2 }
  if (normalized.includes('cabin')) return { width: 6.1, height: 4.8 }
  if (normalized.includes('tent')) return { width: 3.2, height: 2.6 }
  if (normalized.includes('bar')) return { width: 7.4, height: 5.2 }
  if (normalized.includes('vending')) return { width: 2.2, height: 1.4 }
  if (normalized.includes('open truck')) return { width: 5.8, height: 2.4 }
  if (normalized.includes('truck armored')) return { width: 6.4, height: 2.6 }
  if (normalized.includes('campfire')) return { width: 2.4, height: 2.4 }
  if (category === 'structure') return { width: Math.max(3.2, size * 1.45), height: Math.max(2.8, size * 1.15) }
  if (category === 'vehicle') return { width: Math.max(4.2, size * 1.7), height: Math.max(2.1, size * 0.72) }
  if (category === 'landmark') return { width: Math.max(5.8, size * 1.5), height: Math.max(5.8, size * 1.5) }
  return { width: Math.max(1.4, size * 0.9), height: Math.max(1.4, size * 0.9) }
}

function plannerDescriptionForLabel(label: string, category: ReturnType<typeof plannerCategoryForLabel>) {
  if (category === 'landmark' && label.toLowerCase().includes('campfire')) {
    return 'Central campfire landmark placed on the exact world position used by the 3D scene.'
  }
  if (category === 'landmark') {
    return 'Far-horizon landmark visible from the 3D world and mirrored here on the 2D map.'
  }
  if (category === 'structure') {
    return `${label} placed from the real 3D scene layout, shown here as a top-down footprint.`
  }
  if (category === 'vehicle') {
    return `${label} mirrored from the scene as a vehicle footprint on the 2D overview.`
  }
  if (category === 'nature') {
    return `${label} vegetation cluster or garden prop drawn from the actual world coordinates.`
  }
  return `${label} environmental prop placed at the same position as the 3D world asset.`
}

function plannerImportanceForCategory(category: ReturnType<typeof plannerCategoryForLabel>) {
  if (category === 'landmark') return 5
  if (category === 'structure' || category === 'vehicle') return 4
  if (category === 'prop') return 2
  return 1
}

function plannerDistance2D(x1: number, z1: number, x2: number, z2: number) {
  return Math.hypot(x2 - x1, z2 - z1)
}

function plannerColliderRadiusForAsset(label: string, category: ReturnType<typeof plannerCategoryForLabel>, footprint: { width: number; height: number }) {
  const normalized = label.toLowerCase()
  const base = Math.max(footprint.width, footprint.height)

  if (category === 'structure') return Math.max(1, base * 0.36)
  if (category === 'vehicle') return Math.max(1.2, base * 0.34)
  if (normalized.includes('campfire')) return 1.05
  if (
    normalized.includes('tree')
    || normalized.includes('pine')
    || normalized.includes('birch')
    || normalized.includes('maple')
    || normalized.includes('palm')
    || normalized.includes('dead trees')
  ) return Math.max(0.9, base * 0.3)
  return 0
}

function computePlannerBounds(items: PlannerMapItem[], hotspots: Array<{ x: number; z: number; radius: number }>) {
  const plottedPoints = [
    ...items.map((item) => ({ x: item.x, z: item.z, padding: Math.max(item.footprint.width, item.footprint.height) + 4 })),
    ...hotspots.map((hotspot) => ({ x: hotspot.x, z: hotspot.z, padding: hotspot.radius + 4 })),
  ]

  return {
    minX: Math.min(-WORLD_LIMIT_X, ...plottedPoints.map((point) => point.x - point.padding)),
    maxX: Math.max(WORLD_LIMIT_X, ...plottedPoints.map((point) => point.x + point.padding)),
    minZ: Math.min(-WORLD_LIMIT_Z_SOUTH - 4, ...plottedPoints.map((point) => point.z - point.padding)),
    maxZ: Math.max(WORLD_LIMIT_Z_NORTH, ...plottedPoints.map((point) => point.z + point.padding)),
  }
}

const NOOCHIEVERSE_2D_WORLD = (() => {
  const sceneAssetSources = [
    ...PRIMARY_GROUND_ASSETS.map((asset) => ({ ...asset, sceneLayer: 'primary' as const })),
    ...DETAIL_GROUND_ASSETS.map((asset) => ({ ...asset, sceneLayer: 'detail' as const })),
  ]

  const assetItems = sceneAssetSources.map((asset, index) => {
      const label = formatPlannerAssetLabel(asset.url)
      const category = plannerCategoryForLabel(label)
      const footprint = plannerFootprintForLabel(label, asset.size, category)
      return {
        id: `asset-${index}`,
        label,
        category,
        x: asset.pos[0],
        y: asset.pos[1],
        z: asset.pos[2],
        rotation: asset.rot ?? 0,
        size: asset.size,
        accent: plannerAccentForLabel(label, category),
        description: plannerDescriptionForLabel(label, category),
        importance: plannerImportanceForCategory(category),
        assetUrl: asset.url,
        sceneLayer: asset.sceneLayer,
        colliderRadius: plannerColliderRadiusForAsset(label, category, footprint),
        footprint,
      }
    })

  const itemHotspotLinks = new Map<string, HotspotId>()

  EXPLORATION_HOTSPOTS.forEach((hotspot) => {
    const candidates = assetItems
      .filter((item) => plannerDistance2D(item.x, item.z, hotspot.position[0], hotspot.position[2]) <= Math.max(hotspot.radius + 2.2, 5.2))
      .sort((a, b) => {
        const importanceDelta = b.importance - a.importance
        if (importanceDelta !== 0) return importanceDelta
        return plannerDistance2D(a.x, a.z, hotspot.position[0], hotspot.position[2]) - plannerDistance2D(b.x, b.z, hotspot.position[0], hotspot.position[2])
      })

    if (candidates[0]) {
      itemHotspotLinks.set(candidates[0].id, hotspot.id)
    }
  })

  const items = assetItems.map((item) => ({
    ...item,
    hotspotId: itemHotspotLinks.get(item.id),
  }))
  const hotspots = EXPLORATION_HOTSPOTS.map((hotspot) => ({
    id: hotspot.id,
    title: hotspot.title,
    badge: hotspot.badge,
    description: hotspot.description,
    x: hotspot.position[0],
    z: hotspot.position[2],
    radius: hotspot.radius,
    accent: hotspot.accent,
  }))

  return {
    bounds: computePlannerBounds(items, hotspots),
    districts: PLANNER_DISTRICTS.map((district) => ({ ...district })),
    items,
    hotspots,
  }
})()

const NOOCHIEVERSE_PLACEMENT_LIBRARY: PlannerPlacementPreset[] = [
  {
    id: 'place-cabin',
    label: 'Cabin',
    category: 'structure',
    assetUrl: `${BASE}/Cabin.glb`,
    size: 4.2,
    accent: '#8bc6ff',
    description: 'Place a cabin structure and sync it into the 3D world.',
    sceneLayer: 'primary',
    colliderRadius: 1.95,
    footprint: { width: 6.1, height: 4.8 },
  },
  {
    id: 'place-tree-house',
    label: 'Tree House',
    category: 'structure',
    assetUrl: `${BASE}/Tree%20House.glb`,
    size: 5,
    accent: '#8fe3b0',
    description: 'Place a tree house lookout synced to the 3D layout.',
    sceneLayer: 'primary',
    colliderRadius: 2.2,
    footprint: { width: 6.6, height: 6.2 },
  },
  {
    id: 'place-tent',
    label: 'Tent',
    category: 'structure',
    assetUrl: `${BASE}/Tent%20(1).glb`,
    size: 1.95,
    accent: '#f3c65c',
    description: 'Place a tent in the 2D plan and see it appear in 3D.',
    sceneLayer: 'primary',
    colliderRadius: 1.05,
    footprint: { width: 3.2, height: 2.6 },
  },
  {
    id: 'place-bar',
    label: 'Bar',
    category: 'structure',
    assetUrl: `${BASE}/Bar.glb`,
    size: 3.8,
    accent: '#f28bb3',
    description: 'Place a community bar building synced with 3D.',
    sceneLayer: 'primary',
    colliderRadius: 1.8,
    footprint: { width: 7.4, height: 5.2 },
  },
  {
    id: 'place-campfire',
    label: 'Campfire',
    category: 'landmark',
    assetUrl: `${BASE}/Campfire.glb`,
    size: 0.9,
    accent: '#f5b74a',
    description: 'Place a campfire landmark at ground level.',
    sceneLayer: 'primary',
    colliderRadius: 1.05,
    footprint: { width: 2.4, height: 2.4 },
  },
  {
    id: 'place-truck',
    label: 'Open Truck',
    category: 'vehicle',
    assetUrl: `${BASE}/Open%20Truck.glb`,
    size: 3,
    accent: '#8da3bb',
    description: 'Place a truck and sync its footprint to the 3D scene.',
    sceneLayer: 'primary',
    colliderRadius: 1.5,
    footprint: { width: 5.8, height: 2.4 },
  },
  {
    id: 'place-trees',
    label: 'Trees',
    category: 'nature',
    assetUrl: `${BASE}/Trees.glb`,
    size: 5.2,
    accent: '#7fbe88',
    description: 'Place a dense tree cluster into the shared layout.',
    sceneLayer: 'primary',
    colliderRadius: 1.75,
    footprint: { width: 4.7, height: 4.7 },
  },
  {
    id: 'place-bushes',
    label: 'Bushes',
    category: 'nature',
    assetUrl: `${BASE}/Bushes.glb`,
    size: 1.55,
    accent: '#7fbe88',
    description: 'Place bushes in the 2D planner and mirror them in 3D.',
    sceneLayer: 'detail',
    colliderRadius: 0,
    footprint: { width: 2.2, height: 2.2 },
  },
  {
    id: 'place-rocks',
    label: 'Rocks',
    category: 'prop',
    assetUrl: `${BASE}/Rocks.glb`,
    size: 0.95,
    accent: '#c79c63',
    description: 'Place a rock cluster as a synced prop.',
    sceneLayer: 'detail',
    colliderRadius: 0,
    footprint: { width: 1.6, height: 1.6 },
  },
] as const

interface PlannerLayoutExportPayload {
  kind: typeof LAYOUT_EXPORT_KIND
  version: typeof LAYOUT_EXPORT_VERSION
  exportedAt: string
  itemCount: number
  items: PlannerMapItem[]
}

const VALID_PLANNER_CATEGORIES = new Set<PlannerMapCategory>(['structure', 'vehicle', 'nature', 'prop', 'landmark'])

function clonePlannerMapItems(items: PlannerMapItem[]) {
  return items.map((item) => ({
    ...item,
    footprint: { ...item.footprint },
  }))
}

function normalizeFiniteNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function normalizePlannerMapItem(rawItem: unknown, index: number): PlannerMapItem | null {
  if (!rawItem || typeof rawItem !== 'object') return null

  const candidate = rawItem as Partial<PlannerMapItem> & { [key: string]: unknown }
  const label = typeof candidate.label === 'string' && candidate.label.trim().length > 0
    ? candidate.label.trim()
    : `Imported Asset ${index + 1}`
  const category = typeof candidate.category === 'string' && VALID_PLANNER_CATEGORIES.has(candidate.category as PlannerMapCategory)
    ? candidate.category as PlannerMapCategory
    : plannerCategoryForLabel(label)
  const size = Math.max(0.2, normalizeFiniteNumber(candidate.size, 1))
  const fallbackFootprint = plannerFootprintForLabel(label, size, category)
  const rawFootprint = candidate.footprint && typeof candidate.footprint === 'object'
    ? candidate.footprint as { width?: unknown; height?: unknown }
    : null
  const footprint = {
    width: Math.max(0.4, normalizeFiniteNumber(rawFootprint?.width, fallbackFootprint.width)),
    height: Math.max(0.4, normalizeFiniteNumber(rawFootprint?.height, fallbackFootprint.height)),
  }
  const sceneLayer = candidate.sceneLayer === 'detail' || candidate.sceneLayer === 'landmark' || candidate.sceneLayer === 'primary'
    ? candidate.sceneLayer
    : category === 'landmark'
      ? 'landmark'
      : 'primary'

  return {
    id: typeof candidate.id === 'string' && candidate.id.trim().length > 0 ? candidate.id : `imported-${index}`,
    label,
    category,
    x: normalizeFiniteNumber(candidate.x, 0),
    y: normalizeFiniteNumber(candidate.y, GROUND_Y),
    z: normalizeFiniteNumber(candidate.z, 0),
    rotation: normalizeFiniteNumber(candidate.rotation, 0),
    size,
    accent: typeof candidate.accent === 'string' && candidate.accent.trim().length > 0
      ? candidate.accent
      : plannerAccentForLabel(label, category),
    description: typeof candidate.description === 'string' && candidate.description.trim().length > 0
      ? candidate.description
      : plannerDescriptionForLabel(label, category),
    importance: Math.max(1, Math.round(normalizeFiniteNumber(candidate.importance, plannerImportanceForCategory(category)))),
    hotspotId: typeof candidate.hotspotId === 'string' && candidate.hotspotId.trim().length > 0 ? candidate.hotspotId : undefined,
    assetUrl: typeof candidate.assetUrl === 'string' && candidate.assetUrl.trim().length > 0 ? candidate.assetUrl : undefined,
    sceneLayer,
    colliderRadius: Math.max(0, normalizeFiniteNumber(candidate.colliderRadius, plannerColliderRadiusForAsset(label, category, footprint))),
    footprint,
  }
}

function parsePlannerLayoutPayload(rawText: string) {
  if (!rawText.trim()) return null

  try {
    const parsed = JSON.parse(rawText) as PlannerLayoutExportPayload | PlannerMapItem[] | { items?: unknown }
    const rawItems = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray(parsed.items)
        ? parsed.items
        : null

    if (!rawItems) return null

    const normalizedItems = rawItems
      .map((item, index) => normalizePlannerMapItem(item, index))
      .filter((item): item is PlannerMapItem => item !== null)

    return normalizedItems.length > 0 ? normalizedItems : null
  } catch {
    return null
  }
}

function serializePlannerLayoutPayload(items: PlannerMapItem[]) {
  const payload: PlannerLayoutExportPayload = {
    kind: LAYOUT_EXPORT_KIND,
    version: LAYOUT_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    itemCount: items.length,
    items: clonePlannerMapItems(items),
  }

  return JSON.stringify(payload, null, 2)
}

const DEFAULT_LAYOUT_OVERRIDE_ITEMS = parsePlannerLayoutPayload(NOOCHIEVERSE_DEFAULT_LAYOUT_JSON)
const HAS_DEFAULT_LAYOUT_OVERRIDE = DEFAULT_LAYOUT_OVERRIDE_ITEMS !== null
const DEFAULT_LAYOUT_ITEMS = clonePlannerMapItems(DEFAULT_LAYOUT_OVERRIDE_ITEMS ?? NOOCHIEVERSE_2D_WORLD.items)

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    target.isContentEditable
    || tag === 'INPUT'
    || tag === 'TEXTAREA'
    || tag === 'SELECT'
    || tag === 'BUTTON'
    || target.getAttribute('role') === 'slider'
  )
}

function LayoutTransferPanel({
  hasSavedDraft,
  statusMessage,
  onSaveDraft,
  onRestoreDraft,
  onDownloadJson,
  onCopyJson,
  onImportJson,
  onResetToDefault,
}: {
  hasSavedDraft: boolean
  statusMessage: string | null
  onSaveDraft: () => void
  onRestoreDraft: () => void
  onDownloadJson: () => void
  onCopyJson: () => void
  onImportJson: (event: ChangeEvent<HTMLInputElement>) => void
  onResetToDefault: () => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <Box
      sx={{
        width: 360,
        p: 1.5,
        borderRadius: 2,
        bgcolor: 'rgba(255,255,255,0.94)',
        border: '1px solid rgba(0,0,0,0.12)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        boxShadow: '0 20px 48px rgba(0,0,0,0.12)',
      }}
    >
      <Stack spacing={1}>
        <Stack spacing={0.45}>
          <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.2, textTransform: 'uppercase', fontSize: '0.62rem', color: '#111' }}>
            Client save + developer handoff
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(17,17,17,0.64)', fontSize: '0.7rem', lineHeight: 1.5 }}>
            Save a draft on this device, export the edited map as JSON, and later paste that export into <Box component="code" sx={{ fontFamily: 'ui-monospace, SFMono-Regular, monospace', fontSize: '0.68rem', bgcolor: 'rgba(0,0,0,0.05)', px: 0.45, py: 0.1, borderRadius: 0.8 }}>app/project/default-layout.ts</Box> to make it the new startup default.
          </Typography>
        </Stack>

        <Stack direction="row" spacing={0.8} flexWrap="wrap" useFlexGap>
          <Button
            size="small"
            variant="contained"
            onClick={onSaveDraft}
            sx={{ bgcolor: '#111', color: '#fff', boxShadow: 'none', '&:hover': { bgcolor: '#222', boxShadow: 'none' } }}
          >
            Save draft
          </Button>
          <Button size="small" variant="outlined" onClick={onDownloadJson} sx={{ borderColor: 'rgba(0,0,0,0.14)', color: '#111' }}>
            Download JSON
          </Button>
          <Button size="small" variant="outlined" onClick={onCopyJson} sx={{ borderColor: 'rgba(0,0,0,0.14)', color: '#111' }}>
            Copy JSON
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={() => fileInputRef.current?.click()}
            sx={{ borderColor: 'rgba(0,0,0,0.14)', color: '#111' }}
          >
            Import JSON
          </Button>
          {hasSavedDraft && (
            <Button size="small" variant="outlined" onClick={onRestoreDraft} sx={{ borderColor: 'rgba(0,0,0,0.14)', color: '#111' }}>
              Restore draft
            </Button>
          )}
          <Button size="small" variant="outlined" color="inherit" onClick={onResetToDefault} sx={{ borderColor: 'rgba(0,0,0,0.14)', color: 'rgba(17,17,17,0.72)' }}>
            Reset default
          </Button>
        </Stack>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={onImportJson}
          hidden
          aria-label="Import saved layout JSON"
        />

        <Typography variant="caption" sx={{ color: statusMessage ? '#111' : 'rgba(17,17,17,0.56)', fontSize: '0.68rem', lineHeight: 1.45, minHeight: 20 }}>
          {statusMessage ?? 'Tip: export the JSON file, let your client send it back to you, then paste it into the default-layout file when you want that version to boot by default.'}
        </Typography>
      </Stack>
    </Box>
  )
}

/* ── Preload unique URLs ────────────────────── */
if (typeof window !== 'undefined') {
  const seen = new Set<string>()
  useGLTF.preload(DONUT_WORLD_URL)
  useGLTF.preload(PLAYER_MODEL_URL)
  SCENE_ASSETS.forEach(({ url }) => {
    if (!seen.has(url)) { useGLTF.preload(url); seen.add(url) }
  })
}

/* ── Toon gradient factory ──────────────────── */
function makeToonGradient(steps: number[]): THREE.DataTexture {
  const data = new Uint8Array(steps)
  const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
  tex.needsUpdate = true
  tex.magFilter = THREE.NearestFilter
  tex.minFilter = THREE.NearestFilter
  return tex
}

function setObjectOpacity(object: THREE.Object3D, opacity: number) {
  const nextOpacity = THREE.MathUtils.clamp(opacity, 0, 1)
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    const previousOpacity = child.userData.__noochieOpacity as number | undefined
    if (previousOpacity !== undefined && Math.abs(previousOpacity - nextOpacity) < 0.001) return
    child.userData.__noochieOpacity = nextOpacity

    const applyMaterial = (material: THREE.Material) => {
      const next = material as THREE.Material & { opacity: number; transparent: boolean; depthWrite: boolean }
      const shouldBeTransparent = nextOpacity < 0.999
      if (next.transparent !== shouldBeTransparent) {
        next.transparent = shouldBeTransparent
        next.needsUpdate = true
      }
      if (Math.abs(next.opacity - nextOpacity) >= 0.001) next.opacity = nextOpacity
      next.depthWrite = nextOpacity > 0.96
    }

    if (Array.isArray(child.material)) child.material.forEach(applyMaterial)
    else if (child.material) applyMaterial(child.material)
  })
}

/* ── SceneBackground ────────────────────────── */
interface SceneBgProps { nightMode: boolean }
function SceneBackground({ nightMode }: SceneBgProps) {
  const { scene } = useThree()
  useEffect(() => {
    scene.background = new THREE.Color(nightMode ? '#101522' : '#f6f2e8')
    scene.fog = new THREE.FogExp2(nightMode ? '#101522' : '#efe6d6', nightMode ? 0.014 : 0.0065)
    return () => { scene.background = null; scene.fog = null }
  }, [scene, nightMode])
  return null
}

/* ── SceneAsset ─────────────────────────────── */
const SceneAsset = memo(function SceneAsset({
  url, pos, size, rot = 0, kind, nightMode, opacity = 1,
}: AssetDef & { nightMode: boolean; opacity?: number }) {
  const { scene } = useGLTF(url)

  const toonGradient = useMemo(() => makeToonGradient([142, 176, 208, 236, 250]), [])
  const nightGradient = useMemo(() => makeToonGradient([72, 108, 150, 190, 228]), [])
  const cloudDayGradient = useMemo(() => makeToonGradient([215, 228, 240, 252]), [])
  const cloudNightGradient = useMemo(() => makeToonGradient([116, 148, 184, 224]), [])

  const processed = useMemo(() => {
    const clone = scene.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.scale.set(1, 1, 1)

    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const origMat = Array.isArray(child.material) ? child.material[0] : child.material
      const origColor = (origMat as THREE.MeshStandardMaterial)?.color?.clone() ?? new THREE.Color('#ffffff')
      const origMap = (origMat as THREE.MeshStandardMaterial)?.map ?? null
      const isCloud = kind === 'cloud'
      const grad = isCloud
        ? (nightMode ? cloudNightGradient : cloudDayGradient)
        : (nightMode ? nightGradient : toonGradient)
      child.material = new THREE.MeshToonMaterial({
        color: isCloud ? (nightMode ? '#d7e0ff' : '#ddd3c3') : origColor,
        map: isCloud ? null : origMap,
        gradientMap: grad,
        emissive: isCloud ? (nightMode ? '#6f85b5' : '#faf5e9') : '#000000',
        emissiveIntensity: isCloud ? (nightMode ? 0.18 : 0.08) : 0,
        transparent: true,
        opacity: 1,
      })
    })

    const box0 = new THREE.Box3().setFromObject(clone)
    const dim = box0.getSize(new THREE.Vector3())
    const maxDim = Math.max(dim.x, dim.y, dim.z)
    if (maxDim > 0) clone.scale.setScalar((kind === 'cloud' ? size * 1.14 : size) / maxDim)

    const box1 = new THREE.Box3().setFromObject(clone)
    if (!box1.isEmpty()) {
      const center = box1.getCenter(new THREE.Vector3())
      clone.position.x = -center.x
      clone.position.z = -center.z
      clone.position.y = -box1.min.y
    }
    return clone
  }, [scene, toonGradient, nightGradient, cloudDayGradient, cloudNightGradient, size, kind, nightMode])

  useEffect(() => {
    setObjectOpacity(processed, opacity)
  }, [processed, opacity])

  return (
    <group position={pos} rotation={[0, rot, 0]} visible={opacity > 0.001}>
      <primitive object={processed} />
    </group>
  )
})

/* ── AnimatedCloud ──────────────────────────── */
const AnimatedCloud = memo(function AnimatedCloud({ index, url, pos, size, rot = 0, nightMode, opacity = 1 }: AssetDef & { index: number; nightMode: boolean; opacity?: number }) {
  const groupRef = useRef<THREE.Group>(null)
  const phase = index * 2.09

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.elapsedTime
    groupRef.current.position.x = Math.sin(t * 0.055 + phase) * 0.8
    groupRef.current.position.y = Math.cos(t * 0.04 + phase) * 0.15
  })

  return (
    <group ref={groupRef} visible={opacity > 0.001}>
      <SceneAsset url={url} pos={pos} size={size} rot={rot} kind="cloud" nightMode={nightMode} opacity={opacity} />
    </group>
  )
})

/* ── Campfire glow light ────────────────────── */
function CampfireGlow({ nightMode }: { nightMode: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    if (!lightRef.current) return
    const t = clock.elapsedTime
    const flicker = Math.sin(t * 12.3) * 0.08 + Math.sin(t * 7.7) * 0.06 + Math.sin(t * 21.1) * 0.04
    lightRef.current.intensity = (nightMode ? 2.4 : 0.52) + flicker * (nightMode ? 1 : 0.35)
    lightRef.current.color.setHSL(0.065 + Math.sin(t * 5) * 0.01, 1.0, 0.55)
  })

  return (
    <pointLight
      ref={lightRef}
      position={[CAMPFIRE_POS.x, CAMPFIRE_POS.y + 0.6, CAMPFIRE_POS.z]}
      distance={nightMode ? 8 : 5.5}
      decay={2}
      castShadow={false}
    />
  )
}

/* ── Floating particles (fireflies / dust) ─── */
const PARTICLE_COUNT = 110
function Particles({ nightMode, opacity = 1 }: { nightMode: boolean; opacity?: number }) {
  const meshRef = useRef<THREE.Points>(null)

  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(PARTICLE_COUNT * 3)
    const ph  = new Float32Array(PARTICLE_COUNT)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const r = 6 + Math.random() * 46
      const angle = Math.random() * Math.PI * 2
      pos[i * 3 + 0] = Math.cos(angle) * r
      pos[i * 3 + 1] = GROUND_Y + 0.3 + Math.random() * 4.2
      pos[i * 3 + 2] = Math.sin(angle) * r
      ph[i] = Math.random() * Math.PI * 2
    }
    return { positions: pos, phases: ph }
  }, [])

  const basePositions = useMemo(() => new Float32Array(positions), [positions])

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.elapsedTime
    const attr = (meshRef.current.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      attr.array[i * 3 + 1] = basePositions[i * 3 + 1] + Math.sin(t * 0.8 + phases[i]) * 0.35
    }
    attr.needsUpdate = true
  })

  return (
    <points ref={meshRef} visible={opacity > 0.001}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={nightMode ? 0.045 : 0.025}
        color={nightMode ? '#ffd95e' : '#c8e0ff'}
        transparent
        opacity={(nightMode ? 0.85 : 0.55) * opacity}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

/* ── Flying birds (simple V arcs) ───────────── */
function Birds({ nightMode, opacity = 1 }: { nightMode: boolean; opacity?: number }) {
  const groupRef = useRef<THREE.Group>(null)

  const birdMeshes = useMemo(() => {
    const items: { offset: number; height: number; radius: number; speed: number }[] = []
    for (let i = 0; i < 9; i++) {
      items.push({ offset: (i / 9) * Math.PI * 2, height: 5.2 + i * 0.38, radius: 8 + i * 3.8, speed: 0.1 + i * 0.013 })
    }
    return items
  }, [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.elapsedTime
    groupRef.current.children.forEach((child, i) => {
      const b = birdMeshes[i]
      const ang = t * b.speed + b.offset
      child.position.x = Math.cos(ang) * b.radius
      child.position.y = b.height + Math.sin(t * 0.5 + b.offset) * 0.25
      child.position.z = Math.sin(ang) * b.radius
      child.rotation.y = -ang + Math.PI / 2
      // flap wings
      const flapT = t * 5 + b.offset
      const leftWing  = child.children[0]
      const rightWing = child.children[1]
      if (leftWing)  leftWing.rotation.z  =  Math.sin(flapT) * 0.4
      if (rightWing) rightWing.rotation.z = -Math.sin(flapT) * 0.4
    })
  })

  if (nightMode || opacity <= 0.001) return null // birds only in day mode

  const birdColor = '#2a2a2a'
  return (
    <group ref={groupRef}>
      {birdMeshes.map((_, i) => (
        <group key={i}>
          {/* body */}
          <mesh>
            <sphereGeometry args={[0.07, 4, 4]} />
            <meshToonMaterial color={birdColor} transparent opacity={opacity} />
          </mesh>
          {/* left wing */}
          <mesh position={[-0.12, 0.02, 0]} rotation={[0, 0, 0.3]}>
            <boxGeometry args={[0.22, 0.02, 0.08]} />
            <meshToonMaterial color={birdColor} transparent opacity={opacity} />
          </mesh>
          {/* right wing */}
          <mesh position={[0.12, 0.02, 0]} rotation={[0, 0, -0.3]}>
            <boxGeometry args={[0.22, 0.02, 0.08]} />
            <meshToonMaterial color={birdColor} transparent opacity={opacity} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ── Moon (night only) ──────────────────────── */
function Moon() {
  return (
    <mesh position={[12, 14, -8]}>
      <sphereGeometry args={[1.2, 20, 20]} />
      <meshToonMaterial color="#e8e8d8" emissive="#fffbe0" emissiveIntensity={0.35} />
    </mesh>
  )
}

/* ── Ground plane ───────────────────────────── */
function GroundPlane({ nightMode, opacity = 1 }: { nightMode: boolean; opacity?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} visible={opacity > 0.001}>
      <planeGeometry args={[420, 420]} />
      <meshLambertMaterial color={nightMode ? '#1a1f2e' : '#e6dfcf'} transparent opacity={opacity} />
    </mesh>
  )
}

/* ── Intro helpers ──────────────────────────── */
function easeInOutCubic(t: number) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function fadeOutRange(progress: number, start: number, end: number) {
  const normalized = THREE.MathUtils.clamp((progress - start) / (end - start), 0, 1)
  return 1 - easeInOutCubic(normalized)
}

function fadeInRange(progress: number, start: number, end: number) {
  const normalized = THREE.MathUtils.clamp((progress - start) / (end - start), 0, 1)
  return easeInOutCubic(normalized)
}

function resolveWorldCollisions(nextPosition: THREE.Vector3, scratch: THREE.Vector3, colliders: WorldCollider[]) {
  for (let iteration = 0; iteration < 3; iteration += 1) {
    let adjusted = false

    for (const collider of colliders) {
      scratch.set(nextPosition.x - collider.position[0], 0, nextPosition.z - collider.position[2])
      const minimumDistance = PLAYER_RADIUS + collider.radius
      const distanceSq = scratch.lengthSq()

      if (distanceSq >= minimumDistance ** 2) continue

      if (distanceSq === 0) {
        scratch.set(0, 0, 1)
      } else {
        scratch.normalize()
      }

      scratch.setLength(minimumDistance)
      nextPosition.x = collider.position[0] + scratch.x
      nextPosition.z = collider.position[2] + scratch.z
      adjusted = true
    }

    if (!adjusted) break
  }

  nextPosition.x = THREE.MathUtils.clamp(nextPosition.x, -WORLD_LIMIT_X, WORLD_LIMIT_X)
  nextPosition.z = THREE.MathUtils.clamp(nextPosition.z, -WORLD_LIMIT_Z_SOUTH, WORLD_LIMIT_Z_NORTH)
  nextPosition.y = GROUND_Y
}

/* ── Intro: Donut World hero + camera sweep to sneaker farm ── */

// The donut world floats off to the side; camera starts facing it,
// then arcs around and zooms down to reveal the entire farm in god-mode.
const DONUT_INTRO_POSITION = new THREE.Vector3(-28, GROUND_Y + 14, -22)

// Keyframes: camera position + lookAt target at each beat
// K0: far side, donut fills the frame
const K0_CAM = new THREE.Vector3(-38, 16, -30)
const K0_TGT = new THREE.Vector3(-28, GROUND_Y + 12, -22)
// K1: start pulling back, donut on the left, farm world entering right
const K1_CAM = new THREE.Vector3(-12, 22, -18)
const K1_TGT = new THREE.Vector3(0, GROUND_Y + 4, 0)
// K2: high overview — entire farm visible, donut fading behind
const K2_CAM = new THREE.Vector3(16, 28, 18)
const K2_TGT = new THREE.Vector3(0, GROUND_Y + 1, 0)
// K3: settle to god-mode isometric (matches IsometricCamera at distance 35)
const K3_CAM = new THREE.Vector3(20, 21.6, 20)
const K3_TGT = new THREE.Vector3(0, GROUND_Y + 1, 0)

function IntroDonutWorld({ progress, nightMode }: { progress: number; nightMode: boolean }) {
  const { scene } = useGLTF(DONUT_WORLD_URL)
  // Visible in phase 1+2, fades during phase 3
  const opacity = fadeOutRange(progress, 0.55, 0.78)
  const toonGradient = useMemo(() => makeToonGradient([148, 180, 210, 236, 250]), [])
  const nightGradient = useMemo(() => makeToonGradient([72, 108, 150, 190, 228]), [])

  const processed = useMemo(() => {
    const clone = scene.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.scale.set(1, 1, 1)

    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const origMat = Array.isArray(child.material) ? child.material[0] : child.material
      const origColor = (origMat as THREE.MeshStandardMaterial)?.color?.clone() ?? new THREE.Color('#ffffff')
      const origMap = (origMat as THREE.MeshStandardMaterial)?.map ?? null
      child.material = new THREE.MeshToonMaterial({
        color: origColor,
        map: origMap,
        gradientMap: nightMode ? nightGradient : toonGradient,
        transparent: true,
        opacity: 1,
      })
    })

    const box0 = new THREE.Box3().setFromObject(clone)
    const dim = box0.getSize(new THREE.Vector3())
    const maxDim = Math.max(dim.x, dim.y, dim.z)
    if (maxDim > 0) clone.scale.setScalar(20 / maxDim)

    const box1 = new THREE.Box3().setFromObject(clone)
    if (!box1.isEmpty()) {
      const center = box1.getCenter(new THREE.Vector3())
      clone.position.x = -center.x
      clone.position.z = -center.z
      clone.position.y = -center.y
    }

    return clone
  }, [scene, nightMode, toonGradient, nightGradient])

  const groupRef = useRef<THREE.Group>(null)

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    // Gentle slow spin so the donut feels alive
    groupRef.current.rotation.y = clock.elapsedTime * 0.12
  })

  useEffect(() => {
    setObjectOpacity(processed, opacity)
  }, [processed, opacity])

  if (opacity <= 0.001) return null

  return (
    <group ref={groupRef} position={[DONUT_INTRO_POSITION.x, DONUT_INTRO_POSITION.y, DONUT_INTRO_POSITION.z]} visible={opacity > 0.001}>
      <primitive object={processed} />
    </group>
  )
}

function IntroCameraRig({
  active,
  onComplete,
  onProgress,
}: {
  active: boolean
  onComplete: () => void
  onProgress: (progress: number) => void
}) {
  const { camera } = useThree()
  const doneRef = useRef(false)
  const elapsedRef = useRef(0)
  const currentTarget = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    if (!active) return
    doneRef.current = false
    elapsedRef.current = 0
    camera.position.copy(K0_CAM)
    camera.lookAt(K0_TGT)
    onProgress(0)
  }, [active, camera, onProgress])

  useFrame((_, delta) => {
    if (!active || doneRef.current) return

    elapsedRef.current += delta
    const p = THREE.MathUtils.clamp(elapsedRef.current / INTRO_DURATION, 0, 1)

    // Phase 1 (0–0.22): Hold on the donut — user sees the sneaker-world brand mark
    if (p < 0.22) {
      // Subtle drift so it doesn't feel frozen
      const drift = easeInOutCubic(p / 0.22) * 0.15
      camera.position.lerpVectors(K0_CAM, K1_CAM, drift)
      currentTarget.lerpVectors(K0_TGT, K1_TGT, drift)

    // Phase 2 (0.22–0.52): Pull back and arc — donut slides left, farm world enters
    } else if (p < 0.52) {
      const t = easeInOutCubic((p - 0.22) / 0.30)
      camera.position.lerpVectors(K0_CAM, K1_CAM, 0.15 + t * 0.85)
      currentTarget.lerpVectors(K0_TGT, K1_TGT, 0.15 + t * 0.85)

    // Phase 3 (0.52–0.78): Rise up for a wide overview — see the entire farm
    } else if (p < 0.78) {
      const t = easeInOutCubic((p - 0.52) / 0.26)
      camera.position.lerpVectors(K1_CAM, K2_CAM, t)
      currentTarget.lerpVectors(K1_TGT, K2_TGT, t)

    // Phase 4 (0.78–1.0): Descend smoothly to god-mode isometric position
    } else {
      const t = easeInOutCubic((p - 0.78) / 0.22)
      camera.position.lerpVectors(K2_CAM, K3_CAM, t)
      currentTarget.lerpVectors(K2_TGT, K3_TGT, t)
    }

    camera.lookAt(currentTarget)
    onProgress(p)

    if (p >= 1) {
      doneRef.current = true
      onComplete()
    }
  })

  return null
}

/* ── Stars (night only) ─────────────────────── */
function Stars() {
  const geo = useMemo(() => {
    const positions = new Float32Array(600 * 3)
    for (let i = 0; i < 600; i++) {
      const r = 50 + Math.random() * 30
      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI
      positions[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 5
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }
    return positions
  }, [])

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[geo, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.08} color="#ffffff" transparent opacity={0.9} sizeAttenuation depthWrite={false} />
    </points>
  )
}

/* ── Explorer character controls ───────────── */
function ExplorerAvatar() {
  const { scene } = useGLTF(PLAYER_MODEL_URL)
  const toonGradient = useMemo(() => makeToonGradient([146, 178, 208, 236, 250]), [])

  const processed = useMemo(() => {
    const clone = scene.clone(true)
    clone.position.set(0, 0, 0)
    clone.rotation.set(0, 0, 0)
    clone.scale.set(1, 1, 1)

    clone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const sourceMaterial = Array.isArray(child.material) ? child.material[0] : child.material
      const sourceColor = (sourceMaterial as THREE.MeshStandardMaterial)?.color?.clone() ?? new THREE.Color('#ffffff')
      const sourceMap = (sourceMaterial as THREE.MeshStandardMaterial)?.map ?? null

      child.material = new THREE.MeshToonMaterial({
        color: sourceColor,
        map: sourceMap,
        gradientMap: toonGradient,
        transparent: true,
        opacity: 1,
      })
    })

    const bounds = new THREE.Box3().setFromObject(clone)
    const size = bounds.getSize(new THREE.Vector3())
    if (size.y > 0) clone.scale.setScalar(PLAYER_MODEL_HEIGHT / size.y)

    const alignedBounds = new THREE.Box3().setFromObject(clone)
    if (!alignedBounds.isEmpty()) {
      const center = alignedBounds.getCenter(new THREE.Vector3())
      clone.position.x = -center.x
      clone.position.z = -center.z
      clone.position.y = -alignedBounds.min.y
    }

    clone.rotation.y = Math.PI
    return clone
  }, [scene, toonGradient])

  return <primitive object={processed} />
}

function PlayerController({
  playerRef,
  enabled,
  worldColliders,
}: {
  playerRef: RefObject<THREE.Group | null>
  enabled: boolean
  worldColliders: WorldCollider[]
}) {
  const avatarRootRef = useRef<THREE.Group>(null)
  const pressedRef = useRef<MovementState>({ ...EMPTY_MOVEMENT_STATE })
  const locomotionRef = useRef(0)

  const forward = useMemo(() => new THREE.Vector3(), [])
  const nextPosition = useMemo(() => new THREE.Vector3(), [])
  const obstacleOffset = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    const resetPressed = () => {
      pressedRef.current = { ...EMPTY_MOVEMENT_STATE }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isInteractiveTarget(event.target)) return

      const key = event.key.toLowerCase()
      if (key === 'shift') {
        pressedRef.current.shift = true
        return
      }

      if (key === 'w' || key === 'a' || key === 's' || key === 'd' || key === 'arrowup' || key === 'arrowleft' || key === 'arrowdown' || key === 'arrowright') {
        pressedRef.current[key as MovementKey] = true
        event.preventDefault()
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      if (key === 'shift') {
        pressedRef.current.shift = false
        return
      }

      if (key === 'w' || key === 'a' || key === 's' || key === 'd' || key === 'arrowup' || key === 'arrowleft' || key === 'arrowdown' || key === 'arrowright') {
        pressedRef.current[key as MovementKey] = false
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', resetPressed)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', resetPressed)
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      pressedRef.current = { ...EMPTY_MOVEMENT_STATE }
    }
  }, [enabled])

  useFrame(({ clock }, delta) => {
    const player = playerRef.current
    if (!player) return

    const moveAxis = Number(pressedRef.current.w || pressedRef.current.arrowup) - Number(pressedRef.current.s || pressedRef.current.arrowdown)
    const turnAxis = Number(pressedRef.current.a || pressedRef.current.arrowleft) - Number(pressedRef.current.d || pressedRef.current.arrowright)
    const isMoving = enabled && moveAxis !== 0

    if (enabled) {
      player.rotation.y += turnAxis * PLAYER_TURN_SPEED * delta

      if (moveAxis !== 0) {
        const speed = pressedRef.current.shift ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED
        forward.set(0, 0, -1).applyQuaternion(player.quaternion).normalize()

        nextPosition.copy(player.position)
        nextPosition.addScaledVector(forward, moveAxis * speed * delta)
        resolveWorldCollisions(nextPosition, obstacleOffset, worldColliders)

        player.position.copy(nextPosition)
      }
    }

    locomotionRef.current = THREE.MathUtils.damp(
      locomotionRef.current,
      isMoving ? 1 : 0,
      7,
      delta,
    )

    const walkRate = pressedRef.current.shift ? 11 : 7.5
    const motionTime = clock.elapsedTime * walkRate
    const sway = Math.sin(motionTime) * 0.08 * locomotionRef.current
    const lift = Math.abs(Math.sin(motionTime)) * 0.08 * locomotionRef.current
    const idleBreath = Math.sin(clock.elapsedTime * 2.3) * 0.015 * (1 - locomotionRef.current)

    if (avatarRootRef.current) {
      avatarRootRef.current.position.y = lift + idleBreath
      avatarRootRef.current.rotation.z = -turnAxis * 0.05
      avatarRootRef.current.rotation.x = -Math.abs(sway) * 0.22
      avatarRootRef.current.rotation.y = sway * 0.3
    }
  })

  return (
    <group ref={playerRef} position={PLAYER_START_POSITION}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.58, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.16} />
      </mesh>

      <group ref={avatarRootRef}>
        <ExplorerAvatar />
      </group>
    </group>
  )
}

function FollowCamera({
  playerRef,
  enabled,
}: {
  playerRef: RefObject<THREE.Group | null>
  enabled: boolean
}) {
  const { camera } = useThree()
  const forward = useMemo(() => new THREE.Vector3(), [])
  const side = useMemo(() => new THREE.Vector3(), [])
  const desiredPosition = useMemo(() => new THREE.Vector3(), [])
  const lookAtPosition = useMemo(() => new THREE.Vector3(), [])
  const heightOffset = useMemo(() => new THREE.Vector3(0, FOLLOW_CAMERA_HEIGHT, 0), [])
  const sideOffset = useMemo(() => new THREE.Vector3(FOLLOW_CAMERA_SIDE_OFFSET, 0, 0), [])
  const lookAtOffset = useMemo(() => new THREE.Vector3(0, FOLLOW_CAMERA_LOOK_HEIGHT, 0), [])

  useFrame((_, delta) => {
    if (!enabled) return

    const player = playerRef.current
    if (!player) return

    forward.set(0, 0, -1).applyQuaternion(player.quaternion).normalize()
    side.copy(sideOffset).applyQuaternion(player.quaternion)
    desiredPosition
      .copy(player.position)
      .addScaledVector(forward, -FOLLOW_CAMERA_DISTANCE)
      .add(side)
      .add(heightOffset)

    lookAtPosition.copy(player.position).add(lookAtOffset)

    const smoothing = 1 - Math.exp(-delta * 4.5)
    camera.position.lerp(desiredPosition, smoothing)
    camera.lookAt(lookAtPosition)
  })

  return null
}

/* ── Isometric / God-mode camera ────────────── */

// Shared flag: IsometricCamera sets this true when a left-drag pan occurs so
// ClickToMoveController knows to skip the corresponding click event.
let isoPanOccurred = false

const ISO_ANGLE = Math.PI / 5         // elevation above ground plane (~36 deg)
const ISO_MIN_DISTANCE = 12
const ISO_MAX_DISTANCE = 80
const ISO_DEFAULT_DISTANCE = 35

function IsometricCamera({
  enabled,
  playerRef,
}: {
  enabled: boolean
  playerRef: RefObject<THREE.Group | null>
}) {
  const { camera, gl } = useThree()

  const panOffsetRef = useRef(new THREE.Vector3(0, 0, 0))
  const distanceRef = useRef(ISO_DEFAULT_DISTANCE)
  const isDraggingRef = useRef(false)
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null)
  const initializedRef = useRef(false)

  // Compute camera direction once (unit vector from camera toward target)
  const dirForward = useMemo(() => {
    const cosEl = Math.cos(ISO_ANGLE)
    const sinEl = Math.sin(ISO_ANGLE)
    // Camera looks from offset direction (x=1, z=1 normalized isometric quadrant)
    return new THREE.Vector3(cosEl * 0.707, sinEl, cosEl * 0.707).normalize()
  }, [])

  // Pan axes: right and up in the ground-plane-approximation
  const panRight = useMemo(() => new THREE.Vector3(-0.707, 0, 0.707).normalize(), [])
  const panUp = useMemo(() => {
    const up = new THREE.Vector3()
    up.crossVectors(panRight, dirForward).normalize()
    // We want the component projected onto the ground so panning feels natural
    return new THREE.Vector3(-0.707, 0, -0.707).normalize()
  }, [dirForward, panRight])

  const desiredPosition = useMemo(() => new THREE.Vector3(), [])
  const lookAtPosition = useMemo(() => new THREE.Vector3(), [])

  // Snap to player location on first enable
  useEffect(() => {
    if (!enabled) {
      initializedRef.current = false
      return
    }
    const player = playerRef.current
    if (player) {
      panOffsetRef.current.set(player.position.x, 0, player.position.z)
    }
    initializedRef.current = true
  }, [enabled, playerRef])

  // Mouse/pointer event handlers
  useEffect(() => {
    if (!enabled) return

    const canvas = gl.domElement

    // Track initial left-click position to distinguish drag-pan from click-to-move
    let leftDownPos: { x: number; y: number } | null = null
    const PAN_THRESHOLD = 5 // pixels

    const handlePointerDown = (e: PointerEvent) => {
      // Right-click or middle-click always pan
      if (e.button === 2 || e.button === 1) {
        isDraggingRef.current = true
        lastPointerRef.current = { x: e.clientX, y: e.clientY }
        e.preventDefault()
      }
      // Left-click: track start position; upgrade to pan only if it drags beyond threshold
      if (e.button === 0) {
        leftDownPos = { x: e.clientX, y: e.clientY }
        isoPanOccurred = false
      }
    }

    const handlePointerMove = (e: PointerEvent) => {
      // Promote left-drag to pan once it crosses the threshold
      if (leftDownPos && !isDraggingRef.current) {
        const dist = Math.hypot(e.clientX - leftDownPos.x, e.clientY - leftDownPos.y)
        if (dist > PAN_THRESHOLD) {
          isDraggingRef.current = true
          lastPointerRef.current = { x: e.clientX, y: e.clientY }
          isoPanOccurred = true
        }
      }

      if (!isDraggingRef.current || !lastPointerRef.current) return

      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }

      const panSpeed = distanceRef.current * 0.003
      panOffsetRef.current.addScaledVector(panRight, -dx * panSpeed)
      panOffsetRef.current.addScaledVector(panUp, dy * panSpeed)
    }

    const handlePointerUp = (e: PointerEvent) => {
      if (e.button === 0) leftDownPos = null
      isDraggingRef.current = false
      lastPointerRef.current = null
      // Reset the pan flag after a short tick so the click event (which fires after pointerup) can read it
      setTimeout(() => { isoPanOccurred = false }, 0)
    }

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const zoomFactor = 1 + e.deltaY * 0.001
      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current * zoomFactor,
        ISO_MIN_DISTANCE,
        ISO_MAX_DISTANCE,
      )
    }

    const handleContextMenu = (e: Event) => e.preventDefault()

    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerup', handlePointerUp)
    canvas.addEventListener('wheel', handleWheel, { passive: false })
    canvas.addEventListener('contextmenu', handleContextMenu)

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerup', handlePointerUp)
      canvas.removeEventListener('wheel', handleWheel)
      canvas.removeEventListener('contextmenu', handleContextMenu)
    }
  }, [enabled, gl.domElement, panRight, panUp])

  useFrame((_, delta) => {
    if (!enabled) return

    const d = distanceRef.current
    const target = panOffsetRef.current

    lookAtPosition.set(target.x, GROUND_Y + 1, target.z)
    desiredPosition.copy(lookAtPosition).addScaledVector(dirForward, d)

    const smoothing = 1 - Math.exp(-delta * 6)
    camera.position.lerp(desiredPosition, smoothing)
    camera.lookAt(lookAtPosition)
  })

  return null
}

/* ── Click-to-move controller (god mode) ────── */

function ClickToMoveController({
  playerRef,
  enabled,
  worldColliders,
  hotspots,
  onHotspotInteract,
}: {
  playerRef: RefObject<THREE.Group | null>
  enabled: boolean
  worldColliders: WorldCollider[]
  hotspots: HotspotDef[]
  onHotspotInteract: (hotspotId: HotspotId) => void
}) {
  const { camera, gl } = useThree()
  const targetRef = useRef<THREE.Vector3 | null>(null)
  const avatarRootRef = useRef<THREE.Group>(null)
  const locomotionRef = useRef(0)

  const groundPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -GROUND_Y), [])
  const intersection = useMemo(() => new THREE.Vector3(), [])
  const forward = useMemo(() => new THREE.Vector3(), [])
  const nextPosition = useMemo(() => new THREE.Vector3(), [])
  const obstacleOffset = useMemo(() => new THREE.Vector3(), [])
  const pointerNdc = useMemo(() => new THREE.Vector2(), [])
  const raycasterLocal = useMemo(() => new THREE.Raycaster(), [])
  const hotspotCenters = useMemo(
    () => hotspots.map((h) => ({ hotspot: h, center: new THREE.Vector3(...h.position) })),
    [hotspots],
  )

  // Marker for click destination
  const markerRef = useRef<THREE.Mesh>(null)

  useEffect(() => {
    if (!enabled) {
      targetRef.current = null
      return
    }

    const canvas = gl.domElement

    const handleClick = (e: MouseEvent) => {
      if (e.button !== 0) return
      // If the left button was used to pan-drag, skip click-to-move
      if (isoPanOccurred) return

      const rect = canvas.getBoundingClientRect()
      pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      )

      raycasterLocal.setFromCamera(pointerNdc, camera)

      if (raycasterLocal.ray.intersectPlane(groundPlane, intersection)) {
        // Check if clicked near a hotspot
        for (const { hotspot, center } of hotspotCenters) {
          const dist = intersection.distanceTo(center)
          if (dist <= Math.max(hotspot.radius, 3)) {
            // Walk to hotspot then interact
            targetRef.current = center.clone()
            targetRef.current.y = GROUND_Y
            return
          }
        }

        targetRef.current = intersection.clone()
      }
    }

    canvas.addEventListener('click', handleClick)
    return () => canvas.removeEventListener('click', handleClick)
  }, [enabled, camera, gl.domElement, groundPlane, hotspotCenters, intersection, pointerNdc, raycasterLocal])

  useFrame(({ clock }, delta) => {
    const player = playerRef.current
    if (!player) return

    const target = targetRef.current
    const isMoving = enabled && target !== null

    if (isMoving && target) {
      const dx = target.x - player.position.x
      const dz = target.z - player.position.z
      const distSq = dx * dx + dz * dz

      if (distSq < 0.5) {
        // Arrived
        // Check if near a hotspot → interact
        for (const { hotspot, center } of hotspotCenters) {
          if (player.position.distanceTo(center) <= hotspot.radius + 0.5) {
            onHotspotInteract(hotspot.id)
            break
          }
        }
        targetRef.current = null
      } else {
        const angle = Math.atan2(dx, dz)
        // Smoothly rotate toward target
        const currentAngle = player.rotation.y
        let deltaAngle = angle - currentAngle
        // Normalize to [-PI, PI]
        while (deltaAngle > Math.PI) deltaAngle -= Math.PI * 2
        while (deltaAngle < -Math.PI) deltaAngle += Math.PI * 2

        player.rotation.y += deltaAngle * Math.min(1, PLAYER_TURN_SPEED * 2 * delta)

        // Move forward
        forward.set(Math.sin(player.rotation.y), 0, Math.cos(player.rotation.y))
        const speed = distSq > 25 ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED
        nextPosition.copy(player.position)
        nextPosition.addScaledVector(forward, speed * delta)
        resolveWorldCollisions(nextPosition, obstacleOffset, worldColliders)
        player.position.copy(nextPosition)
      }
    }

    locomotionRef.current = THREE.MathUtils.damp(
      locomotionRef.current,
      isMoving ? 1 : 0,
      7,
      delta,
    )

    const walkRate = 9
    const motionTime = clock.elapsedTime * walkRate
    const sway = Math.sin(motionTime) * 0.08 * locomotionRef.current
    const lift = Math.abs(Math.sin(motionTime)) * 0.08 * locomotionRef.current
    const idleBreath = Math.sin(clock.elapsedTime * 2.3) * 0.015 * (1 - locomotionRef.current)

    if (avatarRootRef.current) {
      avatarRootRef.current.position.y = lift + idleBreath
      avatarRootRef.current.rotation.z = 0
      avatarRootRef.current.rotation.x = -Math.abs(sway) * 0.22
      avatarRootRef.current.rotation.y = sway * 0.3
    }
  })

  return (
    <>
      {/* Destination marker */}
      {enabled && (
        <mesh ref={markerRef} position={[0, GROUND_Y + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.4, 0.6, 24]} />
          <meshBasicMaterial color="#111111" transparent opacity={0.35} />
        </mesh>
      )}
      {/* Reuse avatar root ref to animate walk cycle */}
      {/* The actual avatar is already rendered by the parent via playerRef group */}
    </>
  )
}

function HotspotDetector({
  active,
  playerRef,
  onChange,
  hotspots,
}: {
  active: boolean
  playerRef: RefObject<THREE.Group | null>
  onChange: (hotspotId: HotspotId | null) => void
  hotspots: HotspotDef[]
}) {
  const currentHotspotRef = useRef<HotspotId | null>(null)
  const centers = useMemo(
    () => hotspots.map((hotspot) => ({ hotspot, center: new THREE.Vector3(...hotspot.position) })),
    [hotspots],
  )

  useFrame(() => {
    if (!active) {
      if (currentHotspotRef.current) {
        currentHotspotRef.current = null
        onChange(null)
      }
      return
    }

    const player = playerRef.current
    if (!player) return

    let nearestHotspot: HotspotId | null = null
    let nearestDistance = Number.POSITIVE_INFINITY

    for (const { hotspot, center } of centers) {
      const distance = player.position.distanceTo(center)
      if (distance <= hotspot.radius && distance < nearestDistance) {
        nearestDistance = distance
        nearestHotspot = hotspot.id
      }
    }

    if (nearestHotspot !== currentHotspotRef.current) {
      currentHotspotRef.current = nearestHotspot
      onChange(nearestHotspot)
    }
  })

  return null
}

function HotspotMarker({ hotspot, active }: { hotspot: HotspotDef; active: boolean }) {
  const ringRef = useRef<THREE.Mesh>(null)
  const orbRef = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    const pulse = 1 + Math.sin(clock.elapsedTime * 3) * 0.09
    if (ringRef.current) {
      ringRef.current.rotation.z += 0.012
      ringRef.current.scale.setScalar(active ? pulse * 1.06 : pulse)
    }

    if (orbRef.current) {
      orbRef.current.position.y = 0.52 + Math.sin(clock.elapsedTime * 2.2) * 0.08
    }
  })

  return (
    <group position={[hotspot.position[0], GROUND_Y + 1.55, hotspot.position[2]]}>
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.04, 12, 48]} />
        <meshBasicMaterial color={active ? hotspot.accent : '#d8d2c5'} transparent opacity={active ? 0.95 : 0.4} />
      </mesh>
      <mesh ref={orbRef} position={[0, 0.52, 0]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshBasicMaterial color={active ? '#fffdf5' : hotspot.accent} transparent opacity={active ? 0.95 : 0.82} />
      </mesh>
    </group>
  )
}


/* ── SceneReady ─────────────────────────────── */
function SceneReady({ onReady }: { onReady: () => void }) {
  const called = useRef(false)
  useEffect(() => {
    if (!called.current) { called.current = true; onReady() }
  }, [onReady])
  return null
}

/* ── Full scene ─────────────────────────────── */
type ViewMode = 'explorer' | 'god'

interface SceneContentProps {
  onReady: () => void
  nightMode: boolean
  lineWeight: number
  fillOpacity: number
  detailPreserve: number
  introProgress: number
  introActive: boolean
  onIntroComplete: () => void
  onIntroProgress: (progress: number) => void
  playerRef: RefObject<THREE.Group | null>
  playerControlsEnabled: boolean
  viewMode: ViewMode
  onHotspotChange: (hotspotId: HotspotId | null) => void
  onHotspotInteract: (hotspotId: HotspotId) => void
  activeHotspotId: HotspotId | null
  primarySceneAssets: AssetDef[]
  detailSceneAssets: AssetDef[]
  hotspots: HotspotDef[]
  worldColliders: WorldCollider[]
}

function SceneContent({
  onReady,
  nightMode,
  lineWeight,
  fillOpacity,
  detailPreserve,
  introProgress,
  introActive,
  onIntroComplete,
  onIntroProgress,
  playerRef,
  playerControlsEnabled,
  viewMode,
  onHotspotChange,
  onHotspotInteract,
  activeHotspotId,
  primarySceneAssets,
  detailSceneAssets,
  hotspots,
  worldColliders,
}: SceneContentProps) {
  // Farm world fades in as camera pulls away from donut (phase 2–3)
  const groundOpacity = introActive ? fadeInRange(introProgress, 0.18, 0.42) : 1
  const primaryOpacity = introActive ? fadeInRange(introProgress, 0.22, 0.48) : 1
  const detailOpacity = introActive ? fadeInRange(introProgress, 0.35, 0.60) : 1
  const skyOpacity = introActive ? fadeInRange(introProgress, 0.30, 0.55) : 1
  const birdsOpacity = introActive ? fadeInRange(introProgress, 0.65, 0.85) : 1

  return (
    <>
      <IntroCameraRig active={introActive} onComplete={onIntroComplete} onProgress={onIntroProgress} />
      <SceneBackground nightMode={nightMode} />

      {/* ── Lighting ── */}
      {nightMode ? (
        <>
          <ambientLight intensity={0.08} color="#3040a0" />
          <directionalLight position={[12, 14, -8]} intensity={0.4} color="#c8d4ff" />
        </>
      ) : (
        <>
          <ambientLight intensity={0.78} color="#f6efdc" />
          <directionalLight position={[7, 11, 6]} intensity={1.08} color="#fff5dd" castShadow={false} />
          <directionalLight position={[-6, 6, -3]} intensity={0.3} color="#dce6ef" />
          <hemisphereLight args={['#f7f0df', '#d5ccb7', 0.82]} />
        </>
      )}

      <CampfireGlow nightMode={nightMode} />

      {nightMode && <Moon />}
      {nightMode && <Stars />}

      {introActive && <IntroDonutWorld progress={introProgress} nightMode={nightMode} />}
      <GroundPlane nightMode={nightMode} opacity={groundOpacity} />
      <Particles nightMode={nightMode} opacity={primaryOpacity} />
      <Birds nightMode={nightMode} opacity={birdsOpacity} />
      {hotspots.map((hotspot) => (
        <HotspotMarker key={hotspot.id} hotspot={hotspot} active={activeHotspotId === hotspot.id} />
      ))}

      {primarySceneAssets.map((asset, i) => (
        <SceneAsset key={`pg${i}`} {...asset} size={asset.size * FARM_ASSET_SCALE_MULTIPLIER} nightMode={nightMode} opacity={primaryOpacity} />
      ))}

      {detailSceneAssets.map((asset, i) => (
        <SceneAsset key={`dg${i}`} {...asset} size={asset.size * FARM_ASSET_SCALE_MULTIPLIER} nightMode={nightMode} opacity={detailOpacity} />
      ))}

      {PRIMARY_CLOUD_ASSETS.map((asset, i) => (
        <AnimatedCloud key={`pc${i}`} index={i} url={asset.url} pos={asset.pos} size={asset.size} rot={asset.rot} nightMode={nightMode} opacity={skyOpacity} />
      ))}

      {DETAIL_CLOUD_ASSETS.map((asset, i) => (
        <AnimatedCloud key={`dc${i}`} index={i + PRIMARY_CLOUD_ASSETS.length} url={asset.url} pos={asset.pos} size={asset.size} rot={asset.rot} nightMode={nightMode} opacity={detailOpacity} />
      ))}

      {!introActive && (
        <>
          {viewMode === 'explorer' && (
            <>
              <PlayerController playerRef={playerRef} enabled={playerControlsEnabled} worldColliders={worldColliders} />
              <FollowCamera playerRef={playerRef} enabled />
            </>
          )}
          {viewMode === 'god' && (
            <>
              <IsometricCamera playerRef={playerRef} enabled />
              <ClickToMoveController
                playerRef={playerRef}
                enabled={playerControlsEnabled}
                worldColliders={worldColliders}
                hotspots={hotspots}
                onHotspotInteract={onHotspotInteract}
              />
            </>
          )}
          <HotspotDetector
            active={playerControlsEnabled}
            playerRef={playerRef}
            onChange={onHotspotChange}
            hotspots={hotspots}
          />
        </>
      )}

      <EffectComposer>
        <NoochiverseEffect
          lineWeight={lineWeight}
          fillOpacity={nightMode ? fillOpacity * 0.5 : fillOpacity}
          detailPreserve={detailPreserve}
          toonSteps={0}
        />
      </EffectComposer>

      <SceneReady onReady={onReady} />
    </>
  )
}

/* ── Loading overlay ────────────────────────── */
function LoadingOverlay({ nightMode }: { nightMode: boolean }) {
  return (
    <Box sx={{
      position: 'absolute', inset: 0, zIndex: 20,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      bgcolor: nightMode ? '#0a0c1a' : '#f4eee1', gap: 2,
    }}>
      <CircularProgress size={32} thickness={4} sx={{ color: nightMode ? '#8898dd' : '#000' }} />
      <Typography variant="caption" sx={{
        textTransform: 'uppercase', letterSpacing: 2.2, fontWeight: 700,
        color: nightMode ? '#8898dd' : '#111', fontSize: '0.66rem',
      }}>
        Building World…
      </Typography>
    </Box>
  )
}

/* ── Shader controls panel ──────────────────── */
interface ControlsPanelProps {
  lineWeight: number; setLineWeight: (v: number) => void
  fillOpacity: number; setFillOpacity: (v: number) => void
  detailPreserve: number; setDetailPreserve: (v: number) => void
  nightMode: boolean; onClose: () => void
  viewMode: ViewMode
}
function ControlsPanel({ lineWeight, setLineWeight, fillOpacity, setFillOpacity, detailPreserve, setDetailPreserve, nightMode, onClose, viewMode }: ControlsPanelProps) {
  const glass = nightMode
    ? { bgcolor: 'rgba(12,14,30,0.90)', border: '1px solid rgba(100,120,220,0.22)', color: '#c8d0ee' }
    : { bgcolor: 'rgba(255,255,255,0.92)', border: '1px solid rgba(0,0,0,0.12)', color: '#111' }

  const labelColor = nightMode ? 'rgba(180,190,230,0.7)' : 'rgba(0,0,0,0.55)'
  const sliderSx = {
    color: nightMode ? '#6878cc' : '#111',
    '& .MuiSlider-thumb': { width: 12, height: 12 },
    '& .MuiSlider-rail': { opacity: 0.25 },
    py: 0,
  }

  return (
    <Box sx={{
      ...glass, borderRadius: 2.25,
      backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      p: 2.2, minWidth: 300,
      boxShadow: nightMode ? '0 8px 40px rgba(0,0,0,0.6)' : '0 8px 40px rgba(0,0,0,0.14)',
    }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1.5}>
        <Stack direction="row" spacing={0.8} alignItems="center">
          <TuneRoundedIcon sx={{ fontSize: 15, opacity: 0.7 }} />
          <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.2, textTransform: 'uppercase', fontSize: '0.62rem' }}>
            Ink Controls
          </Typography>
        </Stack>
        <IconButton size="small" onClick={onClose} sx={{ p: 0.3, color: 'inherit', opacity: 0.6, '&:hover': { opacity: 1 } }}>
          <CloseRoundedIcon sx={{ fontSize: 14 }} />
        </IconButton>
      </Stack>
      <Divider sx={{ borderColor: nightMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', mb: 1.5 }} />

      <Typography variant="caption" sx={{ display: 'block', mb: 2.1, color: labelColor, lineHeight: 1.55, fontSize: '0.68rem' }}>
        Fine-tune the ink pass when needed. The always-on HUD is intentionally lighter now so the world itself does the talking.
      </Typography>

      <Box sx={{ mb: 2, p: 1.2, borderRadius: 1.5, bgcolor: nightMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.035)' }}>
        <Typography variant="caption" sx={{ display: 'block', mb: 0.7, fontSize: '0.62rem', fontWeight: 800, color: labelColor, textTransform: 'uppercase', letterSpacing: 0.9 }}>
          {viewMode === 'god' ? 'God Mode Controls' : 'Explorer Controls'}
        </Typography>
        <Stack direction="row" spacing={0.6} flexWrap="wrap" useFlexGap>
          {(viewMode === 'god'
            ? ['Click to move', 'Drag to pan', 'Scroll to zoom', 'Click hotspot', 'Esc close']
            : ['WASD / arrows', 'Shift sprint', 'E interact', 'Esc close']
          ).map((label) => (
            <Chip
              key={label}
              size="small"
              label={label}
              sx={{
                height: 22,
                fontSize: '0.6rem',
                fontWeight: 800,
                bgcolor: nightMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                color: 'inherit',
                border: nightMode ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
              }}
            />
          ))}
        </Stack>
      </Box>

      {([
        {
          label: 'Line Weight',
          description: 'Controls how bold and graphic the outer ink contour feels.',
          value: lineWeight, set: setLineWeight, min: 0.6, max: 5, step: 0.05,
        },
        {
          label: 'Fill Opacity',
          description: 'Lets more of the base color show through so forms feel less stark.',
          value: fillOpacity, set: setFillOpacity, min: 0, max: 0.6, step: 0.01,
        },
        {
          label: 'Detail',
          description: 'Preserves smaller foliage shapes, texture edges, and tiny prop silhouettes.',
          value: detailPreserve, set: setDetailPreserve, min: 0, max: 1, step: 0.05,
        },
      ] as {
        label: string
        description: string
        value: number
        set: (v: number) => void
        min: number
        max: number
        step: number
      }[]).map(({ label, description, value, set, min, max, step }) => (
        <Stack key={label} spacing={0.55} mb={2.1}>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 700, color: labelColor, textTransform: 'uppercase', letterSpacing: 0.8 }}>
              {label}
            </Typography>
            <Typography variant="caption" sx={{ fontSize: '0.62rem', fontWeight: 700 }}>
              {value.toFixed(2)}
            </Typography>
          </Stack>
          <Typography variant="caption" sx={{ color: labelColor, lineHeight: 1.45, fontSize: '0.64rem' }}>
            {description}
          </Typography>
          <Slider min={min} max={max} step={step} value={value} onChange={(_, v) => set(v as number)} sx={sliderSx} size="small" />
        </Stack>
      ))}
    </Box>
  )
}

/* ── Asset counter badge ────────────────────── */
function AssetBadge({ nightMode, count }: { nightMode: boolean; count: number }) {
  const glass = nightMode
    ? { bgcolor: 'rgba(12,14,30,0.88)', border: '1px solid rgba(100,120,220,0.22)', color: '#c8d0ee' }
    : { bgcolor: 'rgba(255,255,255,0.88)', border: '1px solid rgba(0,0,0,0.12)', color: '#111' }
  return (
    <Box sx={{ ...glass, borderRadius: 1.5, backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', px: 1.4, py: 0.7 }}>
      <Stack direction="row" spacing={0.8} alignItems="center">
        <ExploreRoundedIcon sx={{ fontSize: 13, opacity: 0.6 }} />
        <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.63rem', letterSpacing: 0.8 }}>
          {count} assets · Noochieverse Ink
        </Typography>
      </Stack>
    </Box>
  )
}

/* ── Page ───────────────────────────────────── */

export default function ProjectPage() {
  const [loaded, setLoaded]             = useState(false)
  const [showPanel, setShowPanel]       = useState(false)
  const [showLayoutTransferPanel, setShowLayoutTransferPanel] = useState(false)
  const [lineWeight, setLineWeight]     = useState(2.45)
  const [fillOpacity, setFillOpacity]   = useState(0.38)
  const [detailPreserve, setDetailPreserve] = useState(0.64)
  const [introActive, setIntroActive]   = useState(INTRO_ENABLED)
  const [introProgress, setIntroProgress] = useState(INTRO_ENABLED ? 0 : 1)
  const [layoutItems, setLayoutItems]   = useState<PlannerMapItem[]>(() => clonePlannerMapItems(DEFAULT_LAYOUT_ITEMS))
  const [layoutSaveStatus, setLayoutSaveStatus] = useState<string | null>(HAS_DEFAULT_LAYOUT_OVERRIDE ? 'Custom default layout loaded from app/project/default-layout.ts.' : null)
  const [hasSavedLayoutDraft, setHasSavedLayoutDraft] = useState(false)
  const [activeHotspotId, setActiveHotspotId] = useState<HotspotId | null>(null)
  const [selectedHotspotId, setSelectedHotspotId] = useState<HotspotId | null>(null)
  const [splitLayout, setSplitLayout]               = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('god')
  const lastIntroProgressRef = useRef(INTRO_ENABLED ? 0 : 1)
  const activeHotspotRef = useRef<HotspotId | null>(null)
  const playerRef = useRef<THREE.Group>(null)
  const onReady = useCallback(() => setLoaded(true), [])
  const skipIntro = useCallback(() => {
    setIntroActive(false)
    setIntroProgress(1)
  }, [])
  const onIntroProgress = useCallback((progress: number) => {
    if (!INTRO_ENABLED) return
    if (progress >= 1 || progress - lastIntroProgressRef.current >= 0.015) {
      lastIntroProgressRef.current = progress
      setIntroProgress(progress)
    }
  }, [])
  const handleHotspotChange = useCallback((hotspotId: HotspotId | null) => {
    setActiveHotspotId(hotspotId)
  }, [])
  const handleHotspotInteract = useCallback((hotspotId: HotspotId) => {
    setSelectedHotspotId(hotspotId)
  }, [])
  const handleMapHotspotSelect = useCallback((hotspotId: string | null) => {
    setSelectedHotspotId((hotspotId as HotspotId | null) ?? null)
  }, [])
  const applyImportedLayoutText = useCallback((rawText: string, sourceLabel: string) => {
    const importedItems = parsePlannerLayoutPayload(rawText)
    if (!importedItems) {
      setLayoutSaveStatus(`Couldn't import ${sourceLabel}. Please use a valid NOOCHIEVERSE layout JSON export.`)
      return false
    }

    setLayoutItems(clonePlannerMapItems(importedItems))
    setSelectedHotspotId(null)
    setActiveHotspotId(null)
    setLayoutSaveStatus(`Imported ${importedItems.length} map objects from ${sourceLabel}.`)
    return true
  }, [])
  const handleSaveDraft = useCallback(() => {
    if (typeof window === 'undefined') return

    window.localStorage.setItem(LAYOUT_DRAFT_STORAGE_KEY, serializePlannerLayoutPayload(layoutItems))
    setHasSavedLayoutDraft(true)
    setLayoutSaveStatus('Layout draft saved on this device.')
  }, [layoutItems])
  const handleRestoreDraft = useCallback(() => {
    if (typeof window === 'undefined') return

    const storedDraft = window.localStorage.getItem(LAYOUT_DRAFT_STORAGE_KEY)
    if (!storedDraft) {
      setHasSavedLayoutDraft(false)
      setLayoutSaveStatus('No saved draft was found on this device yet.')
      return
    }

    applyImportedLayoutText(storedDraft, 'your saved draft')
  }, [applyImportedLayoutText])
  const handleDownloadLayoutJson = useCallback(() => {
    if (typeof window === 'undefined') return

    const payload = serializePlannerLayoutPayload(layoutItems)
    const blob = new Blob([payload], { type: 'application/json' })
    const objectUrl = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = `noochieverse-layout-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    window.URL.revokeObjectURL(objectUrl)
    setLayoutSaveStatus('Layout JSON downloaded. Your client can send that file back to you later.')
  }, [layoutItems])
  const handleCopyLayoutJson = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      setLayoutSaveStatus('Clipboard access is unavailable here. Download the JSON file instead.')
      return
    }

    try {
      await navigator.clipboard.writeText(serializePlannerLayoutPayload(layoutItems))
      setLayoutSaveStatus('Layout JSON copied to clipboard.')
    } catch {
      setLayoutSaveStatus('Clipboard permission was blocked. Download the JSON file instead.')
    }
  }, [layoutItems])
  const handleImportLayoutJson = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const fileText = await file.text()
    applyImportedLayoutText(fileText, file.name)
  }, [applyImportedLayoutText])
  const handleResetLayoutToDefault = useCallback(() => {
    setLayoutItems(clonePlannerMapItems(DEFAULT_LAYOUT_ITEMS))
    setSelectedHotspotId(null)
    setActiveHotspotId(null)
    setLayoutSaveStatus(HAS_DEFAULT_LAYOUT_OVERRIDE
      ? 'Layout reset to the configured project default from app/project/default-layout.ts.'
      : 'Layout reset to the built-in NOOCHIEVERSE base map.')
  }, [])
  const syncedHotspots = useMemo<HotspotDef[]>(() => {
    return EXPLORATION_HOTSPOTS.map((hotspot) => {
      const linkedItem = layoutItems.find((item) => item.hotspotId === hotspot.id)
      if (!linkedItem) return hotspot

      return {
        ...hotspot,
        position: [linkedItem.x, GROUND_Y, linkedItem.z],
      }
    })
  }, [layoutItems])
  const plannerWorld = useMemo<PlannerWorldMapData>(() => {
    const hotspots = syncedHotspots.map((hotspot) => ({
      id: hotspot.id,
      title: hotspot.title,
      badge: hotspot.badge,
      description: hotspot.description,
      x: hotspot.position[0],
      z: hotspot.position[2],
      radius: hotspot.radius,
      accent: hotspot.accent,
    }))

    return {
      bounds: computePlannerBounds(layoutItems, hotspots),
      districts: NOOCHIEVERSE_2D_WORLD.districts.map((district) => ({ ...district })),
      items: layoutItems,
      hotspots,
    }
  }, [layoutItems, syncedHotspots])
  const primarySceneAssets = useMemo<AssetDef[]>(() => (
    layoutItems
      .filter((item) => item.assetUrl && item.sceneLayer !== 'detail' && item.sceneLayer !== 'landmark')
      .map((item) => ({
        url: item.assetUrl!,
        pos: [item.x, item.y ?? GROUND_Y, item.z] as [number, number, number],
        size: item.size,
        rot: item.rotation,
      }))
  ), [layoutItems])
  const detailSceneAssets = useMemo<AssetDef[]>(() => (
    layoutItems
      .filter((item) => item.assetUrl && item.sceneLayer === 'detail')
      .map((item) => ({
        url: item.assetUrl!,
        pos: [item.x, item.y ?? GROUND_Y, item.z] as [number, number, number],
        size: item.size,
        rot: item.rotation,
      }))
  ), [layoutItems])
  const worldColliders = useMemo<WorldCollider[]>(() => (
    layoutItems
      .filter((item) => (item.colliderRadius ?? 0) > 0)
      .map((item) => ({
        position: [item.x, GROUND_Y, item.z] as [number, number, number],
        radius: item.colliderRadius ?? 0,
      }))
  ), [layoutItems])
  const nightMode = false
  const activeHotspot = activeHotspotId ? HOTSPOT_BY_ID[activeHotspotId] : null
  const selectedHotspot = selectedHotspotId ? HOTSPOT_BY_ID[selectedHotspotId] : null

  const bgStyle = '#f7f7f3'

  useEffect(() => {
    activeHotspotRef.current = activeHotspotId
  }, [activeHotspotId])

  useEffect(() => {
    if (typeof window === 'undefined') return

    setHasSavedLayoutDraft(Boolean(window.localStorage.getItem(LAYOUT_DRAFT_STORAGE_KEY)))
  }, [])

  useEffect(() => {
    if (!layoutSaveStatus) return

    const timeout = window.setTimeout(() => {
      setLayoutSaveStatus((current) => (current === layoutSaveStatus ? null : current))
    }, 4200)

    return () => {
      window.clearTimeout(timeout)
    }
  }, [layoutSaveStatus])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isInteractiveTarget(event.target)) return

      const key = event.key.toLowerCase()
      if (key === 'escape') {
        setSelectedHotspotId(null)
        return
      }

      if (key === 'e' && !event.repeat && !introActive && activeHotspotRef.current) {
        event.preventDefault()
        setSelectedHotspotId(activeHotspotRef.current)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [introActive])

  return (
    <Box component="main" sx={{ position: 'relative', height: '100dvh', width: '100%', overflow: 'hidden', bgcolor: bgStyle, display: 'flex' }}>

      {/* ── 2D Floor Planner (left panel in split mode) ── */}
      {splitLayout && (
        <Box sx={{ position: 'relative', width: '50%', height: '100%', flexShrink: 0, borderRight: '2px solid rgba(0,0,0,0.12)', zIndex: 0 }}>
          <NoochieverseMap2D
            world={plannerWorld}
            activeHotspotId={activeHotspotId}
            selectedHotspotId={selectedHotspotId}
            playerRef={playerRef}
            onHotspotSelect={handleMapHotspotSelect}
            onItemsChange={setLayoutItems}
            placementLibrary={NOOCHIEVERSE_PLACEMENT_LIBRARY as PlannerPlacementPreset[]}
          />
        </Box>
      )}

      {/* ── 3D World view (right half or full screen) ── */}
      <Box sx={{ position: 'relative', flex: 1, height: '100%', minWidth: 0 }}>

      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [10.8, 7.2, 14.8], fov: 46 }}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.04 }}
        style={{ background: bgStyle }}
      >
        <Suspense fallback={null}>
          <SceneContent
            onReady={onReady}
            nightMode={nightMode}
            lineWeight={lineWeight}
            fillOpacity={fillOpacity}
            detailPreserve={detailPreserve}
            introProgress={introProgress}
            introActive={introActive}
            onIntroComplete={() => {
              setIntroActive(false)
              setIntroProgress(1)
            }}
            onIntroProgress={onIntroProgress}
            playerRef={playerRef}
            playerControlsEnabled={!selectedHotspotId}
            viewMode={viewMode}
            onHotspotChange={handleHotspotChange}
            onHotspotInteract={handleHotspotInteract}
            activeHotspotId={activeHotspotId}
            primarySceneAssets={primarySceneAssets}
            detailSceneAssets={detailSceneAssets}
            hotspots={syncedHotspots}
            worldColliders={worldColliders}
          />
        </Suspense>
      </Canvas>

      {!loaded && <LoadingOverlay nightMode={nightMode} />}

      {/* ── Skip intro overlay ── */}
      {loaded && introActive && (
        <Box
          onClick={skipIntro}
          sx={{
            position: 'absolute', inset: 0, zIndex: 18, cursor: 'pointer',
            display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pb: 5,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              px: 2.5, py: 1, borderRadius: 2,
              bgcolor: 'rgba(17,17,17,0.65)', color: '#fff',
              backdropFilter: 'blur(10px)',
              fontWeight: 800, fontSize: '0.72rem', letterSpacing: 1.6,
              textTransform: 'uppercase', userSelect: 'none',
              transition: 'opacity 0.3s',
              opacity: introProgress > 0.08 ? 0.9 : 0,
            }}
          >
            Click anywhere to skip
          </Typography>
        </Box>
      )}

      {/* ── Top-left: quieter title block ── */}
      <Box sx={{ position: 'absolute', top: 20, left: 20, zIndex: 12, opacity: introActive ? 0 : 1, transition: 'opacity 0.5s ease', pointerEvents: introActive ? 'none' : 'auto' }}>
        <Box
          sx={{
            px: 1.5,
            py: 1.05,
            borderRadius: 2,
            bgcolor: 'rgba(255,255,255,0.9)',
            border: '1px solid rgba(0,0,0,0.12)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            boxShadow: '0 8px 26px rgba(0,0,0,0.06)',
            minWidth: 220,
          }}
        >
          <Stack spacing={0.35}>
            <Stack direction="row" spacing={0.8} alignItems="center">
              <Typography variant="caption" sx={{ fontWeight: 900, letterSpacing: 1.4, textTransform: 'uppercase', fontSize: '0.68rem', color: '#111' }}>
                Noochieverse World
              </Typography>
              <Chip size="small" label={nightMode ? 'Night' : 'Soft Day'} sx={{
                height: 18,
                borderRadius: 1,
                bgcolor: '#27241f',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.56rem',
              }} />
              <Chip size="small" label={viewMode === 'god' ? 'God Mode' : 'Explorer'} sx={{
                height: 18,
                borderRadius: 1,
                bgcolor: viewMode === 'god' ? '#1565c0' : '#27241f',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.56rem',
              }} />
            </Stack>
            <Typography variant="caption" sx={{ color: 'rgba(0,0,0,0.55)', fontSize: '0.66rem', lineHeight: 1.4 }}>
              {viewMode === 'god'
                ? 'Click to move your character. Right-drag to pan. Scroll to zoom. Click hotspots to interact.'
                : 'Three main districts, a northern grove branch, fuller skies, and many more places to wander.'}
            </Typography>
            {activeHotspot && (
              <Typography variant="caption" sx={{ color: '#111', fontWeight: 800, fontSize: '0.64rem' }}>
                Nearby: <Box component="span" sx={{ color: activeHotspot.accent }}>{activeHotspot.title}</Box>
              </Typography>
            )}
          </Stack>
        </Box>
      </Box>

      {/* ── Top-right: controls ── */}
      <Stack direction="row" spacing={1} sx={{ position: 'absolute', top: 20, right: 20, zIndex: 12, opacity: introActive ? 0 : 1, transition: 'opacity 0.5s ease', pointerEvents: introActive ? 'none' : 'auto' }} alignItems="flex-start">
        {/* Layout toggle: split 2D | 3D */}
        <Tooltip title={splitLayout ? 'Exit split view' : 'Split view: 2D left · 3D right'} placement="bottom">
          <IconButton
            onClick={() => setSplitLayout(v => !v)}
            sx={{
              bgcolor: splitLayout ? '#111' : 'rgba(255,255,255,0.88)',
              border: '1px solid rgba(0,0,0,0.15)',
              color: splitLayout ? '#fff' : '#111',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 1.5,
              '&:hover': { bgcolor: splitLayout ? '#333' : '#fff' },
            }}
          >
            <VerticalSplitRoundedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>

        {/* View mode toggle: God mode / Explorer */}
        <Tooltip title={viewMode === 'god' ? 'Switch to Explorer mode (WASD, 3rd person)' : 'Switch to God mode (isometric, click-to-move)'} placement="bottom">
          <IconButton
            onClick={() => setViewMode(v => v === 'god' ? 'explorer' : 'god')}
            sx={{
              bgcolor: viewMode === 'god' ? '#111' : 'rgba(255,255,255,0.88)',
              border: '1px solid rgba(0,0,0,0.15)',
              color: viewMode === 'god' ? '#fff' : '#111',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 1.5,
              '&:hover': { bgcolor: viewMode === 'god' ? '#333' : '#fff' },
            }}
          >
            {viewMode === 'god'
              ? <VisibilityRoundedIcon sx={{ fontSize: 18 }} />
              : <DirectionsWalkRoundedIcon sx={{ fontSize: 18 }} />
            }
          </IconButton>
        </Tooltip>

        {splitLayout && (
          <Button
            startIcon={<SaveAltRoundedIcon sx={{ fontSize: 15 }} />}
            onClick={() => setShowLayoutTransferPanel((value) => !value)}
            sx={{
              bgcolor: showLayoutTransferPanel ? '#111' : 'rgba(255,255,255,0.88)',
              border: '1px solid rgba(0,0,0,0.15)',
              color: showLayoutTransferPanel ? '#fff' : '#111',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 1.5,
              fontWeight: 700,
              fontSize: '0.72rem',
              letterSpacing: 1,
              textTransform: 'uppercase',
              px: 1.5,
              py: 0.85,
              minWidth: 0,
              boxShadow: 'none',
              '&:hover': { bgcolor: showLayoutTransferPanel ? '#222' : '#fff', boxShadow: 'none' },
            }}
          >
            {showLayoutTransferPanel ? 'Hide save' : 'Save layout'}
          </Button>
        )}

        {/* Ink controls toggle */}
        <Tooltip title="Ink Controls" placement="bottom">
          <IconButton
            onClick={() => setShowPanel((v) => !v)}
            sx={{
              bgcolor: showPanel
                ? (nightMode ? '#3040a0' : '#111')
                : (nightMode ? 'rgba(12,14,30,0.88)' : 'rgba(255,255,255,0.88)'),
              border: nightMode ? '1px solid rgba(100,120,220,0.3)' : '1px solid rgba(0,0,0,0.15)',
              color: showPanel ? '#fff' : (nightMode ? '#c8d0ee' : '#111'),
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 1.5,
              '&:hover': { bgcolor: nightMode ? 'rgba(20,25,55,0.95)' : '#fff' },
            }}
          >
            <TuneRoundedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>

        {/* Back to studio */}
        <Link href="/" style={{ textDecoration: 'none' }}>
          <Button
            startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 15 }} />}
            sx={{
              bgcolor: nightMode ? 'rgba(12,14,30,0.88)' : 'rgba(255,255,255,0.88)',
              border: nightMode ? '1px solid rgba(100,120,220,0.25)' : '1px solid rgba(0,0,0,0.15)',
              color: nightMode ? '#c8d0ee' : '#111',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              borderRadius: 1.5,
              fontWeight: 700, fontSize: '0.72rem', letterSpacing: 1,
              textTransform: 'uppercase', px: 2, py: 0.85, boxShadow: 'none',
              '&:hover': { bgcolor: nightMode ? 'rgba(20,25,55,0.95)' : '#fff', boxShadow: 'none' },
            }}
          >
            Studio
          </Button>
        </Link>
      </Stack>

      {/* ── Utility panels (stacked below top-right controls) ── */}
      {(showPanel || (splitLayout && showLayoutTransferPanel)) && (
        <Box sx={{ position: 'absolute', top: 76, right: 20, zIndex: 12 }}>
          <Stack spacing={1} alignItems="flex-end">
            {showPanel && (
              <ControlsPanel
                lineWeight={lineWeight} setLineWeight={setLineWeight}
                fillOpacity={fillOpacity} setFillOpacity={setFillOpacity}
                detailPreserve={detailPreserve} setDetailPreserve={setDetailPreserve}
                nightMode={nightMode}
                onClose={() => setShowPanel(false)}
                viewMode={viewMode}
              />
            )}

            {splitLayout && showLayoutTransferPanel && (
              <LayoutTransferPanel
                hasSavedDraft={hasSavedLayoutDraft}
                statusMessage={layoutSaveStatus}
                onSaveDraft={handleSaveDraft}
                onRestoreDraft={handleRestoreDraft}
                onDownloadJson={handleDownloadLayoutJson}
                onCopyJson={handleCopyLayoutJson}
                onImportJson={handleImportLayoutJson}
                onResetToDefault={handleResetLayoutToDefault}
              />
            )}
          </Stack>
        </Box>
      )}

      {activeHotspot && !selectedHotspot && (
        <Box sx={{ position: 'absolute', left: '50%', bottom: 92, transform: 'translateX(-50%)', zIndex: 13, pointerEvents: 'none' }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{
              px: 1.4,
              py: 1,
              borderRadius: 1.5,
              bgcolor: 'rgba(17,17,17,0.86)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.14)',
              backdropFilter: 'blur(14px)',
            }}
          >
            <Chip
              size="small"
              label={viewMode === 'god' ? 'Click' : 'E'}
              sx={{
                height: 22,
                bgcolor: activeHotspot.accent,
                color: '#111',
                fontWeight: 900,
                minWidth: 28,
              }}
            />
            <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: 0.6, textTransform: 'uppercase', fontSize: '0.68rem' }}>
              {activeHotspot.prompt}
            </Typography>
          </Stack>
        </Box>
      )}

      {selectedHotspot && (
        <Box sx={{ position: 'absolute', left: 20, bottom: 92, zIndex: 14, maxWidth: 360 }}>
          <Box
            sx={{
              p: 2,
              borderRadius: 2.25,
              bgcolor: 'rgba(17,17,17,0.9)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.12)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
            }}
          >
            <Stack spacing={1.2}>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                <Stack spacing={0.35}>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.55)', fontWeight: 900, letterSpacing: 1.2, textTransform: 'uppercase', fontSize: '0.6rem' }}>
                    Interaction Zone
                  </Typography>
                  <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 900 }}>
                    {selectedHotspot.title}
                  </Typography>
                </Stack>
                <Chip size="small" label={selectedHotspot.badge} sx={{ bgcolor: selectedHotspot.accent, color: '#111', fontWeight: 900 }} />
              </Stack>

              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.82)', lineHeight: 1.7, fontSize: '0.88rem' }}>
                {selectedHotspot.description}
              </Typography>

              <Stack spacing={0.8}>
                {selectedHotspot.bullets.map((item) => (
                  <Typography key={item} variant="caption" sx={{ color: 'rgba(255,255,255,0.74)', lineHeight: 1.55, fontSize: '0.73rem' }}>
                    • {item}
                  </Typography>
                ))}
              </Stack>

              <Stack direction="row" spacing={1}>
                <Button
                  variant="contained"
                  onClick={() => setSelectedHotspotId(null)}
                  sx={{
                    bgcolor: selectedHotspot.accent,
                    color: '#111',
                    fontWeight: 900,
                    textTransform: 'uppercase',
                    boxShadow: 'none',
                    '&:hover': { bgcolor: selectedHotspot.accent, filter: 'brightness(1.06)', boxShadow: 'none' },
                  }}
                >
                  Keep Exploring
                </Button>
                <Link href="/" style={{ textDecoration: 'none' }}>
                  <Button
                    variant="outlined"
                    sx={{
                      color: '#fff',
                      borderColor: 'rgba(255,255,255,0.18)',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                    }}
                  >
                    Back to Studio
                  </Button>
                </Link>
              </Stack>
            </Stack>
          </Box>
        </Box>
      )}

      </Box> {/* ── end 3D World view ── */}
    </Box>
  )
}
