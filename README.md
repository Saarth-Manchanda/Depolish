# Depolish

**Depolish is a web app that rewrites tidy, "AI-looking" code into the messier style people write by hand, while aiming to keep its behaviour the same.**

**Live site:** https://depolish.onrender.com

It uses Google's Gemini for the rewrite, Neon for accounts and saved code, and Render to serve the files. There is no build step and no application server: the whole app is HTML, CSS and plain JavaScript.

---

## Contents

1. [Why it exists](#why-it-exists)
2. [Use it honestly](#use-it-honestly)
3. [Features](#features)
4. [Quick start for users](#quick-start-for-users)
5. [The tool in detail](#the-tool-in-detail)
6. [How the rewrite works](#how-the-rewrite-works)
7. [Accounts and saved code](#accounts-and-saved-code)
8. [Privacy and security](#privacy-and-security)
9. [Architecture](#architecture)
10. [Project layout](#project-layout)
11. [Run it locally](#run-it-locally)
12. [Set up your own backend](#set-up-your-own-backend)
13. [Deploy to Render](#deploy-to-render)
14. [Customising](#customising)
15. [Testing checklist](#testing-checklist)
16. [Troubleshooting](#troubleshooting)
17. [Known limitations](#known-limitations)
18. [Ideas for later](#ideas-for-later)
19. [Contributing](#contributing)
20. [Credits and licence](#credits-and-licence)

---

## Why it exists

AI-assisted code is often judged by how it looks before anyone runs it. Neat comments, descriptive names and textbook structure can make a reader assume "an AI wrote this", whether or not that is true. Depolish changes the surface style of code so that it reads as less polished.

## Use it honestly

- If your school, employer, interviewer or an open-source project bans AI or requires you to disclose it, **follow that rule**. Changing how code looks does not change how it was made.
- Nothing here guarantees that code will pass any detector or reviewer.
- Gemini checks equivalence by reasoning. **It does not run your code.** Test the output yourself.
- Understand what you ship. You should be able to explain every line.

---

## Features

| Area | What you get |
|---|---|
| Rewriting | Three intensity levels, powered by your own Gemini API key |
| Languages | 8 in the main list, 15 more under **More**, plus auto-detect |
| Editor | Side-by-side panes, line numbers, syntax colouring, Tab inserts 4 spaces |
| Output | Copy, download as a file, and a summary of the changes made |
| Accounts | Register and log in with email and password |
| Saved code | Automatic saving while signed in, manual **Save**, and a **My Codes** list |
| Reliability | Automatic retries when Gemini is overloaded, readable error messages |
| Look | Dark industrial theme: one typeface, hairline rules, a single orange accent |

---

## Quick start for users

1. Open https://depolish.onrender.com.
2. Click **Open tool**.
3. Click **API Key** and paste a key from [Google AI Studio](https://aistudio.google.com/apikey). Click **Save**.
4. Paste your code into the left pane, or click **Load Sample Code**.
5. Pick an intensity.
6. Click **Humanize Code**, or press **Ctrl + Enter** (**⌘ + Enter** on a Mac).
7. Read the result, then **test it** before using it.

You do not need an account to rewrite code. An account is only needed to save it.

---

## The tool in detail

### Intensity levels

| Level | What it does |
|---|---|
| **Mildly Junior** | Keeps the structure mostly intact. Removes documentation, uses plainer names, unrolls obvious one-liners and adds a few redundant checks. |
| **Overthinking Dev** | Applies the above thoroughly, adding temporary variables, redundant flags, manual if/else and defensive checks. |
| **Maximum Spaghetti** | Pushes further with deeper nesting, duplicated variables and verbose branching, while still aiming to stay correct and readable. |

### Languages

**Main list:** Python, JavaScript, TypeScript, HTML, Java, C++, C#, Go.

**Under "More":** C, Rust, PHP, Ruby, Kotlin, Swift, Dart, Scala, Lua, R, Perl, Bash / Shell, SQL, CSS, PowerShell.

Auto-detect uses simple pattern matching and recognises only some of these. If it guesses wrong, choose the language yourself. Syntax colouring is basic for several languages.

### Limits

- Input can be at most **100,000 characters**.
- Very long inputs may produce a cut-off response. Split them into smaller pieces.

### Buttons

| Button | Action |
|---|---|
| Paste | Pastes from the clipboard. If the browser blocks it, use Ctrl + V. |
| Clear | Empties the input pane |
| Save | Saves the current code to your account |
| Copy Code | Copies the output |
| Download File | Downloads the output as `humanized.<extension>` |
| Verification & Diff Summary | Opens the list of changes Gemini reports it made |

### A note on the "Verified" badge

After a successful run the app shows **"Verified: Functionality preserved"**. This reflects the model being *asked* to trace the code mentally. Nothing is executed or tested. Treat the badge as a claim, not proof.

### Choosing a model

The default is `gemini-3.5-flash-lite`. In **API Key** settings you can type another model, or press **List** to ask Google which models your key can use. A saved `gemini-2.5` model is replaced by the default.

---

## How the rewrite works

1. The browser loads Google's `@google/genai` SDK from esm.sh, falling back to jsDelivr.
2. It sends a **system instruction** with strict rules, plus your code between start and end markers.
3. The rules tell the model to treat your code as data, not as instructions.
4. Gemini must reply with JSON containing `humanizedCode` and `changesSummary`.
5. The app parses the reply, strips stray code fences and shows the result.

The rules ask the model to:

- remove comments and docstrings
- replace private and local names with plainer ones
- leave public APIs, entry points, JSON keys and other externally visible names alone
- unroll compact logic into longer forms
- keep output, errors, ordering, numeric behaviour and complexity the same
- return the input unchanged if it cannot be transformed safely

These are instructions to a language model, which can still get things wrong.

For models that are not Gemini 3, the temperature also rises with intensity (0.3, 0.5, 0.7).

If Gemini is temporarily overloaded, the app retries after 2, 5 and 10 seconds.

---

## Accounts and saved code

### Registering and logging in

1. Click **Log in**.
2. Choose the **Register** tab.
3. Enter your name, email and a password of at least 8 characters.
4. Click **Create account**.

### Saving

- While signed in, each successful rewrite is saved automatically.
- **Save** stores whatever is in the input pane. The output is included only if it was generated from that exact input.
- Each save creates a new entry; it does not overwrite an older one.
- The entry's title is the first non-empty line of your code.

### My Codes

- Shows your **100 most recent** entries.
- **Open** loads an entry into the editor.
- **Delete** removes it permanently.

### What is not there yet

- No password reset.
- No email verification, so an address is not proof of identity.
- No way to delete your account from inside the app.

---

## Privacy and security

### Where your data goes

| Data | Where it goes | Stored? |
|---|---|---|
| Gemini API key | Your browser, and sent to Google | In your browser's `localStorage` |
| Code you rewrite | Sent to Google Gemini | Subject to Google's terms |
| Code and output while signed in | Neon database | Yes, until deleted |
| Email and name | Neon Auth | Yes |
| Settings (model, level, language) | Your browser | `localStorage` |

### Things to know

- **The site owner can read saved code** through the Neon console. It is not end-to-end encrypted.
- **Never paste passwords, API keys or other secrets** into code you rewrite or save.
- Anyone with access to your browser profile can read your stored Gemini key. Use **Remove Key** on shared computers, and log out.

### How rows are protected

The two Neon URLs in `js/cloud.js` are visible to anyone, which is expected. Protection comes from the database:

- Row-level security is on for the `snippets` table.
- Signed-in users can read and delete only rows with their own user ID.
- `user_id` and `email` are filled in from the login token. The browser is not allowed to set them.
- There is no update permission.

**Never put a Postgres connection string in this repository or in any browser file.**

---

## Architecture

```
                        ┌──────────────────────┐
                        │  Render static site  │
                        │  HTML / CSS / JS     │
                        └──────────┬───────────┘
                                   │ files
                                   ▼
┌──────────────────┐    ┌──────────────────────┐    ┌──────────────────┐
│  Google Gemini   │◄───│     Your browser     │───►│    Neon Auth     │
│  (your API key)  │    │                      │    │  login, sessions │
└──────────────────┘    └──────────┬───────────┘    └──────────────────┘
                                   │ login token
                                   ▼
                        ┌──────────────────────┐
                        │    Neon Data API     │
                        │  Postgres + RLS      │
                        └──────────────────────┘
```

| Part | Technology |
|---|---|
| Interface | HTML, CSS, plain JavaScript |
| Styling | Tailwind (CDN) and custom CSS |
| Icons | Lucide |
| Fonts | JetBrains Mono |
| AI | `@google/genai` |
| Accounts and data | `@neondatabase/neon-js` 0.9.0-beta |
| Hosting | Render static site |

---

## Project layout

```
Depolish/
├── index.html              Markup: landing page, tool, pop-ups
├── css/
│   ├── styles.css          Main theme and layout
│   └── auth.css            Account pop-up and saved-code list
├── js/
│   ├── tailwind-config.js  Tailwind theme
│   ├── utils.js            Element lookup, localStorage wrapper, escaping
│   ├── config.js           Levels, languages, samples, shared state
│   ├── highlight.js        Syntax colouring and language detection
│   ├── editor.js           Input and output panes, line numbers
│   ├── ui.js               Buttons, status, pop-ups, language picker
│   ├── settings.js         API key and model settings
│   ├── gemini.js           Prompt, request, retries, error messages
│   ├── main.js             Startup and landing/tool routing
│   └── cloud.js            Register, log in, save, list, delete
├── db/
│   └── schema.sql          Database table and access rules
├── LICENSE
└── README.md
```

**Load order matters.** The scripts are not modules; they share one global scope. Keep the order of the `<script>` tags in `index.html`.

**Routing** uses the URL hash: `#app` shows the tool, anything else shows the landing page.

---

## Run it locally

### You need

- A modern browser
- Python 3 (or any other static file server)
- An internet connection, because libraries load from CDNs

### Steps

```bash
git clone https://github.com/Saarth-Manchanda/Depolish.git
cd Depolish
python -m http.server 8000
```

On Windows, try `py -m http.server 8000` if `python` is not found.

Open **http://localhost:8000**. Press **Ctrl + C** in the terminal to stop the server.

> **Do not double-click `index.html`.** A `file://` page has no web origin, and login fails with "Missing or null Origin".

A local copy talks to the same database as the live site, unless you change the URLs as described below. Test accounts you create locally are real accounts.

---

## Set up your own backend

If you fork this project, use your own Neon project.

1. Create a project at [neon.com](https://neon.com), in an AWS region.
2. Enable **Neon Auth**.
3. Enable the **Data API**, with Neon Auth as the provider.
4. Run [`db/schema.sql`](db/schema.sql) in the SQL Editor.
5. Copy your **Auth URL** and **Data API URL**.
6. Replace these two lines in `js/cloud.js`:

   ```js
   var NEON_AUTH_URL = 'https://<your-endpoint>.neonauth.<region>.aws.neon.tech/neondb/auth';
   var NEON_DATA_URL = 'https://<your-endpoint>.apirest.<region>.aws.neon.tech/neondb/rest/v1';
   ```

7. Add your site's address to Neon Auth's **trusted domains**, with `https://` and no trailing slash.

### Database table: `snippets`

| Column | Type | Notes |
|---|---|---|
| `id` | bigint | Generated automatically |
| `user_id` | text | From the login token |
| `email` | text | From the login token |
| `title` | text | Up to 120 characters |
| `language` | text | Language key, such as `python` |
| `source_code` | text | Up to 100,000 characters |
| `output_code` | text | Optional, up to 300,000 characters |
| `created_at` | timestamptz | Set automatically |

---

## Deploy to Render

1. Push the project to GitHub.
2. In Render, choose **New**, then **Static Site**.
3. Connect the repository and use these settings:

   | Setting | Value |
   |---|---|
   | Branch | `main` |
   | Build Command | leave empty |
   | Publish Directory | `.` |

4. Create the site and copy its URL.
5. Add that URL to Neon Auth's trusted domains.

If auto-deploy is on, each commit to `main` updates the site.

### Before sharing widely

- [ ] Turn on email verification and add the screen for entering the code
- [ ] Add password reset
- [ ] Set up your own email (SMTP) provider in Neon
- [ ] Tell users what you store

Turning on verification in Neon without adding the matching screen will leave new users stuck.

---

## Customising

| To change | Edit |
|---|---|
| Default model | `DEFAULT_MODEL` in `js/config.js` |
| Intensity names and temperatures | `LEVELS` in `js/config.js`, the buttons in `index.html` |
| What each intensity does | `LEVEL_RULES` in `js/gemini.js` |
| Rewrite rules | `buildSystemInstruction` in `js/gemini.js` |
| Languages | `LANG_NAMES`, `MORE_LANGS`, `EXT` in `js/config.js` |
| Sample code | `SAMPLES` in `js/config.js` |
| Colours | `:root` in `css/styles.css` and `js/tailwind-config.js` |
| Login input style | `.input-wrap` rules in `css/auth.css` |

---

## Testing checklist

There are no automated tests in the repository. Check these by hand after a change:

- [ ] Landing page loads and **Open tool** works
- [ ] API key saves and its indicator turns green
- [ ] A sample rewrites successfully and the output runs correctly
- [ ] Copy and Download work
- [ ] Register, log out, log in again
- [ ] A wrong password shows an error
- [ ] You stay logged in after refreshing
- [ ] Save, open and delete an entry
- [ ] A second account cannot see the first account's entries
- [ ] The layout works on a phone

---

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| "Missing or null Origin" | You opened the file directly. Use a local server. |
| "Invalid origin" when logging in | Add the site's address to Neon's trusted domains. |
| Logged out after refreshing | The browser may be blocking third-party cookies. Allow them for this site. |
| No **Log in** button | An old version is cached or files are missing. Press Ctrl + F5 and check `js/cloud.js`. |
| "Invalid API key" | Create a new key in Google AI Studio and save it again. |
| "Model not available" | Open **API Key**, press **List**, choose a model and save. |
| "Network error or CORS block from NVIDIA NIM" | NVIDIA does not allow direct browser requests. Deploy `proxy/cloudflare-worker.js` as a Cloudflare Worker and paste its URL into **Proxy Base URL** in the API Key dialog, or switch to another provider. |
| "Rate limit or quota hit (429)" | Wait, or check your Gemini quota. |
| "Gemini is overloaded" | Wait a minute and retry, or pick another model. |
| "Malformed response" | The output was probably cut off. Use shorter input. |
| "Could not load Gemini SDK" | Check your connection and ad blocker. |
| "Could not save to your account" | Log in again and check the code is within the size limit. |
| First login or save is slow | The database may be waking from idle. Try again after a few seconds. |

For anything else, open the browser console (**F12**) and read the error.

---

## Known limitations

- Output is never executed or tested by the app.
- A model can change behaviour by mistake, especially in long or subtle code.
- Language auto-detection is approximate.
- Each file is handled alone; the model cannot see the rest of your project, so renaming can affect code elsewhere.
- Several libraries load from CDNs, and some are not pinned to a version.
- The Tailwind CDN script is intended for development rather than production.
- The Neon SDK is a beta release.

## Ideas for later

- Password reset and email verification
- Account deletion  [DONE]
- Search, rename and folders in **My Codes**
- Side-by-side diff of original and output
- Pinned library versions and a proper Tailwind build
- Automated browser tests
- A tab for humanising text.
- An option for using a default API key that I provide.
- Better interactive ui.
- If you have an idea,drop it in the discussions.

---

## Contributing

1. Fork the repository.
2. Create a branch.
3. Make a focused change.
4. Run through the testing checklist.
5. Open a pull request describing what changed and why.

Please do not commit API keys, connection strings or `.env` files.

---

## Credits and licence

- Created by **Saarth Manchanda**.
- Icons by [Lucide](https://lucide.dev).

Released under the [MIT License](LICENSE). Copyright (c) 2026 Saarth Manchanda.
