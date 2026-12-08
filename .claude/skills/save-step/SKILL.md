---
name: save-step
description: End-of-step save for RepLog — run the backend tests, check git status for secrets, commit, and push to main. Only when the user types /save-step.
disable-model-invocation: true
argument-hint: "[commit message, e.g. Step 3: authentication]"
---

# Save RepLog at the end of a PLAN.md step

Commit message typed by the user (may be empty): `$ARGUMENTS`

Do these steps in order. If a step says **stop**, do not run any later step.

## 1. Run the tests
Run `docker compose exec backend python manage.py test`.
- If any test fails or errors, or the containers aren't running: **stop**. Show the failing test names and the error lines. Do not commit.

## 2. Show git status
Run `git status` and show the output to the user.
- If there is nothing to commit, say so and **stop**.

## 3. Check for secrets
Look at the git status list for `.env` (the root file or any `*/.env`) and `.claude/settings.local.json`.
- If either one appears: **stop** and warn the user that it would be committed. Suggest checking `.gitignore`. Do not commit.
- `.env.example` is fine. It must be committed.

## 4. Choose the commit message
- If the message above is not empty, use it **exactly**, word for word.
- If it is empty: read `PLAN.md`, work out which step the changes belong to, and suggest a message in the format `Step N: short description` (for example `Step 3: authentication (user_app, token auth, tests)`). Then **wait** for the user to answer with OK or their own text. Do not commit until they answer.
- The commit message is only that text. Do not add a `Co-Authored-By` line or any other trailer.

## 5. Commit and push
1. Run `git add .`
2. Run `git diff --cached --name-only`. If `.env` or `.claude/settings.local.json` is in the list, run `git reset` (which unstages everything) and **stop** with a warning.
3. Run `git commit -m "<message>"`
4. Run `git push origin main`. If the push fails, show the error. The commit stays saved on this computer.

## 6. Report
Tell the user:
- the commit id (`git log -1 --format=%h`)
- the files that were included (`git show --stat --format= HEAD`)
- whether the push to `main` succeeded
