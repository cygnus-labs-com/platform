import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/auth';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding database...');

    // Create admin user
    const adminPassword = await hashPassword('admin123');

    const admin = await prisma.user.upsert({
        where: { email: 'admin@example.com' },
        update: {},
        create: {
            email: 'admin@example.com',
            username: 'admin',
            password: adminPassword,
            name: 'Admin User',
            role: 'ADMIN',
        },
    });

    console.log('Created admin user:', admin.email);
    console.log('Username: admin');
    console.log('Password: admin123');
    console.log('\n⚠️  IMPORTANT: Change this password after first login!');

    // Create a demo client user
    const clientPassword = await hashPassword('client123');

    const client = await prisma.user.upsert({
        where: { email: 'client@example.com' },
        update: {},
        create: {
            email: 'client@example.com',
            username: 'client',
            password: clientPassword,
            name: 'Demo Client',
            role: 'CLIENT',
        },
    });

    console.log('\nCreated client user:', client.email);
    console.log('Username: client');
    console.log('Password: client123');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
