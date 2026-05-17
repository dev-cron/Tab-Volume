chrome.runtime.onInstalled.addListener(() => {
  // Inject the content script into all currently open tabs
  // This ensures the extension works immediately without requiring a page reload
  chrome.tabs.query({}, (tabs) => {
    for (const tab of tabs) {
      // Don't try to inject into chrome:// or other restricted URLs
      if (tab.url && !tab.url.startsWith("chrome://") && !tab.url.startsWith("edge://") && !tab.url.startsWith("about:")) {
        chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ["src/content/content.js"]
        }).catch(err => {
          // Ignore errors for tabs we can't inject into
          console.warn(`Could not inject script into tab ${tab.id}:`, err);
        });
      }
    }
  });
});
