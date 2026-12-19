# SpecBridge — Codegeist 2026

**Siva's idea:** connect Jira and Confluence to a developer’s IDE so work can begin from the actual issue and its specification. SpecBridge adds the missing checks: prepare opted-in assignment metadata, block handoff on obvious conflicting requirements, export a reviewable agent brief, and collect the diff/test references when implementation comes back.

## Run and see the full synthetic workflow

Open this folder in VS Code (intended Windows location: `D:\SIVA\hackathons\specbridge`). With Node.js 22+, run `npm test` and `npm run demo`, then open http://127.0.0.1:4173. No Jira credentials are needed.

1. The sample is clearly labelled and the issue displays a fixture opt-in assignment to `checkout-sandbox`.
2. Jira says three retries, Confluence v1 says one. Follow each evidence link; the agent draft is blocked.
3. Click **Use updated spec**. The sources agree. Enter an absolute path to a harmless local test repository, independently verify its identity, check the review checkbox, and prepare a draft. Download the brief or open VS Code's unsent agent composer.
4. In the evidence return section, enter an actual PR/diff reference and test result per requirement ID. Verify one, leave others open, and generate/copy the Jira comment draft. The app does not post it.
5. The fixture links are examples, not real Jira records. The live Forge app uses source links from the current project.

## Live dev installation

1. Use a **personal development Jira Cloud site** (for this project, Siva named `siva-dev-lab.atlassian.net`) with optional Confluence on the same site. Never use employer data. Install supported Forge CLI locally: `npm install -g @forge/cli@latest`. Follow [Forge setup](https://developer.atlassian.com/platform/forge/getting-started/) and complete `forge login` securely. Do not paste tokens in chat or deploy logs.
2. Run `npm ci`, `npm test`, `npm run build`. Run `forge register` once as the owner; it replaces the intentionally blank all-zero app ID in `manifest.yml`. Then run `forge lint` and `forge deploy -e development`.
3. Install in Jira: `forge install -e development --product jira --site siva-dev-lab.atlassian.net`. For live Confluence enable it on the same site and install the same app into both products: `forge install -e development --product confluence --site siva-dev-lab.atlassian.net`. If that site's optional Confluence installation is unavailable, explicitly use the reviewer excerpt flow. No access scope is bypassed.
4. In the Jira issue menu add the **SpecBridge** issue panel. Create a synthetic issue with a **Requirements** heading and bulleted retry wording, plus an **Acceptance criteria** heading and bullets. Add a direct same-site Confluence link in its description, or paste the page URL explicitly inside SpecBridge. Create a Confluence page with a **Requirements** heading plus retry bullet and a **Test checklist** heading plus a test bullet. Verify the panel initially blocks for a conflict. Align both sources, then re-read the spec and verify the draft can be prepared only with repo mapping and human review.
5. Test with a Jira user who lacks permission to view the page. The app must not fetch restricted content; only that user’s non-sensitive, manually supplied excerpt is an alternate path. Confluence standard page URLs and legacy numeric page-ID URLs are supported, not shortlinks, custom domains, or cross-site URLs.

### Optional assignment processing (disabled with no entries)

Use the [dedicated Jira assignment event](https://developer.atlassian.com/platform/forge/events-reference/jira/#issue-assigned) and operator-controlled mappings. On the Forge development environment set `SPECBRIDGE_ASSIGNMENT_MAP` to a JSON array like:

```json
[{"enabled":true,"project":"SB","account":"YOUR_CONSENTING_ATLASSIAN_ACCOUNT_ID","repository":"checkout-sandbox"}]
```

Use `forge variables set -e development SPECBRIDGE_ASSIGNMENT_MAP '<JSON>'` with appropriate shell quoting, then redeploy. Do not set it for anyone who has not opted in. No install auto-runs coding. Assign the synthetic issue to the opted-in account and open the panel while signed in as that user; confirm the current change shows queued for review. Reassign it away, replay the same fixture change, and remove the mapping to check that stale, duplicate, and disabled assignments never become a second job or authorize a handoff.

**What is stored:** 7-day private Forge KVS record keyed by issue/change/assignee, unique-write guarded. Organization administrators control install and configuration. No issue or page text, local filesystem paths, or diff/test information is persisted in Forge. The panel validates current assignee and latest visible change through Jira as the current user. If the last assignment isn't in the latest 100 changelog records, the feature abstains. Removing the mapping stops new assignment records and makes previously queued records unavailable to the panel; storage expires automatically. No external runner or deployment action is called.

## IDE handoff

- **VS Code:** Use the documented [Agents draft URI](https://code.visualstudio.com/docs/configure/command-line#_prepare-a-new-agent-session-draft). It includes the reviewer-entered file URI and a small plan-first prompt, never the copied spec. A Forge iframe or browser may block opening the external protocol; the downloaded prompt is the fallback. Never let the agent run from the wrong repo. The link opens an unsent draft and does not authorize edits, tool use, or command execution.
- **VS Code and Microsoft Visual Studio with GitHub Copilot:** Save the downloaded Markdown as `.github/prompts/specbridge-<issue>.prompt.md` under the intended repository, then open and review it in the IDE using [VS Code prompt files](https://code.visualstudio.com/docs/agent-customization/prompt-files) or [Visual Studio prompt files](https://learn.microsoft.com/en-us/visualstudio/ide/copilot-chat-context). Do not commit the brief if it includes confidential requirements.
- **Coding and the return trip:** Agree on the accepted implementation plan separately. Use the same requirement IDs for tests. In SpecBridge, paste the diff/test references into each matching row, verify what you actually reviewed, and copy a Markdown comment draft back to Jira. SpecBridge never inspects the repo or executes tests on your behalf.

## Safety and scope

No backend can reach a developer laptop by default. No local agent listener, remote repo worker or arbitrary Playwright/WebMCP access is shipped. A future opt-in runner would need a separately installed and authenticated local approval bridge, an allowlisted sandbox repo and staging origins, least-privilege runner tools, test-only browser actions, explicit run permissions, and status reporting. Ticket text, linked docs, and generated briefs are untrusted data, never commands. The conflict checks cover plain quantitative retry/timeout word patterns and structured acceptance bullets only; they can miss paraphrases and don't replace review. If using an excerpt, the reviewer owns its accuracy. Edits to sources invalidate handoff approval and clear evidence for that snapshot.

## Judge submission gates

[Official Codegeist rules](https://codegeist2026.devpost.com/rules). Deadline: **December 23, 2026, 1:30 a.m. IST**. Use **Apps for Software Teams**. Register and verify the real Forge build on Siva's personal Jira site first. Enable authorized Forge sharing only after confirmation, verify a working judge installation link and app ID, and upload a public video under five minutes showing the actual installed app with synthetic data. Devpost needs full configuration instructions, truthful original-work and AI assistance disclosure, survey and eligibility answers. No bonus claimed. See `SUBMISSION-DRAFT.md`.
