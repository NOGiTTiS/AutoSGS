chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) {
    return
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js'],
    })
  } catch (err) {
    console.warn('[AutoSGS] Cannot inject into this page:', err)
  }
})
