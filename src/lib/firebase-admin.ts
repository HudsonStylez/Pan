import fs from 'node:fs';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

let projectId: string | undefined;
try {
  const raw = fs.readFileSync(
    new URL('../../firebase-applet-config.json', import.meta.url),
    'utf-8'
  );
  projectId = JSON.parse(raw).projectId;
} catch {
  // Fall back to Application Default Credentials when config file is unavailable
}

if (!getApps().length) {
  initializeApp(projectId ? { projectId } : undefined);
}

export const adminAuth = getAuth();
