import { useEffect } from 'react'
import Scene from './three/Scene.jsx'
import Nav from './ui/Nav.jsx'
import Hero from './ui/Hero.jsx'
import Story from './ui/Story.jsx'
import Builder from './ui/Builder.jsx'
import Menu from './ui/Menu.jsx'
import Footer from './ui/Footer.jsx'
import { fetchMenu } from './api/client.js'
import { useStore } from './store.js'
import { startScrollTracking } from './scrollState.js'

export default function App() {
  useEffect(() => startScrollTracking(), [])

  useEffect(() => {
    let cancelled = false
    fetchMenu().then((menu) => {
      if (cancelled) return
      const { setMenu, loadDrink } = useStore.getState()
      setMenu(menu)
      // Start with a real drink in the cup so the hero is never an empty glass.
      if (menu.drinks[0]) loadDrink(menu.drinks[0])
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <Scene />
      <Nav />
      <main className="page">
        <Hero />
        <Story />
        <Builder />
        <Menu />
        <Footer />
      </main>
    </>
  )
}
