import { describe, expect, it } from 'vitest'
import { SCENE_KINDS } from '../../../theme/background'
import { SCENES } from './index'
import { fitScale } from './stage'

describe('scene resolution', () => {
  it('uses the full pixel density when it fits, never more than 2', () => {
    expect(fitScale(390, 844, 3, 2_600_000)).toBe(2)
    expect(fitScale(1440, 900, 1, 2_600_000)).toBe(1)
  })

  it('stays inside the pixel budget on large screens', () => {
    for (const scene of Object.values(SCENES)) {
      const scale = fitScale(3840, 2160, 2, scene.maxPixels)
      expect(3840 * scale * 2160 * scale).toBeLessThanOrEqual(scene.maxPixels * 1.001)
    }
  })
})

describe('scenes', () => {
  it('every listed scene has a drawing', () => {
    expect(Object.keys(SCENES).sort()).toEqual([...SCENE_KINDS].sort())
  })
})
