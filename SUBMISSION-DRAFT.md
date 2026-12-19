# SpecBridge — Codegeist submission draft

**Category:** Apps for Software Teams.

**Problem:** A developer gets a ticket and its spec. The coding agent can start before anyone notices that the two sources disagree, and a working-looking diff can come back without showing which acceptance checks were met.

**What we built:** A Forge Jira issue panel brings the ticket and its selected Confluence spec together. For opted-in assignments it queues a private review record, with no automatic coding. The panel flags simple concrete mismatches and missing acceptance evidence, then prepares a reviewable VS Code draft or a portable Copilot prompt file only after source and repo review. After implementation, the reviewer marks each requirement with a diff and test reference and drafts an evidence comment for Jira. The app never publishes or changes Jira/Confluence issues. User-supplied evidence is not claimed to be automatically validated.

**Original project direction and assistance:** Siva proposed the Jira/Confluence-to-IDE workflow and assignment-driven start. An AI coding assistant helped design, implement, test and document the prototype; no inference is used by the runtime rules. The entrant should complete the exact project date, attribution, ownership, eligibility and tool-disclosure form fields accurately after reviewing the build.

**Needs before submission:** actual tested Forge install link, app ID, public video, Devpost review and final submission. Confirm judge instructions include optional Confluence setup or a clearly labelled excerpt route. Do not submit placeholder URLs.

## 75–90-second live demo

- **0:00–0:15:** Assign a synthetic Jira issue to a consenting mapped developer. Open SpecBridge on that issue; show the queued status if the live trigger has been verified. Explain that queued means “ready to review,” not “agent running.”
- **0:15–0:35:** Open the selected linked Confluence page and compare one retry vs three. Show the source-linked blocker and disabled prepare button.
- **0:35–0:55:** Align the specification in the development site, re-read it, map and confirm the sandbox repo. Show the prepared **unsent** VS Code draft and reviewed file.
- **0:55–1:15:** Enter actual diff and test references from a harmless example; verify one row and leave another open. Produce the copyable, unsent Jira evidence comment.
- **1:15–1:25:** One sentence on approval, current-user API reads and bounded assignment metadata. Do not show real credentials, employer or customer data.
