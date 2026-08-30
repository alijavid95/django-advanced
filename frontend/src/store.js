/**
 * The single source of truth for the drink being built.
 *
 * Everything else — the DOM panel, the price, the 3D liquid layers — reads from
 * here. Nothing else holds recipe state, so the cup can never disagree with the
 * list next to it.
 */
import { create } from 'zustand'
import { BASE_PRICE, SIZES } from './data/mock.js'

export const MAX_INGREDIENTS = 6
export const MAX_TOTAL_PARTS = 18
export const MAX_PARTS_PER_ITEM = 8

export const useStore = create((set, get) => ({
  // ---- menu, loaded once from Django (or mock) --------------------------
  ingredients: [],
  drinks: [],
  live: false,
  loaded: false,
  setMenu: ({ ingredients, drinks, live }) =>
    set({ ingredients, drinks, live, loaded: true }),

  // ---- the recipe -------------------------------------------------------
  /** Ordered bottom-to-top: recipe[0] is the layer that sits on the base. */
  recipe: [],
  size: 'M',
  setSize: (size) => set({ size }),

  /** Clicking an ingredient toggles it in or out of the cup. */
  toggle: (id) => {
    const { recipe } = get()
    const existing = recipe.find((r) => r.id === id)
    if (existing) return set({ recipe: recipe.filter((r) => r.id !== id) })
    if (recipe.length >= MAX_INGREDIENTS) return
    set({ recipe: [...recipe, { id, parts: recipe.length === 0 ? 4 : 2 }] })
  },

  /** +/- on a layer. Dropping to zero removes it. */
  setParts: (id, parts) => {
    const next = Math.max(0, Math.min(MAX_PARTS_PER_ITEM, parts))
    const recipe = get().recipe
    if (next === 0) return set({ recipe: recipe.filter((r) => r.id !== id) })
    const total = recipe.reduce((sum, r) => sum + (r.id === id ? next : r.parts), 0)
    if (total > MAX_TOTAL_PARTS) return
    set({ recipe: recipe.map((r) => (r.id === id ? { ...r, parts: next } : r)) })
  },

  /** Load one of the signature drinks into the builder. */
  loadDrink: (drink) =>
    set({ recipe: drink.items.map((i) => ({ id: i.ingredient, parts: i.parts })) }),

  clear: () => set({ recipe: [] }),
}))

// ---------------------------------------------------------------------------
// Derived values. Plain functions, not state — so they can never drift.
// ---------------------------------------------------------------------------

/**
 * Turn the recipe into drawable layers: each gets its share of the cup as a
 * 0..1 range (`from`/`to`), stacked bottom to top.
 */
export function selectLayers(state) {
  const byId = new Map(state.ingredients.map((i) => [i.id, i]))
  const totalParts = state.recipe.reduce((s, r) => s + r.parts, 0)
  if (!totalParts) return []

  let cursor = 0
  return state.recipe.flatMap((entry) => {
    const ing = byId.get(entry.id)
    if (!ing) return []
    const share = entry.parts / totalParts
    const layer = {
      id: ing.id,
      name: ing.name,
      color: ing.color,
      parts: entry.parts,
      share,
      percent: Math.round(share * 100),
      from: cursor,
      to: cursor + share,
    }
    cursor += share
    return [layer]
  })
}

/** Price and nutrition for the current recipe at the current size. */
export function selectTotals(state) {
  const byId = new Map(state.ingredients.map((i) => [i.id, i]))
  const size = SIZES.find((s) => s.id === state.size) ?? SIZES[1]
  const totalParts = state.recipe.reduce((s, r) => s + r.parts, 0)

  const totals = { kcal: 0, sugar_g: 0, protein_g: 0, vitamin_c_mg: 0 }
  let price = BASE_PRICE

  for (const entry of state.recipe) {
    const ing = byId.get(entry.id)
    if (!ing) continue
    price += Number(ing.price) * (entry.parts / 2)
    // Nutrition figures are per 100ml, weighted by this layer's share of the cup.
    const share = totalParts ? entry.parts / totalParts : 0
    const volume = (size.ml * share) / 100
    totals.kcal += ing.kcal * volume
    totals.sugar_g += ing.sugar_g * volume
    totals.protein_g += ing.protein_g * volume
    totals.vitamin_c_mg += ing.vitamin_c_mg * volume
  }

  return {
    size,
    totalParts,
    price: totalParts ? price * size.factor : 0,
    kcal: Math.round(totals.kcal),
    sugar_g: Math.round(totals.sugar_g),
    protein_g: Math.round(totals.protein_g * 10) / 10,
    vitamin_c_mg: Math.round(totals.vitamin_c_mg),
  }
}
