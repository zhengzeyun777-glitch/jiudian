declare module "js-yaml" {
  export function dump(value: unknown): string;
  export function load(content: string): unknown;
  export function loadAll(content: string): unknown[];
}
