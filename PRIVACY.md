# SpecBridge privacy notice

**Updated 23 December 2026.**

SpecBridge is operated by Sivagireeswaran S as an independent developer. Support/privacy contact: **sivasath287@gmail.com**.

## What the current app reads

When you open the Jira issue panel, SpecBridge reads the current issue's summary, description, update time and relevant linked-page URLs using your Jira permissions. When you select a supported same-site Confluence page, it reads that page's title, body and version using your Confluence permissions. The optional assignment-review feature also checks the issue's project, assignee and bounded assignment changelog as the current user. It does not bypass page restrictions.

These source fields may contain personal information that users put in Jira or Confluence. Use only information you are authorized to access and disclose. Source text is treated as untrusted requirements evidence, not as executable instructions.

## What SpecBridge stores

- **Review panel session:** loaded source content, reviewer-entered excerpts, local repository folder, draft briefs, diff/test references and review selections remain in the panel's browser session. The app does not persist those fields to its Forge storage. Reloading/changing sources clears review approval and evidence. Browser/IDE downloads, copied content, and drafts you save separately are under your control.
- **Optional assignment metadata:** when an administrator configures an enabled, consenting project/account/repository mapping, assignment events can write private Forge KVS records containing the issue ID, project key, assignment change ID, assignee account ID, approved repository label and event time. Records have a seven-day TTL. Account IDs are user references and are treated as personal data. This feature does not start a coding agent.
- **Operator configuration:** the optional mapping is set in the app's Forge environment configuration and can contain a consenting account ID, project key and repository label. Removing a mapping prevents new jobs and makes previous queued jobs unavailable in the panel; it does not itself delete every existing storage record before its TTL.

The optional assignment feature is disabled when no mapping is configured. Storage isolation, expiry processing, operational logs, backups and uninstallation retention follow Atlassian Forge's platform behavior; this notice does not promise instantaneous deletion from platform-managed systems.

## Exports and external services

The app has no external LLM, repository indexing service, local coding runner or app-specific analytics service. Jira/Confluence source review and optional metadata storage run through Atlassian Forge and the browser panel.

Where the optional GitHub context feature is available, an explicit repository/ref/file selection causes read-only requests to GitHub for repository metadata, a commit/tree and selected text files. GitHub receives the repository/ref and file identifiers, not Jira or Confluence source text. Selected code excerpts return to the panel and may be included in exports after review; the app does not persist code excerpts in Forge KVS. Public reads require no GitHub login. Private access, where configured, requires an external GitHub authorization managed by Forge; the panel does not ask you to paste tokens. Private access is not enabled merely by selecting a private repository. GitHub and Atlassian apply their own policies to authentication and platform processing.

You choose whether to download or copy a brief/comment. A prepared VS Code URI contains the Jira key, a short plan-first prompt and the repository folder you entered; it does not contain the raw source document text. Opening it hands that information to your locally registered IDE handler as an unsent draft. Downloaded briefs include reviewed source excerpts and source links. Review the content and your IDE account/workspace before sharing it with an IDE assistant or any other service; that service has its own policies.

SpecBridge does not automatically execute code, push changes, post Jira comments, merge PRs, or deploy software. Broader repository access or coding-runner features would require updated disclosures and permissions before release.

## Controls and questions

Your Atlassian permissions control access to source content. App/site administrators control installation and optional mappings. You can decline a handoff, omit evidence, close the panel or clear/reload its review state. Do not paste credentials into excerpts or evidence fields.

For questions about SpecBridge-specific assignment records or configuration, contact the operator using the confirmed support contact shown on the installation page. The operator can review requests concerning app-controlled records; Atlassian controls its platform-managed data lifecycle. If you save or send an export elsewhere, manage that copy in its destination as well.

Atlassian's own processing is described in its [Privacy Policy](https://www.atlassian.com/legal/privacy-policy). Forge storage behavior is described in [Hosted storage data lifecycle](https://developer.atlassian.com/platform/forge/storage-reference/hosted-storage-data-lifecycle/).
