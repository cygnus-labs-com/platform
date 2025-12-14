'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { format } from 'date-fns';

interface TimeEntry {
    id: string;
    date: string;
    hours: number;
    description: string;
    client: {
        id: string;
        name: string;
    };
}

export default function TimePage() {
    const { user, token, isLoading } = useAuth();
    const router = useRouter();
    const [entries, setEntries] = useState<TimeEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        date: format(new Date(), 'yyyy-MM-dd'),
        hours: '',
        description: '',
        clientId: '',
    });
    const [clients, setClients] = useState<Array<{ id: string; name: string }>>([]);

    useEffect(() => {
        if (!isLoading && !user) {
            router.push('/');
        }
    }, [user, isLoading, router]);

    useEffect(() => {
        if (token) {
            fetchEntries();
            if (user?.role === 'ADMIN') {
                fetchClients();
            }
        }
    }, [token, user]);

    const fetchEntries = async () => {
        try {
            const response = await fetch('/api/time', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                setEntries(data.timeEntries);
            }
        } catch (error) {
            console.error('Error fetching time entries:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchClients = async () => {
        try {
            const response = await fetch('/api/users', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });

            if (response.ok) {
                const data = await response.json();
                const clientUsers = data.users.filter((u: any) => u.role === 'CLIENT');
                setClients(clientUsers);
            }
        } catch (error) {
            console.error('Error fetching clients:', error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            const response = await fetch('/api/time', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...formData,
                    hours: parseFloat(formData.hours),
                }),
            });

            if (response.ok) {
                await fetchEntries();
                setShowForm(false);
                setFormData({
                    date: format(new Date(), 'yyyy-MM-dd'),
                    hours: '',
                    description: '',
                    clientId: '',
                });
            } else {
                alert('Failed to create time entry');
            }
        } catch (error) {
            alert('Error creating time entry');
        }
    };

    if (isLoading || !user || loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-gray-600 dark:text-gray-400">Loading...</div>
            </div>
        );
    }

    const totalHours = entries.reduce((sum, entry) => sum + entry.hours, 0);

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="mb-8 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                        Time Tracking
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        {user.role === 'ADMIN' ? 'Log your time entries' : 'View time spent on your project'}
                    </p>
                </div>
                {user.role === 'ADMIN' && (
                    <Button onClick={() => setShowForm(!showForm)}>
                        {showForm ? 'Cancel' : '+ Add Entry'}
                    </Button>
                )}
            </div>

            {showForm && user.role === 'ADMIN' && (
                <Card className="mb-8">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <Input
                            label="Date"
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            required
                        />

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Client
                            </label>
                            <select
                                value={formData.clientId}
                                onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                required
                            >
                                <option value="">Select a client</option>
                                {clients.map((client) => (
                                    <option key={client.id} value={client.id}>
                                        {client.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <Input
                            label="Hours"
                            type="number"
                            step="0.25"
                            min="0.25"
                            max="24"
                            value={formData.hours}
                            onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                            required
                        />

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Description
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                                rows={3}
                                required
                            />
                        </div>

                        <Button type="submit" className="w-full">
                            Save Entry
                        </Button>
                    </form>
                </Card>
            )}

            <Card>
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                        Time Entries
                    </h3>
                    <span className="text-sm font-medium text-primary-600">
                        Total: {totalHours.toFixed(2)} hours
                    </span>
                </div>

                {entries.length === 0 ? (
                    <div className="text-center py-12">
                        <p className="text-gray-500 dark:text-gray-400">
                            No time entries yet.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {entries.map((entry) => (
                            <div
                                key={entry.id}
                                className="border-b border-gray-200 dark:border-gray-700 pb-3 last:border-0"
                            >
                                <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                        <p className="text-gray-900 dark:text-gray-100">{entry.description}</p>
                                        {user.role === 'ADMIN' && (
                                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                                Client: {entry.client.name}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right">
                                        <p className="font-semibold text-primary-600">{entry.hours}h</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {format(new Date(entry.date), 'MMM d, yyyy')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
        </div>
    );
}
