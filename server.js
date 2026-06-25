const express = require('express');
const bodyParser = require('body-parser');
const crypto = require('crypto');
require('dotenv').config();

const { Octokit } = require('octokit');
const { analyzePRDiff } = require('./analyzer');
const { calculateCostImpact } = require('./costCalculator');
const { postPRComment } = require('./github');

const app = express();
const octokit = new Octokit({ auth: process.env.GITHUB_TOKEN });

app.use(bodyParser.json());

// Verify GitHub webhook signature
function verifyWebhookSignature(req, secret) {
  const signature = req.headers['x-hub-signature-256'];
  if (!signature) return false;

  const hash = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(req.body))
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(`sha256=${hash}`),
    Buffer.from(signature)
  );
}

// Webhook endpoint for GitHub PR events
app.post('/webhook', async (req, res) => {
  try {
    // Verify webhook signature
    if (!verifyWebhookSignature(req, process.env.WEBHOOK_SECRET)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const payload = req.body;

    // Only process pull_request events
    if (payload.action !== 'opened' && payload.action !== 'synchronize') {
      return res.status(200).json({ skipped: 'Not a PR open/sync event' });
    }

    const pr = payload.pull_request;
    const owner = payload.repository.owner.login;
    const repo = payload.repository.name;
    const prNumber = pr.number;

    console.log(`\n📊 Analyzing PR #${prNumber} in ${owner}/${repo}`);

    // Fetch full PR diff
    const diff = await octokit.rest.pulls.get({
      owner,
      repo,
      pull_number: prNumber,
      mediaType: { format: 'diff' }
    });

    const diffText = diff.data;

    // Analyze the diff
    const analysis = analyzePRDiff(diffText);
    console.log('Analysis:', analysis);

    // Calculate cost impact
    const costImpact = calculateCostImpact(analysis);
    console.log('Cost Impact:', costImpact);

    // Post comment to PR
    const comment = formatCostComment(costImpact, analysis);
    await postPRComment(octokit, owner, repo, prNumber, comment);

    console.log('✅ Comment posted to PR');
    res.status(200).json({ success: true, costImpact });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: error.message });
  }
});

function formatCostComment(costImpact, analysis) {
  const {
    dailyCostChange,
    monthlyCostChange,
    costDirection,
    estimatedTokens,
    recommendation
  } = costImpact;

  const emoji = dailyCostChange > 0 ? '📈' : '📉';
  const sign = dailyCostChange > 0 ? '+' : '';

  return `${emoji} **Cost Impact Analysis**

**Estimated Daily Cost Change:** ${sign}$${dailyCostChange.toFixed(2)}
**Estimated Monthly Cost Change:** ${sign}$${monthlyCostChange.toFixed(2)}

**Changes Detected:**
- Lines Added: ${analysis.linesAdded}
- Lines Removed: ${analysis.linesRemoved}
- Files Modified: ${analysis.filesModified}

**Token Usage Estimate:**
- Estimated Added Tokens: ${estimatedTokens.added}
- Estimated Removed Tokens: ${estimatedTokens.removed}
- Net Token Change: ${estimatedTokens.net > 0 ? '+' : ''}${estimatedTokens.net}

**Recommendations:**
${recommendation.map((r, i) => `${i + 1}. ${r}`).join('\n')}

---
*💡 This analysis is based on detected code patterns. Review the actual implementation for accuracy.*`;
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 GitHub PR Cost Analyzer running on port ${PORT}`);
  console.log(`Webhook endpoint: http://localhost:${PORT}/webhook`);
});

module.exports = app;
