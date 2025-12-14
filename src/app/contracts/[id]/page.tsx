'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MarkdownViewer } from '@/components/ui/MarkdownViewer';
import { CommentThread } from '@/components/ui/CommentThread';
import { format } from 'date-fns';

interface ContractData {
    id: string;
    title: string;
    content: string;
    status: string;
    version: number;
    createdAt: string;
    client: {
        id: string;
        name: string;
        email: string;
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
    signatures: Array<{
        id: string;
        signedAt: string;
        signer: {
            id: string;
            name: string;
            email: string;
        };
    }>;
    changeRequests: Array<{
        id: string;
        section: string;
        requestedChange: string;
        reason: string;
        status: string;
        createdAt: string;
    }>;
}

export default function ContractPage() {
    const { user, token, isLoading } = useAuth();
    const router = useRouter();
    const params = useParams();
    const [contract, setContract] = useState<ContractData | null>(null);
    const [loading, setLoading] = useState(true);
    const [signing, setSigning] = useState(false);

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/');
        }
    }, [user, isLoading, router]);

    useEffect(() => {
        if (token && params.id) {
            fetchContract();
        }
    }, [token, params.id]);

    const fetchContract = async () => {
        try {
            const response = await fetch(`/api/contracts/${params.id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setContract(data.contract);
            } else {
                router.push('/contracts');
            }
        } catch (error) {
            console.error('Error fetching contract:', error);
            router.push('/contracts');
        } finally {
            setLoading(false);
        }
    };

    const handleSign = async () => {
        if (!confirm('Are you sure you want to sign this contract? This action cannot be undone.')) {
            return;
        }

        setSigning(true);
        try {
            const response = await fetch(`/api/contracts/${params.id}/sign`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                await fetchContract(); // Refresh contract data
                alert('Contract signed successfully!');
            } else {
                throw new Error('Failed to sign contract');
            }
        } catch (error) {
            alert('Error signing contract');
        } finally {
            setSigning(false);
        }
    };

    const handleAddComment = async (content: string, lineNumber?: number, section?: string) => {
        try {
            const response = await fetch(`/api/contracts/${params.id}/comments`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ content, lineNumber, section }),
            });

            if (response.ok) {
                const data = await response.json();
                setContract(prev => prev ? {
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

    if (!contract) return null;

    const isSigned = contract.signatures.length > 0;
    const canSign = user.role === 'CLIENT' && !isSigned && contract.status === 'PENDING';

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-6">
                <Button variant="ghost" onClick={() => router.push('/contracts')}>
                    ← Back to Contracts
                </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <Card title={contract.title}>
                        <div className="mb-4 space-y-2">
                            <div className="flex items-center gap-2">
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${contract.status === 'SIGNED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                                        contract.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                                            'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                                    }`}>
                                    {contract.status}
                                </span>
                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                    Version {contract.version}
                                </span>
                            </div>

                            {isSigned && (
                                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                                    <p className="text-sm text-green-800 dark:text-green-200">
                                        ✓ Signed by {contract.signatures[0].signer.name} on{' '}
                                        {format(new Date(contract.signatures[0].signedAt), 'MMM d, yyyy')}
                                    </p>
                                </div>
                            )}

                            {canSign && (
                                <Button
                                    onClick={handleSign}
                                    disabled={signing}
                                    className="w-full"
                                >
                                    {signing ? 'Signing...' : '✍️ Sign Contract'}
                                </Button>
                            )}
                        </div>

                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                            <MarkdownViewer content={contract.content} />
                        </div>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CommentThread
                            comments={contract.comments}
                            onAddComment={handleAddComment}
                        />
                    </Card>

                    {contract.changeRequests.length > 0 && (
                        <Card title="Change Requests">
                            <div className="space-y-3">
                                {contract.changeRequests.map((cr) => (
                                    <div key={cr.id} className="border-b border-gray-200 dark:border-gray-700 pb-3 last:border-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                                {cr.section}
                                            </span>
                                            <span className={`text-xs px-2 py-1 rounded ${cr.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                                    cr.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                                                        'bg-yellow-100 text-yellow-800'
                                                }`}>
                                                {cr.status}
                                            </span>
                                        </div>
                                        <p className="text-sm text-gray-700 dark:text-gray-300">{cr.requestedChange}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{cr.reason}</p>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
