# Task: Merge two projects into one Trove app

## Folders

- Folder A: C:\Users\User\Downloads\trove-design
  The reference for THEMES, visual language and MORPHING. I love how the
  themes feel and how the page transforms between them.
- Folder B: C:\Users\User\Downloads\trove
  The reference for the PRODUCT IDEA, user flows and content. It also has
  themes I like.
- Output: C:\Users\User\Documents\trove-app
  Do not edit, move or delete anything in Folder A or Folder B.

## Product

Trove is a year-end wishing and note-dropping platform for the close of 2026
and the move into 2027. It is like dearyou.space or anonymous message apps,
but far more interactive, tactile and well animated. A user claims a personal
link, picks a "ritual" theme, shares it on WhatsApp Status, Instagram, X or
TikTok, and friends leave wishes, memories, playful notes or anonymous
messages.

## Step 1: Audit and plan, then STOP

Read both codebases and run them. Then tell me:

- the stack, screens, components and themes in each
- how Folder A's morphing works and how reusable it is
- which should be the technical base, or whether a fresh structure is cleaner
- exactly what you will take from A and from B, including every theme
- conflicts (tokens, fonts, routing, state, dependencies) and how to fix them
- your plan for the server, share cards, link previews and Spotify
  Do not write code until I approve the plan.

## Step 2: Merge rules

- Use B's flows and structure, with A's theme system and morphing across all
  screens. Unify them into one codebase; do not bolt them together.
- One data model and one theme contract (tokens, layout, message object,
  animations). Adding a theme must not mean rewriting screens.
- Themes change layout and interaction, not only colours. Planned themes:
  Lanterns, Sealed Mail, 2026 Receipt, Scratch-Off, Mixtape/Cassette. Keep
  other good themes from either folder.
- Borrow section layout and hierarchy ideas from the attached image.

## Features (working in every theme)

1. No sign-in required to claim a link, pick a theme or manage messages.
   Sign-in is optional. Guests get a private recovery link.
2. A personal shareable link with copy and share buttons.
3. Visitors send a wish, memory or note anonymously, with a name, or
   anonymously with an optional clue (hint, nickname or emoji).
4. A separate "Recommend a Spotify playlist" section: visitors paste a link
   and add a short note; the owner sees playable embeds.
5. A private owner inbox with delete, report and a playful reveal animation
   when opening a message.
6. Turn any message into a themed image card with the owner's link: 1080x1920
   for Stories and Status, 1080x1080 for posts and X.
7. Attractive link previews, with Open Graph and X card tags served per link.

## Technical constraints

- React, TypeScript, Vite, Tailwind v4, GSAP, View Transitions, Zustand,
  TanStack Query. Backend in Go.
- Messages and playlists must be saved on a server so owners receive them from
  any device. Use local storage only for drafts, preferences and the guest's
  private key.
- Put data behind a typed API interface, with a mock until the API is ready.
- Basic abuse protection: length limits and rate limiting.
- Mobile first, smooth on mid-range Android, lazy-load theme assets, respect
  reduced motion.
