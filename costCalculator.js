/**
 * Calculates cost impact based on PR changes
 * Uses Claude API pricing model
 */

// Claude API pricing (per million tokens)
const PRICING = {
  opus: { input: 15, output: 75 },
  sonnet: { input: 3, output: 15 },
  haiku: { input: 0.25, output: 1.25 }
};

// Heuristic estimates for cost impact
const COST_FACTORS = {
  llmCallsAdded: 0.50, // $0.50 per new API call per day
  contextExpansion: 0.20, // $0.20 per context expansion pattern
  embeddingCallsAdded: 0.10, // $0.10 per embedding call
  batchProcessing: -0.15, // -$0.15 savings from batch processing (negative = savings)
  cachingAdded: -0.30, // -$0.30 savings from caching
  rateLimitingAdded: -0.10 // -$0.10 savings from rate limiting
};

function calculateCostImpact(analysis) {
  const { costPatterns } = analysis;

  // Calculate token change estimates
  const estimatedTokens = {
    added: costPatterns.llmCalls * 2000 + costPatterns.contextExpansion * 500,
    removed: 0,
    net: costPatterns.llmCalls * 2000 + costPatterns.contextExpansion * 500
  };

  // Calculate daily cost change (in dollars)
  let dailyCostChange = 0;

  // LLM calls (average: Sonnet with 2K input + 500 output tokens)
  const sonnetCostPerCall =
    (2000 * PRICING.sonnet.input + 500 * PRICING.sonnet.output) / 1000000;
  dailyCostChange += costPatterns.llmCalls * sonnetCostPerCall;

  // Context expansion (estimated 500 more tokens per call)
  dailyCostChange += costPatterns.contextExpansion * 0.20;

  // Embedding costs (cheap but accumulative)
  dailyCostChange += costPatterns.embeddingCalls * 0.10;

  // Batch processing reduces API call overhead
  dailyCostChange += costPatterns.batchProcessing * 0.15;

  // Caching reduces repeated calls
  dailyCostChange += costPatterns.caching * 0.30;

  // Rate limiting reduces runaway costs
  dailyCostChange += costPatterns.rateLimitingChanges * 0.10;

  const monthlyCostChange = dailyCostChange * 30;

  // Generate recommendations
  const recommendations = generateRecommendations(analysis, dailyCostChange);

  return {
    dailyCostChange,
    monthlyCostChange,
    costDirection: dailyCostChange > 0 ? 'up' : 'down',
    estimatedTokens,
    recommendation: recommendations,
    patterns: costPatterns
  };
}

function generateRecommendations(analysis, costChange) {
  const { costPatterns } = analysis;
  const recommendations = [];

  if (costPatterns.llmCalls > 3) {
    recommendations.push(
      '⚠️ High number of API calls detected. Consider request batching or caching strategies.'
    );
  }

  if (costPatterns.contextExpansion > 2) {
    recommendations.push(
      '📝 System context/prompts are expanding. Review for unnecessary verbosity.'
    );
  }

  if (costPatterns.embeddingCalls > 5) {
    recommendations.push(
      '🔍 Multiple embedding calls detected. Consider pre-computing or caching embeddings.'
    );
  }

  if (costPatterns.caching === 0 && costPatterns.llmCalls > 0) {
    recommendations.push(
      '💾 No caching detected. Consider Redis or in-memory caching for repeated requests.'
    );
  }

  if (costPatterns.batchProcessing > 0) {
    recommendations.push(
      '✅ Good: Batch processing detected. This reduces per-request overhead.'
    );
  }

  if (costPatterns.rateLimitingChanges > 0) {
    recommendations.push(
      '✅ Good: Rate limiting/throttling in place. This prevents runaway costs.'
    );
  }

  if (costChange < -0.50) {
    recommendations.push(
      '💰 Estimated cost reduction! This PR improves efficiency.'
    );
  } else if (costChange > 1.0) {
    recommendations.push(
      '⚠️ Significant cost increase expected. Review implementation before merging.'
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      '✅ No major cost impacts detected. Changes appear cost-neutral.'
    );
  }

  return recommendations;
}

module.exports = {
  calculateCostImpact,
  PRICING,
  COST_FACTORS
};
