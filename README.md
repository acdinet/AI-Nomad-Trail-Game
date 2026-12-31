# AI Nomad Trail

A road-trip game with optional Gemini-generated decisions and built-in fallback events. The game can be played without a Gemini key, but AI-generated events require one.

## Play locally

Install Node.js 24, then run `npm start` and open http://127.0.0.1:3000. No packages need to be installed. To try AI locally in PowerShell, set `$env:GEMINI_API_KEY = 'your key'` in the terminal before starting the server. Do not commit or share the key. Optionally set `GEMINI_MODEL` to an available Gemini model identifier.

Run `npm test` to check the game loop and API handling. Tests simulate the AI provider; they do not contact it.

## Vercel deployment

Upload these files to your GitHub repository, removing the old tracked `node_modules` and old lockfile. Connect the repository to Vercel with the framework preset set to Other and no build command. Add a server-side environment variable named `GEMINI_API_KEY` in the Vercel project settings. Optionally add `GEMINI_MODEL` if your Google account needs a different supported model. Redeploy after changing variables. Do not place the API key in HTML or in the repository. The `/api/generate-scenario` function reads it on the server.

Before inviting the public, configure usage limits and a distributed rate limit or other abuse protection on the scenario endpoint. Each request can incur provider charges, and this sample does not include a shared rate limiter. Confirm your model availability and billing/quota in Google AI Studio. Then test a complete game on the deployed site and confirm that AI events appear rather than the fallback message.

The ZIP exported from GitHub does not contain repository history or submodule contents. This project uses the root files and API endpoint from the provided repository; review any other branches or unmerged work before replacing the existing files. Deployment and live provider operation require your own accounts and have not been verified by the author of this local copy.
