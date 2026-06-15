import { Client } from 'minio';

const minioClient = new Client({
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: parseInt(process.env.MINIO_PORT || '9000'),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || 'admin',
    secretKey: process.env.MINIO_SECRET_KEY || 'password123',
});

const BUCKET_NAME = process.env.MINIO_BUCKET_NAME || 'workspaces';

export async function uploadFile(workspaceId: string, filename: string, buffer: Buffer, mimeType: string) {
    const objectName = `${workspaceId}/evidence/${filename}`;

    try {
        const exists = await minioClient.bucketExists(BUCKET_NAME);
        if (!exists) {
            await minioClient.makeBucket(BUCKET_NAME);
        }
    } catch (e) {
        console.warn(`Failed to check/create bucket: ${e}`);
    }

    await minioClient.putObject(BUCKET_NAME, objectName, buffer, undefined, { 'Content-Type': mimeType });
    return objectName;
}

export async function getFileUrl(objectName: string) {
    return await minioClient.presignedGetObject(BUCKET_NAME, objectName, 24 * 60 * 60); // 24 hours
}

export async function downloadFileBuffer(objectName: string): Promise<Buffer> {
    const stream = await minioClient.getObject(BUCKET_NAME, objectName);
    return new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        stream.on('data', (chunk: any) => chunks.push(Buffer.from(chunk)));
        stream.on('error', (err: any) => reject(err));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
    });
}
