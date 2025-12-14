#!/bin/bash

# Quick start script for local development

echo "🚀 Client Management Platform - Quick Start"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from example..."
    cp .env.example .env
    echo "⚠️  Please edit .env with your database credentials"
    exit 1
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if Prisma client is generated
echo "🔧 Generating Prisma client..."
npx prisma generate

# Check if database is migrated
echo "🗄️  Running database migrations..."
npx prisma migrate deploy

# Ask if user wants to seed database
read -p "🌱 Do you want to seed the database with demo users? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    npm run db:seed
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "🏃 Starting development server..."
npm run dev
