# Contributing

The plan, the settled decisions and who owns what are in [docs/PLAN.md](docs/PLAN.md). These six rules cover branches and pull requests.

1. **Branch names** are `<area>/<topic>`, for example `core/myers`. Each issue names its branch.
2. **One issue per branch and pull request.** Work that belongs to another issue goes in that issue's branch.
3. **Write `Closes #n`** in the pull request text, with the number of the issue. Merging then closes the issue and unblocks the tasks that wait on it.
4. **One teammate reviews** before merging.
5. **Squash merge.** It is the only merge method the repo allows.
6. **No direct pushes to `main`.** Every change arrives through a pull request.

Before opening a pull request, run these from the repo root:

```
npm run lint
npm test
npm run build
```

Paste the evidence the issue asks for under "How to verify" into the pull request.
