import Section from './Section.jsx'

const STEPS = [
  {
    n: '01',
    title: 'Start with the base.',
    body:
      'Orange pressed the same morning, green apple, coconut water, house almond milk, or an 18-hour cold brew. It sets the volume and everything else stacks on top of it.',
  },
  {
    n: '02',
    title: 'Stack up to six.',
    body:
      'Every ingredient takes a share of the cup. Give mango four parts and ginger one and the drink shows you exactly that — the bands you see are the recipe, not a decoration.',
  },
  {
    n: '03',
    title: 'The numbers move with you.',
    body:
      'Calories, sugar, protein and vitamin C recalculate on every tap, weighted by each ingredient’s share of the size you picked. Nothing is rounded off until checkout.',
  },
]

export default function Story() {
  return (
    <Section index={1} id="story" className="story shell">
      <div className="story__grid">
        {STEPS.map((step) => (
          <div className="story__step" key={step.n}>
            <div className="story__num">{step.n}</div>
            <h2>{step.title}</h2>
            <p>{step.body}</p>
          </div>
        ))}
      </div>
    </Section>
  )
}
