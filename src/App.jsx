import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { EmailContactProvider } from './components/EmailContact'
import { ScrollProgress } from './components/MotionPrimitives'
import Home, { About, Research, Services, Contact } from './pages/Home'
import Projects from './pages/Projects'
import ProjectDetails from './pages/ProjectDetails'
import Privacy from './pages/Privacy'

function App() {
  const location = useLocation()
  const reduceMotion = useReducedMotion()
  const pageInitial = reduceMotion ? false : { opacity: 0, y: 12 }
  const pageTransition = { duration: reduceMotion ? 0 : .4 }

  useEffect(() => { if (!location.hash) window.scrollTo(0, 0) }, [location.pathname])
  useEffect(() => {
    if (!location.hash) return
    let targetId
    try {
      targetId = decodeURIComponent(location.hash.slice(1))
    } catch {
      return // Invalid fragments should not crash page navigation.
    }
    const frameId = window.requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    }))
    return () => window.cancelAnimationFrame(frameId)
  }, [location.pathname, location.hash, reduceMotion])

  const legacyRoutes = { '#about': '/about', '#work': '/projects', '#projects': '/projects', '#research': '/research', '#services': '/services', '#contact': '/contact' }
  const legacyPath = location.pathname === '/' && legacyRoutes[location.hash]

  return <EmailContactProvider>
    <ScrollProgress />
    <Navbar />
    <main>
    <Routes location={location} key={location.pathname}>
      <Route path="/" element={legacyPath ? <Navigate to={legacyPath} replace /> : <motion.div initial={pageInitial} animate={{ opacity: 1, y: 0 }} transition={pageTransition}><Home /></motion.div>} />
      <Route path="/projects" element={<motion.div initial={pageInitial} animate={{ opacity: 1, y: 0 }} transition={pageTransition}><Projects /></motion.div>} />
      <Route path="/about" element={<About />} />
      <Route path="/research" element={<Research />} />
      <Route path="/services" element={<Services />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/work" element={<Navigate to="/projects" replace />} />
      <Route path="/projects/:slug" element={<ProjectDetails />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/admin/*" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Home />} />
    </Routes>
    </main>
    {!location.pathname.startsWith('/admin') && <Footer />}
  </EmailContactProvider>
}
export default App
