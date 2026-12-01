// I link di siciliahost.com hanno percorsi diversi dalle rotte dell'app: si riscrivono qui.
import { rewriteSitePath } from '@/linking/rewrite';

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return rewriteSitePath(path);
}
