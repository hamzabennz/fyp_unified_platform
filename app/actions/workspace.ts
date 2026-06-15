"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function getWorkspaces() {
    return await db.workspace.findMany({
        orderBy: { updatedAt: "desc" },
        include: {
            _count: {
                select: { evidences: true, operations: true },
            },
        },
    });
}

export async function createWorkspace(name: string, caseSummary?: string, investigationGoal?: string) {
    const workspace = await db.workspace.create({
        data: { name, caseSummary, investigationGoal },
    });
    revalidatePath("/");
    return workspace;
}

export async function deleteWorkspace(id: string) {
    await db.workspace.delete({
        where: { id },
    });
    revalidatePath("/");
}

export async function getWorkspaceById(id: string) {
    return await db.workspace.findUnique({
        where: { id },
        include: {
            evidences: true,
            operations: {
                orderBy: { createdAt: "desc" }
            }
        }
    });
}
