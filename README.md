### Prompt Monitor (MV3)

Detect and anonymise email addresses in ChatGPT prompts before they are sent. The request is intercepted, scanned, and only proceeds after your choice.

### Features

- Intercepts ChatGPT POST requests by patching `window.fetch` in the page main world
- Scans payloads in the background service worker using a regex for emails
- Anonymises matches as `[EMAIL_ADDRESS]`
- Single modal with two tabs: Issues Found and History
- 24‑hour per‑email dismissal; dismissed emails don’t trigger the modal
- History persists in extension storage

### Flow

1. A ChatGPT POST is intercepted and its textual body is read.
2. The background scans the payload, applies anonymisation to non‑dismissed emails, and returns results.
3. If active emails are found, the modal opens. You can Mask and Send or Cancel. If none are active, the request proceeds automatically.

### Build

Requirements: Node 18+, pnpm

```
pnpm i
pnpm build
```

Development (watch builds for all targets):

```
pnpm dev
```

### Load (Chromium)

1. Go to chrome://extensions
2. Enable Developer mode
3. Load unpacked → select the `dist/` directory

### Paths

- Injected: `src/injected/mainWorld.ts`
- Content/UI: `src/content/index.tsx`, `src/content/ui.tsx`
- Background: `src/background/index.ts`, `src/background/handlers.ts`
- Types/Services/Constants: `src/types`, `src/services`, `src/constants`
