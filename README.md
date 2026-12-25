# An interstellar dispatch

A small, mobile first React and TypeScript prototype for a private two identity experience.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `VITE_OWNER_PASSWORD` to a private owner password. The guest password is `aastu1628`.
4. Run `npm run dev` and open the local URL Vite prints.
5. Run `npm run build` to create a production build in `dist/`.

The app stores activity events in browser `localStorage`; the owner can download them as `activity-log.txt` after logging in with the configured owner password. To keep a copy in a private GitHub repository, create the private repository on GitHub, initialize this folder as a Git repository, and add that repository as `origin` using the URL GitHub provides. Then download the log into this folder and run `git add activity-log.txt`, `git commit -m "Update activity log"`, and `git push -u origin main` from your terminal. No GitHub credentials are used by the website.

## Prototype security

This is frontend only. The guest password and owner password comparison happen in the browser bundle, and the owner view is protected only by client side state. A visitor with access to the deployed files can inspect or bypass those checks. Do not use this as production authentication or put sensitive content behind it. Keep the owner credential private and use a backend before adding private messages.
