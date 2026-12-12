# mstack Engineering for ChatGPT

This private-plugin package exposes the 27 promoted engineering and productivity skills from this fork in ChatGPT Chat, Work, and Codex. It uses the host's available tools and connections; it does not include a server, credentials, or a production deployment.

## Build

From this repository:

```sh
npm ci --ignore-scripts
node scripts/build-chatgpt-plugin.mjs
```

The builder creates and inspects `.plugin-build/mstack-engineering-1.0.0.zip`. Generated files and dependency directories stay uncommitted. Upload the ZIP through the supported private plugin creation/update flow. A private archive upload is a versioned snapshot; it does not configure GitHub-to-account automatic synchronization.

## Source and adaptations

The existing `.claude-plugin/plugin.json` supplies the exact promoted skill set. Complete skill directories are flattened into portable `skills/<name>/` paths. The original engineering/productivity folders and their invocation metadata are unchanged.

Packaged copies remove the 16 command-only frontmatter gates and enable natural-language selection in `agents/openai.yaml`, as requested by the user. Each SKILL.md points to the shared runtime guidance, which adapts capability-dependent operations and preserves the user's project, authorization, verification, and workflow boundaries. The package retains the original MIT LICENSE and per-skill credits. PROVENANCE.json records source and packaging revisions.

## Availability and migration

Saving the private plugin is separate from verifying installation. Inspect the saved skill inventory, then verify the plugin is installed/enabled in the current account or workspace and recognized by Codex. Other ChatGPT surfaces can require a new chat and the appropriate plugin selection. Engineering execution still requires real repository access and tools.

After all 27 plugin skills are recognized, disable only the corresponding old local SKILL.md paths using Codex's supported path-based skill configuration. Preserve their files, existing configuration, Superpowers, GStack, and unrelated skills. Do not disable by name, which could affect the plugin copies. Record the original enabled states and current configuration backup for rollback.

For rollback, re-enable those exact original paths and disable only this plugin. Apply rollback to the current configuration rather than overwriting later user changes with a stale backup.
