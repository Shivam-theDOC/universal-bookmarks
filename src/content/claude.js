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
        // Check if this message is already bookmarked
        const existingBookmark = await storage.findBookmarkByMessageId(messageData.id, 'claude');

        if (existingBookmark) {
            // Remove existing bookmark
            const result = await storage.deleteBookmark(existingBookmark.id);

            if (result.success) {
                button.classList.remove('loading', 'bookmarked');
                button.setAttribute('data-tooltip', 'Bookmark this');
                console.log('Bookmark removed:', existingBookmark.id);
            } else {
                throw new Error(result.error);
            }
        } else {
            // Create new bookmark
            const bookmark = {
                platform: 'claude',
                url: window.location.origin + window.location.pathname + '#' + messageData.id,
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

                // Show success animation
                setTimeout(() => {
                    button.classList.remove('success');
                }, 300);

                console.log('Bookmark saved:', result.id);
            } else {
                throw new Error(result.error);
            }
        }
    } catch (error) {
        console.error('Error handling bookmark:', error);
        button.classList.remove('loading');
        button.setAttribute('data-tooltip', 'Error');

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
    // Try to find the message content
    const contentElement = element.querySelector('[class*="font-claude-message"]') ||
        element.querySelector('div[class*="whitespace-pre-wrap"]') ||
        element;

    return contentElement.textContent.trim().slice(0, 500); // Limit to 500 chars
}

// Detect and process messages
async function processMessages() {
    // Claude messages are typically in divs with specific classes
    // This selector might need adjustment based on Claude's actual DOM structure
    const messageElements = document.querySelectorAll('[data-test-render-count]');

    for (const [index, element] of messageElements.entries()) {
        const messageId = `claude-msg-${index}-${Date.now()}`;

        if (processedMessages.has(messageId)) continue;

        // Determine if it's user or assistant message
        const isAssistant = element.querySelector('[class*="font-claude-message"]') !== null;

        if (!isAssistant) continue; // Only bookmark Claude's responses

        // Add unique ID for scroll navigation
        element.id = messageId;

        // Wrap message for positioning
        if (!element.classList.contains('ub-message-wrapper')) {
            element.style.position = 'relative';
            element.classList.add('ub-message-wrapper');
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

        // Check if already bookmarked and update button state
        const existingBookmark = await storage.findBookmarkByMessageId(messageId, 'claude');
        if (existingBookmark) {
            bookmarkBtn.classList.add('bookmarked');
            bookmarkBtn.setAttribute('data-tooltip', 'Bookmarked!');
        }

        processedMessages.add(messageId);
    }
}

// Scroll to bookmark if URL has fragment
function scrollToBookmark() {
    const fragment = window.location.hash;
    if (!fragment) return;

    const messageId = fragment.substring(1);

    const tryScroll = (attempts = 0) => {
        const element = document.getElementById(messageId);

        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('ub-bookmark-highlight');
            setTimeout(() => {
                element.classList.remove('ub-bookmark-highlight');
            }, 2000);
            console.log('Scrolled to bookmark:', messageId);
        } else if (attempts < 10) {
            setTimeout(() => tryScroll(attempts + 1), 500);
        }
    };

    setTimeout(() => tryScroll(), 1000);
}

// Initialize observer
function init() {
    // Initial processing
    processMessages();

    // Handle scroll to bookmark
    scrollToBookmark();

    // Watch for new messages
    const observer = new MutationObserver((mutations) => {
        // Debounce processing
        clearTimeout(observer.timeoutId);
        observer.timeoutId = setTimeout(() => {
            processMessages();
        }, 500);
    });

    // Observe the main chat container
    const chatContainer = document.querySelector('main') || document.body;
    observer.observe(chatContainer, {
        childList: true,
        subtree: true
    });

    console.log('Universal Bookmarks: Watching for Claude messages');
}

// Wait for page to load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}