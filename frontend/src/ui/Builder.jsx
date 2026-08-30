import { useRef, useState } from 'react'
import Section from './Section.jsx'
import { scroll } from '../scrollState.js'
import { placeOrder } from '../api/client.js'
import { SIZES } from '../data/mock.js'
import {
  MAX_INGREDIENTS,
  MAX_TOTAL_PARTS,
  MAX_PARTS_PER_ITEM,
  selectLayers,
  selectTotals,
  useStore,
} from '../store.js'

const CATEGORIES = [
  { id: 'base', label: 'Base — pick one to start' },
  { id: 'fruit', label: 'Fruit' },
  { id: 'boost', label: 'Boosts' },
]

const money = (n) => `$${n.toFixed(2)}`

/** Drag-to-spin. The cup is drawn by the canvas behind this element, so we
 *  translate pointer movement into rotation ourselves instead of paying for
 *  raycasting against the 3D scene. */
function useSpinDrag() {
  const last = useRef(0)

  return {
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      scroll.dragging = true
      last.current = e.clientX
    },
    onPointerMove: (e) => {
      if (!scroll.dragging) return
      const dx = e.clientX - last.current
      last.current = e.clientX
      scroll.spin += dx * 0.009
      scroll.spinVelocity = dx * 0.35
    },
    onPointerUp: (e) => {
      e.currentTarget.releasePointerCapture?.(e.pointerId)
      scroll.dragging = false
    },
  }
}

export default function Builder() {
  const ingredients = useStore((s) => s.ingredients)
  const recipe = useStore((s) => s.recipe)
  const size = useStore((s) => s.size)
  const setSize = useStore((s) => s.setSize)
  const toggle = useStore((s) => s.toggle)
  const setParts = useStore((s) => s.setParts)
  const clear = useStore((s) => s.clear)

  const layers = useStore(selectLayers)
  const totals = useStore(selectTotals)
  const drag = useSpinDrag()

  const [status, setStatus] = useState('idle')
  const [message, setMessage] = useState('')

  const selectedIds = new Set(recipe.map((r) => r.id))
  const atCapacity = recipe.length >= MAX_INGREDIENTS
  const partsLeft = MAX_TOTAL_PARTS - totals.totalParts

  async function submit() {
    setStatus('sending')
    setMessage('')
    try {
      const order = await placeOrder({
        size,
        items: recipe.map((r) => ({ ingredient: r.id, parts: r.parts })),
      })
      setStatus('done')
      setMessage(
        order?.mock
          ? `Order #${order.id} queued (demo — no backend connected yet).`
          : `Order #${order.id} is in. We'll call your name.`,
      )
    } catch (err) {
      setStatus('error')
      setMessage(`Could not send the order: ${err.message}`)
    }
  }

  return (
    <Section index={2} id="builder" className="builder shell">
      <div className="builder__head">
        <p className="eyebrow">The counter</p>
        <h2>Build it.</h2>
        <p>
          Tap to add, use +/− to change how much of the cup each one takes. Up to{' '}
          {MAX_INGREDIENTS} ingredients and {MAX_TOTAL_PARTS} parts in total.
        </p>
      </div>

      <div className="builder__grid">
        <div>
          <div className="panel">
            <div className="panel__title">
              <span className="eyebrow">Size</span>
              <span className="eyebrow">{totals.size.ml} ml</span>
            </div>
            <div className="sizes">
              {SIZES.map((s) => (
                <button
                  key={s.id}
                  className="size"
                  aria-pressed={size === s.id}
                  onClick={() => setSize(s.id)}
                >
                  <b>{s.id}</b>
                  <small>{s.ml} ml</small>
                </button>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__title">
              <span className="eyebrow">Ingredients</span>
              <span className="eyebrow">
                {recipe.length}/{MAX_INGREDIENTS} used
              </span>
            </div>
            {CATEGORIES.map((cat) => (
              <div className="cat" key={cat.id}>
                <div className="cat__label">{cat.label}</div>
                <div className="chips">
                  {ingredients
                    .filter((i) => i.category === cat.id)
                    .map((ing) => {
                      const on = selectedIds.has(ing.id)
                      return (
                        <button
                          key={ing.id}
                          className="chip"
                          aria-pressed={on}
                          disabled={!on && atCapacity}
                          title={ing.note}
                          onClick={() => toggle(ing.id)}
                        >
                          <span className="chip__swatch" style={{ background: ing.color }} />
                          {ing.name}
                        </button>
                      )
                    })}
                </div>
              </div>
            ))}
          </div>

          <div className="panel">
            <div className="panel__title">
              <span className="eyebrow">
                In the cup — bottom to top
                {recipe.length > 0 && ` · ${partsLeft} parts left`}
              </span>
              {recipe.length > 0 && (
                <button className="btn btn--ghost" onClick={clear}>
                  Empty it
                </button>
              )}
            </div>

            {layers.length === 0 ? (
              <p className="recipe__empty">Nothing yet. Start with a base above.</p>
            ) : (
              <div className="recipe">
                {layers.map((layer) => (
                  <div className="layer" key={layer.id}>
                    <span className="layer__swatch" style={{ background: layer.color }} />
                    <div>
                      <div className="layer__name">{layer.name}</div>
                      <span
                        className="layer__bar"
                        style={{ width: `${layer.percent}%`, background: layer.color }}
                      />
                    </div>
                    <div className="stepper">
                      <button
                        onClick={() => setParts(layer.id, layer.parts - 1)}
                        aria-label={`Less ${layer.name}`}
                      >
                        −
                      </button>
                      <button
                        onClick={() => setParts(layer.id, layer.parts + 1)}
                        disabled={partsLeft <= 0 || layer.parts >= MAX_PARTS_PER_ITEM}
                        aria-label={`More ${layer.name}`}
                      >
                        +
                      </button>
                    </div>
                    <span className="layer__pct">{layer.percent}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="totals">
              <div className="stat">
                <b>{totals.kcal}</b>
                <span>kcal</span>
              </div>
              <div className="stat">
                <b>{totals.sugar_g}g</b>
                <span>sugar</span>
              </div>
              <div className="stat">
                <b>{totals.protein_g}g</b>
                <span>protein</span>
              </div>
              <div className="stat">
                <b>{totals.vitamin_c_mg}mg</b>
                <span>vit c</span>
              </div>
            </div>
            <div className="checkout">
              <div className="price">
                {money(totals.price)} <small>/ {totals.size.label.toLowerCase()}</small>
              </div>
              <button
                className="btn"
                disabled={recipe.length === 0 || status === 'sending'}
                onClick={submit}
              >
                {status === 'sending' ? 'Sending…' : 'Order it'}
              </button>
            </div>
            {message && (
              <p className={`order-note ${status === 'error' ? 'order-note--error' : ''}`}>
                {message}
              </p>
            )}
          </div>
        </div>

        {/* Empty on purpose: the cup lives in the canvas behind this column.
            All this element does is turn drags into rotation. */}
        <div className="builder__stage" {...drag}>
          <span className="builder__hint">Drag to turn the cup</span>
        </div>
      </div>
    </Section>
  )
}
