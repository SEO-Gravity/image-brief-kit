# Image Brief Kit by SEO-gravity.ru

**[Русский](../README.md)** · [AI assistant guide](AI.en.md) · [API costs and credits](API.en.md) · [Contributing](../CONTRIBUTING.md) · [MIT](../LICENSE)

Turn one image into a cover, a square post and a story. Adjust each crop independently and export PNGs offline. If you need a new image, build a prompt and paste it into your preferred image generator.

**Free download** · [macOS ZIP](https://github.com/SEO-Gravity/image-brief-kit/releases/latest/download/Image-Brief-Kit-macOS.zip) · [Windows ZIP](https://github.com/SEO-Gravity/image-brief-kit/releases/latest/download/Image-Brief-Kit-Windows.zip) · [HTML](https://github.com/SEO-Gravity/image-brief-kit/releases/latest/download/Image-Brief-Kit.html)

<p>
  <a href="../examples/gallery/escape.jpg"><img src="../examples/gallery/escape.jpg" width="32%" alt="Lighthouse on an Esc key"></a>
  <a href="../examples/gallery/cassette.jpg"><img src="../examples/gallery/cassette.jpg" width="32%" alt="Waterfall inside a cassette tape"></a>
  <a href="../examples/gallery/ramen.jpg"><img src="../examples/gallery/ramen.jpg" width="32%" alt="Ramen counter in a vintage monitor"></a>
</p>

[Three examples with crop settings](../examples/gallery/) · [Three crops of the demo](../examples/gallery/#demo)

Download the [lighthouse](../examples/gallery/escape.jpg) and its [settings](../examples/gallery/escape.json). Open the image, load the project, then choose **Custom size** for a 1200 × 900 crop. No key or generation required.

## Generation in 0.3.0

In [API mode](API.en.md), choose GPT Image 2.6 Flare or Sunburst, Low, Medium or High quality and one to four variants. Review the number of paid requests before sending. Four variants use four attempts. Stop an individual request or the entire batch. The provider may still charge for submitted requests.

- Pick from 33 sizes across 10 aspect ratios or enter custom dimensions. Maximum sizes include 3840 × 2160 landscape, 2160 × 3840 portrait and 2880 × 2880 square.
- The server saves each completed original as a PNG in `Pictures/Image Brief Kit/YYYY-MM-DD` under your home directory. Change the root with `IMAGE_BRIEF_OUTPUT`.
- Use the standalone HTML for prompt creation, cropping and export. API generation requires the ZIP, Node.js 22.12+ and an OpenAI API key. No package installation is required.

## Export your first PNG

1. Extract the ZIP and open `Image-Brief-Kit.html` in your browser, or open the single HTML download. Click **EN** in the header. No installation, account or key needed.
2. Click **Open image** or try the lighthouse. Pick Cover (1280 × 720), Square (1024 × 1024), Story (1080 × 1920) or Custom size.
3. Move the slider and click **Save PNG**. Save the original image and project JSON separately. To resume, open the image first, then the JSON.

Open PNG files up to 36 MiB and JPEG or WebP up to 16 MiB. All formats are limited to 16 MP and 8192 pixels per side. Keep up to seven images plus the demo in one tab. Enlarging a crop does not add detail.

## Costs

| Action | Cost |
| --- | --- |
| Compose prompts, crop and save PNGs | Free and offline. Images stay in the browser |
| Paste text into a chat | Your selected service's limits apply |
| Use the OpenAI Images API | API credits or paid balance. Requires a separate server mode and confirmation before each batch |

At an illustrative **$0.02572 per attempt**, three variants cost around **$0.077**. Reframing a saved image requires no more API calls. [Budget examples, API credits and setup](API.en.md).

## Development

Both archives include editable source. Use [Node.js](https://nodejs.org/) 22.12 or newer. No packages to install.

```sh
npm start
npm run verify
```

Open the loopback address printed by the first command. Stop with Ctrl+C before verification. Use `npm.cmd` in Windows PowerShell if needed. Verification builds the portable HTML and runs tests against a mock provider.

[Codex, Claude, Gemini and small models](AI.en.md) · [Architecture](ARCHITECTURE.md) · [Report a bug or suggest a change](https://github.com/SEO-Gravity/image-brief-kit/issues/new/choose) · [Security](../SECURITY.md)

[SEO-gravity.ru](https://seo-gravity.ru/) · [Releases](https://github.com/SEO-Gravity/image-brief-kit/releases)
