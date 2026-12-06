# NEUROCADE prototype

A local-network, phone-controlled arcade prototype for six short Math, Science and tricky games.

## Requirements
- Node.js 18 or newer
- Laptop and player phone connected to the same Wi-Fi network
- No phone app installation

## Install and run
1. Install Node.js on the laptop.
2. Extract this folder.
3. Open Terminal / Command Prompt inside this folder.
4. Run: `npm install`
5. Run: `npm start`
6. Find the laptop's local IPv4 address shown in the terminal or on the host screen.
7. Open `http://localhost:3000` on the laptop.
8. Click **Generate Player QR**.
9. Scan the QR using a phone connected to the same Wi-Fi.
10. Roll the physical dice and select the matching game in the laptop menu.
11. Click **Start Game**.

If the phone cannot connect, check that both devices are on the same Wi-Fi, the laptop firewall allows Node.js on private networks, and the Wi-Fi router does not have client/AP isolation enabled.

## Dice mapping
1 Number Catcher
2 Math Whack
3 Element Shooter
4 Dino Discovery
5 Don't Press It!
6 Reaction Trap

## Important prototype limitations
- This is a starter prototype, not a production-ready prize system.
- One controller is supported per session.
- Scores and win thresholds are illustrative and need playtesting.
- The six mini-games are simplified prototypes. Add collision balancing, more question variety, sound, accessibility, and tested end conditions before booth use.
- Test on the exact laptop, phone browsers, and Wi-Fi network before event day.
- Do not use real-money betting or cash-doubling. Use school-approved fixed prizes and transparent score thresholds.
- The server currently creates in-memory sessions; restarting it clears active sessions.
- Keep the laptop on a trusted local network and do not expose the server to the public internet.

## Files
- `server.js`: local web server, QR generation, Socket.IO events
- `public/index.html`: laptop arcade host
- `public/controller.html`: phone controller
- `public/host.js`: game logic and scoring
- `public/controller.js`: phone controls
- `public/style.css`: interface styling

## Open-source dependencies
Express, Socket.IO and qrcode are installed from npm. Review their licenses before redistribution.


## Deploy online (Render or Railway)
For an online deployment, the laptop and every phone can connect to the same hosted URL over the internet. The laptop remains the arcade display; phones open the controller page.

1. Push this folder to a GitHub repository.
2. Create a Node.js web service on Render or Railway and connect the repository.
3. Set the start command to `npm start` (the build/install step is `npm install`).
4. Set the environment variable `PUBLIC_URL` to the exact public HTTPS service URL, e.g. `https://your-service.onrender.com` (no trailing slash).
5. Deploy and open the public URL on the laptop.
6. Generate the QR code from the laptop. It will now point to the hosted controller URL.
7. Test using a phone on mobile data, not just the same Wi-Fi.

The app reads the platform-provided `PORT` and binds to `0.0.0.0`. It uses same-origin Socket.IO from the host and controller pages.

### Hosting notes
- Render supports WebSockets. Its free web services can spin down after 15 minutes without inbound traffic; the first request after sleeping may take about a minute to wake the service. Keep the host connected and test before the event.
- Railway supports public HTTPS domains and WebSocket applications. Check the current account pricing/usage before deployment.
- The current app keeps sessions in server memory and is intended for one server instance. Do not enable multiple replicas for this prototype.
- The laptop and phones need internet access. They do not have to be on the same Wi-Fi.
