import React, { useState, useEffect } from 'react';
import storage from '../utils/storage';
import BookmarkCard from '../components/BookmarkCard';
import SearchBar from '../components/SearchBar';

const Popup = () => {
    const [bookmarks, setBookmarks] = useState([]);
    const [filteredBookmarks, setFilteredBookmarks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedPlatform, setSelectedPlatform] = useState('all');
    const [stats, setStats] = useState({ total: 0, chatgpt: 0, claude: 0, gemini: 0 });

    // Load bookmarks on mount
    useEffect(() => {
        loadBookmarks();
    }, []);

    // Filter bookmarks when search or platform changes
    useEffect(() => {
        filterBookmarks();
    }, [searchQuery, selectedPlatform, bookmarks]);

    const loadBookmarks = async () => {
        setLoading(true);
        try {
            const allBookmarks = await storage.getAllBookmarks();
            setBookmarks(allBookmarks);

            // Calculate stats
            const stats = {
                total: allBookmarks.length,
                chatgpt: allBookmarks.filter(b => b.platform === 'chatgpt').length,
                claude: allBookmarks.filter(b => b.platform === 'claude').length,
                gemini: allBookmarks.filter(b => b.platform === 'gemini').length
            };
            setStats(stats);
        } catch (error) {
            console.error('Error loading bookmarks:', error);
        } finally {
            setLoading(false);
        }
    };

    const filterBookmarks = () => {
        let filtered = [...bookmarks];

        // Filter by platform
        if (selectedPlatform !== 'all') {
            filtered = filtered.filter(b => b.platform === selectedPlatform);
        }

        // Filter by search query
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(b =>
                b.title?.toLowerCase().includes(query) ||
                b.content?.toLowerCase().includes(query) ||
                b.tags?.some(tag => tag.toLowerCase().includes(query))
            );
        }

        setFilteredBookmarks(filtered);
    };

    const handleDelete = async (id) => {
        const result = await storage.deleteBookmark(id);
        if (result.success) {
            await loadBookmarks();
        }
    };

    const handleOpenBookmark = (bookmark) => {
        chrome.tabs.create({ url: bookmark.url });
    };

    const platformColors = {
        chatgpt: 'bg-green-100 text-green-800',
        claude: 'bg-orange-100 text-orange-800',
        gemini: 'bg-blue-100 text-blue-800'
    };

    return (
        <div className="w-full h-full bg-gray-50 flex flex-col">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
                <h1 className="text-xl font-bold mb-1">Universal Bookmarks</h1>
                <p className="text-sm text-blue-100">Your AI conversations, saved</p>
            </div>

            {/* Stats */}
            <div className="bg-white border-b p-3">
                <div className="grid grid-cols-4 gap-2 text-center">
                    <button
                        onClick={() => setSelectedPlatform('all')}
                        className={`p-2 rounded-lg transition ${selectedPlatform === 'all'
                                ? 'bg-blue-100 text-blue-700 font-semibold'
                                : 'hover:bg-gray-100'
                            }`}
                    >
                        <div className="text-lg font-bold">{stats.total}</div>
                        <div className="text-xs text-gray-600">All</div>
                    </button>
                    <button
                        onClick={() => setSelectedPlatform('chatgpt')}
                        className={`p-2 rounded-lg transition ${selectedPlatform === 'chatgpt'
                                ? 'bg-green-100 text-green-700 font-semibold'
                                : 'hover:bg-gray-100'
                            }`}
                    >
                        <div className="text-lg font-bold">{stats.chatgpt}</div>
                        <div className="text-xs text-gray-600">GPT</div>
                    </button>
                    <button
                        onClick={() => setSelectedPlatform('claude')}
                        className={`p-2 rounded-lg transition ${selectedPlatform === 'claude'
                                ? 'bg-orange-100 text-orange-700 font-semibold'
                                : 'hover:bg-gray-100'
                            }`}
                    >
                        <div className="text-lg font-bold">{stats.claude}</div>
                        <div className="text-xs text-gray-600">Claude</div>
                    </button>
                    <button
                        onClick={() => setSelectedPlatform('gemini')}
                        className={`p-2 rounded-lg transition ${selectedPlatform === 'gemini'
                                ? 'bg-blue-100 text-blue-700 font-semibold'
                                : 'hover:bg-gray-100'
                            }`}
                    >
                        <div className="text-lg font-bold">{stats.gemini}</div>
                        <div className="text-xs text-gray-600">Gemini</div>
                    </button>
                </div>
            </div>

            {/* Search */}
            <div className="p-3 bg-white border-b">
                <SearchBar
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Search bookmarks..."
                />
            </div>

            {/* Bookmarks List */}
            <div className="flex-1 overflow-y-auto p-3">
                {loading ? (
                    <div className="flex items-center justify-center h-full">
                        <div className="text-gray-500">Loading bookmarks...</div>
                    </div>
                ) : filteredBookmarks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center p-6">
                        <div className="text-6xl mb-4">🔖</div>
                        {bookmarks.length === 0 ? (
                            <>
                                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                                    No bookmarks yet
                                </h3>
                                <p className="text-sm text-gray-600 mb-4">
                                    Visit ChatGPT, Claude, or Gemini and click the bookmark icon on any message to save it!
                                </p>
                            </>
                        ) : (
                            <>
                                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                                    No results found
                                </h3>
                                <p className="text-sm text-gray-600">
                                    Try a different search or filter
                                </p>
                            </>
                        )}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredBookmarks.map((bookmark) => (
                            <BookmarkCard
                                key={bookmark.id}
                                bookmark={bookmark}
                                onOpen={() => handleOpenBookmark(bookmark)}
                                onDelete={() => handleDelete(bookmark.id)}
                                platformColor={platformColors[bookmark.platform]}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Footer */}
            {bookmarks.length > 0 && (
                <div className="bg-white border-t p-2 text-center text-xs text-gray-500">
                    {filteredBookmarks.length} of {bookmarks.length} bookmarks
                </div>
            )}
        </div>
    );
};

export default Popup;