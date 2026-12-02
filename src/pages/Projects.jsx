import { useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUpRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import ProjectCard from '../components/ProjectCard'
import ProgressiveImage from '../components/ProgressiveImage'
import { projects } from '../data/projects'

const mainProjects = projects.filter(project => project.status !== 'work-in-progress')
const projectsInProgress = projects.filter(project => project.status === 'work-in-progress')

const demoProjects = [
  {
    title: 'Website Demo',
    type: 'Business website concept',
    description: 'A live website demo showcasing a business-focused web experience.',
    url: 'http://superb-halva-318657.netlify.app/',
    label: '01 / WEBSITE DEMO',
  },
  {
    title: 'Wedding Website Demo',
    type: 'Wedding & events concept',
    description: 'A live website concept for wedding and event-focused presentation.',
    url: 'https://weddingdemobytbd.tiiny.site',
    label: '02 / WEDDING DEMO',
  },
]

export default function Projects() {
  const categories = ['All', ...new Set(mainProjects.map(project => project.category)), 'Work in progress', 'Demos']
  const [active, setActive] = useState('All')
  const reducedMotion = useReducedMotion()

  const selectCategory = category => {
    if (category === active) return
    if (reducedMotion || typeof document.startViewTransition !== 'function') {
      setActive(category)
      return
    }
    // React state commits inside the browser's view-transition capture.
    document.startViewTransition(() => flushSync(() => setActive(category)))
  }

  const filtered = useMemo(() => {
    if (active === 'Work in progress' || active === 'Demos') return []
    return active === 'All'
      ? mainProjects
      : mainProjects.filter(project => project.category === active)
  }, [active])
  const showInProgress = active === 'All' || active === 'Work in progress'
  const showDemos = active === 'All' || active === 'Demos'
  const visibleCount = filtered.length + (showInProgress ? projectsInProgress.length : 0) + (showDemos ? demoProjects.length : 0)

  return (
    <section className="page-section shell projects-page">
      <Reveal>
        <div className="section-kicker"><span>01 / PORTFOLIO</span><span className="line" /></div>
        <div className="projects-intro">
          <div>
            <span className="eyebrow projects-eyebrow">A CURATED SELECTION OF RECENT WORK</span>
            <h1 className="page-heading">Selected <span className="gradient-text">projects.</span></h1>
          </div>
          <div className="projects-intro-aside">
            <p>Web experiences, career tools and customizable business software. Explore finished case studies and what's coming next.</p>
            <span>Explore the work below <ArrowUpRight size={15} aria-hidden="true" /></span>
          </div>
        </div>
      </Reveal>

      <div className="projects-toolbar">
        <div className="filter-row" role="group" aria-label="Filter projects">
          {categories.map(category => (
            <button
              key={category}
              className={'filter-chip' + (active === category ? ' active' : '')}
              onClick={() => selectCategory(category)}
              type="button"
              aria-pressed={active === category}
            >
              {category}
            </button>
          ))}
        </div>
        <span className="projects-count">{String(visibleCount).padStart(2, '0')} PROJECT{visibleCount === 1 ? '' : 'S'}</span>
      </div>

      {filtered.length > 0 && (
        <motion.div layout className="project-grid project-grid--listing">
          <AnimatePresence mode="popLayout">
            {filtered.map((project, index) => (
              <motion.div
                key={project.slug}
                layout
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: reducedMotion ? 0 : 0.2, delay: reducedMotion ? 0 : index * 0.025 }}
              >
                <ProjectCard project={project} index={index} showActions />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {showInProgress && projectsInProgress.length > 0 && (
        <section className="projects-wip" id="work-in-progress" aria-labelledby="projects-wip-title">
          <div className="projects-wip-heading">
            <div>
              <span className="eyebrow"><Clock3 size={14} aria-hidden="true" /> DEVELOPMENT JOURNAL / CURRENTLY BUILDING</span>
              <h2 id="projects-wip-title">Work in <span className="gradient-text">progress.</span></h2>
            </div>
            <p>A look at what I'm building and testing next. These are working prototypes, not publicly hosted products.</p>
          </div>
          <div className="projects-wip-list">
            {projectsInProgress.map(project => (
              <Link className="projects-wip-card" to={'/projects/' + project.slug} key={project.slug}>
                <div className="projects-wip-preview">
                  <ProgressiveImage src={project.cover} fallbackSrc={project.fallbackCover}
                    alt={project.coverAlt} />
                </div>
                <div className="projects-wip-info">
                  <span className="projects-wip-status"><Clock3 size={13} aria-hidden="true" /> IN DEVELOPMENT / {project.year}</span>
                  <h3>{project.title}</h3>
                  <p>{project.description}</p>
                  <span className="projects-wip-tags">{project.tags.slice(0, 4).join('  ·  ')}</span>
                  <span className="projects-wip-link">Explore progress <ArrowUpRight size={16} aria-hidden="true" /></span>
                </div>
                <ArrowUpRight size={21} className="projects-wip-corner" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}
      {showDemos && (
        <section className="projects-demos" id="demos" aria-labelledby="projects-demos-title">
          <div className="projects-demos-heading">
            <div>
              <span className="eyebrow">LIVE CONCEPTS / INTERACTIVE PREVIEWS</span>
              <h2 id="projects-demos-title">Demo <span className="gradient-text">projects.</span></h2>
            </div>
            <p>Explore website concepts in action. These are demonstrations, shown separately from client work.</p>
          </div>
          <div className="projects-demos-grid">
            {demoProjects.map(demo => (
              <a className="projects-demo-card" key={demo.url} href={demo.url} target="_blank" rel="noopener noreferrer" aria-label={'Open ' + demo.title + ' in a new tab'}>
                <div className="projects-demo-art" aria-hidden="true">
                  <span className="projects-demo-browser"><span /><span /><span /></span>
                  <span className="projects-demo-art-title">{demo.title}</span>
                  <span className="projects-demo-art-subtitle">LIVE WEBSITE PREVIEW</span>
                </div>
                <div className="projects-demo-copy">
                  <span className="projects-demo-label">{demo.label}</span>
                  <h3>{demo.title}</h3>
                  <p>{demo.description}</p>
                  <span className="projects-demo-footer"><span>{demo.type}</span><strong>View live demo <ArrowUpRight size={16} aria-hidden="true" /></strong></span>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}
      {visibleCount === 0 && <p className="body-copy">No projects in this category yet.</p>}
      <p className="projects-note">Previews are genuine application screenshots when available, with an illustrated fallback. Public projects have live demo links; the private ERP is represented by fictional demo data, and active prototypes are shown separately.</p>
    </section>
  )
}
