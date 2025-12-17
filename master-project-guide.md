# Master Project Guide

## Metadata
- **Project Title:** Web Ereader with TTS
- **Doc ID:** PRJ-0001
- **Version:** 1.0.0
- **Status:** In Progress
- **Owner(s):** Design Team, Engineering Team
- **Date:** 2025-12-15
- **Revision History:** Initial Draft

## Executive Summary
This project aims to design a modern Web Ereader with TTS and book-fetching capabilities.

## Objectives & Success Metrics (OKRs/KPIs)
- **OKRs:**
  - **Objective:** Launch a fully functional Web Ereader with TTS and book-fetching capabilities.
    - **Key Result 1:** Achieve 95% user satisfaction with the UI design.
    - **Key Result 2:** Successfully integrate `edge-tts` with 99% accuracy in pronunciation.
    - **Key Result 3:** Fetch books from NovelBin with a 98% success rate.

## Scope
- **In-Scope:** UI Design, TTS Integration, Book Fetching, IPA Tools.
- **Out-of-Scope:** Mobile App, Cloud Hosting, Offline Functionality.

## Personas & JTBD
- **Personas:** Book lovers, students, researchers.
- **JTBD:** Read books online, listen to books, access books from anywhere.

## High-Level Solution Overview
- **Frontend:** React.js, Tailwind CSS.
- **Backend:** Node.js.
- **TTS:** `edge-tts`.
- **Book Fetching:** NovelBin API/Scraping.
- **IPA Tools:** Enhance pronunciation.

## Risks (Top 10) & Mitigations
| Risk ID | Description                     | Category      | Likelihood | Impact | Score | Owner         | Mitigation                          | Trigger          | Status   |
|---------|---------------------------------|---------------|------------|--------|-------|---------------|-------------------------------------|------------------|----------|
| RISK-01 | TTS integration fails           | Technical     | Medium     | High   | 12    | Engineering   | Use fallback TTS library             | Integration test | Mitigated|
| RISK-02 | NovelBin API changes            | External      | Low        | High   | 8     | Engineering   | Implement web scraping as fallback   | API failure      | Mitigated|
| RISK-03 | UI design not approved          | Design        | Medium     | Medium | 9     | Design        | Iterate on feedback                  | Design review    | Mitigated|
| RISK-04 | IPA tools not effective         | Technical     | Low        | Medium | 6     | Engineering   | Test multiple IPA libraries          | User feedback    | Mitigated|
| RISK-05 | Server resources insufficient   | Infrastructure| Medium     | High   | 12    | Engineering   | Optimize server resources            | Performance test | Mitigated|
| RISK-06 | Data privacy concerns           | Compliance    | Medium     | High   | 12    | Security      | Implement data encryption            | Security audit   | Mitigated|
| RISK-07 | User authentication issues      | Security      | Medium     | High   | 12    | Security      | Use OAuth for authentication         | Security audit   | Mitigated|
| RISK-08 | Cross-browser compatibility     | Technical     | Medium     | Medium | 9     | Engineering   | Test on multiple browsers            | Browser test     | Mitigated|
| RISK-09 | Performance bottlenecks         | Technical     | Medium     | High   | 12    | Engineering   | Optimize code and server resources   | Performance test | Mitigated|
| RISK-10 | Legal issues with book fetching | Legal         | Low        | High   | 8     | Legal         | Consult legal team                  | Legal review     | Mitigated|

## Timeline & Milestones
- **MS-001:** UI Wireframes Approved (2025-12-23)
- **MS-002:** TTS Integration Complete (2025-12-30)
- **MS-003:** Book Fetching Complete (2025-12-23)
- **MS-004:** IPA Tools Implemented (2025-12-31)

## Links to:
- [PRD](prd.md)
- [Tech Spec](tech-spec.md)
- [Shard Backlog](shard-backlog.md)
- [Test Plan](test-plan.md)
- [Analytics Plan](analytics-plan.md)
- [Security & Compliance](security-compliance.md)
- [Launch Plan](launch-plan.md)
- [Decision Log](decision-log.md)