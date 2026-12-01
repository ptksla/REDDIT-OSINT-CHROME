# Reddit User Activity Exporter

A lightweight Manifest V3 Chrome extension that automatically detects the username of any Reddit user profile you are viewing, fetches their active subreddits and 10 most recent posts and comments via the Arctic Shift API, and downloads the results as a clean `.JSON` file.

## Features
- **Automatic Profile Detection:** Reads the username directly from the active Reddit tab (`://reddit.com<username>` or `://reddit.com<username>`).
- **Subreddit Discovery:** Scans the user's recent posts and comments to compile an alphabetical list of subreddits they participate in.
- **Recent Post Export:** Fetches the user's 10 latest posts, including UTC timestamps, subreddit names, titles, URLs, and post body text (`selftext`).
- **One-Click `.JSON` Download:** Formats all retrieved activity and saves it directly to your browser's Downloads folder as `<username>_reddit_activity.JSON`.

## Project Structure
```text
reddit-activity-exporter/
├── manifest.json   # Extension configuration and permissions (Manifest V3)
├── popup.html      # Toolbar popup interface
├── popup.js        # Username extraction, API requests, and file download logic
├── icon.png        # Extension icon (128x128 PNG)
└── README.md       # Project documentation
```

## Installation (Developer Mode)
1. Download or clone this repository into a local folder named `reddit-activity-exporter`.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** in the top-left corner and select your `reddit-activity-exporter` folder.
5. *(Optional)* Click the **Extensions** (puzzle piece) icon in your Chrome toolbar and pin **Reddit User Activity Exporter** for quick access.

## Usage
1. Navigate to any Reddit user's profile page (e.g., `https://www.://reddit.com<username>`).
2. Click the **Reddit User Activity Exporter** icon in your Chrome toolbar.
3. Confirm the popup displays `Ready to export u/<username>`, then click **Export User Activity (.txt)**.
4. Your browser will download `<username>_reddit_activity.txt` automatically.

## Permissions Explained
- **`activeTab`:** Used only when you click the extension icon to read the URL of your current tab and extract the Reddit username.
- **`downloads`:** Required to save the generated `.txt` report to your computer.
- **`https://photon-reddit.com*`:** Allows the extension to query public Reddit archive data from the Arctic Shift API.
