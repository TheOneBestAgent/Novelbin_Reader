---
stepsCompleted:
- 1
- 2
- 3
- 4
- 5
- 6
- 7
- 8
- 9
- 10
- 11
- 12
- 13
inputDocuments:
- /Users/darvondoom/Ereader_Tts_Webapp/docs/prd.md
workflowType: ux-design
lastStep: 13
project_name: Ereader_Tts_Webapp
user_name: Darvondoom
date: '2025-12-15'
---
## Responsive Design & Accessibility

### Responsive Strategy
- **Desktop:** full-width reader with left filter rail, right auxiliary panel (IPA notes or health status). Ops dashboards use two-column layout.
- **Tablet:** single-column reader with collapsible rails; swipe gestures for IPA bubbles and voice controls.
- **Mobile:** bottom nav (Home, Library, Play, Ops, Profile), reader spans full width, play drawer floats above bottom tabs.

### Breakpoint Strategy
- Mobile-first approach with breakpoints at 480px, 768px, 1024px, 1440px.
- Reader text reflows at each breakpoint (line length target 60–75 characters).
- Ops dashboard condenses to card stack on tablet/mobile to keep status legible.

### Accessibility Strategy
- Target WCAG 2.1 AA (contrast, focus indicators, text equivalents for audio).
- Keyboard-only navigation must reach every control, including voice prompt toggle.
- IPA bubbles provide both phonetic text and ARIA descriptions for screen readers.
- Ensure voice controls have visual fallback for deaf/hard-of-hearing users.

### Testing Strategy
- Responsive testing on Chrome, Firefox, Safari, Edge + iOS/Android devices.
- Accessibility audits via axe, Lighthouse, plus manual screen reader tests (VoiceOver, NVDA).
- Keyboard-only walkthroughs for primary flows; color-blind simulator checks for health badges.
- Include at least one user with assistive tech during usability testing.

### Implementation Guidelines
- Use rem/vh/vw units for sizing; prefer mobile-first media queries.
- Semantic HTML structure with ARIA enhancements only when needed.
- Provide skip links, focus outlines, and manage focus on modal/drawer open/close.
- Respect reduced-motion and high-contrast OS settings; ensure touch targets ≥44px.

## UX Consistency Patterns

### Button Hierarchy
- **Primary (glow plum):** actions that trigger playback, retries, or deployment changes. Always pair with icon + label for clarity.
- **Secondary (outline ink):** navigation, filtering, non-destructive settings.
- **Ghost buttons:** text-only actions (Add to practice, View logs) to keep surfaces calm.
- Mobile: primary buttons span width, with voice prompt FAB anchored separately.

### Feedback Patterns
- Toasts appear top-right on desktop, bottom-center on mobile; color-coded (seafoam success, coral error, amber warning).
- Inline status chips (“All systems singing”, “Retry scheduled”) reinforce reassurance.
- Playback feedback uses micro glow + chime; ops feedback uses badges/cards.

### Form & Validation Patterns
- Use stacked form layouts with 8px spacing; group related fields in cards.
- Real-time validation with plain-language errors (“API key missing”).
- Provide inline “Test connection” buttons for secrets/env vars.

### Navigation Patterns
- **Reader:** top toolbar (logo, search, profile) + left rail for library filters; mobile collapses to bottom nav.
- **Admin/Support:** left rail for sections (Health, Logs, Alerts), breadcrumb in header.
- Secondary navigation via tabs for sub-views (e.g., Docker vs. TTS).

### Additional Patterns
- **Empty states:** friendly illustration + single CTA (e.g., “Import your first NovelBin book”).
- **Loading states:** shimmer skeletons for reader; spinning status badge for ops cards with reassuring text.
- **Search/filter:** type-ahead results drop-down with book covers; filter chips live above results.
- **Modal/overlay:** use drawers for quick actions (IPA details, voice settings) so users stay in context.

## Component Strategy

### Design System Components
- Chakra/MUI primitives cover typographic scales, grid/layout containers, stacks, tabs, accordions, modals/drawers, toasts, inputs, sliders, tables, cards, tooltips, and form controls with accessible defaults.
- These provide focus management, keyboard support, and theme tokens for rapid implementation.

### Custom Components
#### Aurora Play Console
**Purpose:** central playback control conveying state and emotion.
**Usage:** reader toolbar on desktop; collapsible drawer on mobile; voice-triggerable.
**States:** default, hover, playing, paused, buffering, error.
**Accessibility:** ARIA group, labeled controls, keyboard shortcuts (space toggles play, arrows adjust sliders), voice hints.

#### IPA Insight Bubble
**Purpose:** inline pronunciation helper.
**Usage:** triggered by tapping underlined term; shows phonetic text, play snippet, “Add to practice”.
**States:** default, audio playing, error/unavailable.
**Accessibility:** announced as pronunciation info; keyboard focusable; honors reduce-motion.

#### Docker Health Card
**Purpose:** friendly status cards for each service.
**Usage:** grid in ops dashboard with restart action + log peek.
**States:** healthy, warning, error, restarting, offline.
**Accessibility:** semantic status text, button labels, color + icon cues.

#### Voice Command Prompt
**Purpose:** promote hands-free control.
**Usage:** circular mic FAB, opens cheat-sheet for voice commands.
**States:** idle, listening (pulse), processing, error.
**Accessibility:** live region for transcription, haptic cues, keyboard activation.

### Component Implementation Strategy
- Compose custom components from Chakra primitives, ensure theme tokens drive colors/spacing so Aurora DNA stays consistent.
- Encapsulate logic via hooks (e.g., `usePlaybackControls`, `useDockerStatus`).
- Document behaviors in Storybook and include telemetry hooks for ops visibility.

### Implementation Roadmap
- **Phase 1 (MVP):** Aurora Play Console, IPA Insight Bubble, Docker Health Card.
- **Phase 2 (Growth):** Voice Command Prompt, practice list drawer, bookmark enhancements.
- **Phase 3 (Expansion):** Analytics widgets, collaborative notes, multi-user alerts.

## User Journey Flows

### Nia – Seamless Resume & Play
Narrative: Night reader opens the app, resumes reading, taps play, trusts IPA-rich audio.

```mermaid
flowchart TD
    A[Open app / Continue card] --> B{Progress found?}
    B -- Yes --> C[Jump to last chapter]
    B -- No --> D[Prompt to pick book]
    C --> E[Tap Play]
    E --> F{Audio available?}
    F -- Yes --> G[Play audio + glow feedback]
    F -- No --> H[Show retry + reassure]
    G --> I[IPA underline available]
    I --> J[Taps word for IPA bubble]
    H --> K[Offer offline text only]
```

### Marcus – Docker Health & Restart Flow
Narrative: Self-hosting admin checks Docker status, resolves issues, restarts services with confidence.

```mermaid
flowchart TD
    A[Open Ops Dashboard] --> B{All services green?}
    B -- Yes --> C[Confidence toast 'All systems singing']
    B -- No --> D[See failing service card]
    D --> E[View logs + suggested fix]
    E --> F{Auto-retry succeeded?}
    F -- Yes --> G[Status returns to green]
    F -- No --> H[Trigger manual restart]
    H --> I[Smoke tests run]
    I --> J{Tests pass?}
    J -- Yes --> G
    J -- No --> K[Link to troubleshooting guide]
```

### Sara – IPA Learning Loop
Narrative: Language learner highlights terms, listens to IPA snippets, adjusts TTS to study cadence.

```mermaid
flowchart TD
    A[Scroll reading view] --> B{IPA tags detected?}
    B -- Yes --> C[Subtle underline shown]
    C --> D[Taps word]
    D --> E[IPA card + Play pronunciation]
    E --> F{Needs slower tempo?}
    F -- Yes --> G[Adjust speed slider]
    G --> H[Hear new sample]
    F -- No --> I[Add to practice list]
    I --> J[Export notes]
```

### Lena – Support Diagnostics
Narrative: Support agent receives TTS alert, runs diagnostics, replies to user with resolution.

```mermaid
flowchart TD
    A[Alert: TTS failure] --> B[Open Support Console]
    B --> C[View correlated logs]
    C --> D{Known issue?}
    D -- Yes --> E[Apply fix recipe]
    D -- No --> F[Run TTS smoke test]
    F --> G{Test passes?}
    G -- Yes --> H[Log resolved + notify user]
    G -- No --> I[Escalate to admin]
    E --> H
```

### Journey Patterns
- Clear entry cards (Continue Reading, Ops Dashboard, Alerts) anchor each journey.
- Inline reassurance at every branch (glows, toasts, status cards).
- Actions always end with confirmation (progress saved, systems green, user notified).

### Flow Optimization Principles
- Lead with the user’s goal before exposing extra controls.
- Keep decision branches binary and explain each outcome plainly.
- Surface recovery paths immediately so users never feel stuck.

## Design Direction Decision

### Design Directions Explored
- Direction A: Aurora Reader (plum glow, immersive canvas).
- Direction B: Analog Warmth (paper textures, golden tones).
- Direction C: Ops & Flow (split view with health dashboard).
- Direction D: Voice Canvas (bubble controls, waveform focus).

### Chosen Direction
**Direction A – Aurora Reader**: lean into the glowing, night-friendly canvas with soft plum halos around playback controls and minimal distraction around text.

### Design Rationale
- Matches the emotional goals (excited anticipation at play, calm reassurance via subtle glow states).
- Keeps reader immersion high while still letting IPA/TTS controls stand out.
- Adapts well to both consumer reader flow and admin dashboards with slight palette tweaks.

### Implementation Approach
- Use Aurora’s palette for the core reader; spin off muted variants for admin/support surfaces.
- Retain directional glow animations for play/pause, IPA toggles, and Docker health badges.
- Borrow layout discipline from Direction C for admin views, but keep the Aurora visual DNA.

## Visual Design Foundation

### Color System
- **Primary palette:** Midnight ink (#0F172A) for immersive reading surfaces, accented by soft plum (#9F7AEA) during audio states to echo joy on tap.
- **Secondary palette:** Warm amber (#F59E0B) for highlights/toasts, seafoam (#34D399) for Docker health cues, coral (#FB7185) reserved for alerts.
- **Neutrals:** Misty gray (#E2E8F0) backgrounds + off-white card surfaces to keep contrast high while feeling calm.
- Ensure WCAG AA contrast by pairing midnight ink text on light surfaces and vice versa.

### Typography System
- **Primary typeface:** Inter (sans-serif) for clarity, variable weight for subtle emphasis.
- **Secondary accent:** Playfair Display for occasional quotes or section titles to hint at literary roots.
- Type scale using 1.25 modular ratio (H1 32px, H2 26px, H3 20px, body 16px, caption 14px).
- Line heights 1.5–1.7 for long-form chapters to reduce eye strain.

### Spacing & Layout Foundation
- Base spacing unit: 8px grid to align with Chakra/MUI defaults; double (16px) for block separation, quadruple (32px) for section padding.
- Reader layout uses generous gutters (min 64px desktop) to keep focus; admin dashboards tighter (32px) for data density.
- Fluid grid: 12-column desktop, collapsing to 4-column tablet and single-column mobile.

### Accessibility Considerations
- Maintain AA contrast (minimum 4.5:1) for text/background combos; ensure IPA overlays have tinted backdrop for legibility.
- Provide text equivalents for every audio or voice-control confirmation.
- Focus states use high-contrast outlines (amber glow) so keyboard/voice users always see where they are.
- Motion preferences respected: micro-animations disable if user sets “reduce motion.”

## 2. Core User Experience

### 2.1 Defining Experience
Pick up where you left off, tap play, and hear flawless audio immediately. That’s the story we’re telling. The defining loop is bookmark → resume → play → trust—the reader never worries about pronunciation or latency; the audio just blooms.

### 2.2 User Mental Model
- Readers expect Kindle/Audible-style continuity: the app remembers position, voice settings, and library context.
- Self-hosters expect Plex/Proxmox vibes: dashboards that clearly show if services are healthy.
- Learners bring a language-app mindset: highlight a word, see IPA + hear a sample instantly.

### 2.3 Success Criteria
1. Tap play and audio responds within 300 ms with correct pronunciation.
2. Progress indicators update live across devices, reassuring users they can switch contexts.
3. Admin dashboard shows container health + retries so issues feel understood, not mysterious.
4. IPA overlay is one click away—always there, never in the way.

### 2.4 Novel UX Patterns
- Blending reading + TTS + IPA into one seamless surface: familiar controls, but the IPA enrichment is our unique twist.
- Real-time Docker health cues inside a consumer-grade UI—rare for self-hosted projects.
- Voice-control prompts for a reading app, so users can command playback hands-free.

### 2.5 Experience Mechanics
1. **Initiation:** User lands on Home, sees “Continue reading” tile with last chapter + play button; tapping either takes them into the reader.
2. **Interaction:** In the reader, scroll position auto-synchronized, toolbar floats with Play/Pause, voice slider, IPA toggle; on mobile, voice control button listens for commands.
3. **Feedback:** Glow/pulse animation + gentle chime confirm playback; IPA terms gain subtle underline when available; Docker status badge stays green or explains issues plainly.
4. **Completion:** When chapter ends or user pauses, bookmark auto-updated, toast confirms “Progress saved.” Health badge stays visible so admins leave feeling confident.

## Design System Foundation

### 1.1 Design System Choice
**Themeable system (Chakra UI or MUI)** – gives us a reliable React component base with baked-in accessibility, while letting us infuse the warm, voice-forward aesthetic this product needs.

### Rationale for Selection
- We need speed with a small team; reinventing every component would slow the Docker/TTS work.
- Theme layers let us echo LNReader/Readest vibes (friendly typography, soft glow states) without fighting the framework.
- Chakra/MUI already solve keyboard + screen reader behaviors, freeing us to focus on IPA/TTS storytelling.

### Implementation Approach
- Start with Chakra (for its composable primitives) or MUI (if you want stricter structure); wrap components in shared design tokens.
- Build custom modules for TTS controls, IPA overlays, Docker health cards on top of the base system.
- Use system breakpoints to keep mobile/tablet responsive behaviors consistent.

### Customization Strategy
- Establish brand tokens (colors, typography, elevation, spacing) tied to our emotional principles (joyful, calm, warm).
- Create bespoke variants for key components: play button, IPA tooltip, health status cards, voice-control prompts.
- Keep the admin console palette slightly more utilitarian but still aligned (shared typography, softened status colors).

## UX Pattern Analysis & Inspiration

### Inspiring Products Analysis
1. **LNReader** – effortless book ingestion after plugin setup; the app quietly handles downloads and keeps the library organized without nagging the user.
2. **Readest** – TTS that feels emotional and human, with controls that invite experimentation and showcase tonal shifts.
3. **Proxmox + Termux** – admin consoles that balance power with clean visuals; they make complex systems feel manageable.
4. **KokoroTTS** – precise IPA handling and pronunciation accuracy, showing how phonetic intelligence can run behind the scenes yet surface clarity when needed.

### Transferable UX Patterns
- **Auto-setup workflows** from LNReader → mirror the “set it once, forget it” NovelBin ingestion experience.
- **Emotion-rich TTS controls** from Readest → design sliders/toggles that communicate tone changes before playback.
- **Minimalist power dashboards** from Proxmox/Termux → apply to Docker health screens with strong typography and clear status colors.
- **IPA transparency** from KokoroTTS → reveal pronunciation details on demand while keeping the main reading view serene.

### Anti-Patterns to Avoid
- Overloading the reader UI with technical diagnostics (keep ops info in a dedicated view).
- TTS settings buried in modal mazes—make experimentation playful, not tedious.
- Plugin/config setups that require manual file wrangling; the goal is LNReader-level ease.

### Design Inspiration Strategy
- **Adopt:** LNReader’s “set up once, then relax” onboarding; Kokoro’s IPA precision.
- **Adapt:** Readest’s expressive TTS UI into a calmer palette that still communicates emotion; Proxmox’s status cards for a friendlier tone.
- **Avoid:** Cluttered admin consoles or overly technical jargon that intimidates self-hosters.

## Desired Emotional Response

### Primary Emotional Goals
- **Excited anticipation:** Every tap of the play button should feel like pressing "play" on a favorite vinyl record—instant audio, perfect pronunciation, a little spark of joy.
- **Relieved confidence:** Admins exhale when Docker shows all green; the interface should project calm assurance that the system’s got their back.

### Emotional Journey Mapping
- **First-time:** Curious excitement when discovering the reader and its IPA magic.
- **Core loop:** Energized happiness each time audio flows flawlessly and controls respond instantly.
- **Completion:** Satisfied calm knowing progress is saved and deployments are healthy.
- **When things wobble:** Instead of panic, users feel reassured because the UI explains what’s happening and offers clear next steps.

### Micro-Emotions
- Tiny sparks of delight (subtle animations, friendly copy) when actions succeed.
- Gentle reassurance through status badges and health cues.
- Avoid anxiety-inducing error states or overwhelming control panels.

### Design Implications
- Use playful yet minimal micro-interactions (e.g., a soft glow when play starts) to signal joy without noise.
- Surface health/diagnostic info in warm, confidence-boosting language ("All systems singing").
- When external services falter, provide empathetic messaging plus a visible fallback ("NovelBin is hiccupping; we’ll retry in 30s").
- Voice control prompts on mobile should feel conversational, encouraging repeated use.

### Emotional Design Principles
1. **Joy on tap:** Every primary action triggers a micro-celebration.
2. **Calm clarity:** Status and error states speak plainly, reducing anxiety.
3. **Reassuring redundancy:** Users always know the system will recover or has already taken care of it.
4. **Inviting warmth:** Copy and visuals convey friendliness so even ops dashboards feel human.

## Core User Experience

### Defining Experience
The heart of Ereader_Tts_Webapp is this moment: a reader opens the app after a long day, sees their bookmark shimmering exactly where they left off, taps play, and the audio blooms instantly with perfect pronunciation. That seamless pick-up-and-play loop—search → read → tap play → trust every syllable—is the core experience we must obsess over.

### Platform Strategy
- React SPA across desktop/tablet/mobile, with voice control support on mobile so hands-free playback feels natural.
- Keyboard-first enhancements on desktop (hotkeys for play/pause, IPA toggle).
- Split-view friendly layouts on tablets to let learners take notes alongside the reader.

### Effortless Interactions
- Auto-bookmarking: the app silently saves progress with every scroll so “resume” never requires thought.
- IPA-powered TTS: pronunciations adjust on the fly without users toggling anything—highlighting a word simply reveals deeper detail if they want it.
- Admin autopilot: Docker health checks and smoke tests run in the background so self-hosters only see a dashboard of green lights unless something truly needs attention.

### Critical Success Moments
- Tap play → immediate, accurate audio (no lag, no mangled names).
- Real-time sync between devices shows progress updates within seconds, reassuring readers they can switch contexts anytime.
- Admin dashboard opens → all Docker services show healthy, giving confidence to non-ops users that their home server is solid.
- IPA panel surfaces a tricky name and pronounces it flawlessly, making language learners grin.

### Experience Principles
- **Continuity is king:** Always bring users back to where they left off—visually and audibly.
- **Invisible intelligence:** Let IPA and diagnostics work behind the scenes so the interface stays calm and uncluttered.
- **Voice-first readiness:** Assume readers will talk to the app (especially on mobile) and ensure every key control responds gracefully.
- **Confidence cues:** Proactively surface health/status signals (playback confirmation, Docker green lights) so users never wonder “is it working?”.

## Executive Summary

### Project Vision
Ereader_Tts_Webapp is a self-hosted reading experience that stitches NovelBin ingestion, personal libraries, and IPA-aware TTS into a polished React SPA. The experience must feel turnkey: pull the repo, run Docker, and immediately browse, read, and listen with rich pronunciation support.

### Target Users
- **Night readers like Nia:** want smooth search, responsive TTS controls, and inline IPA to stay immersed late at night.
- **Self-hosters like Marcus:** care about Docker simplicity, health checks, and transparent logs to keep the stack running.
- **Language learners like Sara:** rely on IPA overlays and accurate multilingual TTS for study sessions.
- **Support/admins like Lena:** need diagnostics, alerts, and control panels to resolve issues fast.

### Key Design Challenges
- Surfacing TTS + IPA controls without overwhelming readers across desktop/mobile.
- Communicating Docker/health states to admins while keeping the reader UI clean.
- Balancing real-time sync feedback with offline resilience.

### Design Opportunities
- Make pronunciation guidance feel magical by weaving IPA cues seamlessly into text and audio.
- Use empathetic storytelling in the UI (friendly status toasts, contextual hints) to reassure self-hosters.
- Create a modular control palette so advanced users can expand to more presets later without cluttering MVP.


# UX Design Specification {{project_name}}

**Author:** {{user_name}}
**Date:** {{date}}

---

<!-- UX design content will be appended sequentially through collaborative workflow steps -->
