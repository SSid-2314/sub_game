# Cash Dash – Mumbai Rush

This folder contains the complete, editable browser game. Keep all files together with index.html at the top level. No dependency installation, build command, database, or API keys are required.

## Publish the game

<!-- 1. Open [Netlify Drop](https://app.netlify.com/drop) and sign in to manage the deployment.
2. Drop the original ZIP or the extracted folder containing index.html onto the page.
3. Open the generated link and try Play on a laptop and phone. Check your host's access settings before sharing. The game has no built-in sign-in screen. -->

For another static host, upload the folder contents to the web root. If you use Git, put the extracted files in the repository root, leave the build command blank and choose the repository root as the publish directory. Relative file paths also work under a subdirectory.

To update, edit the extracted files and deploy the complete folder to the same project. See the [Netlify deployment guide](https://docs.netlify.com/manage/projects/add-new-project/).

## Run locally on Windows

Extract the ZIP first. Double-click index.html to play. For a local server, open the extracted folder in VS Code and run this in Terminal with Python 3 installed.

    python -m http.server 8000 --bind 127.0.0.1

Open http://127.0.0.1:8000/ in your browser. Press Ctrl+C in the terminal to stop the server.

## Edit the game

- index.html contains the menu, score display, buttons and help text.
- game.css handles responsive layout, typography and button animations.
- game.js contains the canvas renderer, input handling, gameplay and audio effects. Look for row() to change obstacles, update() for speed and collisions, take() for cash and magnet rewards, and drawHero() for the runner. Update the help text when changing rewards.
- run0.webp through run7.webp are running frames. move0.webp and move1.webp are the jump and slide poses. The remaining WebP files hold the title, scenery, rickshaw and cash artwork.
- Poppins_700Bold.ttf is the bundled font. Keep its license in OFL.txt with it.

## Play and check deployment

Use the left and right arrow keys to switch lanes, up to jump, down to slide, and P to pause. On touchscreens, swipe in the corresponding direction. The first three obstacles are a rickshaw, a barrier and a low gate. Collect ten stacks to activate the cash magnet.

Cash, best distance and sound preference are saved in browser local storage when available. Each browser and site address has separate progress. If graphics are missing, check the deployed filenames and capitalization, especially the WebP images.
