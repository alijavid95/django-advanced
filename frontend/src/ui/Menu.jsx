import Section from './Section.jsx'
import { useStore } from '../store.js'

export default function Menu() {
  const drinks = useStore((s) => s.drinks)
  const ingredients = useStore((s) => s.ingredients)
  const loadDrink = useStore((s) => s.loadDrink)

  const byId = new Map(ingredients.map((i) => [i.id, i]))

  return (
    <Section index={3} id="menu" className="menu shell">
      <div className="menu__head">
        <div>
          <p className="eyebrow">Signatures</p>
          <h2>Or let us decide.</h2>
        </div>
        <p className="hero__lede">
          Four we make every day. Pick one and it loads straight into the
          builder — change anything you like from there.
        </p>
      </div>

      <div className="menu__grid">
        {drinks.map((drink) => {
          const total = drink.items.reduce((s, i) => s + i.parts, 0)
          return (
            <button
              key={drink.id}
              className="card"
              onClick={() => {
                loadDrink(drink)
                document.getElementById('builder')?.scrollIntoView({ block: 'start' })
              }}
            >
              <div className="card__strip">
                {drink.items.map((item) => (
                  <span
                    key={item.ingredient}
                    style={{
                      flex: item.parts / total,
                      background: byId.get(item.ingredient)?.color ?? '#444',
                    }}
                  />
                ))}
              </div>
              <h3>{drink.name}</h3>
              <p>{drink.tagline}</p>
              <span className="card__cta">Load into builder →</span>
            </button>
          )
        })}
      </div>
    </Section>
  )
}
