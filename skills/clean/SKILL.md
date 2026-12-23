---
name: clean
description: A periodic cleanup of a repo nobody is working in.
disable-model-invocation: true
---

# Clean

A tidy-up between features. Nothing changes for the people who use it.

- Check open PRs and worktrees first, and leave the files they touch alone.
- Let the linter do the finding. Switch on its rules for unused code, barrel files, inline styles, and several components or classes in one file; use knip for unused files, exports and packages.
- Then what a linter can't see: types written twice, loose values and config, files at the wrong level, code that should be shared.
- Show me what you found as a tree, with counts, before you move or delete anything.
- One kind of cleanup per PR, so each is quick to skim. Tests pass before and after.
