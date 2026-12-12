import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { services, phases, demos, faqs } from './content'
import Heading from './Heading'
import CursorLight from './CursorLight'
import Passage from './Passage'
import useJourney from './useJourney'
import { Privacy, Technology } from './Pages'
import './App.css'
import './Story.css'
import './Intro.css'
import './Pages.css'

const links = [
  ['services', 'Services'],
  ['why-us', 'Why us'],
  ['process', 'Process'],
  ['work', 'Work'],
  ['faq', 'FAQs'],
  ['technology', 'Tech stack'],
]

function Icon({ name = 'up-right', size = 20 }) {
  const paths = {
    'up-right': 'M5 19 19 5M5 5h14v14',
    right: 'M3 12h18m-8-8 8 8-8 8',
    left: 'M21 12H3m8 8-8-8 8-8',
    down: 'M12 3v18m-8-8 8 8 8-8',
    up: 'M12 21V3m-8 8 8-8 8 8',
    plus: 'M4 12h16M12 4v16',
    pause: 'M8 5v14M16 5v14',
    play: 'M6 4v16l14-8z',
    menu: 'M3 8h18M3 16h18',
    close: 'M5 5l14 14M5 19 19 5',
    rotate: 'M3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5H5m3-3-3 3 3 3M12 4v6',
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    mouse: 'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 7v4',
    shuffle: 'M3 6h2c7 0 7 12 14 12h2m-4-4 4 4-4 4M3 18h2q3.5 0 5-3.5M14 9c1-2 2.5-3 5-3h2m-4-4 4 4-4 4',
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'pause' ? 2.5 : 1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}

function BrandMark() {
  return (
    <>
      <span className="brand-icon">
        <img src="/codeincave-icon.png" alt="" />
      </span>
      <span>
        Code<b>In</b>Cave
      </span>
    </>
  )
}

function Opening({ brandSlot, setOpening, onSkip }) {
  useLayoutEffect(() => {
    const slot = brandSlot.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const finish = () => setOpening(false)
    function align() {
      // The slot stays in the header even while the link is moving.
      const rect = slot.getBoundingClientRect()
      const width = Math.min(innerWidth * 0.76, innerHeight * 0.76, 645)
      slot.style.setProperty('--intro-x', (innerWidth - rect.width) / 2 - rect.left + 'px')
      slot.style.setProperty('--intro-y', (innerHeight - rect.height) / 2 - rect.top + 'px')
      slot.style.setProperty('--intro-scale', width / rect.width)
    }
    function skip(event) {
      if (['Escape', 'Tab', 'Enter', ' '].includes(event.key)) finish()
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(slot)
    window.addEventListener('resize', align)
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', finish, { passive: true })
    motion.addEventListener('change', finish)
    const timeout = setTimeout(finish, 2600)
    return () => {
      observer.disconnect()
      clearTimeout(timeout)
      window.removeEventListener('resize', align)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', finish)
      motion.removeEventListener('change', finish)
    }
  }, [brandSlot, setOpening])
  return (
    <button className="opening" aria-label="Skip CodeInCave introduction" onClick={onSkip}>
      <span className="skip-intro">
        Skip intro <Icon name="right" size={14} />
      </span>
    </button>
  )
}

function Header({ page, active, opening, setOpening, passing, onSkip }) {
  const home = page === 'home' ? '' : '/'
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const brandSlot = useRef(null)
  useEffect(() => {
    function escape(e) {
      if (e.key === 'Escape' && open) {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [open])
  return (
    <header
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <div
        className="wrap bar"
        onClick={(e) => {
          if (e.target.closest('a')) setOpen(false)
        }}
      >
        <div ref={brandSlot}>
          <a
            className="brand"
            href={home + '#top'}
            onClick={passing ? onSkip : undefined}
            aria-label="CodeInCave home"
            onAnimationEnd={(event) => {
              if (event.animationName === 'dock-logo') setOpening(false)
            }}
          >
            <BrandMark />
          </a>
        </div>
        {passing && (
          <button className="skip-flight" onClick={onSkip}>
            Skip to home <Icon name="right" size={16} />
          </button>
        )}
        <button
          className="menu circle"
          aria-controls="navigation"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          ref={toggle}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? 'close' : 'menu'} />
        </button>
        <nav id="navigation" className={open ? 'open' : ''} aria-label="Main">
          {links.map(([id, title]) => (
            <a
              aria-current={
                page === id ? 'page' : !home && stops[active][0] === id ? 'location' : undefined
              }
              key={id}
              href={home && id === 'technology' ? '/technology/' : home + '#' + id}
            >
              {title}
            </a>
          ))}
        </nav>
        <a className="pill outline" href={home + '#contact'}>
          Start a project <Icon size={17} />
        </a>
      </div>
      {opening && <Opening brandSlot={brandSlot} setOpening={setOpening} onSkip={onSkip} />}
    </header>
  )
}

const email = 'codeincavedigitalsolutions@gmail.com'
const whatsapp = 'https://wa.me/918143120418'

function Footer({ page }) {
  const home = page === 'home' ? '' : '/'
  return (
    <footer id="footer" className="site-footer" role="contentinfo" aria-label="CodeInCave" tabIndex={-1}>
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-intro">
            <a href={home + '#top'} className="footer-logo" aria-label="CodeInCave home">
              <BrandMark />
            </a>
            <p>We design websites, build apps and connect the tools your team uses every day.</p>
            <span>Telangana, India</span>
          </div>
          <div>
            <h3>Explore</h3>
            {links.slice(0, 4).map(([id, title]) => (
              <a key={id} href={home + '#' + id}>
                {title}
              </a>
            ))}
          </div>
          <div>
            <h3>Studio</h3>
            <a href="/technology/">Technology stack</a>
            <a href={home + '#faq'}>FAQs</a>
            <a href="/privacy/">Privacy policy</a>
          </div>
          <div className="footer-contact">
            <h3>Get in touch</h3>
            <a href={'mailto:' + email}>{email}</a>
            <a href={whatsapp} target="_blank" rel="noreferrer">
              WhatsApp <Icon size={15} />
            </a>
            <a href={home + '#contact'}>
              Start a project <Icon size={16} />
            </a>
          </div>
        </div>
        <div className="footer-end">
          <small>© {new Date().getFullYear()} CodeInCave Digital Solutions</small>
          <a href="#top">
            Back to top <Icon name="up" size={16} />
          </a>
        </div>
      </div>
    </footer>
  )
}

function Contact({ service }) {
  const [draft, setDraft] = useState('')
  const [name, setName] = useState('')
  const [inputName, setInputName] = useState('')
  useEffect(() => {
    const greeting = setTimeout(() => {
      const first = inputName.trim().split(/\s/)[0]
      setName(first.length <= 12 ? first : '')
    }, 350)
    return () => clearTimeout(greeting)
  }, [inputName])
  function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    if (form.get('website')) return
    const body = encodeURIComponent(
      [
        'Hello CodeInCave team,',
        '',
        "I'd like to discuss a project.",
        '',
        'Name: ' + form.get('name'),
        'Email: ' + form.get('email'),
        'Company: ' + (form.get('company') || '—'),
        'Budget: ' + form.get('budget'),
        '',
        'Project brief:',
        form.get('project'),
      ].join('\n'),
    )
    const subject = encodeURIComponent('New project inquiry from ' + form.get('name'))
    const url =
      e.nativeEvent.submitter?.value === 'whatsapp'
        ? whatsapp + '?text=' + body
        : `https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${subject}&body=${body}`
    setDraft(url)
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  return (
    <Chapter id="contact">
      <div className="contact">
        <div>
          <Heading lead={name ? 'Hi,' : 'Your turn.'} accent={name ? name + '.' : 'What if…'} />
          <a className="text-link" href={'mailto:' + email}>
            {email} <Icon size={16} />
          </a>
        </div>
        <form onSubmit={submit} onChange={() => setDraft('')}>
          <input name="website" tabIndex="-1" hidden />
          <label>
            Your name
            <input
              name="name"
              autoComplete="name"
              required
              onChange={(e) => setInputName(e.target.value)}
            />
          </label>
          <label>
            Email
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Company or project name (optional)
            <input name="company" autoComplete="organization" />
          </label>
          <fieldset>
            <legend>Budget range</legend>
            {['Under ₹50K', '₹50K – ₹1L', '₹1L – ₹3L', '₹3L+', "Let's discuss"].map((value, i) => (
              <label className="chip" key={value}>
                <input
                  type="radio"
                  className="sr-only"
                  name="budget"
                  defaultChecked={i === 4}
                  value={value}
                />
                {value}
              </label>
            ))}
          </fieldset>
          <label>
            What would you like to change?
            <textarea name="project" placeholder={services[service].prompt} rows="4" required />
          </label>
          <p className="brief-notice">
            Opening a draft shares these details with Gmail or WhatsApp. You choose when to send it.{' '}
            <a href="/privacy/" target="_blank" rel="noreferrer">
              Privacy policy<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </p>
          <div className="actions">
            <button className="pill gold">
              Continue in Gmail <Icon size={15} />
            </button>
            <button value="whatsapp" className="pill outline">
              WhatsApp <Icon size={15} />
            </button>
          </div>
          {draft && (
            <p role="status">
              <a className="text-link" href={draft} target="_blank" rel="noreferrer">
                Open your draft
              </a>{' '}
              to review and send your brief.
            </p>
          )}
        </form>
      </div>
    </Chapter>
  )
}

const stops = [['top', 'Entrance'], ...links, ['contact', 'Contact']]
const technologyIndex = stops.findIndex(([id]) => id === 'technology')

function Controls({ active, paused, onPause, ready }) {
  const last = active === stops.length - 1
  const next = stops[(active + 1) % stops.length]
  const back = stops[(active + stops.length - 1) % stops.length]
  return (
    <div className="wrap controls">
      <a
        href={last ? '#footer' : '#' + next[0]}
        className="scroll"
        aria-label={last ? 'Go to footer' : undefined}
      >
        <Icon name={last ? 'down' : 'mouse'} size={22} />
        {last ? 'More links' : active === 0 ? 'Scroll to explore' : next[1]}
      </a>
      <div className="switcher" role="group" aria-label="Cave navigation">
        {ready && (
          <button
            className="motion"
            aria-label={paused ? 'Play animation' : 'Pause animation'}
            onClick={onPause}
          >
            <Icon name={paused ? 'play' : 'pause'} size={16} />
          </button>
        )}
        <span className="count" aria-live="polite">
          <span className="sr-only">{stops[active][1]}</span>0{active + 1}
          <span className="track">
            <i />
          </span>
          <span>{String(stops.length).padStart(2, '0')}</span>
        </span>
        <a className="circle" aria-label={'Previous section, ' + back[1]} href={'#' + back[0]}>
          <Icon name="left" />
        </a>
        <a className="circle" aria-label={'Next section, ' + next[1]} href={'#' + next[0]}>
          <Icon name="right" />
        </a>
      </div>
    </div>
  )
}

const interactions = {
  services: 'Change service',
  'why-us': 'Compare',
  process: 'Pick a layer',
  work: 'Change view',
  faq: 'Advance',
  technology: 'Change layer',
}
function Chapter({ id, children, reverse = false, rotate = false }) {
  return (
    <section className={`chapter ${reverse ? 'reverse' : ''}`} id={id} tabIndex={-1}>
      <div className="wrap layout">
        <div className="copy">{children}</div>
        {id === 'top' && (
          <a className="gateway" href="#services" aria-label="Walk through the gateway" />
        )}
        {rotate && (
          <div
            data-rotate=""
            className="inspect"
            tabIndex={0}
            role="group"
            aria-label="Drag or use arrow keys to rotate the sculpture. Home resets rotation."
          >
            <span className="rotate">
              <Icon name="rotate" size={22} /> Drag to rotate · Tap to {interactions[id]}
            </span>
          </div>
        )}
      </div>
    </section>
  )
}

function Hero({ service, setService }) {
  const idea = services[service]
  return (
    <Chapter id="top">
      <div className="headline">
        <div className="kicker">Digital product studio</div>
        <div className="hero-question">
          <Heading hero lead={'What if\n' + idea.lead} accent={idea.accent} />
          <button
            className="circle shuffle"
            aria-label="Try another idea"
            title="Try another idea"
            onClick={() => setService((service + 1) % services.length)}
          >
            <Icon name="shuffle" size={19} />
          </button>
        </div>
        <div aria-live="polite">
          <p key={service} className="reveal">
            {idea.intro}
          </p>
        </div>
        <div className="actions">
          <a className="pill gold" href="#services">
            Enter the cave <Icon name="down" size={18} />
          </a>
          <a className="pill outline" href="#work">
            <Icon name="grid" size={17} />
            View work
          </a>
        </div>
      </div>
    </Chapter>
  )
}

function ServiceMenu({ service, setService }) {
  return (
    <Chapter id="services" rotate>
      <h2 className="kicker">What should we build?</h2>
      <div className="service-menu">
        {services.map((item, i) => (
          <button
            key={item.id}
            aria-label={item.title}
            aria-pressed={service === i}
            onClick={() => setService(i)}
          >
            <small>{item.id}</small>
            <span data-label={item.title}>{item.title}</span>
            <Icon size={26} />
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p key={service} className="reveal">
          {services[service].detail}
        </p>
      </div>
      <a className="text-link" href="#contact">
        Bring us your idea <Icon size={16} />
      </a>
    </Chapter>
  )
}

function Rewrite({ connected, setConnected }) {
  return (
    <Chapter id="why-us" rotate reverse>
      <div className="rewrite" data-connected={connected}>
        <div className="compare" role="group" aria-label="Compare the order workflow">
          <button aria-pressed={!connected} onClick={() => setConnected(false)}>
            Before
          </button>
          <button aria-pressed={connected} onClick={() => setConnected(true)}>
            After
          </button>
        </div>
        <div aria-live="polite">
          <Heading
            lead={connected ? 'One order.' : 'Copy. Paste.'}
            accent={connected ? 'One entry.' : 'Repeat.'}
          />
          <p key={String(connected)} className="reveal">
            {connected
              ? 'We connect the shop to inventory and billing. The moment an order lands, stock updates and an invoice is ready.'
              : 'A customer buys one thing. Someone types the same order into the shop, the stock sheet and the billing app.'}
          </p>
        </div>
        <button className="text-link" onClick={() => setConnected(!connected)}>
          {connected ? 'Replay the old routine' : 'Connect the tools'}{' '}
          <Icon name={connected ? 'left' : 'right'} size={18} />
        </button>
      </div>
    </Chapter>
  )
}

function BuildSteps({ phase, setPhase }) {
  const step = phases[phase]
  return (
    <Chapter id="process" rotate>
      <div className="step-stamp">
        <span key={phase} className="step-index" aria-hidden="true">
          {step.id}
        </span>
        <span>
          How we build
          <br />
          an order system
        </span>
      </div>
      <div aria-live="polite">
        <Heading lead={step.lead} accent={step.accent} />
        <p className="reveal" key={phase}>
          {step.body}
        </p>
      </div>
      <div className="timeline" role="group" aria-label="Project stages">
        {phases.map((item, i) => (
          <button
            key={item.id}
            aria-pressed={i === phase}
            className={i < phase ? 'done' : ''}
            onClick={() => setPhase(i)}
          >
            <span aria-hidden="true" />
            {item.title}
          </button>
        ))}
      </div>
    </Chapter>
  )
}

function DashboardStory({ demo, setDemo }) {
  const view = demos[demo]
  return (
    <Chapter id="work" rotate>
      <div className="kicker">Dashboard concept · Sample data</div>
      <div aria-live="polite">
        <h2 key={demo} className="metric">
          <strong>{view.value}</strong>
          {view.unit}
        </h2>
        <p className="reveal" key={view.unit}>
          {view.story}
        </p>
      </div>
      <div className="tabs" role="group" aria-label="Dashboard views">
        {Object.keys(demos).map((key) => (
          <button key={key} className="chip" aria-pressed={demo === key} onClick={() => setDemo(key)}>
            {key}
          </button>
        ))}
      </div>
    </Chapter>
  )
}

function Questions({ question, setQuestion }) {
  const current = faqs[question]
  return (
    <Chapter id="faq" rotate reverse>
      <div className="questions">
        <div className="question-nav">
          <button
            className="circle"
            aria-label="Previous question"
            onClick={() => setQuestion((question + faqs.length - 1) % faqs.length)}
          >
            <Icon name="left" />
          </button>
          <span>
            Question 0{question + 1} / 0{faqs.length}
          </span>
          <button
            className="circle"
            aria-label="Next question"
            onClick={() => setQuestion((question + 1) % faqs.length)}
          >
            <Icon name="right" />
          </button>
        </div>
        <div aria-live="polite">
          <Heading lead={current.lead} accent={current.accent} />
          <p key={question} className="reveal">
            {current.answer}
          </p>
        </div>
        <div className="topics" role="group" aria-label="Question topics">
          {faqs.map((item, i) => (
            <button key={item.topic} aria-pressed={i === question} onClick={() => setQuestion(i)}>
              {item.topic}
            </button>
          ))}
        </div>
      </div>
    </Chapter>
  )
}

export default function App({ showIntro = false, page = 'home' }) {
  const technology = page === 'technology'
  const [opening, setOpening] = useState(showIntro)
  const [passing, setPassing] = useState(showIntro && !location.hash)
  const [ready, setReady] = useState(false)
  const [service, setService] = useState(0)
  const [phase, setPhase] = useState(0)
  const [layer, setLayer] = useState(0)
  const [demo, setDemo] = useState('overview')
  const [connected, setConnected] = useState(false)
  const [question, setQuestion] = useState(0)
  const [paused, setPaused] = useState(false)
  const canvas = useRef(null)
  const engine = useRef(null)
  const settings = useRef({
    entrance: passing ? 0 : 1,
    position: technology ? technologyIndex : 0,
    paused: false,
    service: 0,
    phase: 0,
    layer: 0,
    demo: 'overview',
    connected: false,
    question: 0,
  })
  const chapter = useJourney(settings, engine, page === 'home' && !passing)
  const moveCamera = useCallback((progress, lastWheel) => {
    settings.current.entrance = progress
    if (progress === 1) settings.current.lastWheel = lastWheel
  }, [])
  function skipIntro(event) {
    event.preventDefault()
    setOpening(false)
    setPassing(false)
  }
  const active = technology ? technologyIndex : chapter
  useEffect(() => {
    Object.assign(settings.current, { service, phase, layer, demo, paused, connected, question })
    engine.current?.invalidate()
  }, [service, phase, layer, demo, paused, connected, question])
  useEffect(() => {
    let disposed = false
    const node = canvas.current
    if (!node) return
    const lost = () => {
      setReady(false)
      setPassing(false)
    }
    const restored = () => setReady(true)
    node.addEventListener('webglcontextlost', lost)
    node.addEventListener('webglcontextrestored', restored)
    function pick(action) {
      if (typeof action === 'number') setPhase(action)
      if (action === 'technology') setLayer((i) => (i + 1) % 4)
      if (action === 'service') setService((i) => (i + 1) % services.length)
      if (action === 'demo')
        setDemo((name) => {
          const keys = Object.keys(demos)
          return keys[(keys.indexOf(name) + 1) % keys.length]
        })
      if (action === 'faq') setQuestion((i) => (i + 1) % faqs.length)
      if (action === 'connect') setConnected((v) => !v)
    }
    import('./scene')
      .then(({ mountScene }) => {
        if (disposed) return
        engine.current = mountScene(node, settings.current, restored, pick)
        if (!engine.current) lost()
      })
      .catch(() => {
        if (!disposed) lost()
      })
    return () => {
      disposed = true
      node.removeEventListener('webglcontextlost', lost)
      node.removeEventListener('webglcontextrestored', restored)
      engine.current?.dispose()
    }
  }, [])
  const variant = [
    0,
    service,
    Number(connected),
    phase,
    Object.keys(demos).indexOf(demo),
    question,
    layer,
    0,
  ][active]
  const poster = active + (variant ? '-' + variant : '') + '.webp'
  return (
    <main
      id={page === 'home' ? undefined : 'top'}
      className={`${ready ? 'live' : 'still'} stop-${active}`}
      data-paused={paused}
      data-opening={opening}
      data-passing={passing}
    >
      {page !== 'privacy' && (
        <div className="world" aria-hidden="true">
          {!passing && (!ready || (showIntro && active === 0)) && (
            <picture>
              <source media="(max-width:760px), (max-aspect-ratio:4/5)" srcSet={'/phone-' + poster} />
              <img alt="" src={'/cave-' + poster} />
            </picture>
          )}
          <canvas ref={canvas} />
        </div>
      )}
      <Header
        page={page}
        active={active}
        opening={opening}
        setOpening={setOpening}
        passing={passing}
        onSkip={skipIntro}
      />
      {passing ? (
        <Passage moveCamera={moveCamera} setPassing={setPassing} ready={ready} opening={opening} />
      ) : page === 'privacy' ? (
        <Privacy email={email} />
      ) : technology ? (
        <Chapter id="technology" rotate>
          <Technology selected={layer} setSelected={setLayer} standalone />
          {ready && (
            <button
              className="motion stack-motion"
              aria-label={paused ? 'Play animation' : 'Pause animation'}
              onClick={() => setPaused(!paused)}
            >
              <Icon name={paused ? 'play' : 'pause'} size={16} />
            </button>
          )}
        </Chapter>
      ) : (
        <div className="journey">
          <Hero service={service} setService={setService} />
          <ServiceMenu service={service} setService={setService} />
          <Rewrite connected={connected} setConnected={setConnected} />
          <BuildSteps phase={phase} setPhase={setPhase} />
          <DashboardStory demo={demo} setDemo={setDemo} />
          <Questions question={question} setQuestion={setQuestion} />
          <Chapter id="technology" rotate>
            <Technology selected={layer} setSelected={setLayer} />
          </Chapter>
          <Contact service={service} />
          <Controls active={active} paused={paused} onPause={() => setPaused(!paused)} ready={ready} />
        </div>
      )}
      {!passing && <Footer page={page} />}
      <CursorLight settings={settings} paused={paused} />
    </main>
  )
}
