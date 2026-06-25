/**
 * GitHub API interactions
 */

async function postPRComment(octokit, owner, repo, prNumber, comment) {
  try {
    const response = await octokit.rest.issues.createComment({
      owner,
      repo,
      issue_number: prNumber,
      body: comment
    });

    return response.data;
  } catch (error) {
    console.error('Failed to post PR comment:', error);
    throw error;
  }
}

async function getPRDiff(octokit, owner, repo, prNumber) {
  try {
    const response = await octokit.rest.pulls.get({
      owner,
      repo,
      pull_number: prNumber,
      mediaType: { format: 'diff' }
    });

    return response.data;
  } catch (error) {
    console.error('Failed to get PR diff:', error);
    throw error;
  }
}

async function updatePRComment(
  octokit,
  owner,
  repo,
  commentId,
  newComment
) {
  try {
    const response = await octokit.rest.issues.updateComment({
      owner,
      repo,
      comment_id: commentId,
      body: newComment
    });

    return response.data;
  } catch (error) {
    console.error('Failed to update PR comment:', error);
    throw error;
  }
}

module.exports = {
  postPRComment,
  getPRDiff,
  updatePRComment
};
