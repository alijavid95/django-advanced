import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Html, Lightformer } from '@react-three/drei'
import Cup from './Cup.jsx'
import { CUP, fillHeight } from './cupProfile.js'
import { scroll } from '../scrollState.js'
import { useStore, selectLayers } from '../store.js'

const approach = (current, target, speed, dt) =>
  current + (target - current) * (1 - Math.exp(-speed * dt))

/**
 * Where the camera sits for each section, in order: hero, story, builder, menu.
 *
 * The cup never moves — the camera does. To slide the cup to the right of the
 * screen we move the camera AND what it looks at to the left by the same amount
 * (see `builder`), which frames the cup off-centre without touching the model.
 */
const SHOTS = [
  // hero — cup right of the headline; on a phone it rides above the title
  { pos: [-1.55, 1.45, 8.2], target: [-1.55, 1.1, 0], narrowY: -1.05, narrowZ: 4.2 },
  // story — three-quarter, cup right of the text column
  { pos: [1.7, 1.95, 6.6], target: [-1.3, 1.05, 0], narrowY: -0.7, narrowZ: 3.6 },
  // builder — cup beside the panel; on a phone it drops into the empty band
  { pos: [-1.25, 1.35, 7.0], target: [-1.25, 1.15, 0], narrowY: 0.7, narrowZ: 4.2 },
  // menu — far back, glowing behind the cards
  { pos: [0, 2.6, 11.5], target: [0, 1.05, 0], narrowY: 0, narrowZ: 2.0 },
]

function shotAt(stageFloat, narrow) {
  const clamped = Math.min(SHOTS.length - 1, Math.max(0, stageFloat))
  const i = Math.floor(clamped)
  const j = Math.min(SHOTS.length - 1, i + 1)
  const t = clamped - i
  const mix = (a, b) => a + (b - a) * t

  const pos = SHOTS[i].pos.map((v, k) => mix(v, SHOTS[j].pos[k]))
  const target = SHOTS[i].target.map((v, k) => mix(v, SHOTS[j].target[k]))

  if (narrow) {
    // On a phone there is no room beside the cup. Centre it, pull the camera
    // back so it takes about a third of the screen, and nudge it up or down to
    // whichever band of the screen that section leaves empty.
    const dy = mix(SHOTS[i].narrowY, SHOTS[j].narrowY)
    const swing = pos[0] - target[0]
    pos[0] = swing * 0.4
    target[0] = 0
    pos[1] += dy
    target[1] += dy
    pos[2] += mix(SHOTS[i].narrowZ, SHOTS[j].narrowZ)
  }
  return { pos, target }
}

function CameraRig() {
  const { camera } = useThree()
  const look = useRef(new THREE.Vector3(0, 1.15, 0))

  useFrame((_, dt) => {
    const { pos, target } = shotAt(scroll.stage, scroll.narrow)
    const step = Math.min(dt, 0.25)
    camera.position.x = approach(camera.position.x, pos[0], 3.2, step)
    camera.position.y = approach(camera.position.y, pos[1], 3.2, step)
    camera.position.z = approach(camera.position.z, pos[2], 3.2, step)
    look.current.x = approach(look.current.x, target[0], 3.2, step)
    look.current.y = approach(look.current.y, target[1], 3.2, step)
    look.current.z = approach(look.current.z, target[2], 3.2, step)
    camera.lookAt(look.current)
  })
  return null
}

/**
 * Percentage tags pinned to each band of juice.
 *
 * They live outside the rotating cup group so they stay put while it spins, and
 * they only show up once you scroll into the builder.
 */
function LayerLabels({ layers, revealRef }) {
  const anchors = useRef([])
  const tags = useRef([])

  useFrame((_, dt) => {
    const visible = scroll.stage > 1.55 && scroll.stage < 2.55 && layers.length > 0
    const step = Math.min(dt, 0.25)

    layers.forEach((layer, i) => {
      // <Html> paints into the DOM whatever the 3D visibility flags say, so the
      // tag element itself is what we fade.
      const tag = tags.current[i]
      if (tag) tag.style.opacity = visible ? '1' : '0'

      const node = anchors.current[i]
      if (!node || !visible) return
      const mid = ((layer.from + layer.to) / 2) * revealRef.current
      node.position.y = approach(node.position.y, fillHeight(mid), 9, step)
    })
  })

  return (
    <group>
      {layers.map((layer, i) => (
        <group
          key={layer.id}
          ref={(el) => (anchors.current[i] = el)}
          position={[CUP.rTop + 0.24, fillHeight((layer.from + layer.to) / 2), 0.2]}
        >
          <Html zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <div className="layer-tag" ref={(el) => (tags.current[i] = el)}>
              <span className="layer-tag__dot" style={{ background: layer.color }} />
              <span className="layer-tag__pct">{layer.percent}%</span>
              <span className="layer-tag__name">{layer.name}</span>
            </div>
          </Html>
        </group>
      ))}
    </group>
  )
}

function Stage() {
  const layers = useStore(selectLayers)
  const revealRef = useRef(0)
  const spinRef = useRef(0)
  const reduced = useMemo(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    [],
  )

  const startRef = useRef(null)

  useFrame((state, dt) => {
    const step = Math.min(dt, 0.25)

    // The drink pours itself in when the page first loads. Driven by the clock
    // rather than by frame deltas so it lands at exactly 1 after 1.4 seconds,
    // whatever the frame rate.
    if (startRef.current === null) startRef.current = state.clock.elapsedTime
    const t = Math.min(1, (state.clock.elapsedTime - startRef.current) / 1.4)
    revealRef.current = 1 - Math.pow(1 - t, 3)

    scroll.spinVelocity *= Math.exp(-step * 3.4)
    if (!scroll.dragging && !reduced) scroll.spin += 0.16 * step
    scroll.spin += scroll.spinVelocity * step
    spinRef.current = scroll.spin
  })

  return (
    <>
      <CameraRig />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 7, 4]} intensity={1.6} color="#fff4e2" />
      <directionalLight position={[-5, 3, -3]} intensity={0.7} color="#7fd8ff" />

      <Cup layers={layers} revealRef={revealRef} spinRef={spinRef} />
      <LayerLabels layers={layers} revealRef={revealRef} />

      <ContactShadows position={[0, 0.001, 0]} opacity={0.5} scale={10} blur={2.6} far={4} resolution={512} color="#050406" />

      {/*
        A studio built out of glowing rectangles instead of a downloaded HDRI.
        The glass has nothing to reflect without this — it would look like plastic.
      */}
      <Environment resolution={256}>
        <Lightformer intensity={5} position={[0, 5, -7]} scale={[12, 5, 1]} color="#fff1dd" />
        <Lightformer intensity={2.6} position={[-6, 2, 3]} scale={[7, 8, 1]} color="#ff9a4d" />
        <Lightformer intensity={2.2} position={[6, 1.5, 3]} scale={[7, 8, 1]} color="#6fd4ff" />
        <Lightformer intensity={1.2} position={[0, -5, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} color="#241f2b" />
      </Environment>
    </>
  )
}

export default function Scene() {
  return (
    <div className="scene">
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: 34, position: [0, 1.35, 6.4], near: 0.1, far: 60 }}
        onCreated={({ gl }) => {
          // Required for the per-layer clipping planes in Cup.jsx.
          gl.localClippingEnabled = true
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
      >
        <Stage />
      </Canvas>
    </div>
  )
}
