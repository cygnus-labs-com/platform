'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import Link from 'next/link';
import { format } from 'date-fns';

interface Document {
    id: string;
    title: string;
    filePath: string;
    updatedAt: string;
    repository: {
        id: string;
        name: string;
    };
    _count: {
        comments: number;
    };
}

export default function DocumentsPage() {
    const { user, token, isLoading } = useAuth();
    const router = useRouter();
    const [documents, setDocuments] = useState<Document[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/');
        }
    }, [user, isLoading, router]);

    useEffect(() => {
        if (token) {
            fetchDocuments();
        }
    }, [token]);

    const fetchDocuments = async () => {
        try {
            const response = await fetch('/api/documents', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setDocuments(data.documents);
            }
        } catch (error) {
            console.error('Error fetching documents:', error);
        } finally {
            setLoading(false);
        }
    };

    if (isLoading || !user || loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-gray-600 dark:text-gray-400">Loading...</div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    Documents
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                    Project documentation synced from Git repositories
                </p>
            </div>

            {documents.length === 0 ? (
                <Card>
                    <div className="text-center py-12">
                        <p className="text-gray-500 dark:text-gray-400">
                            No documents available yet.
                        </p>
                        {user.role === 'ADMIN' && (
                            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                                Add a repository and sync documents in the Admin panel.
                            </p>
                        )}
                    </div>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {documents.map((doc) => (
                        <Link key={doc.id} href={`/documents/${doc.id}`}>
                            <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                    {doc.title}
                                </h3>
                                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                                    {doc.repository.name}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-500 mb-2">
                                    {doc.filePath}
                                </p>
                                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                                    <span>
                                        Updated {format(new Date(doc.updatedAt), 'MMM d, yyyy')}
                                    </span>
                                    <span>{doc._count.comments} comments</span>
                                </div>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
