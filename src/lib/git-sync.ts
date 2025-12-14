import simpleGit, { SimpleGit, SimpleGitOptions } from 'simple-git';
import fs from 'fs/promises';
import path from 'path';
import { prisma } from './db';
import { decryptSSHKey } from './encryption';

const REPOS_DIR = process.env.REPOS_DIR || '/tmp/repos';

interface SyncResult {
    documentsAdded: number;
    documentsUpdated: number;
    documentsDeleted: number;
    commit: string;
}

// Ensure repos directory exists
async function ensureReposDir() {
    try {
        await fs.access(REPOS_DIR);
    } catch {
        await fs.mkdir(REPOS_DIR, { recursive: true });
    }
}

// Get git instance for repository
async function getGitInstance(
    repositoryId: string,
    sshPrivateKey?: string
): Promise<SimpleGit> {
    await ensureReposDir();
    const repoPath = path.join(REPOS_DIR, repositoryId);

    const options: Partial<SimpleGitOptions> = {
        baseDir: repoPath,
        binary: 'git',
        maxConcurrentProcesses: 6,
    };

    // If SSH key provided, create temporary SSH wrapper
    if (sshPrivateKey) {
        const decryptedKey = decryptSSHKey(sshPrivateKey);
        const sshKeyPath = path.join(REPOS_DIR, `${repositoryId}.key`);

        // Write SSH key to temporary file
        await fs.writeFile(sshKeyPath, decryptedKey, { mode: 0o600 });

        // Set GIT_SSH_COMMAND to use this key
        options.config = [
            `core.sshCommand=ssh -i ${sshKeyPath} -o StrictHostKeyChecking=no`,
        ];
    }

    return simpleGit(options);
}

// Clone or pull repository
export async function syncRepository(repositoryId: string): Promise<SyncResult> {
    const repository = await prisma.repository.findUnique({
        where: { id: repositoryId },
    });

    if (!repository) {
        throw new Error('Repository not found');
    }

    await ensureReposDir();
    const repoPath = path.join(REPOS_DIR, repositoryId);

    let git: SimpleGit;
    let isNewClone = false;

    try {
        // Check if repository already exists
        await fs.access(repoPath);
        git = await getGitInstance(repositoryId, repository.sshPrivateKey || undefined);

        // Pull latest changes
        await git.fetch();
        await git.pull('origin', repository.branch);
    } catch {
        // Clone repository
        isNewClone = true;
        await fs.mkdir(repoPath, { recursive: true });
        git = await getGitInstance(repositoryId, repository.sshPrivateKey || undefined);
        await git.clone(repository.gitUrl, repoPath);
        await git.checkout(repository.branch);
    }

    // Get current commit hash
    const log = await git.log({ maxCount: 1 });
    const currentCommit = log.latest?.hash || '';

    // Find all markdown files
    const markdownFiles = await findMarkdownFiles(repoPath);

    let documentsAdded = 0;
    let documentsUpdated = 0;
    let documentsDeleted = 0;

    // Get existing documents
    const existingDocs = await prisma.document.findMany({
        where: { repositoryId },
    });

    const existingPaths = new Set(existingDocs.map(d => d.filePath));
    const currentPaths = new Set(markdownFiles);

    // Add or update documents
    for (const filePath of markdownFiles) {
        const fullPath = path.join(repoPath, filePath);
        const content = await fs.readFile(fullPath, 'utf-8');
        const title = extractTitle(content, filePath);

        const existing = existingDocs.find(d => d.filePath === filePath);

        if (existing) {
            // Update if commit changed
            if (existing.commitHash !== currentCommit) {
                await prisma.document.update({
                    where: { id: existing.id },
                    data: {
                        content,
                        title,
                        commitHash: currentCommit,
                    },
                });
                documentsUpdated++;
            }
        } else {
            // Create new document
            await prisma.document.create({
                data: {
                    title,
                    filePath,
                    content,
                    commitHash: currentCommit,
                    repositoryId,
                    clientId: repository.clientId,
                },
            });
            documentsAdded++;
        }
    }

    // Delete documents that no longer exist in repo
    for (const existingPath of existingPaths) {
        if (!currentPaths.has(existingPath)) {
            await prisma.document.deleteMany({
                where: {
                    repositoryId,
                    filePath: existingPath,
                },
            });
            documentsDeleted++;
        }
    }

    // Update repository sync info
    await prisma.repository.update({
        where: { id: repositoryId },
        data: {
            lastSyncedAt: new Date(),
            lastSyncCommit: currentCommit,
        },
    });

    return {
        documentsAdded,
        documentsUpdated,
        documentsDeleted,
        commit: currentCommit,
    };
}

// Recursively find markdown files
async function findMarkdownFiles(dir: string, baseDir?: string): Promise<string[]> {
    const base = baseDir || dir;
    const files: string[] = [];
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            // Skip .git and node_modules
            if (entry.name !== '.git' && entry.name !== 'node_modules') {
                const subFiles = await findMarkdownFiles(fullPath, base);
                files.push(...subFiles);
            }
        } else if (entry.isFile() && entry.name.endsWith('.md')) {
            files.push(path.relative(base, fullPath));
        }
    }

    return files;
}

// Extract title from markdown content
function extractTitle(content: string, filePath: string): string {
    // Try to find first H1 heading
    const h1Match = content.match(/^#\s+(.+)$/m);
    if (h1Match) {
        return h1Match[1].trim();
    }

    // Fall back to filename
    return path.basename(filePath, '.md');
}
