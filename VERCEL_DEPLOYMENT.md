# Deploying to Vercel

Vercel is the recommended and simplest deployment option for this Next.js application.

## Prerequisites

1. Vercel account (sign up at [vercel.com](https://vercel.com))
2. PostgreSQL database (options below)
3. Git repository (GitHub, GitLab, or Bitbucket)

## Step 1: Database Setup

Choose one of these PostgreSQL hosting options:

### Option A: Vercel Postgres (Recommended for simplicity)

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Create Postgres database
vercel postgres create
```

### Option B: Neon (Free tier available)

1. Sign up at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string

### Option C: Supabase (Free tier available)

1. Sign up at [supabase.com](https://supabase.com)
2. Create a new project
3. Get connection string from Settings → Database

## Step 2: Push Code to Git

```bash
# Initialize git if not already done
git init
git add .
git commit -m "Initial commit"

# Push to GitHub (or GitLab/Bitbucket)
git remote add origin https://github.com/yourusername/client-portal.git
git branch -M main
git push -u origin main
```

## Step 3: Import to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "Add New Project"
3. Import your Git repository
4. Configure project:
   - **Framework Preset**: Next.js (auto-detected)
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next` (default)

## Step 4: Environment Variables

Add these environment variables in Vercel project settings:

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require

# Security - Generate strong random strings!
JWT_SECRET=your-secure-random-jwt-secret-min-32-chars
ENCRYPTION_KEY=your-32-character-encryption-key!

# Storage (will use /tmp in serverless)
REPOS_DIR=/tmp/repos
```

### Generating Secure Secrets

```bash
# Generate JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate ENCRYPTION_KEY (must be exactly 32 characters)
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

## Step 5: Deploy

1. Click "Deploy"
2. Wait for build to complete
3. Once deployed, run migrations:

```bash
# Install Vercel CLI if not already installed
npm i -g vercel

# Link to your project
vercel link

# Run migrations
vercel env pull .env.local
npx prisma migrate deploy

# Or run via Vercel CLI
vercel exec -- npx prisma migrate deploy
```

## Step 6: Seed Initial Users

```bash
# Run seed script
vercel exec -- npm run db:seed
```

Or manually add admin user via database console.

## Step 7: Access Your Application

Your app will be available at: `https://your-project.vercel.app`

## Post-Deployment Configuration

### Custom Domain (Optional)

1. Go to Project Settings → Domains
2. Add your custom domain
3. Follow DNS configuration instructions

### Environment for Production

Vercel automatically sets `NODE_ENV=production` in production deployments.

## Important Notes

### Git Repository Syncing

⚠️ **Serverless Limitation**: Vercel uses serverless functions which have:
- 50 MB deployment size limit
- Temporary file system (`/tmp`)
- 10-second execution limit (Hobby) / 60-second (Pro)

**Recommendations for Git Sync**:

1. **Small Repos**: Clone to `/tmp/repos` (works fine for small documentation repos)
2. **Large Repos**: Consider these alternatives:
   - Use GitHub API to fetch files instead of git clone
   - Implement shallow clones (`git clone --depth 1`)
   - Use cloud storage (S3, Vercel Blob) to cache cloned repos
   - Upgrade to Vercel Pro for higher limits

### SSH Keys Storage

SSH private keys are encrypted and stored in PostgreSQL, which works perfectly on Vercel.

### Auto-Deployment

Vercel automatically deploys on every push to your main branch. Enable preview deployments for PRs in project settings.

## Troubleshooting

### Build Fails

```bash
# Check build logs in Vercel dashboard
# Common fix: ensure all dependencies are in package.json
npm install
git add package.json package-lock.json
git commit -m "Update dependencies"
git push
```

### Database Connection Issues

- Ensure `?sslmode=require` is in DATABASE_URL for production databases
- Check database allows connections from Vercel IPs (usually 0.0.0.0/0 for managed DBs)

### Prisma Client Issues

If you see "Prisma Client not found":

```bash
# Ensure postinstall script generates Prisma client
# Add to package.json if missing:
"scripts": {
  "postinstall": "prisma generate"
}
```

## Cost Comparison

| Feature | Vercel Hobby (Free) | Vercel Pro ($20/mo) | Kubernetes |
|---------|-------------------|-------------------|------------|
| Deployment | Auto from Git | Auto from Git | Manual |
| Scaling | Automatic | Automatic | Manual |
| SSL/HTTPS | Included | Included | Need cert-manager |
| Bandwidth | 100 GB/mo | 1 TB/mo | Depends on cluster |
| Serverless Timeout | 10s | 60s | No limit |
| Best For | MVP/Testing | Production | Self-hosted/Enterprise |

## Recommendation

- **Start with Vercel** (easiest, fastest to deploy)
- **Move to Kubernetes** later if you need:
  - Longer execution times for large repo syncing
  - More control over infrastructure
  - Multi-service deployments
  - Compliance requirements for self-hosting
