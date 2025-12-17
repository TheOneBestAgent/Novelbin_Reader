# Technical Specification (Tech Spec)

## Overview & Design Goals
- **Overview:** Design a modern Web Ereader with TTS and book-fetching capabilities.
- **Design Goals:** Modern UI, accurate TTS, efficient book fetching, enhanced pronunciation.

## Architecture
- **Frontend:** React.js, Tailwind CSS.
- **Backend:** Node.js.
- **TTS:** `edge-tts`.
- **Book Fetching:** NovelBin API/Scraping.
- **IPA Tools:** Enhance pronunciation.

## Component List
- **Component 1:** UI (React.js, Tailwind CSS).
- **Component 2:** TTS (`edge-tts`).
- **Component 3:** Book Fetching (NovelBin API/Scraping).
- **Component 4:** IPA Tools.

## APIs
- **GET /books:** Fetch books from NovelBin.
- **POST /tts:** Convert text to speech using `edge-tts`.

## Data Model
- **Books:** Title, Author, Content.
- **TTS:** Text, Audio Output.

## Reliability & Performance
- **SLIs/SLOs:** 99.9% uptime, 2-second load time.
- **Capacity Plan:** Handle 1000 concurrent users.
- **Performance Budgets:** Optimize server resources.
- **Caching Strategy:** Cache frequently accessed books.
- **Backpressure:** Limit concurrent TTS requests.
- **Circuit Breakers:** Fallback to alternative TTS if `edge-tts` fails.
- **Fallbacks:** Use web scraping if NovelBin API fails.

## Security & Privacy
- **Threat Model:** STRIDE-lite.
- **Encryption:** Encrypt user data.
- **Secrets:** Secure API keys.
- **AuthZ Model:** OAuth for authentication.
- **Audit Logging:** Log user actions.
- **Privacy Mapping:** Data minimization, purpose limitation.

## Observability
- **Logs:** User actions, errors.
- **Metrics:** Performance, usage.
- **Traces:** Request flows.
- **Dashboards:** Monitor app health.
- **Alerts:** Performance thresholds, runbooks.

## DevEx & Delivery
- **Repo Structure:** Frontend, Backend, TTS, Book Fetching, IPA Tools.
- **Code Standards:** ESLint, Prettier.
- **CI/CD:** GitHub Actions.
- **Environments:** Development, Staging, Production.
- **Feature Flags:** Toggle features.
- **Migration Plan:** Gradual rollout.

## Testing Strategy
- **Unit/Integration/E2E:** Test all components.
- **Test Data Mgmt:** Mock data.
- **Fixtures:** Predefined test data.
- **Non-Functional Tests:** Load, chaos, security.

## Alternatives Considered
- **Alternative 1:** Use a different TTS library.
- **Alternative 2:** Use a different book source.

## Risks & Mitigations
- **Risk 1:** TTS integration fails.
  - **Mitigation:** Use fallback TTS library.
- **Risk 2:** NovelBin API changes.
  - **Mitigation:** Implement web scraping as fallback.

## Open Questions
- **Question 1:** How to handle legal issues with book fetching?
- **Question 2:** How to optimize server resources?