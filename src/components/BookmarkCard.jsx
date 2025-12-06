import React from 'react';

const BookmarkCard = ({ bookmark, onOpen, onDelete, platformColor }) => {
    const formatDate = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));

        if (diffInHours < 1) return 'Just now';
        if (diffInHours < 24) return `${diffInHours}h ago`;
        if (diffInHours < 48) return 'Yesterday';
        return date.toLocaleDateString();
    };

    const truncateText = (text, maxLength = 150) => {
        if (!text) return '';
        return text.length > maxLength ? text.slice(0, maxLength) + '...' : text;
    };

    return (
        <div className="bg-white rounded-lg border border-gray-200 p-3 hover:shadow-md transition-shadow cursor-pointer group">
            <div onClick={onOpen}>
                {/* Header */}
                <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${platformColor}`}>
                                {bookmark.platform}
                            </span>
                            <span className="text-xs text-gray-500">
                                {formatDate(bookmark.timestamp)}
                            </span>
                        </div>
                        {bookmark.title && (
                            <h3 className="text-sm font-semibold text-gray-900 mb-1">
                                {truncateText(bookmark.title, 60)}
                            </h3>
                        )}
                    </div>
                </div>

                {/* Content Preview */}
                <p className="text-sm text-gray-700 mb-2 leading-relaxed">
                    {truncateText(bookmark.content)}
                </p>

                {/* Tags */}
                {bookmark.tags && bookmark.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                        {bookmark.tags.slice(0, 3).map((tag, index) => (
                            <span
                                key={index}
                                className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs"
                            >
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                    onClick={onOpen}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                    Open conversation →
                </button>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('Delete this bookmark?')) {
                            onDelete();
                        }
                    }}
                    className="text-xs text-red-600 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                    Delete
                </button>
            </div>
        </div>
    );
};

export default BookmarkCard;