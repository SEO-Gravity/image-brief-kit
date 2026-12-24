# Images API costs, credits and setup

[Русский](API.ru.md) · [Home](README.en.md) · Terms checked on December 24, 2026

The editor works offline for free. Chat tools have [separate limits](https://learn.chatgpt.com/docs/image-generation). Only direct calls from the local server in `live` mode spend API credits in this app.

## How far does a budget go?

At standard GPT-Image-2.6 [Flare](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare) / [Sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst) rates, one million input text tokens cost $5 and one million output image tokens cost $30.

**Example.** Assume 200 prompt tokens and 824 image tokens for this illustrative [calculation](https://developers.openai.com/api/docs/guides/image-generation#calculating-costs). One request costs `(200 × 5 + 824 × 30) / 1,000,000 = $0.02572`.

| Available | Attempts at $0.02572 | Finished images at 3 attempts each |
| ---: | ---: | ---: |
| $20 | 777 | 259 |
| $100 | 3,888 | 1,296 |
| $200 | 7,776 | 2,592 |
| $500 | 19,440 | 6,480 |

Token counts vary. With the same 200 input tokens and 3,000 output tokens, the estimate rises to $0.091 per request, or 1,098 attempts for $100. Local crops of the chosen result add no charges.

The app estimates cost only when the token breakdown is consistent. Check [Usage](https://platform.openai.com/usage) for actual costs. Divide total cost including rejected variants by the number of images you kept. Divide the remaining balance by that average to plan the next batch. Grant expiry and [rate limits](https://platform.openai.com/settings/organization/limits) still apply.

## Claiming credits

Under the [OpenAI terms](https://help.openai.com/en/articles/20001626-api-credits-benefit-for-eligible-chatgpt-subscriptions), the full monthly allowance is $100, $200 or $500 for eligible Pro 100, 200 or 500 plans respectively. Eligible paid Business Standard and Premium seats contribute $20 and $100 each, capped at $500 monthly per workspace, or $6,000 per year for annual prepayment. Plus and trials are excluded.

1. After seven days of paid service open [ChatGPT → Settings → Billing](https://chatgpt.com/settings/billing). Use the same email for both services. You need owner access to the subscription or Business workspace and the API organization with billing access.
2. Select [API credits](https://developers.openai.com/api/docs/guides/chatgpt-api-credits) and verify the organization name and ID. Only one organization can be linked. Unlinking forfeits unused credits. The first grant is prorated.
3. Check [Credit grants](https://platform.openai.com/settings/organization/billing/credit-grants) for the balance and expiry date. Promotional credits are used first. Purchased credits can be used next, even with Auto Recharge off. The app cannot read your balance.

Credits cover the Images API. They do not increase ChatGPT or Codex limits or cover running Codex itself with an API key.

## Generate images

Open a terminal in the extracted folder containing `package.json`. Install [Node.js](https://nodejs.org/) 22.12+ for server mode. Run `npm start` (or `npm.cmd start` in PowerShell) to try the demo at the printed address. Stop with Ctrl+C.

Create a project key in [API keys](https://platform.openai.com/api-keys) in the linked organization. Enter it only at the terminal prompt. These examples allow one attempt.

### macOS · zsh or Bash

```sh
(
  printf 'OpenAI API key: '
  IFS= read -rs OPENAI_API_KEY || exit 1
  printf '\n'
  export OPENAI_API_KEY
  IMAGE_BRIEF_LIMIT=1 npm run live
)
```

### Windows · PowerShell

```powershell
$oldLimit = $env:IMAGE_BRIEF_LIMIT
$oldKey = $env:OPENAI_API_KEY
$secret = Read-Host "OpenAI API key" -AsSecureString
try {
    $env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new("", $secret).Password
    $env:IMAGE_BRIEF_LIMIT = "1"
    npm.cmd run live
} finally {
    $env:IMAGE_BRIEF_LIMIT = $oldLimit
    $env:OPENAI_API_KEY = $oldKey
    $secret.Dispose()
    Remove-Variable oldLimit, oldKey, secret
}
```

1. Open the new address. Click **EN**, select one variant, Flare, Low and 1024 × 1024. Choose **Review request**. Verify the prompt, model, size and number of variants. Imported photos stay in your browser.
2. Confirm submission. The server saves each original PNG under `Pictures/Image Brief Kit/YYYY-MM-DD` in your home directory. Set `IMAGE_BRIEF_OUTPUT` before launch to choose a different folder. If a write fails, download the original manually. Save the project JSON separately to resume cropping later.
3. Check [Usage](https://platform.openai.com/usage) and [Credit grants](https://platform.openai.com/settings/organization/billing/credit-grants). Stop the server with Ctrl+C. For 401/403 check key permissions. For 429 check balance and rate limits.

## Batches and cancellation

For four variations, change the value of `IMAGE_BRIEF_LIMIT` from 1 to 4 in the command above, restart the server and select 4 variants. Four independent calls at the illustrative price of $0.02572 cost $0.10288 in total. Provider rate limits apply.

Stop one request or all unfinished requests. Completed files remain on disk. The server aborts the connection but the provider may bill submitted requests. The app never retries automatically. The default limit is 5 attempts per run, configurable from 1 to 1000. Failed and stopped submissions count.

## Source dimensions

Choose from 33 sizes across 10 ratios or enter custom dimensions. Both edges must be multiples of 16 up to 3840 px. Aspect ratio ranges from 1:3 to 3:1, with 655,360 to 8,294,400 total pixels. For 4K, pick 16:9 at 3840 × 2160 or 9:16 at 2160 × 3840. The largest square is 2880 × 2880. Export cropping is independent of generation.

[OpenAI size limits](https://developers.openai.com/api/docs/guides/image-generation) · [Security](../SECURITY.md)
