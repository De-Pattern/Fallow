# Blocked

What could not be done, why, and what it needs.

## Pushing to `main`
- `git push origin main` cannot authenticate from the build session: the Windows credential manager has no stored login for github.com and wants an interactive sign-in, which the session cannot give. Tried twice (once it waited two minutes on the prompt, once with prompts switched off: "could not read Username").
- Every milestone is committed locally on `main`, on top of the owner's latest remote commits (fetching works, the repository is public).
- Needs: run `git push origin main` once from a terminal where you are signed in. Nothing else is waiting on it.
- Because of this the Pages deployment has not been seen to run. The workflow is in `.github/workflows/pages.yml`; Pages must be set to "GitHub Actions" in the repository settings for the play link to work.
