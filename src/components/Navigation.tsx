'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from './ui/Button';

export function Navigation() {
    const pathname = usePathname();
    const { user, logout } = useAuth();

    if (!user) return null;

    const isAdmin = user.role === 'ADMIN';

    const navLinks = [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/documents', label: 'Documents' },
        { href: '/contracts', label: 'Contracts' },
        { href: '/time', label: 'Time Tracking' },
    ];

    if (isAdmin) {
        navLinks.push({ href: '/admin', label: 'Admin' });
    }

    return (
        <nav className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    <div className="flex">
                        <div className="flex-shrink-0 flex items-center">
                            <h1 className="text-xl font-bold text-primary-600">
                                Client Portal
                            </h1>
                        </div>
                        <div className="hidden sm:ml-8 sm:flex sm:space-x-8">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${pathname === link.href
                                            ? 'border-primary-500 text-gray-900 dark:text-gray-100'
                                            : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                                        }`}
                                >
                                    {link.label}
                                </Link>
                            ))}
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-700 dark:text-gray-300">
                            {user.name}
                        </span>
                        <Button variant="ghost" size="sm" onClick={logout}>
                            Logout
                        </Button>
                    </div>
                </div>
            </div>
        </nav>
    );
}
