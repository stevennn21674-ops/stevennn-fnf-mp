Stevennn FNF Multiplayer — free hosted server (Render or Koyeb)
==============================================================

This folder is a tiny Node.js server with NO extra packages to install.
The FNF mod talks to it over HTTPS from any wifi. You do not run it on
your own PC.

Deploy it once (free). Then, if the URL is not exactly
https://stevennn-fnf-mp.onrender.com
open the mod script and change the SERVER_URL constant at the top of:

  stevennn-multiplayer/scripts/StevennnFNFMultiplayerModule.hxc

to your real URL (no slash at the end). Rebuild/copy the mod into the
game's mods folder.


A) Render (recommended) — exact clicks
--------------------------------------
1. Create a free account at https://render.com and sign in.
2. Put THIS folder (server-render) in a GitHub repository.
   - On github.com click New repository, name it e.g. stevennn-fnf-mp,
     and upload (or push) every file in this folder: server.js,
     package.json, render.yaml, and this README.txt.
3. In the Render dashboard click "New +" → "Blueprint".
   - Connect your GitHub account if asked.
   - Select the repository you just created.
   - Render should read render.yaml and offer a free web service named
     stevennn-fnf-mp. Click Apply / Deploy.
   OR, if you prefer not to use a Blueprint:
   - Click "New +" → "Web Service".
   - Choose "Build and deploy from a Git repository" and pick the repo.
   - Runtime: Node.
   - Build Command: npm install
   - Start Command: node server.js
   - Instance type / plan: Free.
   - Click Deploy Web Service.
4. Wait until the deploy finishes (the first one can take a few minutes).
5. Copy the service URL, which looks like:
     https://stevennn-fnf-mp.onrender.com
   or https://something.onrender.com
6. If that URL is not the placeholder above, change SERVER_URL in the
   mod script and put the updated stevennn-multiplayer folder in the
   game's mods folder.

The first visit after the server has been asleep can take up to about
50 seconds. The game will show "WAKING SERVER..." during that wait.


B) Deploy Render from this folder without a Blueprint walkthrough
-----------------------------------------------------------------
If Render offers "Deploy a repo" or a public-repo URL field, paste your
GitHub repo URL and use the same Build/Start commands as above.

Render does not need a credit card for the free web service plan.


C) Koyeb alternative — exact clicks
-----------------------------------
1. Create a free account at https://www.koyeb.com and sign in.
2. Put this folder in a GitHub repository (same as step A2).
3. In Koyeb click "Create App" → "GitHub" and select that repository.
4. Set:
   - Build command: npm install
   - Run command: node server.js
   - The port is automatic (Koyeb sets PORT).
5. Choose the free instance, then click Deploy.
6. Copy the public HTTPS URL (something.koyeb.app) into SERVER_URL
   in the mod script, no trailing slash.


Persistence (important)
-----------------------
Accounts, friends, rooms, votes, scores and results are stored in
memory and also written to data.json.

Render's free disk is temporary. When the service sleeps, restarts, or
is redeployed, that file may be wiped, so logins can disappear. That is
a free-plan limit, not a bug in the mod.

Optional: in the Render (or Koyeb) environment variables, add:

  STORE_URL = https://abholer.link/kv/snfnfmpV2/stevennn-server-dump

Use a unique ending instead of "stevennn-server-dump". The server will
save a backup there and reload it on boot, so accounts are more likely
to survive a sleep. This is still a public slot, so don't use a real
password you use elsewhere.


Local test (optional)
---------------------
  cd server-render
  node server.js

Then open http://localhost:3000/ping — you should see {"ok":true,...}.
