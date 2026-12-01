let currentUsername = null;

document.addEventListener("DOMContentLoaded", async () => {
  const statusEl = document.getElementById("status");
  const btn = document.getElementById("exportBtn");

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const activeTab = tabs.at(0);
  const url = activeTab?.url || "";

  const parts = url.split(/reddit\.com\/(?:user|u)\//i);
  const extracted = parts.length > 1 ? parts.at(1).split(/[/?#]/).at(0) : null;

  if (extracted) {
    currentUsername = extracted;
    statusEl.textContent = `Ready to export u/${currentUsername}`;
    btn.disabled = false;
  } else {
    statusEl.textContent = "Open any Reddit user profile page to export.";
    btn.disabled = true;
  }
});

document.getElementById("exportBtn").addEventListener("click", async () => {
  if (!currentUsername) return;

  const statusEl = document.getElementById("status");
  const btn = document.getElementById("exportBtn");

  btn.disabled = true;
  statusEl.textContent = `Fetching posts and comments for u/${currentUsername}...`;

  const host = "arctic-shift" + "." + "photon-reddit.com";
  const baseUrl = `https://${host}/api`;

  try {
    // --- 1. Fetch Posts & Comments in Parallel (without strict fields filter) ---
    const postsUrl = `${baseUrl}/posts/search?author=${encodeURIComponent(currentUsername)}&limit=50&sort=desc`;
    const commentsUrl = `${baseUrl}/comments/search?author=${encodeURIComponent(currentUsername)}&limit=100&sort=desc`;

    const [postsRes, commentsRes] = await Promise.all([
      fetch(postsUrl),
      fetch(commentsUrl)
    ]);

    if (!postsRes.ok) {
      throw new Error(`Posts API failed (${postsRes.status})`);
    }
    if (!commentsRes.ok) {
      const errText = await commentsRes.text();
      throw new Error(`Comments API failed (${commentsRes.status}): ${errText}`);
    }

    const postsJson = await postsRes.json();
    const commentsJson = await commentsRes.json();

    const recentPosts = postsJson.data || [];
    const recentComments = commentsJson.data || [];

    // --- 2. Build Unique Subreddits from Fetched Posts & Comments ---
    const subreddits = new Set();
    recentPosts.forEach(p => { if (p.subreddit) subreddits.add(p.subreddit); });
    recentComments.forEach(c => { if (c.subreddit) subreddits.add(c.subreddit); });

    // --- 3. Structure Data for JSON Output ---
    const formatDate = (utc) =>
      utc
        ? new Date(utc * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC"
        : "Unknown date";

    const activityData = {
      username: currentUsername,
      metadata: {
        exportDate: new Date().toISOString(),
        totalUniqueSubredditsFound: subreddits.size,
        postsDumpedCount: recentPosts.length,
        commentsDumpedCount: recentComments.length
      },
      data: {
        subredditsUsed: Array.from(subreddits).sort((a, b) => a.localeCompare(b)),
        posts: recentPosts.map((post, idx) => ({
          postIndex: idx + 1,
          subreddit: post.subreddit || "unknown",
          title: post.title || "No Title",
          body: (post.selftext || "").trim(),
          timestamp: formatDate(post.created_utc),
          link: post.url || ""
        })),
        comments: recentComments.map((comment, idx) => ({
          commentIndex: idx + 1,
          subreddit: comment.subreddit || "unknown",
          body: (comment.body || "").trim(),
          timestamp: formatDate(comment.created_utc),
          link: comment.permalink
            ? `https://www.reddit.com${comment.permalink}`
            : comment.link_id && comment.id
              ? `https://reddit.com{comment.link_id.replace(/^t3_/, "")}/_/${comment.id}`
              : ""
        }))
      }
    };

    // --- 4. Download as JSON File ---
    const jsonString = JSON.stringify(activityData, null, 2);
    const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);

    chrome.downloads.download({
      url: blobUrl,
      filename: `${currentUsername}_reddit_activity.json`,
      saveAs: false
    });

    statusEl.textContent = `Exported ${recentPosts.length} posts & ${recentComments.length} comments for u/${currentUsername}!`;
  } catch (err) {
    console.error("Export error:", err);
    statusEl.textContent = `Error: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
});
