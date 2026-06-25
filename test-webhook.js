/**
 * Test webhook locally without GitHub
 * Run: node test-webhook.js
 */

const crypto = require('crypto');
const http = require('http');
require('dotenv').config();

// Example PR diff with cost-impacting changes
const exampleDiff = `diff --git a/src/api.js b/src/api.js
index 1234567..abcdefg 100644
--- a/src/api.js
+++ b/src/api.js
@@ -10,6 +10,25 @@ const client = new Anthropic({
   apiKey: process.env.ANTHROPIC_API_KEY
 });

+// New LLM integration for document analysis
+async function analyzeDocument(document) {
+  const systemPrompt = \`You are an expert document analyzer.
+  You specialize in extracting key information, summarizing content,
+  identifying patterns, and providing detailed analysis.
+  Your analysis should be thorough and comprehensive.\`;
+
+  const response = await client.messages.create({
+    model: "claude-opus",
+    max_tokens: 2048,
+    system: systemPrompt,
+    messages: [
+      { role: "user", content: document }
+    ]
+  });
+
+  return response.content[0].text;
+}
+
 // Existing endpoint
 router.get('/health', (req, res) => {
   res.json({ status: 'ok' });
`;

const examplePayload = {
  action: 'opened',
  number: 42,
  pull_request: {
    number: 42,
    title: 'Add AI document analysis feature',
    user: { login: 'developer' },
    html_url: 'https://github.com/example/repo/pull/42'
  },
  repository: {
    name: 'repo',
    owner: { login: 'example' }
  }
};

function sendWebhook(payload) {
  const secret = process.env.WEBHOOK_SECRET || 'test-secret';
  const body = JSON.stringify(payload);

  const signature = crypto
    .createHmac('sha256', secret)
    .update(body)
    .digest('hex');

  const options = {
    hostname: 'localhost',
    port: process.env.PORT || 3000,
    path: '/webhook',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': body.length,
      'X-Hub-Signature-256': `sha256=${signature}`,
      'X-GitHub-Event': 'pull_request'
    }
  };

  const req = http.request(options, (res) => {
    let data = '';

    res.on('data', (chunk) => {
      data += chunk;
    });

    res.on('end', () => {
      console.log('\n✅ Response:', res.statusCode);
      console.log(data);
      process.exit(0);
    });
  });

  req.on('error', (error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });

  console.log('📤 Sending test webhook...');
  req.write(body);
  req.end();
}

// Create a realistic test payload
const testPayload = {
  ...examplePayload,
  pull_request: {
    ...examplePayload.pull_request,
    // In a real scenario, GitHub would include the diff in the API response
  }
};

// Note: The actual diff would be fetched via GitHub API
// This test demonstrates the webhook flow
console.log('🧪 GitHub PR Cost Analyzer - Webhook Test\n');
console.log('Server: http://localhost:' + (process.env.PORT || 3000));
console.log('Webhook Secret: ' + (process.env.WEBHOOK_SECRET || 'test-secret'));
console.log('\nExample Diff Changes:');
console.log(exampleDiff);
console.log('\n' + '='.repeat(60) + '\n');

// Wait for server to be ready
setTimeout(() => {
  sendWebhook(testPayload);
}, 1000);
