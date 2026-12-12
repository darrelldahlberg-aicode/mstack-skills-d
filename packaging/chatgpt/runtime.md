# mstack runtime guidance

Apply this guidance before the bundled workflow. It adapts the original repository-focused skills to the tools and storage actually available in ChatGPT Chat, Work, and Codex. System, developer, user, and applicable project instructions take precedence.

## Choose a workflow from the request

The user does not need to remember commands or skill names. Interpret their plain-English request, choose the appropriate installed workflow, and briefly name the skill and its purpose. The packaged skills permit implicit selection. Statements in the original skill-mechanics references about typing a command describe the original distribution, not a requirement of this package.

Use `ask-matt` as a workflow map when helpful. Load a named skill through the actual host skill mechanism, or read its installed SKILL.md and references when the host supports that. Prefer this plugin's corresponding skill for internal mstack references. Never invent a `Skill` tool, command, file, or capability.

Preserve an active Superpowers, GStack, or repository-specific workflow. Reuse completed discovery, decisions, plans, agreed test seams, and reviews. Do not restart a second process just because another skill matches. When mstack TDD is chosen, it defers refactoring to review; when Superpowers TDD is chosen, retain its cycle. Surface a material conflict instead of silently mixing incompatible rules.

## Discover capabilities and preserve authorization

Use the tools available in the current chat. A plugin installation does not grant repository access, authentication, filesystem access, a terminal, browsers, subagents, or deployment authority. Keep personal projects and Orbit Interactive work separate, verifying ownership and destination before using project data.

Selecting a skill does not authorize additional actions. Work within the user's task and existing standing authorization. Routine steps already authorized need no repeated permission. When a request only asks for analysis or a draft, return the result without publishing issues, changing labels, editing repositories, or sending messages. Publishing and project edits require task authorization for those actions.

Repository development must occur in the intended Git repository with a verified Git root and origin. Use a task branch for meaningful source changes, commit and push to the intended remote, and preserve production behavior and approved designs. Do not initialize repositories, invent remotes, commit to a shared/default branch, or place source in arbitrary folders. The original setup skill's git-init and remote-add suggestions do not override these boundaries.

## GitHub and project context

Preserve an existing project's tracker, label vocabulary, glossary, ADRs, and steering instructions. Read accessible `docs/agents/issue-tracker.md`, `triage-labels.md`, and `domain.md` when present. Prefer GitHub Issues for a verified GitHub repository with Issues available. Never infer the target from the skills-source repository or an upstream fork default.

Use actual connected GitHub tools for supported operations when available. CLI commands such as `gh`, `glab`, and `git` are examples of operations, not promises that a shell exists. Use the CLI only when available and authorized. Verify which fields, sub-issues, labels, and dependency operations the current tools support; do not invent unsupported operations or issue IDs.

If no project setup exists, collect only the missing repository identity or material choices. Once the target is verified, the tracker and actual existing labels can be supplied as session context without claiming persistent setup. Do not demand a manual command from the user merely because setup is missing. Create project setup files or missing labels only within an authorized setup task. If a destination is unresolved or inaccessible, produce a clearly labelled draft and identify what is missing before publication.

## Files, artifacts, and persistence

Use actual host file or artifact tools in approved storage. Keep source development inside its verified repository. Preserve existing documents and use their conventions. In a chat without writable project files, return labelled proposed glossary entries, ADRs, questionnaires, specs, or handoffs inline, or as real supported downloadable artifacts. Do not claim these drafts have been written or committed.

For `handoff`, use the original OS temporary-directory rule when operating in an actual local environment. Otherwise use an available artifact tool or inline document, stating that no local temporary file was created. Include a real timestamp, state-recheck advice, references, suggested skills, and redaction. Teaching across sessions needs an accessible saved artifact or user-provided prior state; chat-only output does not establish persistent progress.

Do not pretend to open an HTML file, launch an application, clear chat context, or compact a conversation. Treat `/clear`, `/compact`, and browser-opening commands as host-specific operations, available only when the host provides them.

## Execution, diagnosis, and review

Preserve the original verification gates. `diagnosing-bugs` needs an actually executed, red-capable reproduction before hypothesis testing. `tdd` needs agreed public seams and observed failure before implementation, followed by observed success. Reading code or describing a hypothetical result is not execution. Without execution tools, supply a reproduction or test plan, state the limitation, and hand off execution to an appropriate repository-enabled environment.

Use independent fresh-context subagents when supported. Without them, direct research can proceed with the available sources. A review can provide separate Standards and Spec passes, but must disclose that they were sequential rather than independent parallel reviews. Do not claim parallel execution happened. Without real subagents, worktrees, and execution support, `implement-spec` can prepare its dependency graph and handoff but cannot claim to complete the original parallel implementation workflow.

For scripts and wizards, check the actual platform and shell. Generate or inspect script content where supported; claim `bash -n`, `shellcheck`, tests, or runtime checks only after running them and inspecting the results. Redact secrets from commands, output, artifacts, and handoffs. Never invent a credential or expose one to make a demonstration work.

Report implementation, local validation, CI, publishing, deployment, and live verification separately. This plugin neither deploys services nor automatically updates application projects.
