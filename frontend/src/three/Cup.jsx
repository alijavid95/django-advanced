import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CUP, cupProfile, liquidGeometry, fillHeight, innerRadiusAtY } from './cupProfile.js'

/** Frame-rate independent easing: same feel at 30fps and at 144fps. */
const approach = (current, target, speed, dt) =>
  current + (target - current) * (1 - Math.exp(-speed * dt))

/**
 * One band of juice.
 *
 * The geometry is the full column of liquid, shared by every layer. What makes
 * this layer only *its* band is a pair of clipping planes that hide everything
 * above and below it. Animating a layer is then just sliding two numbers —
 * no geometry is rebuilt, which is why adding an ingredient stays smooth.
 */
function Layer({ geometry, color, from, to, revealRef }) {
  const discRef = useRef()
  const anim = useRef({ from, to: from })

  const [planeTop, planeBottom] = useMemo(
    () => [
      new THREE.Plane(new THREE.Vector3(0, -1, 0), CUP.fillFrom),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -CUP.fillFrom),
    ],
    [],
  )

  useFrame((_, dt) => {
    // Clamped, not capped tight: on a slow frame the animation still advances
    // by the real elapsed time instead of crawling.
    const step = Math.min(dt, 0.25)
    const reveal = revealRef.current
    anim.current.from = approach(anim.current.from, from, 9, step)
    anim.current.to = approach(anim.current.to, to, 9, step)

    const yBottom = fillHeight(anim.current.from * reveal)
    const yTop = fillHeight(anim.current.to * reveal)

    planeTop.constant = yTop
    planeBottom.constant = -yBottom

    // The visible top of the band: without it you would see straight into the
    // hollow inside of the clipped mesh.
    const disc = discRef.current
    disc.position.y = yTop
    disc.scale.setScalar(Math.max(0.001, innerRadiusAtY(yTop)))
    disc.visible = yTop - yBottom > 0.004
  })

  return (
    <group>
      <mesh geometry={geometry} castShadow>
        <meshStandardMaterial
          color={color}
          roughness={0.22}
          metalness={0}
          envMapIntensity={0.9}
          clippingPlanes={[planeTop, planeBottom]}
          clipShadows
        />
      </mesh>
      <mesh ref={discRef} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 56]} />
        <meshStandardMaterial
          color={color}
          roughness={0.06}
          metalness={0.15}
          envMapIntensity={1.6}
        />
      </mesh>
    </group>
  )
}

/** Air rising through the drink. One instanced mesh, so it is a single draw call. */
function Bubbles({ topRef, revealRef, count = 44 }) {
  const meshRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        angle: Math.random() * Math.PI * 2,
        radius: 0.15 + Math.random() * 0.45,
        y: Math.random(),
        speed: 0.06 + Math.random() * 0.14,
        scale: 0.012 + Math.random() * 0.026,
      })),
    [count],
  )

  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), CUP.fillTo), [])

  useFrame((_, dt) => {
    const topY = fillHeight(topRef.current * revealRef.current)
    plane.constant = topY - 0.02

    seeds.forEach((b, i) => {
      b.y += b.speed * dt
      if (b.y > 1) b.y -= 1
      const y = fillHeight(b.y)
      const wobble = Math.sin(b.y * 14 + i) * 0.03
      const maxR = Math.max(0.02, innerRadiusAtY(y) - 0.05)
      dummy.position.set(
        Math.cos(b.angle) * Math.min(b.radius, maxR) + wobble,
        y,
        Math.sin(b.angle) * Math.min(b.radius, maxR),
      )
      dummy.scale.setScalar(b.scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshStandardMaterial
        color="#ffffff"
        roughness={0.1}
        transparent
        opacity={0.5}
        depthWrite={false}
        clippingPlanes={[plane]}
      />
    </instancedMesh>
  )
}

/** Paper straw: two segments with a bend, plus a stripe ring so it reads as paper. */
function Straw() {
  return (
    <group position={[0.3, 0, 0]} rotation={[0, 0, -0.16]}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 2.4, 20, 1, true]} />
        <meshStandardMaterial color="#F26B3A" roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.12, 2.62, 0]} rotation={[0, 0, -0.42]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.6, 20, 1, true]} />
        <meshStandardMaterial color="#F26B3A" roughness={0.65} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

/**
 * The whole cup. Sits at the world origin and only ever spins around Y — that
 * matters, because the horizontal clipping planes above are in world space and
 * would slice at the wrong height if the cup moved. The camera travels instead.
 */
export default function Cup({ layers, revealRef, spinRef }) {
  const groupRef = useRef()
  const glassGeometry = useMemo(() => new THREE.LatheGeometry(cupProfile(), 72), [])
  const liquid = useMemo(() => liquidGeometry(), [])
  const topRef = useRef(0)

  const topLayer = layers[layers.length - 1]
  topRef.current = topLayer ? topLayer.to : 0

  useFrame(() => {
    groupRef.current.rotation.y = spinRef.current
  })

  return (
    <group ref={groupRef}>
      {/* Liquid first: the glass is transmissive and samples whatever is behind it. */}
      {layers.map((layer) => (
        <Layer
          key={layer.id}
          geometry={liquid}
          color={layer.color}
          from={layer.from}
          to={layer.to}
          revealRef={revealRef}
        />
      ))}

      {layers.length > 0 && <Bubbles topRef={topRef} revealRef={revealRef} />}

      <mesh geometry={glassGeometry} castShadow>
        <meshPhysicalMaterial
          color="#ffffff"
          transmission={1}
          thickness={0.22}
          roughness={0.05}
          ior={1.44}
          metalness={0}
          clearcoat={1}
          clearcoatRoughness={0.1}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rim band — a small highlight that gives the silhouette an edge. */}
      <mesh position={[0, CUP.height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[CUP.rTop - CUP.wall / 2, 0.021, 10, 80]} />
        <meshStandardMaterial color="#EFE7D8" roughness={0.28} metalness={0.35} />
      </mesh>

      <Straw />
    </group>
  )
}
