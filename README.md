# Wavvy

A music streaming web app — trending tracks, artist pages, playlists,
synced lyrics and an AI song finder.

Live: https://wavvyapp.vercel.app

## Features

- Trending tracks, mood collections and artist profiles with follow
- Ask Wavvy AI: search a song by name + artist, preview it, add it to the library
- User accounts, playlists, liked songs and listening history
- Synced lyrics, resume playback where you left off, media-session controls
- Admin panel (songs, requests, users, artists, playlists) with full edit/delete
- Installable PWA, offline app shell, offline downloads for uploaded audio
- Accent colour themes

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, GSAP, Vercel Blob for
metadata, ImageKit for uploaded audio/covers, Groq for song classification.

## Run locally

```bash
npm install
npm run dev
```

Environment variables (set in Vercel, never committed): `ADMIN_EMAIL`,
`ADMIN_PASSWORD`, `BLOB_READ_WRITE_TOKEN`, `IMAGEKIT_PUBLIC_KEY`,
`IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, `GROQ_API_KEY`.

Note: public icons and `keepalive.wav` are binary assets kept in the
deployment; this repository snapshot contains the source code.
