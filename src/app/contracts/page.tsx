'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import Link from 'next/link';
import { format } from 'date-fns';

interface Contract {
    id: string;
    title: string;
    status: string;
    version: number;
    createdAt: string;
    client: {
        name: string;
    };
    signatures: Array<{
        id: string;
        signedAt: string;
    }>;
    _count: {
        comments: number;
        changeRequests: number;
    };
}

export default function ContractsPage() {
    const { user, token, isLoading } = useAuth();
    const router = useRouter();
    const [contracts, setContracts] = useState<Contract[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/');
        }
    }, [user, isLoading, router]);

    useEffect(() => {
        if (token) {
            fetchContracts();
        }
    }, [token]);

    const fetchContracts = async () => {
        try {
            const response = await fetch('/api/contracts', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setContracts(data.contracts);
            }
        } catch (error) {
            console.error('Error fetching contracts:', error);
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
                    Contracts
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                    Review, comment, and sign your contracts
                </p>
            </div>

            {contracts.length === 0 ? (
                <Card>
                    <div className="text-center py-12">
                        <p className="text-gray-500 dark:text-gray-400">
                            No contracts available yet.
                        </p>
                    </div>
                </Card>
            ) : (
                <div className="space-y-4">
                    {contracts.map((contract) => (
                        <Link key={contract.id} href={`/contracts/${contract.id}`}>
                            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                            {contract.title}
                                        </h3>
                                        {user.role === 'ADMIN' && (
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                                                Client: {contract.client.name}
                                            </p>
                                        )}
                                        <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                                            <span>{contract._count.comments} comments</span>
                                            <span>{contract._count.changeRequests} change requests</span>
                                            <span>v{contract.version}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-2">
                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${contract.status === 'SIGNED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                                contract.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                                    'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                            }`}>
                                            {contract.status}
                                        </span>
                                        {contract.signatures.length > 0 && (
                                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                                Signed {format(new Date(contract.signatures[0].signedAt), 'MMM d, yyyy')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
