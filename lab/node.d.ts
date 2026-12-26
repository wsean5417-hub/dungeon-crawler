declare const process: { argv: string[]; env: Record<string, string | undefined>; exit(code: number): never };
declare module 'node:fs' {
  export function appendFileSync(file: string, text: string): void;
  export function readFileSync(file: string, as: 'utf8'): string;
  export function existsSync(file: string): boolean;
}
