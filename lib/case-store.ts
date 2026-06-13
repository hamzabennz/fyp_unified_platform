/**
 * Case Dossier persistence layer.
 * Uses localStorage for demo simplicity. Swap with a backend store for production.
 */

import { CaseDossier, createEmptyDossier } from "./types";

const STORAGE_KEY = "fyp_case_dossiers";
const ACTIVE_KEY = "fyp_active_dossier";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function listDossiers(): CaseDossier[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CaseDossier[];
    return parsed.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  } catch {
    return [];
  }
}

export function getDossier(id: string): CaseDossier | null {
  return listDossiers().find((d) => d.id === id) ?? null;
}

function persistAll(dossiers: CaseDossier[]): void {
  if (!isBrowser()) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(dossiers));
}

export function createDossier(name: string): CaseDossier {
  const dossier = createEmptyDossier(name);
  const all = listDossiers();
  all.unshift(dossier);
  persistAll(all);
  setActiveDossierId(dossier.id);
  return dossier;
}

export function saveDossier(dossier: CaseDossier): void {
  const all = listDossiers();
  const idx = all.findIndex((d) => d.id === dossier.id);
  dossier.updatedAt = new Date().toISOString();
  if (idx >= 0) {
    all[idx] = dossier;
  } else {
    all.unshift(dossier);
  }
  persistAll(all);
}

export function deleteDossier(id: string): void {
  const all = listDossiers().filter((d) => d.id !== id);
  persistAll(all);
  if (getActiveDossierId() === id) {
    clearActiveDossierId();
  }
}

export function getActiveDossierId(): string | null {
  if (!isBrowser()) return null;
  return localStorage.getItem(ACTIVE_KEY);
}

export function setActiveDossierId(id: string): void {
  if (!isBrowser()) return;
  localStorage.setItem(ACTIVE_KEY, id);
}

export function clearActiveDossierId(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(ACTIVE_KEY);
}
