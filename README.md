# Client Management Platform

A comprehensive full-stack web application for managing client documentation, contracts, time tracking, and communication. Built with Next.js, PostgreSQL, and designed for deployment on Kubernetes.

## Features

### 📄 **Documentation Management**
- Sync markdown documentation from private Git repositories
- Automatic syncing with SSH key authentication
- Repository-based organization per client
- Comment and discuss specific sections or lines
- Version tracking with commit hashes

### 📝 **Contract Management**
- Create and manage client contracts
- Electronic signature support
- Version history tracking
- Inline commenting
- Change request system for client feedback
- Status tracking (Draft, Pending, Signed, Rejected)

### ⏱️ **Time Tracking**
- Manual time entry logging (Admin)
- Per-client time reports
- Hourly tracking with descriptions
- Total hours calculation

### 👥 **User Management**
- Role-based access control (Admin/Client)
- Secure JWT authentication
- User-specific data access

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT-based with bcryptjs password hashing
- **Git Integration**: simple-git with SSH key support
- **Encryption**: AES-256-CBC for SSH private keys
- **Markdown**: react-markdown with GitHub Flavored Markdown
- **Deployment**: Docker + Kubernetes

## Getting Started

### Prerequisites

- Node.js 20+ 
- PostgreSQL database
- Git
- (Optional) Docker and Kubernetes for deployment

### Local Development

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd management-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/clientportal?schema=public"
   JWT_SECRET="your-secret-key-change-in-production"
   ENCRYPTION_KEY="your-32-character-encryption-key!"
   REPOS_DIR="/tmp/repos"
   ```

4. **Set up the database**
   ```bash
   # Generate Prisma client
   npx prisma generate
   
   # Run migrations
   npx prisma migrate dev
   
   # (Optional) Seed database with initial admin user
   npm run db:seed
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Open the application**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

### Creating the First Admin User

After setting up the database, you'll need to create an admin user to access the system:

```bash
# Using psql or your database tool
psql $DATABASE_URL

# Insert admin user (password: "admin123" - change this!)
INSERT INTO users (id, email, username, password, name, role, "createdAt", "updatedAt")
VALUES (
  'admin1',
  'admin@example.com',
  'admin',
  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
  'Admin User',
  'ADMIN',
  NOW(),
  NOW()
);
```

## Deployment to Kubernetes

### 1. Build Docker Image

```bash
docker build -t your-registry/client-portal:latest .
docker push your-registry/client-portal:latest
```

### 2. Update Kubernetes Configuration

Edit `k8s/configmap.yaml` and `k8s/deployment.yaml`:
- Update the image name in `deployment.yaml`
- Update secrets in `configmap.yaml`
- Update domain in `ingress.yaml`

### 3. Deploy PostgreSQL (or use external database)

```bash
kubectl apply -f k8s/pvc.yaml
kubectl apply -f k8s/postgres.yaml
```

**OR** update `configmap.yaml` with your external PostgreSQL connection string.

### 4. Deploy Application

```bash
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
```

### 5. Run Database Migrations

```bash
# Get the pod name
kubectl get pods

# Execute migration
kubectl exec -it <pod-name> -- npx prisma migrate deploy
```

### 6. Create Admin User

Follow the same steps as local development using `kubectl exec`.

## Usage Guide

### For Administrators

1. **Add a Client**
   - Go to Admin panel → Create new user with CLIENT role

2. **Add Repository**
   - Go to Admin panel → Repositories
   - Add repository URL, branch, and SSH private key
   - Click "Sync" to pull documentation

3. **Create Contract**
   - Go to Contracts → Create Contract
   - Write contract in Markdown
   - Assign to client

4. **Log Time**
   - Go to Time Tracking → Add Entry
   - Select client, date, hours, and description

### For Clients

1. **View Documents**
   - Browse synced documentation
   - Add comments and questions

2. **Review Contracts**
   - Read contract details
   - Add comments or change requests
   - Electronically sign when ready

3. **View Time Reports**
   - See time logged on your project
   - Track hours and activities

## API Documentation

### Authentication
- `POST /api/auth/login` - Login with username/password
- `POST /api/auth/register` - Register new user (admin only in practice)
- `GET /api/auth/me` - Get current user

### Documents
- `GET /api/documents` - List all documents
- `GET /api/documents/[id]` - Get document details
- `POST /api/documents/[id]/comments` - Add comment

### Repositories
- `GET /api/repositories` - List repositories
- `POST /api/repositories` - Create repository (admin)
- `POST /api/repositories/[id]/sync` - Sync repository

### Contracts
- `GET /api/contracts` - List contracts
- `POST /api/contracts` - Create contract (admin)
- `GET /api/contracts/[id]` - Get contract details
- `POST /api/contracts/[id]/sign` - Sign contract
- `POST /api/contracts/[id]/comments` - Add comment
- `POST /api/contracts/[id]/change-requests` - Request change

### Time Tracking
- `GET /api/time` - List time entries
- `POST /api/time` - Create time entry (admin)
- `PATCH /api/time/[id]` - Update time entry (admin)
- `DELETE /api/time/[id]` - Delete time entry (admin)

## Security Considerations

- **JWT Secrets**: Change `JWT_SECRET` in production
- **Encryption Keys**: Use strong 32-character `ENCRYPTION_KEY`
- **Database**: Use strong passwords and secure connections
- **SSH Keys**: Stored encrypted in database
- **HTTPS**: Always use HTTPS in production (configured in Ingress)
- **Rate Limiting**: Consider adding rate limiting for API endpoints

## Project Structure

```
.
├── src/
│   ├── app/              # Next.js App Router pages
│   │   ├── api/          # API routes
│   │   ├── dashboard/    # Dashboard page
│   │   ├── documents/    # Documents pages
│   │   ├── contracts/    # Contracts pages
│   │   ├── time/         # Time tracking pages
│   │   └── layout.tsx    # Root layout
│   ├── components/       # React components
│   │   ├── ui/           # Reusable UI components
│   │   └── Navigation.tsx
│   ├── contexts/         # React contexts
│   │   └── AuthContext.tsx
│   └── lib/              # Utility libraries
│       ├── auth.ts       # Authentication utilities
│       ├── db.ts         # Database client
│       ├── encryption.ts # SSH key encryption
│       └── git-sync.ts   # Git synchronization
├── prisma/
│   └── schema.prisma     # Database schema
├── k8s/                  # Kubernetes manifests
├── Dockerfile            # Docker build configuration
└── package.json          # Dependencies
```

## Contributing

This is a proprietary project for managing contractor-client relationships.

## License

Proprietary - All Rights Reserved

## Support

For issues or questions, contact your system administrator.
