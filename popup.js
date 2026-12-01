let currentUsername = null;

document.addEventListener("DOMContentLoaded", async () => {
  const statusEl = document.getElementById("status");
  const btn = document.getElementById("exportBtn");

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const activeTab = tabs.at(0);
  const url = activeTab?.url || "";

  // Extract username cleanly from ://reddit.com<username> or ://reddit.com<username>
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
  statusEl.textContent = `Fetching data for u/${currentUsername}...`;

  // IMPORTANT: This host needs to match your actual scraping endpoint
  const host = "arctic-shift" + "." + "photon-reddit.com"; 
  const baseUrl = `https://${host}/api`;

  try {
    // --- 1. Fetch Subreddits (Metadata) ---
    const subreddits = new Set();
    try {
        for (const endpoint of ["posts", "comments"]) {
          // Fetch a decent batch to find all relevant subs
          const url = `${baseUrl}/${endpoint}/search?author=${encodeURIComponent(currentUsername)}&limit=100&fields=subreddit`;
          const res = await fetch(url);
          if (res.ok) {
            const json = await res.json();
            (json.data || []).forEach(item => {
              if (item.subreddit) subreddits.add(item.subreddit);
            });
          }
        }
    } catch (error) {
        console.warn("Could not fetch subreddits, proceeding anyway:", error);
    }


    // --- 2. Fetch Posts (The Main Content) ---
    // Increased limit from 10 to 50 for a larger dump. Consider pagination for exhaustive dumps.
    const postsUrl = `${baseUrl}/posts/search?author=${encodeURIComponent(currentUsername)}&limit=50&sort=desc&fields=title,subreddit,created_utc,url,selftext`;
    const postsRes = await fetch(postsUrl);
    let recentPosts = [];
    try {
        const postsJson = await postsRes.json();
        recentPosts = postsJson.data || [];
    } catch (error) {
        console.error("Failed to parse posts response:", error);
    }


    // --- 3. Structure Data for JSON Output ---
    const lines = [];
    
    // Combine metadata and posts into a structured object
    const activityData = {
      username: currentUsername,
      metadata: { 
        exportDate: new Date().toISOString(),
        totalUniqueSubredditsFound: subreddits.size,
        postsDumpedCount: recentPosts.length 
      },
      data: {
        subredditsUsed: Array.from(subreddits).sort((a, b) => a.localeCompare(b)),
        posts: recentPosts.map((post, idx) => {
          const sub = post.subreddit || "unknown";
          const title = post.title || "No Title";
          const link = post.url || "";
          const body = (post.selftext || "").trim();
          const dateStr = post.created_utc 
            ? new Date(post.created_utc * 1000).toISOString().replace("T", " ").slice(0, 16) + " UTC"
            : "Unknown date";

          return {
            postIndex: idx + 1,
            subreddit: sub,
            title: title,
            body: body,
            timestamp: dateStr,
            link: link 
          };
        }),
        // Future improvement: Include comments array here once fetched for each post.
        comments: [] 
      }
    };

    // --- 4. Download as JSON File ---
    const jsonString = JSON.stringify(activityData, null, 2); // The 'null, 2' provides clean indentation
    const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);

    chrome.downloads.download({
      url: blobUrl,
      filename: `${currentUsername}_reddit_activity.json`, // Changed extension to match format
      saveAs: false
    });

    statusEl.textContent = `Successfully requested download of ${currentUsername}'s activity dump! (JSON)`;

  } catch (err) {
    statusEl.textContent = `Fatal Error: ${err.message}`;
  } finally {
    btn.disabled = false;
  }
});
