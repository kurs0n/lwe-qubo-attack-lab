import { cameras, lines, passes, pipelines, targets, type Frame, type Surface } from '@typegpu/kit'
import { oklabToRgb, rgbToOklab } from '@typegpu/color'
import { d, std, type TgpuRoot } from 'typegpu'
import { SEGMENT_POINTS, type Board, type PathSegment } from './annealing-landscape'

type Point = readonly [number, number, number]
type Rgb = readonly [number, number, number]

export interface ScenePalette {
  low: Rgb
  high: Rgb
  surface: Rgb
  ink: Rgb
  brand: Rgb
  optimal: Rgb
}

/** A flip under consideration; dashed for rejected or tabu flips, faint for alternatives. */
export interface ScenePath extends PathSegment {
  dashed: boolean
  faint: boolean
}

export interface SceneStep {
  move: number
  pathLength: number
  proposals: readonly ScenePath[]
  /** Points the current marker glides along when the step follows the previous one. */
  glide: readonly number[] | null
  start: Point
  best: Point
  current: Point
}

interface SceneOptions {
  landscape: Board
  palette: ScenePalette
  reducedMotion: boolean
  /** Distance from the camera to the map. */
  distance: number
}

const Palette = d.struct({
  low: d.vec3f,
  high: d.vec3f,
  surface: d.vec3f,
  ink: d.vec3f,
  brand: d.vec3f,
  optimal: d.vec3f,
})

/**
 * Line colours name a palette entry in their red channel, so a theme change rewrites only the
 * palette; the green channel marks dashed lines.
 */
const Role = { low: 0, high: 1, ink: 2, surface: 3, brand: 4, optimal: 5 } as const
const role = (name: keyof typeof Role, alpha = 1, dashed = false) => [Role[name], dashed ? 1 : 0, 0, alpha]
const dot = ([x, y, z]: readonly number[]) => [x, y, z, x + 1e-4, y, z]

/** Share of the energy colour in a tile, as `.exhaustive-tile[data-visited]` mixes it with the surface. */
const TILE_STRENGTH = 0.58
const LIGHT = std.normalize(d.vec3f(-0.45, 1, 0.35))
const GLIDE_SECONDS = 0.15
const PIN_HEIGHT = 0.9

function pointAlong(points: readonly number[], t: number) {
  const segments = points.length / 3 - 1
  const at = Math.min(segments - 1, Math.floor(t * segments))
  const local = t * segments - at
  return [0, 1, 2].map(axis => points[at * 3 + axis] + (points[(at + 1) * 3 + axis] - points[at * 3 + axis]) * local)
}

/**
 * Draws the energy landscape as a smooth surface, the annealing path over it, the move being
 * proposed, and markers for the start, the best state so far, the current state and the global
 * minimum. The canvas stays transparent so the figure's card shows behind the surface.
 */
export async function createScene(root: TgpuRoot, surface: Surface, options: SceneOptions) {
  const { mesh, cells, globalMinimum, cellSize, cols, rows, moves } = options.landscape
  const cellScale = 1 / cellSize
  const gridOrigin = d.vec2f(cols / 2, rows / 2)
  const view = cameras.orbit(root, {
    size: surface,
    target: [0, 0.8, 0],
    distance: options.distance,
    yaw: 0.7,
    pitch: 0.68,
    fov: 0.62,
  })
  const screen = targets.create(root, surface, {
    color: { format: surface.format, samples: 4 },
    depth: { format: 'depth24plus', samples: 4 },
  })
  const scene = passes
    .create(root, screen, { color: passes.color, depth: passes.depth }, { resolve: { color: surface } })
    .pipe(view.inject())

  const palette = root.createUniform(Palette)
  const points = root.createReadonly(d.arrayOf(d.vec4f, mesh.points.length / 4))
  const normals = root.createReadonly(d.arrayOf(d.vec4f, mesh.normals.length / 4))
  const indices = root.createBuffer(d.arrayOf(d.u32, mesh.indices.length)).$usage('index')
  points.write(mesh.points)
  normals.write(mesh.normals)
  indices.write(mesh.indices)

  const colorOf = (name: number) => {
    'use gpu'
    let color = d.vec3f(palette.$.low)
    if (name > 0.5) color = d.vec3f(palette.$.high)
    if (name > 1.5) color = d.vec3f(palette.$.ink)
    if (name > 2.5) color = d.vec3f(palette.$.surface)
    if (name > 3.5) color = d.vec3f(palette.$.brand)
    if (name > 4.5) color = d.vec3f(palette.$.optimal)
    return color
  }

  /** A line with a halo of the card's colour, so it reads over both ends of the energy scale. */
  const paint = (fragment: lines.Fragment, halo: number) => {
    'use gpu'
    const rim = std.smoothstep(0.5, 0.8, std.abs(fragment.across)) * halo
    const color = std.mix(colorOf(fragment.color.x), palette.$.surface, rim)
    const pattern = std.mix(1, lines.dash(fragment, 0.22, 0.16), fragment.color.y)
    const alpha = fragment.coverage * fragment.color.w * pattern
    return d.vec4f(std.mul(color, alpha), alpha)
  }

  const Corner = d.struct({ position: d.vec4f, normal: d.vec3f, level: d.f32, cell: d.vec2f })
  const Seen = d.struct({ color: d.vec4f })
  const terrain = passes.drawing({
    Vertex: Corner,
    at: (vertexIndex: number) => {
      'use gpu'
      const point = points.$[vertexIndex]
      return Corner({
        position: cameras.toClip(point.xyz),
        normal: normals.$[vertexIndex].xyz,
        level: point.w,
        cell: std.add(std.mul(point.xz, cellScale), gridOrigin),
      })
    },
    pixelOf: (corner: d.Infer<typeof Corner>) => {
      'use gpu'
      const width = std.fwidth(corner.cell)
      const fromBorder = std.abs(std.sub(std.fract(corner.cell), d.vec2f(0.5)))
      const border = std.smoothstep(
        std.sub(d.vec2f(0.5), std.mul(width, 1.5)),
        std.sub(d.vec2f(0.5), std.mul(width, 0.25)),
        fromBorder,
      )
      const energy = std.mix(rgbToOklab(palette.$.low), rgbToOklab(palette.$.high), std.saturate(corner.level))
      const tile = oklabToRgb(std.mix(rgbToOklab(palette.$.surface), energy, TILE_STRENGTH))
      const diffuse = std.max(std.dot(std.normalize(corner.normal), LIGHT), 0)
      const lit = std.mul(tile, 0.8 + 0.2 * diffuse)
      return Seen({ color: d.vec4f(std.mix(lit, palette.$.ink, std.max(border.x, border.y) * 0.15), 1) })
    },
    color: passes.shaded,
    indices,
    draw: (pass) => pass.drawIndexed(mesh.indices.length),
  })

  const states = lines.create(root, {
    capacity: cells.length,
    length: 2,
    units: 'points',
    shade: (fragment) => {
      'use gpu'
      return paint(fragment, 0)
    },
  })
  cells.forEach((cell, index) => states.write(index, dot(cell), { width: 4, color: role('ink', 0.35) }))

  const path = lines.create(root, {
    capacity: moves,
    length: SEGMENT_POINTS,
    units: 'points',
    shade: (fragment) => {
      'use gpu'
      return paint(fragment, 1)
    },
  })
  path.shown = 0

  const proposal = lines.create(root, {
    capacity: options.landscape.n,
    length: SEGMENT_POINTS,
    units: 'points',
    shade: (fragment) => {
      'use gpu'
      return paint(fragment, 1)
    },
  })
  proposal.shown = 0

  const markers = lines.create(root, {
    capacity: 6,
    length: 2,
    units: 'points',
    shade: (fragment) => {
      'use gpu'
      return paint(fragment, 1)
    },
  })
  const [mx, my, mz] = globalMinimum
  const pinTop: Point = [mx, my + PIN_HEIGHT, mz]
  markers.write(0, [mx, my, mz, ...pinTop], { width: 3, color: role('optimal') })
  markers.write(1, dot(pinTop), { width: 14, color: role('optimal') })
  const alwaysOnTop = { depthWriteEnabled: false, depthCompare: 'always' } as const

  const drawn = [
    scene.add(terrain),
    scene.add(states.drawing),
    scene.add(path.drawing),
    scene.add(proposal.drawing),
    scene.add({ ...markers.drawing, depthStencil: alwaysOnTop }),
  ]
  await pipelines.compile([scene])

  const setPalette = (next: ScenePalette) => palette.write(next)
  setPalette(options.palette)

  /** The current marker as drawn, gliding along the move it just made. */
  const current = [0, 0, 0]
  let glide: { points: readonly number[]; start: number | null } | null = null
  let lastMove = -1
  let turned = false
  const placeCurrent = (point: readonly number[]) => {
    current.splice(0, 3, ...point)
    markers.write(5, dot(current), { width: 18, color: role('brand') })
  }

  return {
    view,
    current,
    pinTop,
    setPalette,

    showRun(segments: readonly PathSegment[]) {
      segments.forEach(({ points, uphill }, index) =>
        path.write(index, points, { width: 3.5, color: role(uphill ? 'high' : 'low') }))
      lastMove = -1
    },

    showStep(step: SceneStep) {
      path.shown = step.pathLength
      proposal.shown = step.proposals.length
      step.proposals.forEach(({ points, uphill, dashed, faint }, index) => proposal.write(index, points, {
        width: faint ? 3.5 : 6,
        color: role(uphill ? 'high' : 'low', faint ? 0.45 : dashed ? 0.85 : 1, dashed),
      }))
      markers.write(2, dot(step.start), { width: 12, color: role('ink') })
      markers.write(3, dot(step.start), { width: 7, color: role('surface') })
      markers.write(4, dot(step.best), { width: 12, color: role('ink') })

      const glidePoints = step.move === lastMove + 1 ? step.glide : null
      lastMove = step.move
      glide = glidePoints && !options.reducedMotion ? { points: glidePoints, start: null } : null
      if (!glide) placeCurrent(step.current)
    },

    /** Turns the view, easing from the last angle; the first call sets it at once. */
    setYaw(yaw: number) {
      view.goal.yaw = yaw
      if (!turned) view.jump()
      turned = true
    },

    frame(frame: Frame) {
      if (glide) {
        glide.start ??= frame.time
        const t = Math.min(1, (frame.time - glide.start) / GLIDE_SECONDS)
        placeCurrent(pointAlong(glide.points, t))
        if (t === 1) glide = null
      }
      view.update(frame.dt)
      screen.fit()
      scene.record(frame, drawn)
    },

    destroy() {
      for (const made of [screen, states, path, proposal, markers, points.buffer, normals.buffer, indices]) {
        made.destroy()
      }
    },
  }
}
