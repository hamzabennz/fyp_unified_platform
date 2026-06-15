"use server";

import { db } from "@/lib/db";
import { uploadFile } from "@/lib/minio";
import { revalidatePath } from "next/cache";

export async function uploadEvidence(workspaceId: string, formData: FormData) {
    const file = formData.get("file") as File;
    if (!file) throw new Error("No file provided");

    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload to MinIO
    const storagePath = await uploadFile(workspaceId, file.name, buffer, file.type);

    // Save to DB
    const evidence = await db.evidence.create({
        data: {
            workspaceId,
            filename: file.name,
            originalName: file.name,
            mimeType: file.type,
            size: file.size,
            storagePath,
        },
    });

    revalidatePath(`/case/${workspaceId}`);
    return evidence;
}

export async function deleteEvidence(id: string, workspaceId: string) {
    await db.evidence.delete({ where: { id } });
    // Could also delete from MinIO here, but not strictly required for MVP
    revalidatePath(`/case/${workspaceId}`);
}

import { getFileUrl } from "@/lib/minio";

export async function getEvidenceUrl(id: string) {
    const evidence = await db.evidence.findUnique({ where: { id } });
    if (!evidence) throw new Error("Evidence not found");
    return await getFileUrl(evidence.storagePath);
}
