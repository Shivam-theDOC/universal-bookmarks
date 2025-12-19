// Claude.ai content script
console.log('Universal Bookmarks: Claude content script loaded');

// Import storage (will be bundled by webpack)
import storage from '../utils/storage.js';

// Bookmark icon SVG
const BOOKMARK_ICON = `
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>
  </svg>
`;

// Track processed messages
const processedMessages = new Set();

// Create bookmark button
function createBookmarkButton(messageElement, messageData) {
  const button = document.createElement('button');
  button.className = 'ub-bookmark-btn';
  button.innerHTML = BOOKMARK_ICON;
  button.setAttribute('data-tooltip', 'Bookmark this');
  button.setAttribute('data-message-id', messageData.id);

  button.addEventListener('click', async (e) => {
    e.stopPropagation();
    await handleBookmark(button, messageData);
  });

  return button;
}

// Handle bookmark action
async function handleBookmark(button, messageData) {
  button.classList.add('loading');

  try {
    const bookmark = {
      platform: 'claude',
      url: window.location.href,
      title: `Claude conversation - ${new Date().toLocaleDateString()}`,
      content: messageData.text,
      messageId: messageData.id,
      timestamp: Date.now(),
      tags: ['claude', 'ai-chat'],
      collection: 'default',
      metadata: {
        role: messageData.role,
        conversationId: extractConversationId()
      }
    };

    const result = await storage.addBookmark(bookmark);

    if (result.success) {
      button.classList.remove('loading');
      button.classList.add('bookmarked', 'success');
      button.setAttribute('data-tooltip', 'Bookmarked!');

      setTimeout(() => {
        button.classList.remove('success');
      }, 300);

      console.log('Bookmark saved:', result.id);
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('Error saving bookmark:', error);
    button.classList.remove('loading');
    button.setAttribute('data-tooltip', 'Error saving');

    setTimeout(() => {
      button.setAttribute('data-tooltip', 'Bookmark this');
    }, 2000);
  }
}

// Extract conversation ID from URL
function extractConversationId() {
  const match = window.location.pathname.match(/\/chat\/([^\/]+)/);
  return match ? match[1] : null;
}

// Extract message text from element
function extractMessageText(element) {
  return element.textContent.trim().slice(0, 500);
}

// Detect and process messages
async function processMessages() {
  // Claude messages have data-test-render-count attribute
  const messageContainers = document.querySelectorAll('[data-test-render-count]');
  
  console.log(`Universal Bookmarks: Found ${messageContainers.length} Claude message containers`);
  
  if (messageContainers.length === 0) {
    console.log('Universal Bookmarks: No message containers found.');
    return;
  }
  
  // Filter to only process unprocessed messages with substantial content
  let messageElements = Array.from(messageContainers).filter(container => {
    if (container.dataset.ubProcessed) return false;
    return container.textContent.length > 50;
  });
  
  console.log(`Universal Bookmarks: Processing ${messageElements.length} messages`);
  
  if (messageElements.length === 0) {
    return;
  }

  for (const element of messageElements) {
    // Mark as processed immediately
    element.dataset.ubProcessed = 'true';
    
    // Generate ID
    const contentSnippet = element.textContent.substring(0, 30).replace(/\W+/g, '-');
    const messageId = `claude-msg-${contentSnippet}`;

    // Add ID
    if (!element.id) {
      element.id = messageId;
    }

    // Add wrapper class and positioning
    element.classList.add('ub-message-wrapper');
    if (!element.style.position || element.style.position === 'static') {
      element.style.position = 'relative';
    }

    // Extract message data
    const messageData = {
      id: messageId,
      role: 'assistant',
      text: extractMessageText(element)
    };

    // Create and add bookmark button
    const bookmarkBtn = createBookmarkButton(element, messageData);
    element.appendChild(bookmarkBtn);
    
    console.log('Universal Bookmarks: Added button to message:', messageId);
  }
}

// Initialize observer
function init() {
  console.log('Universal Bookmarks: Initializing...');
  
  // Initial processing
  processMessages();

  // Watch for new messages
  const observer = new MutationObserver((mutations) => {
    clearTimeout(observer.timeoutId);
    observer.timeoutId = setTimeout(() => {
      processMessages();
    }, 500);
  });

  // Observe body
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.log('Universal Bookmarks: Watching for Claude messages');
}

// Wait for page to load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  setTimeout(init, 1000);
}

// Also run after delay
setTimeout(() => {
  console.log('Universal Bookmarks: Running delayed init...');
  processMessages();
}, 3000);