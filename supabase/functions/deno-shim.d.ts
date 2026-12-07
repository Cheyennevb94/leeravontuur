// Enkel voor typecontrole buiten Deno (npx tsc -p supabase/functions).
declare const Deno: {
  env: { get(k: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};
