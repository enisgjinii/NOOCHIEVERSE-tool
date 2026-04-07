import * as THREE from 'three'

export interface ScalingMetrics {
  originalSize: THREE.Vector3
  maxDimension: number
  aspectRatio: { x: number; y: number; z: number }
  volume: number
  scale: number
}

/**
 * Advanced auto-scaling logic for consistent model normalization
 * Ensures all models appear at similar visual scale regardless of original size
 */
export class ModelScaler {
  private static readonly TARGET_WORLD_SIZE = 2.4
  private static readonly MIN_SCALE = 0.01
  private static readonly MAX_SCALE = 100

  /**
   * Calculate comprehensive scaling metrics for a model
   */
  static calculateMetrics(object: THREE.Object3D): ScalingMetrics {
    const box = new THREE.Box3().setFromObject(object)

    if (box.isEmpty()) {
      return {
        originalSize: new THREE.Vector3(0, 0, 0),
        maxDimension: 0,
        aspectRatio: { x: 1, y: 1, z: 1 },
        volume: 0,
        scale: 1,
      }
    }

    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    const volume = size.x * size.y * size.z

    // Calculate aspect ratios relative to max dimension
    const aspectRatio = {
      x: size.x / maxDim,
      y: size.y / maxDim,
      z: size.z / maxDim,
    }

    // Calculate scale factor to fit within target world size
    const scale = maxDim > 0 ? this.TARGET_WORLD_SIZE / maxDim : 1

    return {
      originalSize: size,
      maxDimension: maxDim,
      aspectRatio,
      volume,
      scale,
    }
  }

  /**
   * Apply intelligent scaling to a model with safety clamping
   */
  static applySmartScaling(object: THREE.Object3D, metrics?: ScalingMetrics): ScalingMetrics {
    const calc = metrics || this.calculateMetrics(object)

    // Clamp scale to safe range
    const clampedScale = Math.max(
      this.MIN_SCALE,
      Math.min(this.MAX_SCALE, calc.scale)
    )

    object.scale.setScalar(clampedScale)

    return {
      ...calc,
      scale: clampedScale,
    }
  }

  /**
   * Auto-center and ground-place a scaled model
   */
  static centerAndGround(
    object: THREE.Object3D,
    groundY: number = -1.2
  ): THREE.Vector3 {
    const box = new THREE.Box3().setFromObject(object)

    if (box.isEmpty()) {
      return new THREE.Vector3(0, groundY, 0)
    }

    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    const minY = box.min.y

    // Center horizontally (x, z) and ground vertically (y)
    object.position.x -= center.x
    object.position.z -= center.z
    object.position.y += groundY - minY

    return new THREE.Vector3(center.x, groundY, center.z)
  }

  /**
   * Calculate optimal camera distance based on model size
   * Takes into account the bounding sphere and aspect ratio
   */
  static calculateCameraDistance(
    radius: number,
    fov: number = 45
  ): number {
    // Base distance calculation using FOV
    const vFOV = (fov * Math.PI) / 180 // Convert vertical FOV to radians
    const baseDistance = radius / Math.tan(vFOV / 2)

    // Ensure minimum comfortable viewing distance
    return Math.max(3, baseDistance * 1.7)
  }

  /**
   * Get bounding sphere information for camera fitting
   */
  static getBoundingSphere(object: THREE.Object3D): {
    center: THREE.Vector3
    radius: number
  } {
    const box = new THREE.Box3().setFromObject(object)

    if (box.isEmpty()) {
      return {
        center: new THREE.Vector3(0, 0, 0),
        radius: 1,
      }
    }

    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const radius = Math.max(size.x, size.y, size.z) * 0.5

    return { center, radius }
  }

  /**
   * Analyze model complexity and suggest detail level
   */
  static analyzeComplexity(meshes: number, triangles: number): {
    level: 'simple' | 'medium' | 'complex'
    detailLevel: number
    recommendedOutlineWeight: number
  } {
    if (triangles < 5000) {
      return {
        level: 'simple',
        detailLevel: 0.25,
        recommendedOutlineWeight: 1.0,
      }
    } else if (triangles < 50000) {
      return {
        level: 'medium',
        detailLevel: 0.35,
        recommendedOutlineWeight: 1.2,
      }
    } else {
      return {
        level: 'complex',
        detailLevel: 0.45,
        recommendedOutlineWeight: 1.5,
      }
    }
  }

  /**
   * Normalize multiple models to consistent scale
   * Useful when switching between different models
   */
  static normalizeForComparison(
    objects: THREE.Object3D[]
  ): ScalingMetrics[] {
    // Analyze all objects
    const allMetrics = objects.map((obj) => this.calculateMetrics(obj))

    // Find the median max dimension
    const dimensions = allMetrics.map((m) => m.maxDimension).sort((a, b) => a - b)
    const medianDimension = dimensions[Math.floor(dimensions.length / 2)]

    // Apply consistent scaling based on median
    return objects.map((obj, idx) => {
      const metrics = allMetrics[idx]
      if (medianDimension > 0) {
        const normalizedScale =
          (this.TARGET_WORLD_SIZE / medianDimension) * metrics.scale
        const clampedScale = Math.max(
          this.MIN_SCALE,
          Math.min(this.MAX_SCALE, normalizedScale)
        )
        obj.scale.setScalar(clampedScale)
        return { ...metrics, scale: clampedScale }
      }
      return metrics
    })
  }
}
