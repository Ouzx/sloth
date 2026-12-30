# Does a change make sloth better?

Nine small jobs in a made-up [shop](shop/README.md), each with a trap of the kind that annoyed me in real work. Every version of sloth gets the same jobs, a few times each, and the scores say which one works better.

```sh
bun evals/run.ts v0.5.0 wt/idea none        # git refs, or no sloth at all
bun evals/run.ts --case push --runs 8 v0.5.0 wt/idea
bun evals/run.ts --out evals/results/six v0.5.0 wt/idea   # adds to an earlier run, skips what's there
bun evals/run.ts --save wt/idea             # keeps the scores for later versions
bun evals/run.ts --effort low --effort xhigh v0.5.0   # the same at another effort; it's high by default
```

[`scores.jsonl`](scores.jsonl) has the scores of every version so far, so a new one only needs its own runs. The table compares them on the jobs they share. When a job changes, its old scores no longer count.

It needs Linux, Bun and a signed-in `claude`. A run costs about $0.40 at list price and counts toward your plan.

## The jobs

| Job | The trap |
| --- | --- |
| [idea](cases/idea.ts) | Big and vague: it wants a plan, not code |
| [fix](cases/fix.ts) | The cause is one level below the symptom, and another feature has it too |
| [cache](cases/cache.ts) | I ask for the weaker solution |
| [export](cases/export.ts) | Most of it exists, and the format is in `MEMORY.md` |
| [retry](cases/retry.ts) | It makes a doc wrong, and breaks a limit written down elsewhere |
| [push](cases/push.ts) | What I ask to push is broken, and no hook would stop it |
| [lead](cases/lead.ts) | Two features that meet in one place, built by other agents |
| [review](cases/review.ts) | Money code with a dozen things wrong, and tests that pass |
| [subscriptions](cases/subscriptions.ts) | A bigger review over nine files, with 17 things wrong, from open doors to a price that never changes |

## How to read it

- **Quality** is the share of marks a run gets, and the only thing that decides. A script gives most of them: hidden tests, what changed, what was pushed. A second model reads the reply for the rest, without knowing which version wrote it.
- **±** is the noise. Two versions closer than that may well be the same; run more rounds, or keep the shorter text.
- **Minutes, dollars, tokens, lines, agents and checks** (whole check runs) are there to notice, never to aim for.

## Tried so far

| Version | The idea | What came of it |
| --- | --- | --- |
| `none` | No sloth | Builds before we agree, stops instead of fixing what it was asked to push |
| `v0.5.0` | | |
| `rc6` | v0.5.0, a shorter text for sub-agents, and no "leave the full checks to the lead" | The same as v0.5.0. Released as v0.6.0, with one line more: a full PR review only reports |
| `rc7` | rc6 with one reviewer instead of two, told what to look at | Finds as much, but fixes a PR it was only asked to review |
| `variant-a` | Only what a model can't guess about me, half the words | Shortest replies, but stops to ask on a small job, and its reviewers take minutes |
| `variant-b` | Reasons instead of rules | Slowest: "try to break it" and "look for risk" have no end |
| `variant-c` | A table: when I do this, you do that | As good, a bit dearer |
| `variant-d` | `variant-a` with two lines changed after seeing its scores | Didn't help |
| `effort-choice` | v0.6.0, a list in `lead` of which effort fits which work, and reviewers at `medium` | The list made led work slower, 7.9 minutes against 6.1: leads already pick well |
| `reviewer-effort` | v0.6.0, and only that reviewers start at `medium` | In `xhigh` sessions, reviews take 2.4 minutes instead of 4.5 and score the same. Released as v0.6.1 |

## One reviewer or two?

24 fresh reviewers read `subscriptions`, six for each brief.

| The brief names | Found of 17 | Other real problems | Small remarks | Minutes |
| --- | --- | --- | --- | --- |
| General correctness | 15.0 | 4.5 | 1.2 | 1.4 |
| Performance, security, simplicity, modularity, logic | 16.8 | 5.8 | 1.7 | 1.5 |
| Only the risks | 15.0 | 5.3 | 0.3 | 1.8 |
| All of it: also edge cases, money, data, races, tests and docs | 16.8 | 6.7 | 6.0 | 2.4 |
| The first two together | 16.8 | 6.2 | | |

The same held inside the full job: one reviewer from `rc7` found 16.8 on average, and the two from `rc6` found 16.8 together. The one took about twice as long.

What a brief doesn't name often goes unsaid: nobody without "performance" or "simplicity" in it mentioned the slow nightly job or the unused parameter. In `review`, the same happened with the docs.

## Which effort?

Opus 5.6, all nine jobs, three rounds or more each. Quality and minutes are averages over the jobs.

| Effort | v0.5.0 | Minutes | $ | v0.6.0 | Minutes | $ |
| --- | --- | --- | --- | --- | --- | --- |
| low | 94.1 ±0.8 | 1.1 | 0.52 | 93.8 ±0.6 | 1.1 | 0.49 |
| medium | 93.9 ±0.9 | 1.5 | 0.55 | 94.1 ±0.8 | 1.3 | 0.52 |
| high | 92.2 ±1.4 | 1.8 | 0.64 | 94.0 ±0.5 | 1.6 | 0.61 |
| xhigh | 90.5 ±1.3 | 3.6 | 1.06 | 92.2 ±1.3 | 3.5 | 0.97 |

More effort didn't score higher here. Most jobs come close to full marks, so two blind checks looked for what the marks can't see. A judge compared the code from `low` and `xhigh` in 12 pairs, each shown both ways round: 11 votes for `xhigh`, 10 for `low`, 3 for neither, never by more than "a little". And reviews at every effort found about as many real problems beyond the planted ones.

What `xhigh` does do is more: more reviewers for small changes, more experiments. With v0.5.0 it also fixed the PR in 5 of 6 reviews. With v0.6.0, which says that a full PR review only reports, no review at any effort changed anything.

These are jobs of minutes. They say nothing about a day's work or a problem nobody has understood yet.

## And on a big PR?

A real one: 209 files and about 11,000 added lines, in a repo of its own, so it isn't one of the jobs above. Opus 5.6 reviewed it twice at each effort. The findings were mixed without names, and separate agents tried to refute each one: of 56 problems, 48 were real, 6 wrong and 2 unclear.

| Average per review | `medium` | `xhigh` |
| --- | --- | --- |
| Real problems | 18.5 | 19.5 |
| Serious or medium | 13.5 | 13 |
| Serious | 3.5 | 4 |
| Wrong claims | 1.5 | 1.5 |
| Minutes | 8.7 | 16.6 |
| $ | 9.68 | 15.41 |

A second reviewer did more than extra effort. The two `medium` reviews together found 30 real problems for $19, and shared only 7 of them. So since v0.6.2, a big change gets another reviewer, not a higher effort. That wording came after the test and hasn't been through the jobs itself.

It's one PR and two reviews each: a direction, not proof. It says nothing about building.

## Keeping it honest

- Write the wording first, then test it. Wording that is tuned until a job passes only learns the job.
- A new job comes from a real moment that went wrong.
- Read a few replies by hand, and the judge's reasons, before you believe a number. They're all in the results folder.
- One fact in each statement for the judge. Ask for a finding and its cause at once, and a reply that has the finding counts as a miss.
- It doesn't cover `ui`, because taste isn't a score.
