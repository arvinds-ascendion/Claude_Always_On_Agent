/**
 * Analyzes PR diffs to identify API cost-impacting changes
 */

function analyzePRDiff(diffText) {
  const lines = diffText.split('\n');
  let linesAdded = 0;
  let linesRemoved = 0;
  const filesModified = new Set();
  const costPatterns = {
    llmCalls: 0,
    contextExpansion: 0,
    embeddingCalls: 0,
    batchProcessing: 0,
    caching: 0,
    rateLimitingChanges: 0
  };

  let currentFile = '';

  for (const line of lines) {
    // Track file changes
    if (line.startsWith('diff --git')) {
      const match = line.match(/b\/(.*?)$/);
      if (match) {
        currentFile = match[1];
        filesModified.add(currentFile);
      }
    }

    // Count additions/deletions
    if (line.startsWith('+') && !line.startsWith('+++')) {
      linesAdded++;
      analyzeAddedLine(line, costPatterns);
    } else if (line.startsWith('-') && !line.startsWith('---')) {
      linesRemoved++;
      analyzRemovedLine(line, costPatterns);
    }
  }

  return {
    linesAdded,
    linesRemoved,
    filesModified: filesModified.size,
    costPatterns
  };
}

function analyzeAddedLine(line, patterns) {
  const content = line.substring(1);

  // Detect LLM API calls
  if (/createMessage|chat\.completions|claude|openai|anthropic/i.test(content)) {
    patterns.llmCalls++;
  }

  // Detect context expansion (longer prompts/system messages)
  if (/system.*:.*["'][\s\S]{100,}|context.*=|prompt.*=.*["']/i.test(content)) {
    patterns.contextExpansion++;
  }

  // Detect embedding calls
  if (/embedding|embed|vector|similarity/i.test(content)) {
    patterns.embeddingCalls++;
  }

  // Detect batch processing
  if (/batch|bulk|loop.*api|map.*request/i.test(content)) {
    patterns.batchProcessing++;
  }

  // Detect caching improvements
  if (/cache|memoize|store|redis|ttl/i.test(content)) {
    patterns.caching++;
  }

  // Detect rate limiting
  if (/rate.*limit|throttle|queue|backoff/i.test(content)) {
    patterns.rateLimitingChanges++;
  }
}

function analyzRemovedLine(line, patterns) {
  const content = line.substring(1);

  // Track removed caching or rate limiting (cost increase)
  if (/cache|memoize|throttle|rate.*limit/i.test(content)) {
    patterns.rateLimitingChanges--; // Negative indicates removal
  }
}

module.exports = {
  analyzePRDiff
};
