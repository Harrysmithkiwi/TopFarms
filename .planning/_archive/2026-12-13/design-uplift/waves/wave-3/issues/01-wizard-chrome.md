---
status: ready-for-agent
blocked_by: shared-components commit
done_when: tests/onboarding-chrome.test.tsx passes; tsc clean; design-gate clean
---
# Wizard chrome (both wizards)
Files: `EmployerOnboarding.tsx`, `SeekerOnboarding.tsx`, `src/hooks/useWizard.ts`.
Rows: W3-employer-onboarding-02 (Edit profile loop), -06 / W3-seeker-onboarding-04 (double submit), -07/-08 / W3-seeker-onboarding-01 (h1 Display M; title says done on completion), -11/-12 / W3-seeker-onboarding-02/-05 (save indicator, expired session), W3-shared-09 (skeleton first load), W3-seeker-onboarding-03.
