declare module "next/server" {
  export class NextRequest extends Request {}

  export class NextResponse extends Response {
    static json(body: unknown, init?: ResponseInit): NextResponse;
  }
}

declare module "next/navigation" {
  export function usePathname(): string | null;
  export function useSearchParams(): URLSearchParams | null;
}
