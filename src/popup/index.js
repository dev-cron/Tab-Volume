document.addEventListener('DOMContentLoaded', async () => {
  const tabsContainer = document.getElementById('tabs-container');
  const noAudioState = document.getElementById('no-audio-state');

  // Query for the active tab and any tabs currently playing audio
  const activeTabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const audibleTabs = await chrome.tabs.query({ audible: true });
  
  // Merge them into a unique set, so we can always control the current tab 
  // (even if media is paused) and any background tabs making sound.
  const tabsToShow = new Map();
  audibleTabs.forEach(t => tabsToShow.set(t.id, t));
  activeTabs.forEach(t => {
    if (!tabsToShow.has(t.id)) tabsToShow.set(t.id, t);
  });

  const tabsList = Array.from(tabsToShow.values());

  if (tabsList.length > 0) {
    // Check if they are valid tabs (e.g. not chrome:// URLs)
    const validTabs = tabsList.filter(t => t.url && !t.url.startsWith('chrome://') && !t.url.startsWith('edge://'));
    if (validTabs.length > 0) {
      noAudioState.style.display = 'none';
    }
  }

  for (const tab of tabsList) {
    // Skip internal browser pages where content scripts cannot run
    if (tab.url && (tab.url.startsWith('chrome://') || tab.url.startsWith('edge://'))) continue;

    const card = document.createElement('div');
    card.className = 'tab-card';
    
    const info = document.createElement('div');
    info.className = 'tab-info';
    
    const icon = document.createElement('img');
    icon.className = 'tab-icon';
    icon.src = tab.favIconUrl || '../assets/icon-16.png';
    // Fallback for missing icon
    icon.onerror = () => { icon.src = '../assets/icon-16.png'; };
    
    const title = document.createElement('div');
    title.className = 'tab-title';
    title.textContent = tab.title || tab.url || 'New Tab';
    
    info.appendChild(icon);
    info.appendChild(title);
    
    if (tab.active) {
      const activeBadge = document.createElement('span');
      activeBadge.className = 'active-badge';
      activeBadge.textContent = 'Active';
      info.appendChild(activeBadge);
    }
    
    const sliderContainer = document.createElement('div');
    sliderContainer.className = 'slider-container';
    
    const volIcon = document.createElement('div');
    volIcon.innerHTML = `<svg class="volume-icon" viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`;
    
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    
    const valDisplay = document.createElement('div');
    valDisplay.className = 'volume-value';
    
    // Attempt to get the current volume from the tab's content script
    let currentVol = 100;
    try {
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'GET_VOLUME' });
      if (response && response.level !== undefined) {
        currentVol = Math.round(response.level * 100);
      }
    } catch(e) {
      // Content script might not be injected yet (e.g. extension just installed)
      // We can try to inject it now for this specific tab as a fallback
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id, allFrames: true },
          files: ["src/content/content.js"]
        });
      } catch (injectErr) {
        console.log("Could not inject fallback script", injectErr);
      }
    }
    
    slider.value = currentVol;
    valDisplay.textContent = currentVol + '%';
    
    // Add event listener to update volume in real-time
    slider.addEventListener('input', (e) => {
      const level = parseInt(e.target.value);
      valDisplay.textContent = level + '%';
      
      // Send message to the content script in all frames of the tab
      chrome.tabs.sendMessage(tab.id, { action: 'SET_VOLUME', level: level / 100 }).catch(console.error);
    });
    
    sliderContainer.appendChild(volIcon);
    sliderContainer.appendChild(slider);
    sliderContainer.appendChild(valDisplay);
    
    card.appendChild(info);
    card.appendChild(sliderContainer);
    
    tabsContainer.appendChild(card);
  }
});
