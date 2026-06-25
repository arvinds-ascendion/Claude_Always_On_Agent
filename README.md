# GitHub PR Cost Analyzer 📊

A webhook-driven tool that analyzes GitHub pull requests and estimates the API cost impact of proposed changes. Helps teams make cost-aware decisions about LLM integrations and API usage patterns.

## Features

✨ **Real-time PR Analysis** — Automatically analyzes PRs when opened or updated
💰 **Cost Estimation** — Calculates daily/monthly cost impacts based on code patterns
🔍 **Pattern Detection** — Identifies LLM calls, context expansion, caching, batching, etc.
💡 **Smart Recommendations** — Suggests cost optimization strategies
📝 **Automated Comments** — Posts detailed cost analysis directly to PRs

## Architecture

```
GitHub PR Event
      ↓
   Webhook Listener (Express)
      ↓
   Signature Verification
      ↓
   Fetch PR Diff (GitHub API)
      ↓
   Analyze Diff (Pattern Detection)
      ↓
   Calculate Cost Impact
      ↓
   Generate Report & Post Comment
```

### Core Modules

- **server.js** — Express webhook listener and main orchestration
- **analyzer.js** — Detects cost-impacting patterns in diffs
- **costCalculator.js** — Estimates financial impact using Claude API pricing
- **github.js** — GitHub API integration for fetching diffs and posting comments

## Cost Estimation Model

The analyzer detects these patterns:

| Pattern | Impact | Factor |
|---------|--------|--------|
| LLM API Calls | +$0.50/call | New Claude/OpenAI calls |
| Context Expansion | +$0.20 | Larger system prompts |
| Embedding Calls | +$0.10 | New embedding operations |
| Batch Processing | -$0.15 | Reduces overhead |
| Caching | -$0.30 | Eliminates repeated calls |
| Rate Limiting | -$0.10 | Prevents runaway costs |

### Pricing Reference (Per Million Tokens)

```
Claude 3 Opus:  $15 input / $75 output
Claude 3 Sonnet: $3 input / $15 output
Claude 3 Haiku:  $0.25 input / $1.25 output
```

## Setup

### Prerequisites

- Node.js 16+
- GitHub repository with webhook access
- GitHub Personal Access Token (PAT)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:
- `GITHUB_TOKEN`: Create a PAT at https://github.com/settings/tokens (needs `repo` scope)
- `WEBHOOK_SECRET`: Create a secure random string (used for signature verification)
- `PORT`: Server port (default: 3000)

### 3. Deploy or Run Locally

**Local Development:**
```bash
npm run dev  # Uses nodemon for auto-reload
```

**Production:**
```bash
npm start
```

### 4. Configure GitHub Webhook

1. Go to your repository → Settings → Webhooks → Add webhook
2. Set **Payload URL** to your server (e.g., `https://your-domain.com/webhook`)
3. Set **Content type** to `application/json`
4. Set **Secret** to the same value as `WEBHOOK_SECRET` in `.env`
5. Select events: **Pull requests**
6. Check "Active"

**For Local Development:**
Use [ngrok](https://ngrok.com/) to expose localhost:

```bash
ngrok http 3000
```

Then use the ngrok URL in your webhook configuration.

## Usage Example

Once configured, create or update a PR in your repository:

1. **PR opened/updated** → Webhook fires
2. **Cost Analyzer** → Examines diff automatically
3. **PR Comment Posted** → Shows cost impact and recommendations

Example PR comment output:

```
📈 Cost Impact Analysis

**Estimated Daily Cost Change:** +$2.30
**Estimated Monthly Cost Change:** +$69.00

**Changes Detected:**
- Lines Added: 125
- Lines Removed: 23
- Files Modified: 3

**Token Usage Estimate:**
- Estimated Added Tokens: 2500
- Estimated Removed Tokens: 0
- Net Token Change: +2500

**Recommendations:**
1. ⚠️ High number of API calls detected. Consider request batching or caching strategies.
2. 📝 System context/prompts are expanding. Review for unnecessary verbosity.
3. 💾 No caching detected. Consider Redis or in-memory caching for repeated requests.
```

## Pattern Detection Examples

### Detected as Cost-Increasing ⬆️

```python
# New LLM API call
response = client.messages.create(
    model="claude-opus",
    max_tokens=1024,
    system="You are a helpful assistant"
)

# Context expansion
system_prompt = """
You are an expert assistant with deep knowledge of...
[200+ lines of context]
"""

# Batch of API calls
for item in large_list:
    result = client.messages.create(...)  # No caching
```

### Detected as Cost-Saving ⬇️

```python
# Caching strategy
@lru_cache(maxsize=128)
def get_cached_response(query):
    return client.messages.create(...)

# Batch processing
results = client.messages.batch_create(
    requests=[...],  # Multiple requests in one call
)

# Rate limiting
rate_limiter.wait()
response = client.messages.create(...)
```

## Educational Value

This project teaches:

1. **Cost-Aware Development** — Understanding API economics
2. **Webhook Integration** — Building GitHub integrations
3. **Diff Analysis** — Parsing and understanding code changes
4. **API Pricing Models** — How token-based pricing works
5. **Automation** — Reducing manual code review overhead

## Extending the Analyzer

### Add Custom Cost Patterns

Edit `analyzer.js` to detect more patterns:

```javascript
// Detect streaming responses (lower cost)
if (/stream|streaming|event.*stream/i.test(content)) {
  patterns.streaming++;
}
```

Then add a factor in `costCalculator.js`:

```javascript
costPatterns.streaming > 0 ? (dailyCostChange -= 0.05) : null;
```

### Integrate with Real Token Counters

Use `js-tiktoken` to count actual tokens:

```bash
npm install js-tiktoken
```

```javascript
const { encoding_for_model } = require('js-tiktoken');
const enc = encoding_for_model('gpt-3.5-turbo');
const tokens = enc.encode(text).length;
```

## Troubleshooting

### Webhook not triggering?

1. Check webhook logs in GitHub Settings
2. Verify `WEBHOOK_SECRET` matches
3. Confirm server is accessible at the webhook URL
4. Check server logs: `npm run dev`

### Comments not posting?

1. Verify `GITHUB_TOKEN` has `repo` scope
2. Check the token hasn't expired
3. Review GitHub API rate limits (60 requests/hour for authenticated requests)

### Cost estimates seem off?

1. Review detected patterns in console logs
2. Adjust heuristic factors in `costCalculator.js`
3. Consider token counting library for accuracy

## Future Enhancements

- [ ] Token counting with `js-tiktoken` for accuracy
- [ ] Support for other LLM providers (OpenAI, Anthropic, Google)
- [ ] Historical cost tracking and trends
- [ ] Cost forecasting for different deployment scenarios
- [ ] Integration with actual API usage analytics
- [ ] Machine learning-based cost predictions
- [ ] Slack notifications for high-impact PRs
- [ ] Cost budgets and alerts per team/project

## License

MIT

## Contributing

Issues and PRs welcome! This is an educational project designed to teach cost-aware development patterns.
