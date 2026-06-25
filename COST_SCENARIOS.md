# Cost Analysis Scenarios

This document illustrates how the GitHub PR Cost Analyzer evaluates different types of code changes.

## Scenario 1: Adding AI Features (Cost Increase)

### Change Summary
Adding new LLM-powered document analysis feature

### Detected Patterns
- ✅ 5 new `client.messages.create()` calls
- ✅ 1 large system prompt (500+ tokens)
- ❌ No caching mechanism

### Analysis Output
```
📈 Cost Impact Analysis

Estimated Daily Cost Change: +$2.50
Estimated Monthly Cost Change: +$75.00

Patterns Detected:
- API Calls Added: 5
- Context Expansion: 1
- Embedding Calls: 0
- Batch Processing: 0
- Caching: 0
- Rate Limiting: 0

Recommendations:
1. ⚠️ High number of API calls detected. Consider request batching or caching strategies.
2. 📝 System context/prompts are expanding. Review for unnecessary verbosity.
3. 💾 No caching detected. Consider Redis or in-memory caching for repeated requests.
```

### Decision Points
- **Merge if:** Feature value justifies $75/month increase
- **Optimize before merging:** Implement caching layer to reduce cost by 70%
- **Alternative:** Use Claude 3 Haiku instead of Opus (5x cheaper for many tasks)

---

## Scenario 2: Optimization PR (Cost Reduction)

### Change Summary
Implementing caching and request deduplication

### Detected Patterns
- ✅ 1 new caching layer (Redis)
- ✅ 1 request deduplication mechanism
- ✅ 2 rate limiting additions
- ❌ No new API calls

### Analysis Output
```
📉 Cost Impact Analysis

Estimated Daily Cost Change: -$3.20
Estimated Monthly Cost Change: -$96.00

Patterns Detected:
- API Calls Added: 0
- Caching Implementations: 1
- Deduplication: 1
- Rate Limiting: 2
- Batch Processing: 0

Recommendations:
1. ✅ Good: Caching detected. This significantly reduces repeated call costs.
2. ✅ Good: Rate limiting/throttling in place. This prevents runaway costs.
3. 💰 Estimated cost reduction! This PR improves efficiency.
```

### Decision Points
- **Always merge:** Cost-saving optimization with no downsides
- **Expected impact:** $96/month savings on API costs

---

## Scenario 3: Batch Processing Implementation

### Change Summary
Converting individual API calls to batch operations

### Detected Patterns
- ✅ 3 existing API calls converted to batch
- ✅ Batch processing implementation
- ✅ Request deduplication logic
- ❌ No context expansion

### Analysis Output
```
📊 Cost Impact Analysis

Estimated Daily Cost Change: -$0.45
Estimated Monthly Cost Change: -$13.50

Changes Detected:
- Lines Added: 45
- Lines Removed: 28
- Files Modified: 2

Patterns Detected:
- Batch Processing: 3
- API Calls Removed: 3
- Deduplication: 1

Recommendations:
1. ✅ Good: Batch processing detected. This reduces per-request overhead.
2. ✅ Good: API call consolidation improves efficiency.
3. 💰 Modest cost reduction expected.
```

### Decision Points
- **Merge:** Both performance and cost improvement
- **Expected savings:** 15% reduction in API costs

---

## Scenario 4: Context Expansion (Potential Issue)

### Change Summary
Adding detailed system prompts to improve quality

### Detected Patterns
- ✅ 2 new system prompts
- ✅ Context expansion (1200 tokens added)
- ✅ 2 new API calls
- ❌ No optimization measures

### Analysis Output
```
📈 Cost Impact Analysis

Estimated Daily Cost Change: +$1.80
Estimated Monthly Cost Change: +$54.00

Changes Detected:
- Context Expansion: 2
- API Calls Added: 2
- Average Context Size: +1200 tokens

Recommendations:
1. ⚠️ System context/prompts are expanding significantly.
   Review for redundancy or verbosity.
2. ⚠️ High token counts detected. Consider:
   - Breaking prompts into smaller, focused instructions
   - Using few-shot examples more efficiently
   - Implementing retrieval-augmented generation (RAG)
3. 💡 Alternative: Use Claude 3 Haiku for cost-sensitive tasks (5x cheaper)
```

### Decision Points
- **Optimize before merging:**
  - Compress system prompts (remove redundancy)
  - Implement few-shot learning instead of long instructions
  - Switch to cheaper model for this task
- **Or accept cost increase if:** Quality improvement justifies +$54/month

---

## Scenario 5: Mixed Changes (Increase + Decrease)

### Change Summary
Feature addition with partial optimization

### Detected Patterns
- ✅ 4 new API calls
- ✅ Caching for some queries
- ✅ 1 new batch operation
- ✅ Context expansion (400 tokens)

### Analysis Output
```
📊 Cost Impact Analysis

Estimated Daily Cost Change: +$0.85
Estimated Monthly Cost Change: +$25.50

Changes Detected:
- API Calls Added: 4
- Caching Implemented: 1
- Batch Processing: 1
- Context Expansion: 1

Recommendations:
1. ⚠️ New API calls detected. Good that you've added caching for some.
2. ✅ Good: Batch processing reduces overhead.
3. 💡 Opportunity: Apply caching to remaining API calls for additional savings.
   Current savings offset 60% of new costs.
```

### Decision Points
- **Merge with follow-up:** Accept +$25.50/month with plan to extend caching
- **Optimize further:** Add caching to remaining queries (could reduce to +$5/month)
- **Timeline:** Set a 2-week deadline for caching optimization

---

## Cost Optimization Strategies Reference

### 1. Caching (Highest Impact: -30% to -70%)
```javascript
const cache = new Map();

async function getCachedResponse(query) {
  if (cache.has(query)) {
    return cache.get(query);
  }
  const result = await client.messages.create(...);
  cache.set(query, result);
  return result;
}
```
**Savings:** Eliminates repeated calls for identical requests

### 2. Batch Processing (Moderate Impact: -20% to -40%)
```javascript
async function batchAnalyze(items) {
  const responses = await client.messages.batch_create({
    requests: items.map(item => ({
      model: "claude-3-sonnet",
      max_tokens: 1024,
      messages: [{ role: "user", content: item }]
    }))
  });
  return responses;
}
```
**Savings:** Reduces API call overhead

### 3. Model Selection (High Impact: -20% to -80%)
```
Opus  (High quality):  $15/$75 per 1M tokens
Sonnet (Balanced):      $3/$15 per 1M tokens
Haiku (Fast/cheap):   $0.25/$1.25 per 1M tokens
```
**Savings:** Haiku costs 5-60x less than Opus for many tasks

### 4. Context Optimization (Moderate Impact: -10% to -30%)
```javascript
// ❌ BEFORE: 500+ line system prompt
const systemPrompt = `You are... [long instructions]`;

// ✅ AFTER: Focused, minimal instruction
const systemPrompt = "Summarize in 2 sentences. Focus on key decisions.";
```
**Savings:** Fewer input tokens per request

### 5. Rate Limiting/Throttling (Low Impact: -5% to -15%)
```javascript
const limiter = new RateLimiter({ maxRequests: 10, window: 60000 });

for (const item of items) {
  await limiter.wait();
  await client.messages.create(...);
}
```
**Savings:** Prevents runaway costs, enables graceful degradation

---

## Cost Calculation Formula

```
Daily Cost = (LLM Calls × $0.50) 
           + (Context Expansions × $0.20)
           + (Embedding Calls × $0.10)
           - (Batch Processing × $0.15)
           - (Caching × $0.30)
           - (Rate Limiting × $0.10)

Monthly Cost = Daily Cost × 30
Annual Cost = Monthly Cost × 12
```

### Example Calculation

For a PR with:
- 3 new LLM calls: 3 × $0.50 = $1.50
- 1 context expansion: 1 × $0.20 = $0.20
- 1 caching implementation: 1 × -$0.30 = -$0.30

**Daily Impact:** $1.50 + $0.20 - $0.30 = **$1.40/day**
**Monthly Impact:** $1.40 × 30 = **$42/month**
**Annual Impact:** $1.40 × 365 = **$511/year**

---

## Using These Insights

1. **During Code Review:** Reference these scenarios when evaluating trade-offs
2. **Setting Budgets:** Use annual cost projections for planning
3. **Prioritization:** Optimize high-cost features first
4. **Education:** Show team how implementation choices affect costs
