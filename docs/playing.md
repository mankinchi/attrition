# 🎮 Playing

All commands run from the repo root. pnpm runs through Node's corepack.

## First time

```
corepack pnpm install
corepack pnpm build
```

Run `build` again after any client change.

## Start the game

```
corepack pnpm start
```

Open http://localhost:3001. The server keeps running until you stop it with Ctrl+C. Rooms live in memory, so stopping the server ends every game.

## Play a friend on the same network

1. Find your PC's local address: `ipconfig`, the IPv4 address of your network adapter, for example `192.168.1.20`.
2. Your friend opens `http://192.168.1.20:3001`. Windows asks once whether Node may accept connections; allow it on private networks.
3. You press **Create a room** and send them the five-letter code; they enter it under **Play a friend**.

## Play a friend over the internet

The server has to be reachable from outside your network. Until it's deployed, a tunnel gives your local server a public address, for example Cloudflare's:

```
cloudflared tunnel --url http://localhost:3001
```

Send your friend the `https://….trycloudflare.com` address it prints. `cloudflared` is a separate install.

## Play the AI

**Play the AI** starts a game against a bot at once. Easy is greedy, Normal is the tuned bot, Hard is the tree-search bot, which thinks for about a second a move.

## Reconnecting

A refresh or dropped connection puts you back in your seat: the browser remembers your room and seat. Your opponent sees "disconnected" until you're back.

## Development

```
corepack pnpm dev:server
```

```
corepack pnpm dev:client
```

Open http://localhost:5173. The client reloads on save and talks to the server on port 3001. The server restarts on save, which drops open rooms.

## Card art

See [art.md](art.md). Images go in `packages/client/public/art/`; cards show a coloured placeholder until their image exists.
