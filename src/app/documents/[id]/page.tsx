'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MarkdownViewer } from '@/components/ui/MarkdownViewer';
import { CommentThread } from '@/components/ui/CommentThread';

interface DocumentData {
    id: string;
    title: string;
    content: string;
    filePath: string;
    commitHash: string;
    repository: {
        id: string;
        name: string;
        gitUrl: string;
    };
    comments: Array<{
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
    }>;
}

export default function DocumentPage() {
    const { user, token, isLoading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const [document, setDocument] = useState<DocumentData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/');
        }
    }, [user, isLoading, router]);

    useEffect(() => {
        if (token && params.id) {
            fetchDocument();
        }
    }, [token, params.id]);

    const fetchDocument = async () => {
        try {
            const response = await fetch(`/api/documents/${params.id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDocument(data.document);
            } else {
                router.push('/documents');
            }
        } catch (error) {
            console.error('Error fetching document:', error);
            router.push('/documents');
        } finally {
            setLoading(false);
        }
    };

    const handleAddComment = async (content: string, lineNumber?: number, section?: string) => {
        try {
            const response = await fetch(`/api/documents/${params.id}/comments`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ content, lineNumber, section }),
            });

            if (response.ok) {
                const data = await response.json();
                setDocument(prev => prev ? {
                    ...prev,
                    comments: [data.comment, ...prev.comments],
                } : null);
            } else {
                throw new Error('Failed to add comment');
            }
        } catch (error) {
            throw error;
        }
    };

    if (isLoading || !user || loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-gray-600 dark:text-gray-400">Loading...</div>
            </div>
        );
    }

    if (!document) return null;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-6">
                <Button variant="ghost" onClick={() => router.push('/documents')}>
                    ← Back to Documents
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Card title={document.title}>
                        <div className="mb-4 space-y-1">
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                <strong>Repository:</strong> {document.repository.name}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                <strong>File:</strong> {document.filePath}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                <strong>Commit:</strong> <code className="text-xs">{document.commitHash.substring(0, 7)}</code>
                            </p>
                        </div>

                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                            <MarkdownViewer content={document.content} />
                        </div>
                    </Card>
                </div>

                <div>
                    <Card>
                        <CommentThread
                            comments={document.comments}
                            onAddComment={handleAddComment}
                        />
                    </Card>
                </div>
            </div>
        </div>
    );
}
