import { useStore } from '../store.js'

export default function Nav() {
  const live = useStore((s) => s.live)
  const loaded = useStore((s) => s.loaded)

  return (
    <nav className="nav">
      <div className="nav__mark">PULP<span>.</span></div>
      <div className="nav__links">
        <a href="#story">Method</a>
        <a href="#builder">Build yours</a>
        <a href="#menu">Menu</a>
      </div>
      <div className="nav__status">
        <span className={`nav__dot ${live ? '' : 'nav__dot--mock'}`} />
        {!loaded ? 'connecting' : live ? 'live menu' : 'sample menu'}
      </div>
    </nav>
  )
}
