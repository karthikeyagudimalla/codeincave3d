import Heading from './Heading'

const layers = [
  {
    name: 'Interface',
    tools: 'React · HTML · CSS',
    summary: 'React keeps the headline and sculpture in sync when you choose a service.',
    detail:
      'On the homepage, React keeps the headline, 3D model and project prompt in sync as you choose a service. HTML and CSS adapt the layout to your screen.',
  },
  {
    name: 'Interaction',
    tools: 'JavaScript · Pointer Events',
    summary: 'Pointer events turn a drag into rotation and move the light with your cursor.',
    detail:
      'Drag the sculpture or move your mouse over a headline. JavaScript turns your gestures into rotation, light and movement, with keyboard controls for the sculpture.',
  },
  {
    name: '3D rendering',
    tools: 'Three.js · WebGL 2 · GLSL',
    summary: 'Three.js builds the cave. Custom shaders light the stone and metal.',
    detail:
      'Three.js builds the cave. WebGL 2 draws it, and custom GLSL shaders light the stone and metal. Browsers without WebGL 2 get still images of each scene.',
  },
  {
    name: 'Build tools',
    tools: 'Vite · ESLint · npm',
    summary: 'npm installs the libraries, ESLint checks the code and Vite builds the site.',
    detail:
      'npm installs the libraries, ESLint checks our code and Vite builds the site. The 3D engine loads separately so pages like our privacy policy can skip it.',
  },
]

export function Technology({ selected, setSelected, standalone = false }) {
  return (
    <>
      <div className="kicker">Inside CodeInCave</div>
      <Heading hero={standalone} lead="Technology" accent="stack." />
      <div className="tech-list" role="group" aria-label="Explore the layers of this website">
        {layers.map(({ name, tools }, i) => (
          <button
            key={name}
            aria-pressed={i === selected}
            aria-controls="layer-detail"
            onClick={() => setSelected(i)}
          >
            <span aria-hidden="true">0{i + 1}</span>
            <strong>{name}</strong>
            <span>{tools}</span>
          </button>
        ))}
      </div>
      <div id="layer-detail" aria-live="polite">
        <p key={selected} className="reveal">
          {!standalone && <span className="selected-tools">{layers[selected].tools}</span>}
          {standalone ? layers[selected].detail : layers[selected].summary}
        </p>
      </div>
    </>
  )
}

export function Privacy({ email }) {
  return (
    <article className="privacy wrap">
      <div className="policy-intro">
        <div className="kicker">CodeInCave Digital Solutions</div>
        <Heading hero lead="Privacy" accent="policy." />
        <p>
          Updated <time dateTime="2026-12-12">12 December 2026</time>
        </p>
        <a className="text-link" href={'mailto:' + email + '?subject=Privacy%20request'}>
          Contact us about your data ↗
        </a>
      </div>
      <div className="policy-text">
        <p>
          This policy explains what happens when you visit our website or contact CodeInCave Digital
          Solutions in Telangana, India.
        </p>

        <h2>Visiting the site</h2>
        <p>
          Our website uses your browser to run the 3D scene. Mouse movements, taps and animation settings
          stay in the page. The site code sets no cookies and includes no advertising or analytics
          trackers.
        </p>
        <p>
          Our hosting provider may process your IP address, browser details, requested pages and access
          times to deliver the site, resolve errors and protect the service.
        </p>

        <h2>Writing a project brief</h2>
        <p>
          The form uses your name, email address, optional company or project name, budget range and
          project description. While you type, the page uses these details locally, including your first
          name for the greeting.
        </p>
        <p>
          When you choose Gmail or WhatsApp, the page puts your brief in a link and opens it with that
          service. The provider receives those details when the link opens, even if you close the draft.
          The link may remain in your browser history. Please leave out passwords, payment details and
          confidential client data.
        </p>

        <h2>Sending a message</h2>
        <p>
          We receive your message when you send it. Depending on the channel, we may also see your email
          address, phone number or profile name. We use this information to reply, discuss scope and
          pricing, and follow up on the project.
        </p>
        <p>
          The website has no separate database of project briefs. Messages can remain in our inbox or
          chat history. How long we need a conversation depends on the inquiry, any resulting project and
          applicable recordkeeping requirements.
        </p>

        <h2>Gmail and WhatsApp</h2>
        <p>
          These services handle drafts, messages and account data under their own policies. Read the{' '}
          <a href="https://policies.google.com/privacy" rel="noreferrer">
            Google Privacy Policy
          </a>{' '}
          and the{' '}
          <a href="https://www.whatsapp.com/legal/privacy-policy" rel="noreferrer">
            WhatsApp Privacy Policy
          </a>{' '}
          for details.
        </p>

        <h2>Your choices</h2>
        <p>
          To ask about your information, request a copy, correct or delete it, withdraw consent, stop
          follow-ups or raise a privacy concern, email{' '}
          <a href={'mailto:' + email + '?subject=Privacy%20request'}>{email}</a>.
        </p>
        <p>
          Include the address or phone number you used and the approximate date of your inquiry so we can
          find it. We may need to verify your identity before acting on a request. If we need to keep a
          record, we’ll explain why.
        </p>
      </div>
    </article>
  )
}
