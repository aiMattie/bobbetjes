# Contributing

Thanks for taking a look. Issues and pull requests are both welcome.

## Getting set up

```bash
npm install --legacy-peer-deps   # the peer conflict is expected
npm run dev
```

Guest mode needs nothing else. For anything touching accounts, projects or
tasks you will also want Postgres — see the README.

## Before opening a pull request

```bash
npm run lint
npm run typecheck
npm test
```

All three must pass. If your change touches a page or a flow, run the
end-to-end tests too (`npm run test:e2e`, with the app running).

## Conventions

- **Code and comments in English. Game UI text in Dutch.** The in-game
  characters speak Dutch to the player; everything a developer reads is
  English.
- Comments explain *why*, not *what*. Skip the ones that restate the code.
- Keep files under ~500 lines. Split rather than append.
- Validate anything crossing a trust boundary — request bodies, LLM output,
  file paths — with Zod or the helpers in `lib/security.ts`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org):
  `fix(github): reject non-github clone urls`.

## Things to be careful with

Some areas carry more risk than their size suggests:

- **`app/api/llm/proxy`** — anything that relaxes validation here turns the
  instance into an open relay.
- **`lib/github.ts` and `app/api/github/*`** — these write to disk and push to
  real repositories. Paths go through `safeJoin()`; remotes are `github.com`
  only. Keep it that way.
- **`lib/env.ts`** — the boot-time configuration check. Never add a working
  default for a secret.
- **`lib/security.ts`** — shared guards. Changes here affect every route.

A change in those files should say in the PR description what it means for the
threat model in [SECURITY.md](SECURITY.md).

## Reporting bugs

Include what you did, what you expected, what happened, and the relevant part
of the browser console or server log. Note whether you were in guest mode or
logged in, and which LLM provider you used — behaviour differs.

Found a security issue? Do not open an issue — follow [SECURITY.md](SECURITY.md).

## Licence

Contributions are accepted under the MIT licence of this project.
