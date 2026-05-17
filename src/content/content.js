// This script runs in the context of every web page (and iframe)

// Variable to store the current volume level for this tab frame
let currentVolume = 1.0;

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'SET_VOLUME') {
    currentVolume = request.level;
    updateAllMediaElements();
    sendResponse({ success: true });
  } else if (request.action === 'GET_VOLUME') {
    sendResponse({ level: currentVolume });
  }
});

// Function to update all currently existing media elements
function updateAllMediaElements() {
  const mediaElements = document.querySelectorAll('video, audio');
  mediaElements.forEach(el => {
    el.volume = currentVolume;
  });
}

// Automatically apply the current volume to any media element that starts playing.
// We use the capturing phase (true) to ensure we catch the event even if propagation is stopped.
document.addEventListener('play', (e) => {
  if (e.target instanceof HTMLMediaElement) {
    e.target.volume = currentVolume;
  }
}, true);

// Additionally, monitor volumechange events.
// If a user or page script changes the volume via native controls, we might want to override it
// or let them do it. If we want to strictly enforce our volume:
document.addEventListener('volumechange', (e) => {
  if (e.target instanceof HTMLMediaElement) {
    // Prevent infinite loop if we are the ones changing it
    if (Math.abs(e.target.volume - currentVolume) > 0.01) {
      // If you want to enforce the extension's volume aggressively:
      // e.target.volume = currentVolume;
    }
  }
}, true);
