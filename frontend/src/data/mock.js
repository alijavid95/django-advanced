/**
 * Fallback menu data.
 *
 * The app renders from this the moment the Django API is unreachable, so the
 * frontend is always runnable on its own. The shape here IS the API contract —
 * whatever Django returns must look exactly like this.
 */

export const MOCK_INGREDIENTS = [
  // --- bases: the liquid the drink is built on ---------------------------
  { id: 1,  slug: 'orange',       name: 'Valencia Orange', category: 'base',    color: '#FF8A1E', price: '1.20', kcal: 45, sugar_g: 9.0, protein_g: 0.7, vitamin_c_mg: 50, note: 'Pressed the same morning.' },
  { id: 2,  slug: 'apple',        name: 'Green Apple',     category: 'base',    color: '#9FD62B', price: '1.10', kcal: 46, sugar_g: 10.0, protein_g: 0.2, vitamin_c_mg: 4,  note: 'Tart, keeps the blend bright.' },
  { id: 3,  slug: 'coconut',      name: 'Coconut Water',   category: 'base',    color: '#E8E2D0', price: '1.60', kcal: 19, sugar_g: 2.6, protein_g: 0.7, vitamin_c_mg: 2,  note: 'Light, salty-sweet, hydrating.' },
  { id: 4,  slug: 'almond-milk',  name: 'Almond Milk',     category: 'base',    color: '#DFCBA8', price: '1.40', kcal: 24, sugar_g: 1.0, protein_g: 1.0, vitamin_c_mg: 0,  note: 'House-made, unsweetened.' },
  { id: 5,  slug: 'cold-brew',    name: 'Cold Brew',       category: 'base',    color: '#4A2C1C', price: '1.90', kcal: 5,  sugar_g: 0.0, protein_g: 0.3, vitamin_c_mg: 0,  note: '18-hour steep, single origin.' },

  // --- fruit: the body and the colour ------------------------------------
  { id: 10, slug: 'mango',        name: 'Alphonso Mango',  category: 'fruit',   color: '#FFB119', price: '1.80', kcal: 60, sugar_g: 14.0, protein_g: 0.8, vitamin_c_mg: 36, note: 'Thick, floral, sweet.' },
  { id: 11, slug: 'strawberry',   name: 'Strawberry',      category: 'fruit',   color: '#E8344E', price: '1.70', kcal: 33, sugar_g: 4.9, protein_g: 0.7, vitamin_c_mg: 59, note: 'Picked ripe, never frozen.' },
  { id: 12, slug: 'banana',       name: 'Banana',          category: 'fruit',   color: '#F2D765', price: '0.90', kcal: 89, sugar_g: 12.2, protein_g: 1.1, vitamin_c_mg: 9,  note: 'Adds weight and creaminess.' },
  { id: 13, slug: 'blueberry',    name: 'Wild Blueberry',  category: 'fruit',   color: '#5B4BC4', price: '2.10', kcal: 57, sugar_g: 10.0, protein_g: 0.7, vitamin_c_mg: 10, note: 'Deep colour, gentle tannin.' },
  { id: 14, slug: 'kiwi',         name: 'Kiwi',            category: 'fruit',   color: '#7DBE3C', price: '1.50', kcal: 61, sugar_g: 9.0, protein_g: 1.1, vitamin_c_mg: 93, note: 'Sharp and green.' },
  { id: 15, slug: 'pineapple',    name: 'Pineapple',       category: 'fruit',   color: '#FFD246', price: '1.40', kcal: 50, sugar_g: 9.9, protein_g: 0.5, vitamin_c_mg: 48, note: 'Cuts through heavy blends.' },
  { id: 16, slug: 'beetroot',     name: 'Beetroot',        category: 'fruit',   color: '#A31C57', price: '1.30', kcal: 43, sugar_g: 6.8, protein_g: 1.6, vitamin_c_mg: 5,  note: 'Earthy. Turns everything crimson.' },

  // --- boosts: small pours, big claims ------------------------------------
  { id: 20, slug: 'ginger',       name: 'Ginger Shot',     category: 'boost',   color: '#E3B23C', price: '1.00', kcal: 80, sugar_g: 1.7, protein_g: 1.8, vitamin_c_mg: 5,  note: 'One part is plenty.' },
  { id: 21, slug: 'spirulina',    name: 'Spirulina',       category: 'boost',   color: '#1E6E5A', price: '1.60', kcal: 20, sugar_g: 0.3, protein_g: 4.0, vitamin_c_mg: 1,  note: 'Algae. Yes, really.' },
  { id: 22, slug: 'chia',         name: 'Chia Seeds',      category: 'boost',   color: '#3A3630', price: '0.80', kcal: 49, sugar_g: 0.0, protein_g: 1.7, vitamin_c_mg: 0,  note: 'Suspended, not settled.' },
  { id: 23, slug: 'whey',         name: 'Vanilla Protein', category: 'boost',   color: '#F0E4CE', price: '2.20', kcal: 40, sugar_g: 0.6, protein_g: 8.0, vitamin_c_mg: 0,  note: '8g per part.' },
  { id: 24, slug: 'matcha',       name: 'Ceremonial Matcha', category: 'boost', color: '#7FA83E', price: '2.40', kcal: 15, sugar_g: 0.0, protein_g: 1.0, vitamin_c_mg: 3,  note: 'Uji, first harvest.' },
  { id: 25, slug: 'honey',        name: 'Raw Honey',       category: 'boost',   color: '#D99A17', price: '0.70', kcal: 64, sugar_g: 17.0, protein_g: 0.1, vitamin_c_mg: 0,  note: 'Local, unfiltered.' },
]

/** Signature drinks — a preset list of ingredient ids with their share. */
export const MOCK_DRINKS = [
  { id: 1, slug: 'sunrise',    name: 'Sunrise',     tagline: 'Orange, mango, a knife-edge of ginger.', items: [ { ingredient: 1, parts: 4 }, { ingredient: 10, parts: 3 }, { ingredient: 15, parts: 2 }, { ingredient: 20, parts: 1 } ] },
  { id: 2, slug: 'deep-field', name: 'Deep Field',  tagline: 'Blueberry and beet over almond milk.',   items: [ { ingredient: 4, parts: 4 }, { ingredient: 13, parts: 3 }, { ingredient: 16, parts: 2 }, { ingredient: 12, parts: 1 } ] },
  { id: 3, slug: 'green-room', name: 'Green Room',  tagline: 'Apple, kiwi, spirulina. Bracing.',       items: [ { ingredient: 2, parts: 4 }, { ingredient: 14, parts: 3 }, { ingredient: 21, parts: 1 }, { ingredient: 22, parts: 1 } ] },
  { id: 4, slug: 'flat-black', name: 'Flat Black',  tagline: 'Cold brew, almond, vanilla protein.',    items: [ { ingredient: 5, parts: 4 }, { ingredient: 4, parts: 3 }, { ingredient: 23, parts: 2 }, { ingredient: 25, parts: 1 } ] },
]

/** Cup sizes. `ml` drives the nutrition maths, `factor` drives the price. */
export const SIZES = [
  { id: 'S', label: 'Small',  ml: 350, factor: 0.8 },
  { id: 'M', label: 'Medium', ml: 500, factor: 1.0 },
  { id: 'L', label: 'Large',  ml: 700, factor: 1.3 },
]

export const BASE_PRICE = 3.5
