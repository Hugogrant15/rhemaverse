
import { networkInterfaces } from 'os';
import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import cors from 'cors';
import dotenv from 'dotenv';
import { parseScriptureFromTranscript } from './parser/scriptureNlp';
import { createMediaRouter } from './media/mediaRoutes';
import { ensureMediaDirs } from './media/mediaLibrary';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(createMediaRouter());

const port = process.env.PORT || 8080;
const server = createServer(app);
const wss = new WebSocketServer({ server });

// This computer's addresses on the church network, so the console can show other computers what to open
app.get('/api/network', (req, res) => {
  const addresses = Object.values(networkInterfaces())
    .flat()
    .filter((a): a is NonNullable<typeof a> => Boolean(a && a.family === 'IPv4' && !a.internal))
    .map((a) => a.address);
  res.json({ addresses });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'RhemaVerse Gateway', version: '1.0.0' });
});

// Each window joins a room (from ws://host:8080/?room=…; default "main") and only hears its own room —
// a rehearsal, or an automated test, never reaches the live service's screens
const roomOf = new WeakMap<WebSocket, string>();

wss.on('connection', (ws, req) => {
  const room = new URL(req.url ?? '/', 'http://localhost').searchParams.get('room') || 'main';
  roomOf.set(ws, room);
  console.log(`Client connected to RhemaVerse WebSocket (room "${room}")`);

  ws.on('message', (message) => {
    try {
      const rawString = typeof message === 'string' ? message : message.toString();
      const data = JSON.parse(rawString);

      if (data.type === 'TRANSCRIPT_DEBUG') {
        const scripture = parseScriptureFromTranscript(data.payload);
        if (scripture) {
          ws.send(JSON.stringify({ type: 'SCRIPTURE_DETECTED', payload: scripture }));
        }
      } else if (data.type === 'BROADCAST_STATE' || data.type === 'REQUEST_STATE' || data.type === 'CHANNEL') {
        // Relay to every other window (consoles, projectors, the pastor's laptop, OBS). The sender's
        // stamp ({from, seq, sentAt}) travels with it so receivers can drop stale duplicates.
        const relayed = JSON.stringify(data.type === 'BROADCAST_STATE' ? { ...data, type: 'UPDATE_STATE' } : data);
        wss.clients.forEach((client) => {
          if (client !== ws && client.readyState === WebSocket.OPEN && roomOf.get(client) === room) {
            client.send(relayed);
          }
        });
      }
    } catch (err) {
      console.error('WS Error:', err);
    }
  });

  ws.on('close', () => console.log('Client disconnected'));
});

ensureMediaDirs()
  .then(() => {
    server.listen(port, () => {
      console.log(`⚡ RhemaVerse Server listening on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Could not create the media folder:', err);
    process.exit(1);
  });
