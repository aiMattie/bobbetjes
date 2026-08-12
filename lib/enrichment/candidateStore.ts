import fs from 'fs/promises';
import path from 'path';
import type { CandidateSubType } from '@/lib/enrichment/types';
import { registryKey } from '@/lib/enrichment/types';

function getCandidatesDir(): string {
  const base = process.env.ENRICHMENT_DATA_DIR ?? path.join(process.cwd(), 'data/enrichment');
  return path.join(base, 'candidates');
}

async function ensureDir(): Promise<void> {
  await fs.mkdir(getCandidatesDir(), { recursive: true });
}

function candidatePath(department: string, subType: string): string {
  return path.join(getCandidatesDir(), `${registryKey(department, subType)}.json`);
}

export async function loadCandidate(
  department: string,
  subType: string,
): Promise<CandidateSubType | null> {
  try {
    const data = await fs.readFile(candidatePath(department, subType), 'utf-8');
    return JSON.parse(data) as CandidateSubType;
  } catch {
    return null;
  }
}

export async function saveCandidate(candidate: CandidateSubType): Promise<void> {
  await ensureDir();
  const filePath = candidatePath(candidate.department, candidate.subType!);
  await fs.writeFile(filePath, JSON.stringify(candidate, null, 2), 'utf-8');
}

export async function loadAllCandidates(): Promise<CandidateSubType[]> {
  await ensureDir();
  const candidates: CandidateSubType[] = [];
  const candidatesDir = getCandidatesDir();

  try {
    const files = await fs.readdir(candidatesDir);
    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      try {
        const data = await fs.readFile(path.join(candidatesDir, file), 'utf-8');
        const candidate = JSON.parse(data) as CandidateSubType;
        if (candidate.status !== 'rejected') {
          candidates.push(candidate);
        }
      } catch {
        // Skip corrupt files
      }
    }
  } catch {
    // Directory empty or doesn't exist
  }

  return candidates;
}
