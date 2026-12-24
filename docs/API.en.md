# Images API costs, credits and setup

[Русский](API.ru.md) · [Home](README.en.md) · Terms checked on December 24, 2026

The editor works offline for free. Chat tools have [separate limits](https://learn.chatgpt.com/docs/image-generation). Only direct calls from the local server in `live` mode spend API credits in this app.

## How far does a budget go?

At standard GPT-Image-2.6 [Flare](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare) / [Sunburst](https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst) rates, one million input text tokens cost $5 and one million output image tokens cost $30.

**Example.** Assume 200 prompt tokens and the 824 image tokens shown in the [OpenAI](https://developers.openai.com/api/docs/guides/image-generation#calculating-costs) calculator example. One request costs `(200 × 5 + 824 × 30) / 1,000,000 = $0.02572`.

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

## Send one request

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

1. Open the new address. Click **EN**, select Flare and low, then **Review request**. Only the prompt and parameters will be sent.
2. **Send one request** generates a single 1024 × 1024 PNG. Save the original. Check [Usage](https://platform.openai.com/usage) and [Credit grants](https://platform.openai.com/settings/organization/billing/credit-grants). Stop with Ctrl+C.
3. Check costs before retrying after a timeout. For 401/403, check key permissions. For 429, check balance and rate limits.

The default limit is five attempts per server run. Set `IMAGE_BRIEF_LIMIT` to an integer from 1 to 1000 to change it. Failed submissions count. This limits requests, not dollars. [Security](../SECURITY.md).
