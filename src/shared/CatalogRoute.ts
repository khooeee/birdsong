export interface CatalogRoute {
  method: string;
  path: string;
  auth: boolean;
  summary: string;
  body?: Record<string, string>;
  query?: Record<string, string>;
  /** A named shape from `types`, or field → description. */
  response: string | Record<string, string>;
  example: string;
}
