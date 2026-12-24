# Working with AI assistants

[Русский](../AI.md) · [Editor](README.en.md) · [Costs](API.en.md)

### Make an image

Send this to Claude, Gemini, ChatGPT, Codex or a small local model. Replace the topic in brackets. A text-only chat is enough.

```text
Topic: [a bicycle repair shop in winter].
Describe one scene in exactly two lines.
Subject: one object in the center and its surroundings.
Details: two colors and the direction of light.
No lettering. Description only, no code or tools.
```

Click **EN**. Paste the first line into **Subject** and the second into **Color, light and details**. Pick a style and click **Copy prompt**. Paste it into a service that can generate images. Save the image and open it in the editor. If you already have an image, start there.

### Change the editor

Open a copy or branch of the extracted project in Codex, Claude Code or another coding assistant with file access. Try this small change.

```text
Add «Акварель» / “Watercolor” to styles and englishStyles in web/core.mjs.
Keep existing keys and the JSON format. Add one test covering both languages.
Do not read secrets, install packages, call APIs or start live mode.
Rebuild with npm run verify. Show changed files and test results.
Do not commit or push.
```

For a small text model, share just the two style dictionaries and ask for two new entries. Review any patch before applying it. Rebuild, open the HTML and select the new style in both languages to compare the prompts.

**Keep keys, .env files, private photos and real project JSON out of chat.** Prompt handoff works by copy and paste. The only direct API adapter is for OpenAI.
