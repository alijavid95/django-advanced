import Section from './Section.jsx'

export default function Hero() {
  return (
    <Section index={0} id="top" className="hero shell">
      <h1 className="hero__title">
        Pour your <em>own</em> damn juice.
      </h1>
      <div className="hero__foot">
        <p className="hero__lede">
          Cold-pressed in the back, blended at the counter. Pick a base, stack
          your fruit, and watch the cup fill as you go.
        </p>
        <div className="hero__cue">
          <i />
          Scroll
        </div>
      </div>
    </Section>
  )
}
