// Chrome Storage API wrapper for bookmark management
// Uses chrome.storage.local which is accessible from all extension contexts

// Get chrome API reference that works in all contexts
const getChromeAPI = () => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
        return chrome;
    }
    if (typeof globalThis !== 'undefined' && globalThis.chrome && globalThis.chrome.storage) {
        return globalThis.chrome;
    }
    if (typeof window !== 'undefined' && window.chrome && window.chrome.storage) {
        return window.chrome;
    }
    return null;
};

class BookmarkStorage {
    constructor() {
        this.STORAGE_KEY = 'bookmarks';

        // Check if chrome.storage is available
        const chromeAPI = getChromeAPI();
        if (!chromeAPI) {
            console.error('Chrome storage API is not available. This extension requires chrome.storage.');
        }
    }

    // Get all bookmarks from storage
    async _getBookmarksData() {
        return new Promise((resolve, reject) => {
            try {
                const chromeAPI = getChromeAPI();
                if (!chromeAPI) {
                    reject(new Error('Chrome API not available'));
                    return;
                }

                chromeAPI.storage.local.get([this.STORAGE_KEY], (result) => {
                    if (chromeAPI.runtime && chromeAPI.runtime.lastError) {
                        console.error('Chrome storage get error:', chromeAPI.runtime.lastError);
                        reject(chromeAPI.runtime.lastError);
                    } else {
                        resolve(result[this.STORAGE_KEY] || []);
                    }
                });
            } catch (error) {
                // Check for extension context invalidated error
                if (error.message && error.message.includes('Extension context invalidated')) {
                    console.log('Universal Bookmarks: Extension context invalidated. Please reload the page.');
                } else {
                    console.error('Exception in _getBookmarksData:', error);
                }
                reject(error);
            }
        });
    }

    // Save bookmarks to storage
    async _setBookmarksData(bookmarks) {
        return new Promise((resolve, reject) => {
            try {
                const chromeAPI = getChromeAPI();
                if (!chromeAPI) {
                    reject(new Error('Chrome API not available'));
                    return;
                }

                chromeAPI.storage.local.set({ [this.STORAGE_KEY]: bookmarks }, () => {
                    if (chromeAPI.runtime && chromeAPI.runtime.lastError) {
                        console.error('Chrome storage set error:', chromeAPI.runtime.lastError);
                        reject(chromeAPI.runtime.lastError);
                    } else {
                        resolve();
                    }
                });
            } catch (error) {
                console.error('Exception in _setBookmarksData:', error);
                reject(error);
            }
        });
    }

    // Add a new bookmark
    async addBookmark(bookmark) {
        try {
            const bookmarks = await this._getBookmarksData();

            // Generate a unique ID
            const id = Date.now() + Math.random().toString(36).substr(2, 9);

            const newBookmark = {
                id,
                platform: bookmark.platform,
                url: bookmark.url,
                title: bookmark.title || '',
                content: bookmark.content || '',
                messageId: bookmark.messageId || null,
                timestamp: bookmark.timestamp || Date.now(),
                tags: bookmark.tags || [],
                collection: bookmark.collection || 'default',
                metadata: bookmark.metadata || {}
            };

            bookmarks.unshift(newBookmark); // Add to beginning
            await this._setBookmarksData(bookmarks);

            console.log('Bookmark added with ID:', id);
            return { success: true, id };
        } catch (error) {
            console.error('Error adding bookmark:', error);
            return { success: false, error: error.message };
        }
    }

    // Get all bookmarks
    async getAllBookmarks() {
        try {
            const bookmarks = await this._getBookmarksData();
            // Sort by timestamp descending (newest first)
            return bookmarks.sort((a, b) => b.timestamp - a.timestamp);
        } catch (error) {
            console.error('Error getting bookmarks:', error);
            return [];
        }
    }

    // Get bookmarks by platform
    async getBookmarksByPlatform(platform) {
        try {
            const bookmarks = await this.getAllBookmarks();
            return bookmarks.filter(b => b.platform === platform);
        } catch (error) {
            console.error('Error getting bookmarks by platform:', error);
            return [];
        }
    }

    // Search bookmarks
    async searchBookmarks(query) {
        try {
            const allBookmarks = await this.getAllBookmarks();
            const lowerQuery = query.toLowerCase();

            return allBookmarks.filter(bookmark =>
                bookmark.title?.toLowerCase().includes(lowerQuery) ||
                bookmark.content?.toLowerCase().includes(lowerQuery) ||
                bookmark.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
            );
        } catch (error) {
            console.error('Error searching bookmarks:', error);
            return [];
        }
    }

    // Find bookmark by messageId and platform
    async findBookmarkByMessageId(messageId, platform) {
        try {
            const bookmarks = await this._getBookmarksData();
            return bookmarks.find(b => b.messageId === messageId && b.platform === platform);
        } catch (error) {
            console.error('Error finding bookmark by messageId:', error);
            return null;
        }
    }

    // Get bookmarks by collection
    async getBookmarksByCollection(collection) {
        try {
            const bookmarks = await this.getAllBookmarks();
            return bookmarks.filter(b => b.collection === collection);
        } catch (error) {
            console.error('Error getting bookmarks by collection:', error);
            return [];
        }
    }

    // Update bookmark
    async updateBookmark(id, updates) {
        try {
            const bookmarks = await this._getBookmarksData();
            const index = bookmarks.findIndex(b => b.id === id);

            if (index === -1) {
                return { success: false, error: 'Bookmark not found' };
            }

            bookmarks[index] = { ...bookmarks[index], ...updates };
            await this._setBookmarksData(bookmarks);

            return { success: true };
        } catch (error) {
            console.error('Error updating bookmark:', error);
            return { success: false, error: error.message };
        }
    }

    // Delete bookmark
    async deleteBookmark(id) {
        try {
            const bookmarks = await this._getBookmarksData();
            const filtered = bookmarks.filter(b => b.id !== id);
            await this._setBookmarksData(filtered);
            return { success: true };
        } catch (error) {
            console.error('Error deleting bookmark:', error);
            return { success: false, error: error.message };
        }
    }

    // Get bookmark count
    async getCount() {
        try {
            const bookmarks = await this._getBookmarksData();
            return bookmarks.length;
        } catch (error) {
            console.error('Error getting count:', error);
            return 0;
        }
    }

    // Clear all bookmarks
    async clearAll() {
        try {
            await this._setBookmarksData([]);
            return { success: true };
        } catch (error) {
            console.error('Error clearing bookmarks:', error);
            return { success: false, error: error.message };
        }
    }
}

// Create singleton instance
const storage = new BookmarkStorage();

// Export as default and named export for compatibility
export default storage;
export { storage };