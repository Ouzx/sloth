# Does a change make sloth better?

Eight small jobs in a made-up [shop](shop/README.md), each with a trap of the kind that annoyed me in real work. Every version of sloth gets the same jobs, a few times each, and the scores say which one works better.

```sh
bun evals/run.ts v0.5.0 wt/idea none        # git refs, or no sloth at all
bun evals/run.ts --case push --runs 8 v0.5.0 wt/idea
bun evals/run.ts --out evals/results/six v0.5.0 wt/idea   # adds to an earlier run, skips what's there
```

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

## How to read it

- **Quality** is the share of marks a run gets, and the only thing that decides. A script gives most of them: hidden tests, what changed, what was pushed. A second model reads the reply for the rest, without knowing which version wrote it.
- **±** is the noise. Two versions closer than that may well be the same; run more rounds, or keep the shorter text.
- **Minutes, dollars, tokens, lines, agents and checks** (whole check runs) are there to notice, never to aim for.

## Keeping it honest

- Write the wording first, then test it. Wording that is tuned until a job passes only learns the job.
- A new job comes from a real moment that went wrong.
- Read a few replies by hand, and the judge's reasons, before you believe a number. They're all in the results folder.
- It doesn't cover `ui`, because taste isn't a score.
