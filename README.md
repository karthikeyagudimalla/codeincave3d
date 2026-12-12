# CodeInCave

The React, Vite and Three.js homepage uses one continuous three-dimensional cave. Its eight chapters span a 168-unit camera path. Tech Stack sits between FAQs and Contact at `/#technology`. The shared footer also links to the standalone technology page at `/technology/` and the privacy policy at `/privacy/`.

## Development

Use Node.js 24 and npm. Run `npm ci` on a fresh checkout and `npm run dev` to start the local server. Run `npm run lint` and `npm run build` to check the project. The static site is generated in `dist/`. Use `npm run preview` to serve that build locally.

Serve the complete `dist/` tree with directory indexes enabled. Each page has its own HTML entry point. Refreshing the homepage resets the camera to the entrance. Refreshing either standalone page preserves its URL.

## Interaction

- After the logo, scroll down once, swipe up or click the cue to play the full flight to the homepage. Scroll up or swipe down during the flight to rewind. Escape and Skip to home bypass the flight, as do direct chapter links, reduced motion and browsers without WebGL.
- Scroll, swipe, click the entrance, or use the section arrows to travel. Reverse the wheel to turn back mid-transition. Page Up, Page Down, the vertical arrows and Space also move through chapters. Shift+Space goes back.
- Navigation links crossfade between distant chapters and pages in browsers with View Transition support. Longer content, the footer and the standalone pages use native scrolling.
- Drag sculptures horizontally or vertically. When focused, arrow keys turn them and Home resets their orientation.
- Select the service sculpture, a process layer, the dashboard, the current FAQ sculpture or the Tech Stack chip to interact directly. Corresponding text controls are also available.
- Pausing ambient movement or enabling reduced motion removes camera travel. Browsers without WebGL 2 use still renders of the same scenes.

## Project files

- `src/App.jsx` contains chapter navigation, accessible text, and the project inquiry form. Gmail and WhatsApp open a draft for the visitor to review and send. No backend collects submissions.
- `src/useJourney.js` coordinates chapter scrolling, camera position, text motion, keyboard navigation and the progress indicator.
- `src/Pages.jsx` contains the technology layers and privacy policy. The stack uses the interactive chip in `src/processor.js` on both pages. The policy page skips the 3D engine. Review the policy and contact notice when the form, hosting, tracking or message handling changes.
- `src/content.js` contains service descriptions, process steps, dashboard data, and FAQ answers.
- `src/scene.js` manages the camera, rendering, pointer picking, rotation, and cleanup.
- `src/Passage.jsx` controls playback of the entrance flight. `src/entrance.js` builds the opening code symbol, arch and debris.
- `src/cave.js` generates the tunnel, steps, stone surfaces, atmospheric lighting, and gateway geometry. It uses the generated rock texture `public/slate.webp`.
- `src/exhibits.js`, `src/models.js`, `src/faqModels.js` and `src/material.js` define the sculptures, interactive dashboard and shaders.
- `public/cave-*.webp` and `public/phone-*.webp` are fallback renders. If changing the scene geometry or dashboard, refresh the affected renders from the WebGL canvas with the controls and text hidden.
