# Advanced Usage Guide

Extending and customizing the GitHub PR Cost Analyzer for your specific needs.

## Custom Cost Patterns

### Adding Pattern Detection

Edit `analyzer.js` to detect custom patterns:

```javascript
function analyzeAddedLine(line, patterns) {
  const content = line.substring(1);

  // Existing patterns...

  // NEW: Detect WebSockets (continuous API usage)
  if (/websocket|ws\.on|socket\.emit|\.on\(['"]message/i.test(content)) {
    patterns.websocketUsage++;
  }

  // NEW: Detect async/await chains (potential multiple calls)
  if (/async|await.*api|Promise\.all.*fetch/i.test(content)) {
    patterns.asyncChains++;
  }

  // NEW: Detect middleware/interceptors
  if (/middleware|interceptor|beforeCreate|afterCreate/i.test(content)) {
    patterns.middleware++;
  }
}
```

### Adding Cost Factors

Update `costCalculator.js`:

```javascript
const COST_FACTORS = {
  // ... existing factors ...
  websocketUsage: 0.75,      // $0.75 per WebSocket connection
  asyncChains: 0.25,         // $0.25 per async chain
  middleware: -0.05          // -$0.05 savings from request batching
};

function calculateCostImpact(analysis) {
  // ... existing code ...

  // Add new factors
  if (costPatterns.websocketUsage) {
    dailyCostChange += costPatterns.websocketUsage * COST_FACTORS.websocketUsage;
  }

  if (costPatterns.asyncChains) {
    dailyCostChange += costPatterns.asyncChains * COST_FACTORS.asyncChains;
  }

  // ... rest of function ...
}
```

---

## Integration with Real Token Counters

### Using js-tiktoken

```bash
npm install js-tiktoken
```

Create `tokenCounter.js`:

```javascript
const { encoding_for_model } = require('js-tiktoken');

const encoders = {
  'gpt-3.5-turbo': encoding_for_model('gpt-3.5-turbo'),
  'gpt-4': encoding_for_model('gpt-4'),
};

function countTokens(text, model = 'gpt-3.5-turbo') {
  const encoder = encoders[model];
  if (!encoder) throw new Error(`Unknown model: ${model}`);
  
  return encoder.encode(text).length;
}

module.exports = { countTokens };
```

Update `analyzer.js` to count real tokens:

```javascript
const { countTokens } = require('./tokenCounter');

function analyzeAddedLine(line, patterns) {
  // ... existing code ...

  // Count actual tokens in new code
  const lineTokens = countTokens(content);
  patterns.totalTokensAdded += lineTokens;
}
```

---

## Multi-LLM Provider Support

### Supporting Multiple Providers

Create `providers.js`:

```javascript
const PROVIDERS = {
  anthropic: {
    models: {
      'claude-opus': { input: 15, output: 75 },
      'claude-sonnet': { input: 3, output: 15 },
      'claude-haiku': { input: 0.25, output: 1.25 }
    },
    patterns: ['claude', 'anthropic', 'client.messages']
  },
  openai: {
    models: {
      'gpt-4': { input: 0.03, output: 0.06 },
      'gpt-3.5-turbo': { input: 0.0005, output: 0.0015 }
    },
    patterns: ['openai', 'ChatOpenAI', 'chat.completions']
  },
  google: {
    models: {
      'palm-2': { input: 0.0005, output: 0.001 },
      'gemini-pro': { input: 0.0005, output: 0.0015 }
    },
    patterns: ['google', 'palm', 'gemini', 'genai']
  }
};

function detectProvider(diffText) {
  const providers = [];
  
  for (const [name, config] of Object.entries(PROVIDERS)) {
    for (const pattern of config.patterns) {
      if (new RegExp(pattern, 'i').test(diffText)) {
        providers.push(name);
        break;
      }
    }
  }
  
  return providers;
}

module.exports = { PROVIDERS, detectProvider };
```

Update `costCalculator.js`:

```javascript
const { PROVIDERS, detectProvider } = require('./providers');

function calculateCostImpact(analysis, detectedProviders = ['anthropic']) {
  let dailyCostChange = 0;

  for (const provider of detectedProviders) {
    const config = PROVIDERS[provider];
    
    if (provider === 'openai') {
      // OpenAI-specific cost calculation
      const gpt4Cost = (2000 * config.models['gpt-4'].input) / 1000000;
      dailyCostChange += analysis.costPatterns.llmCalls * gpt4Cost;
    } else if (provider === 'anthropic') {
      // Anthropic-specific calculation
      const sonnetCost = 
        (2000 * config.models['claude-sonnet'].input + 
         500 * config.models['claude-sonnet'].output) / 1000000;
      dailyCostChange += analysis.costPatterns.llmCalls * sonnetCost;
    }
  }

  // ... rest of calculation ...
}
```

---

## Historical Cost Tracking

### Storing Cost Data

```bash
npm install mongoose
```

Create `models/CostAnalysis.js`:

```javascript
const mongoose = require('mongoose');

const costAnalysisSchema = new mongoose.Schema({
  owner: String,
  repo: String,
  prNumber: Number,
  prTitle: String,
  dailyCostChange: Number,
  monthlyCostChange: Number,
  patterns: Object,
  merged: Boolean,
  createdAt: { type: Date, default: Date.now },
  mergedAt: Date
});

module.exports = mongoose.model('CostAnalysis', costAnalysisSchema);
```

Update `server.js`:

```javascript
const mongoose = require('mongoose');
const CostAnalysis = require('./models/CostAnalysis');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URL);

// Save analysis after posting comment
const analysis = new CostAnalysis({
  owner,
  repo,
  prNumber,
  prTitle: pr.title,
  dailyCostChange: costImpact.dailyCostChange,
  monthlyCostChange: costImpact.monthlyCostChange,
  patterns: costImpact.patterns
});

await analysis.save();
```

---

## Cost Budgeting

### Enforce Cost Limits

Add `budgetChecker.js`:

```javascript
const TEAM_BUDGETS = {
  daily: 500,      // $500/day
  monthly: 10000,  // $10K/month
  annual: 100000   // $100K/year
};

async function checkCostBudget(costImpact, timeframe = 'daily') {
  const limit = TEAM_BUDGETS[timeframe];
  const cost = costImpact[`${timeframe}CostChange`];

  if (cost > limit) {
    return {
      exceeded: true,
      limit,
      cost,
      message: `⚠️ Cost exceeds ${timeframe} budget by $${(cost - limit).toFixed(2)}`
    };
  }

  return { exceeded: false };
}

module.exports = { checkCostBudget, TEAM_BUDGETS };
```

Use in `server.js`:

```javascript
const { checkCostBudget } = require('./budgetChecker');

const budgetCheck = await checkCostBudget(costImpact, 'daily');
if (budgetCheck.exceeded) {
  comment += `\n\n${budgetCheck.message}`;
  // Could also block merge with GitHub status check
}
```

---

## Automated Optimization Suggestions

### AI-Generated Recommendations

```bash
npm install axios
```

Create `optimizer.js`:

```javascript
const axios = require('axios');

async function getOptimizationSuggestions(analysis, code) {
  // Use Claude to suggest optimizations
  const response = await axios.post(
    'https://api.anthropic.com/v1/messages',
    {
      model: 'claude-3-sonnet',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `Given this code change that adds ${analysis.costPatterns.llmCalls} API calls,
          suggest 3 specific optimizations to reduce costs:
          
          \`\`\`
          ${code}
          \`\`\`
          
          Focus on: caching, batch processing, model selection, context optimization.`
        }
      ]
    },
    {
      headers: {
        'anthropic-version': '2023-06-01',
        'x-api-key': process.env.ANTHROPIC_API_KEY
      }
    }
  );

  return response.data.content[0].text;
}

module.exports = { getOptimizationSuggestions };
```

---

## Slack Notifications

### Send alerts to Slack

```bash
npm install @slack/web-api
```

Create `slack.js`:

```javascript
const { WebClient } = require('@slack/web-api');

const slack = new WebClient(process.env.SLACK_BOT_TOKEN);

async function notifySlack(channel, costImpact, pr) {
  const color = costImpact.dailyCostChange > 0 ? 'danger' : 'good';
  
  await slack.chat.postMessage({
    channel,
    attachments: [
      {
        color,
        title: `PR #${pr.number}: ${pr.title}`,
        text: `Daily cost change: ${costImpact.costDirection === 'up' ? '+' : ''}$${costImpact.dailyCostChange.toFixed(2)}`,
        fields: [
          {
            title: 'Monthly Impact',
            value: `$${costImpact.monthlyCostChange.toFixed(2)}`,
            short: true
          },
          {
            title: 'Link',
            value: pr.html_url,
            short: true
          }
        ]
      }
    ]
  });
}

module.exports = { notifySlack };
```

Use in `server.js`:

```javascript
if (process.env.SLACK_CHANNEL) {
  await notifySlack(process.env.SLACK_CHANNEL, costImpact, pr);
}
```

---

## GitHub Status Checks

### Block merges based on cost

```javascript
async function setStatusCheck(octokit, owner, repo, sha, costImpact) {
  const state = costImpact.dailyCostChange > 500 ? 'failure' : 'success';
  
  await octokit.rest.repos.createCommitStatus({
    owner,
    repo,
    sha,
    state,
    description: `Daily cost change: $${costImpact.dailyCostChange.toFixed(2)}`,
    context: 'cost-analyzer'
  });
}

module.exports = { setStatusCheck };
```

Update `server.js`:

```javascript
await setStatusCheck(
  octokit,
  owner,
  repo,
  pr.head.sha,
  costImpact
);
```

---

## Dashboard

### Simple Express dashboard

```javascript
// In server.js
const analysisHistory = [];

app.get('/dashboard', (req, res) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Cost Analyzer Dashboard</title>
      <style>
        body { font-family: Arial; margin: 20px; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        .positive { color: red; }
        .negative { color: green; }
      </style>
    </head>
    <body>
      <h1>PR Cost Analysis History</h1>
      <table>
        <tr>
          <th>PR</th>
          <th>Daily Change</th>
          <th>Monthly Change</th>
          <th>Patterns</th>
          <th>Date</th>
        </tr>
        ${analysisHistory.map(a => `
          <tr>
            <td>${a.prNumber}: ${a.prTitle}</td>
            <td class="${a.dailyCostChange > 0 ? 'positive' : 'negative'}">
              $${a.dailyCostChange.toFixed(2)}
            </td>
            <td class="${a.monthlyCostChange > 0 ? 'positive' : 'negative'}">
              $${a.monthlyCostChange.toFixed(2)}
            </td>
            <td>${JSON.stringify(a.patterns)}</td>
            <td>${new Date(a.createdAt).toLocaleString()}</td>
          </tr>
        `).join('')}
      </table>
    </body>
    </html>
  `;
  res.send(html);
});
```

---

## Testing & Validation

### Unit Tests

```bash
npm install jest
```

Create `__tests__/analyzer.test.js`:

```javascript
const { analyzePRDiff } = require('../analyzer');

describe('PR Diff Analyzer', () => {
  test('detects LLM calls', () => {
    const diff = `
+  const response = await client.messages.create({
+    model: "claude-3-sonnet",
+    messages: [{ role: "user", content: prompt }]
+  });
`;
    const analysis = analyzePRDiff(diff);
    expect(analysis.costPatterns.llmCalls).toBeGreaterThan(0);
  });

  test('detects caching', () => {
    const diff = `
+ @lru_cache(maxsize=128)
+ def get_response(query):
+   return client.messages.create(...)
`;
    const analysis = analyzePRDiff(diff);
    expect(analysis.costPatterns.caching).toBeGreaterThan(0);
  });
});
```

Run tests:

```bash
npm test
```

---

## Performance Optimization

### Cache GitHub API responses

```bash
npm install node-cache
```

```javascript
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 300 }); // 5 min cache

async function getPRDiffCached(owner, repo, prNumber) {
  const key = `${owner}/${repo}/${prNumber}`;
  
  if (cache.has(key)) {
    return cache.get(key);
  }
  
  const diff = await octokit.rest.pulls.get({
    owner, repo, pull_number: prNumber,
    mediaType: { format: 'diff' }
  });
  
  cache.set(key, diff.data);
  return diff.data;
}
```

---

## Debugging

### Enable verbose logging

```javascript
// Add to server.js
if (process.env.DEBUG) {
  console.log('🔍 DEBUG MODE ENABLED');
  
  // Log all analyzed diffs
  console.log('📊 Analysis:', JSON.stringify(analysis, null, 2));
  
  // Log cost calculations
  console.log('💰 Cost Impact:', JSON.stringify(costImpact, null, 2));
}
```

Run with debugging:

```bash
DEBUG=1 npm run dev
```

---

## Performance Monitoring

### Add APM instrumentation

```bash
npm install elastic-apm-node
```

```javascript
// At top of server.js
const apm = require('elastic-apm-node').start({
  serviceName: 'pr-cost-analyzer',
  serverUrl: process.env.ELASTIC_APM_SERVER_URL
});
```

Monitor metrics in Elasticsearch/Kibana dashboard.
