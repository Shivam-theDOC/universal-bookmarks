// Gemini content script
console.log('Universal Bookmarks: Gemini content script loaded');

import storage from '../utils/storage.js';

const BOOKMARK_ICON = `
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>
  </svg>
`;

const processedMessages = new Set();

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

async function handleBookmark(button, messageData) {
    button.classList.add('loading');

    try {
        // Check if this message is already bookmarked
        const existingBookmark = await storage.findBookmarkByMessageId(messageData.id, 'gemini');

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
                platform: 'gemini',
                url: window.location.origin + window.location.pathname + '#' + messageData.id,
                title: `Gemini conversation - ${new Date().toLocaleDateString()}`,
                content: messageData.text,
                messageId: messageData.id,
                timestamp: Date.now(),
                tags: ['gemini', 'ai-chat'],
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

function extractConversationId() {
    const match = window.location.pathname.match(/\/chat\/([^\/]+)/);
    return match ? match[1] : null;
}

function extractMessageText(element) {
    // Gemini messages structure
    const contentElement = element.querySelector('[class*="model-response"]') ||
        element.querySelector('[data-test-id*="response"]') ||
        element;

    return contentElement.textContent.trim().slice(0, 500);
}

async function processMessages() {
    // Gemini model responses - selector may need adjustment
    const messageElements = document.querySelectorAll('[data-test-id*="model-response"], .model-response-text');

    for (const [index, element] of messageElements.entries()) {
        const messageId = `gemini-msg-${index}-${Date.now()}`;

        if (processedMessages.has(messageId)) continue;

        // Add unique ID for scroll navigation
        element.id = messageId;

        if (!element.classList.contains('ub-message-wrapper')) {
            element.style.position = 'relative';
            element.classList.add('ub-message-wrapper');
        }

        const messageData = {
            id: messageId,
            role: 'model',
            text: extractMessageText(element)
        };

        const bookmarkBtn = createBookmarkButton(element, messageData);
        element.appendChild(bookmarkBtn);

        // Check if already bookmarked and update button state
        const existingBookmark = await storage.findBookmarkByMessageId(messageId, 'gemini');
        if (existingBookmark) {
            bookmarkBtn.classList.add('bookmarked');
            bookmarkBtn.setAttribute('data-tooltip', 'Bookmarked!');
        }

        processedMessages.add(messageId);
    }
}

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

function init() {
    processMessages();

    // Handle scroll to bookmark
    scrollToBookmark();

    const observer = new MutationObserver((mutations) => {
        clearTimeout(observer.timeoutId);
        observer.timeoutId = setTimeout(() => {
            processMessages();
        }, 500);
    });

    const chatContainer = document.querySelector('main') || document.body;
    observer.observe(chatContainer, {
        childList: true,
        subtree: true
    });

    console.log('Universal Bookmarks: Watching for Gemini messages');
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}