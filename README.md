# Secured IoT Data Gateway

A gateway that sits between IoT devices and the rest of a network. A FastAPI backend collects traffic, encrypts payloads, checks data integrity and redacts sensitive data, and a Next.js dashboard shows devices, traffic and captured packets.

## Features

- **Payload encryption:** encrypt and decrypt device data with Fernet (AES-128 with HMAC), using a key derived by PBKDF2-SHA256
- **Integrity checks:** SHA-256 checksums for verifying that data was not changed in transit
- **Sensitive data redaction:** masks passwords, API keys, tokens, card numbers and email addresses in logged payloads
- **Input validation:** rejects malformed IP addresses
- **Device registry:** add, list and remove devices
- **Packet capture view:** captured packets with simple keyword flagging of suspicious payloads
- **Traffic logs and stats** shown on the dashboard

## Tech stack

**Backend:** Python 3.12, FastAPI, Pydantic, cryptography<br>
**Frontend:** Next.js, TypeScript, Tailwind CSS, shadcn/ui, Recharts

## API

| Method and path | Purpose |
|---|---|
| `GET /health` | Health check |
| `POST /logs/collect`, `GET /logs`, `DELETE /logs/clear` | Traffic logs |
| `POST /encrypt`, `POST /decrypt` | Encrypt or decrypt a payload |
| `POST /verify-integrity` | Compare data against a SHA-256 checksum |
| `POST /devices`, `GET /devices`, `GET /devices/{id}`, `DELETE /devices/{id}` | Device registry |
| `POST /packets/capture`, `GET /packets`, `GET /packets/{id}`, `DELETE /packets/clear` | Packet capture |
| `GET /stats` | Gateway statistics |
| `POST /demo/generate` | Fill the gateway with demo traffic |

On Vercel, `vercel.json` serves the frontend at `/` and the backend under `/api`.

## Run it locally

Backend:

```bash
cd backend
pip install "fastapi[standard]" cryptography pydantic
fastapi dev main.py
```

Frontend (in a second terminal):

```bash
cd frontend
npm install
npm run dev
```

## Limits

This is a learning project. Data is kept in memory, and the encryption key is derived from a fixed demo password and salt, so a real deployment would load the key from a secret store and use a database.
