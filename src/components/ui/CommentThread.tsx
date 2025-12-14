'use client';

import React, { useState } from 'react';
import { format } from 'date-fns';
import { Button } from './Button';
import { Input } from './Input';

interface Comment {
    id: string;
    content: string;
    lineNumber?: number | null;
    section?: string | null;
    createdAt: string;
    author: {
        id: string;
        name: string;
        role: string;
    };
}

interface CommentThreadProps {
    comments: Comment[];
    onAddComment: (content: string, lineNumber?: number, section?: string) => Promise<void>;
}

export function CommentThread({ comments, onAddComment }: CommentThreadProps) {
    const [newComment, setNewComment] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setIsSubmitting(true);
        try {
            await onAddComment(newComment);
            setNewComment('');
        } catch (error) {
            console.error('Error adding comment:', error);
            alert('Failed to add comment');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                Comments ({comments.length})
            </h3>

            <div className="space-y-3">
                {comments.map((comment) => (
                    <div
                        key={comment.id}
                        className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4"
                    >
                        <div className="flex items-start justify-between mb-2">
                            <div>
                                <span className="font-medium text-gray-900 dark:text-gray-100">
                                    {comment.author.name}
                                </span>
                                <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                                    {comment.author.role}
                                </span>
                            </div>
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                {format(new Date(comment.createdAt), 'MMM d, yyyy h:mm a')}
                            </span>
                        </div>

                        {comment.section && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                                Section: {comment.section}
                            </div>
                        )}

                        {comment.lineNumber && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                                Line {comment.lineNumber}
                            </div>
                        )}

                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                            {comment.content}
                        </p>
                    </div>
                ))}

                {comments.length === 0 && (
                    <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                        No comments yet. Be the first to comment!
                    </p>
                )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
                <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                    rows={3}
                    disabled={isSubmitting}
                />
                <div className="flex justify-end">
                    <Button type="submit" disabled={isSubmitting || !newComment.trim()}>
                        {isSubmitting ? 'Adding...' : 'Add Comment'}
                    </Button>
                </div>
            </form>
        </div>
    );
}
