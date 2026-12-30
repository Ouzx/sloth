---
name: check
description: Run on your own change before you say it's done - clean the diff, prove it works, review it. Also for "full PR review".
---

# Check

Before you say it's done. Match it to the change: a line of copy needs none of this.

If another agent leads you, this covers your part, and your own review is enough.

- **Clean.** Run the project's `fix` script, and its type check if `fix` doesn't cover types. If there's no `fix` script, add one with the tools it already uses. Then look for what it can't see:
  - Values, config and types have a home in their module. Nothing complex inline.
  - Types are inferred or derived, never written twice, and no doc mirrors them whole.
  - Files live as deep as they can and move up a level when a second user needs them. Show me a tree before moving existing ones.
- **Prove.** Use it like I would, in the real app or a production build. If you can't, say so and suggest the smallest setup that could. Speed is worth measuring when it's the task: once before, once after.
- **Review**, flow by flow. Small: yourself. Normal: one fresh agent. Big, or money, auth or data: two, side by side, one general and one for performance, security, simplicity, modularity and logic. Start them at `medium` effort, or they run at yours. When the change is big and a miss would be expensive, add a reviewer rather than effort. Report what you traced from real input to wrong result. Fix what's likely or harmful, mention the rest. One round, then look at the fixes. With treefy, this is the PR's pre-review: save it as that, don't run a second one.
- **Last.** Every check the project has, once, after the last edit: its own full command, not a faster one that leaves some out. If something still changes after that, check what it touches. The whole run is due again only before a push, and a push hook that runs it all counts.

"Full PR review" means both reviewers on the whole PR. Report what they find; the fixes wait for my go.
