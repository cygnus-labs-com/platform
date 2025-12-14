'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';

export default function DashboardPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/');
        }
    }, [user, isLoading, router]);

    if (isLoading || !user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-gray-600 dark:text-gray-400">Loading...</div>
            </div>
        );
    }

    const isAdmin = user.role === 'ADMIN';

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    Welcome, {user.name}!
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-2">
                    {isAdmin ? 'Admin Dashboard' : 'Client Portal'}
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card
                    title="📄 Documents"
                    className="hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => router.push('/documents')}
                >
                    <p className="text-gray-600 dark:text-gray-400">
                        View and comment on project documentation
                    </p>
                </Card>

                <Card
                    title="📝 Contracts"
                    className="hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => router.push('/contracts')}
                >
                    <p className="text-gray-600 dark:text-gray-400">
                        Review, comment, and sign contracts
                    </p>
                </Card>

                <Card
                    title="⏱️ Time Tracking"
                    className="hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => router.push('/time')}
                >
                    <p className="text-gray-600 dark:text-gray-400">
                        {isAdmin ? 'Log time entries' : 'View time reports'}
                    </p>
                </Card>

                {isAdmin && (
                    <Card
                        title="⚙️ Admin Panel"
                        className="hover:shadow-lg transition-shadow cursor-pointer"
                        onClick={() => router.push('/admin')}
                    >
                        <p className="text-gray-600 dark:text-gray-400">
                            Manage users, repositories, and sync documentation
                        </p>
                    </Card>
                )}
            </div>
        </div>
    );
}
