/**
 * Scroll + pointer state kept OUTSIDE React on purpose.
 *
 * Scrolling fires dozens of events a second. If that lived in React state the
 * whole page would re-render every frame. Instead we mutate this one object and
 * the 3D scene reads it inside its own animation loop, so scrolling costs
 * nothing on the React side.
 */
export const scroll = {
  /** Continuous position across the sections: 0 = hero, 1 = story, 2 = builder, 3 = menu. */
  stage: 0,
  /** 0..1 progress through the story section — drives the "watch it pour" demo. */
  storyProgress: 0,
  /** Extra Y rotation the user has dragged onto the cup, in radians. */
  spin: 0,
  /** Left over from the last drag; decays every frame for a bit of inertia. */
  spinVelocity: 0,
  /** True on phones/narrow windows: the cup is centred instead of pushed aside. */
  narrow: false,
  /** True while a pointer is held down on the cup — pauses the idle rotation. */
  dragging: false,
}

const sections = new Map()

/** Sections call this on mount so we know where they are in the document. */
export function registerSection(index, element) {
  if (element) sections.set(index, element)
  else sections.delete(index)
  measure()
}

let anchors = []

function measure() {
  anchors = [...sections.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([index, el]) => {
      const box = el.getBoundingClientRect()
      const top = box.top + window.scrollY
      return { index, top, height: box.height, center: top + box.height / 2 }
    })
  update()
}

function update() {
  if (!anchors.length) return
  scroll.narrow = window.innerWidth < 900

  const focus = window.scrollY + window.innerHeight / 2

  // Where does the middle of the viewport sit between section centres?
  let stage = anchors[0].index
  if (focus <= anchors[0].center) {
    stage = anchors[0].index
  } else if (focus >= anchors[anchors.length - 1].center) {
    stage = anchors[anchors.length - 1].index
  } else {
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i]
      const b = anchors[i + 1]
      if (focus >= a.center && focus <= b.center) {
        const t = (focus - a.center) / (b.center - a.center)
        stage = a.index + t * (b.index - a.index)
        break
      }
    }
  }
  scroll.stage = stage

  const story = anchors.find((a) => a.index === 1)
  if (story) {
    const start = story.top - window.innerHeight * 0.8
    const span = story.height
    scroll.storyProgress = Math.min(1, Math.max(0, (window.scrollY - start) / span))
  }
}

let listening = false

/** Called once from App. Safe to call again; it only wires up the first time. */
export function startScrollTracking() {
  if (listening) return () => {}
  listening = true
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', measure)

  // Section heights change after the menu loads and every time the recipe list
  // grows or shrinks. Without this the camera would aim at where the sections
  // used to be.
  const observer = new ResizeObserver(measure)
  observer.observe(document.body)

  measure()
  return () => {
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', measure)
    observer.disconnect()
    listening = false
  }
}
