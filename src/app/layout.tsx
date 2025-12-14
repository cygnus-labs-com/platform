import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { Navigation } from "@/components/Navigation";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "Client Management Platform",
    description: "Manage client documentation, contracts, and time tracking",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <AuthProvider>
                    <Navigation />
                    <main className="min-h-screen bg-gray-50 dark:bg-gray-900">
                        {children}
                    </main>
                </AuthProvider>
            </body>
        </html>
    );
}
