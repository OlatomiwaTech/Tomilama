# Tomilama

Tomilama is a small, real-time chat app for talking with people by username. It has direct and group conversations, message history, unread counts, photo messages and statuses, profile pictures, online presence, and one-to-one or group audio/video calls.

## Run locally

Requirements: Node.js 22.13 or newer (the server uses Node's built-in SQLite support).

In one terminal:

```powershell
cd backend-server
npm install
npm run dev
```

In another terminal:

```powershell
cd frontend-client
npm install
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`) and create an account. Create another account in a separate browser profile to test live chats and calls.

The server stores accounts, conversations, messages, sessions, and statuses in `backend-server/data/tomilama.sqlite`. Set `DATABASE_PATH` to use another file. Set `FRONTEND_ORIGINS` to a comma-separated list when the frontend is served from a different origin.

## What works

- Account registration, sign-in, and sign-out.
- Username search and direct conversations.
- Group creation, adding members, saved messages, unread counts, and live message delivery with Socket.IO.
- Text and photo status updates shared with registered users and automatically hidden after 24 hours.
- Photo sharing in chats, profile picture uploads, image previews, and full-size photo viewing. Images are resized in the browser and limited to 5 MB on the server.
- Incoming and outgoing audio/video calls, including group calls, using browser WebRTC.
- An optional, original two-note notification chime. It is not a copy of WhatsApp's sound; browser sound permissions must be unlocked by user interaction.

Messages, images, and statuses are stored server-side; this app does **not** provide end-to-end encryption or contact-only status privacy. Call media is peer-to-peer and is not stored. Calls use a public STUN server for connection setup; production deployments need a properly secured TURN service for reliable calls across restrictive networks, HTTPS, and operational security review.
