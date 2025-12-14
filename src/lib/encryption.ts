import forge from 'node-forge';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'change-this-32-character-key!!!';

// Ensure key is 32 bytes for AES-256
function getKey(): string {
    return ENCRYPTION_KEY.padEnd(32, '0').substring(0, 32);
}

// Encrypt SSH private key
export function encryptSSHKey(privateKey: string): string {
    const key = getKey();
    const iv = forge.random.getBytesSync(16);
    const cipher = forge.cipher.createCipher('AES-CBC', key);

    cipher.start({ iv });
    cipher.update(forge.util.createBuffer(privateKey, 'utf8'));
    cipher.finish();

    const encrypted = cipher.output.toHex();
    const ivHex = forge.util.bytesToHex(iv);

    // Store IV + encrypted data
    return `${ivHex}:${encrypted}`;
}

// Decrypt SSH private key
export function decryptSSHKey(encryptedData: string): string {
    const key = getKey();
    const parts = encryptedData.split(':');

    if (parts.length !== 2) {
        throw new Error('Invalid encrypted data format');
    }

    const iv = forge.util.hexToBytes(parts[0]);
    const encrypted = forge.util.hexToBytes(parts[1]);

    const decipher = forge.cipher.createDecipher('AES-CBC', key);
    decipher.start({ iv });
    decipher.update(forge.util.createBuffer(encrypted));

    if (!decipher.finish()) {
        throw new Error('Decryption failed');
    }

    return decipher.output.toString('utf8');
}
