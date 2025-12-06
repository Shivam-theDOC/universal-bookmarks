// Background service worker
console.log('Universal Bookmarks: Background service worker loaded');

// Listen for extension installation
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('Universal Bookmarks installed!');

        // Open welcome page or set default settings
        chrome.tabs.create({
            url: 'https://github.com/yourusername/universal-bookmarks' // Update with actual URL
        });
    } else if (details.reason === 'update') {
        console.log('Universal Bookmarks updated!');
    }
});

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('Message received:', request);

    if (request.action === 'getBookmarkCount') {
        // Handle bookmark count request
        sendResponse({ count: 0 }); // Will be implemented with storage
    }

    return true; // Keep message channel open for async response
});

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
    console.log('Extension icon clicked on tab:', tab.id);
});