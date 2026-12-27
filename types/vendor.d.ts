/**
 * Hand-written types for the small slice of react, react-dom, express and ws
 * that this project uses. They exist because Phase 1 was built in a session
 * with no npm access, so the @types packages could not be fetched.
 *
 * To replace them: `npm i -D @types/react @types/react-dom @types/express @types/ws`
 * then delete this file and run `npm run typecheck`.
 */
declare module 'react' {
  export type Key = string | number;
  export interface ReactElement {
    type: unknown;
    props: unknown;
    key: Key | null;
  }
  export type ReactNode = ReactElement | string | number | boolean | null | undefined | ReactNode[];
  export interface RefObject<T> {
    current: T;
  }
  export type Ref<T> = RefObject<T | null> | ((el: T | null) => void) | null;
  export type CSSProperties = { [K in keyof CSSStyleDeclaration]?: string | number } & { [v: `--${string}`]: string | number };

  export function useState<T>(init: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void];
  export function useEffect(fn: () => void | (() => void), deps?: readonly unknown[]): void;
  export function useLayoutEffect(fn: () => void | (() => void), deps?: readonly unknown[]): void;
  export function useRef<T>(init: T): RefObject<T>;
  export function useMemo<T>(fn: () => T, deps: readonly unknown[]): T;
  export function useCallback<T extends (...args: never[]) => unknown>(fn: T, deps: readonly unknown[]): T;
  export function useId(): string;
  export function useSyncExternalStore<T>(subscribe: (cb: () => void) => () => void, get: () => T, getServer?: () => T): T;

  interface SyntheticEvent<T> {
    currentTarget: T;
    target: EventTarget;
    preventDefault(): void;
    stopPropagation(): void;
  }
  interface ChangeEvent<T> extends SyntheticEvent<T> {
    target: EventTarget & T;
  }
  interface KeyboardEvent<T> extends SyntheticEvent<T> {
    key: string;
  }
  interface DOMAttributes<T> {
    children?: ReactNode;
    onClick?: (e: SyntheticEvent<T>) => void;
    onSubmit?: (e: SyntheticEvent<T>) => void;
    onChange?: (e: ChangeEvent<T>) => void;
    onFocus?: (e: SyntheticEvent<T>) => void;
    onKeyDown?: (e: KeyboardEvent<T>) => void;
    onMouseDown?: (e: SyntheticEvent<T> & { button: number }) => void;
  }
  type AriaAttributes = { [K in `aria-${string}`]?: string | number | boolean };
  type DataAttributes = { [K in `data-${string}`]?: string | number | boolean };
  interface HTMLAttributes<T> extends DOMAttributes<T>, AriaAttributes, DataAttributes {
    className?: string;
    id?: string;
    role?: string;
    style?: CSSProperties;
    title?: string;
    hidden?: boolean;
    tabIndex?: number;
    ref?: Ref<T>;
    key?: Key;
  }
  interface ButtonAttributes extends HTMLAttributes<HTMLButtonElement> {
    type?: 'button' | 'submit';
    disabled?: boolean;
    autoFocus?: boolean;
    onPointerEnter?: (e: { pointerType: string }) => void;
    onPointerLeave?: () => void;
    onFocus?: () => void;
  }
  interface InputAttributes extends HTMLAttributes<HTMLInputElement> {
    type?: string;
    value?: string | number;
    checked?: boolean;
    min?: number;
    max?: number;
    step?: number;
    maxLength?: number;
    placeholder?: string;
    autoComplete?: string;
    autoCapitalize?: string;
    autoCorrect?: string;
    spellCheck?: boolean;
    enterKeyHint?: string;
    inputMode?: string;
    name?: string;
    readOnly?: boolean;
    disabled?: boolean;
  }
  interface LabelAttributes extends HTMLAttributes<HTMLLabelElement> {
    htmlFor?: string;
  }
  interface SvgAttributes extends HTMLAttributes<SVGSVGElement> {
    viewBox?: string;
    width?: string | number;
    height?: string | number;
    fill?: string;
    stroke?: string;
    strokeWidth?: string | number;
    strokeLinecap?: string;
    strokeLinejoin?: string;
    shapeRendering?: string;
  }
  interface SvgPathAttributes extends SvgAttributes {
    d?: string;
  }
  interface CanvasAttributes extends HTMLAttributes<HTMLCanvasElement> {
    width?: number;
    height?: number;
  }

  export namespace JSX {
    type Element = ReactElement | null;
    interface ElementChildrenAttribute {
      children: unknown;
    }
    interface IntrinsicAttributes {
      key?: Key;
    }
    type Plain = HTMLAttributes<HTMLElement>;
    interface IntrinsicElements {
      i: Plain;
      circle: SvgAttributes & Record<string, unknown>;
      g: SvgAttributes & Record<string, unknown>;
      div: HTMLAttributes<HTMLDivElement>;
      main: Plain;
      section: Plain;
      article: Plain;
      header: Plain;
      footer: Plain;
      h1: Plain;
      h2: Plain;
      h3: Plain;
      p: Plain;
      span: Plain;
      strong: Plain;
      em: Plain;
      table: Plain;
      thead: Plain;
      tbody: Plain;
      tr: Plain;
      th: Plain;
      td: Plain;
      kbd: Plain;
      small: Plain;
      ul: Plain;
      ol: Plain;
      li: Plain;
      dl: Plain;
      dt: Plain;
      dd: Plain;
      form: HTMLAttributes<HTMLFormElement>;
      label: LabelAttributes;
      input: InputAttributes;
      button: ButtonAttributes;
      canvas: CanvasAttributes;
      img: Plain & { src: string; alt: string; loading?: 'lazy' };
      dialog: HTMLAttributes<HTMLDialogElement>;
      svg: SvgAttributes;
      path: SvgPathAttributes;
    }
  }
}
declare module 'react/jsx-runtime' {
  import type { JSX as J } from 'react';
  export { J as JSX };
  export const jsx: unknown;
  export const jsxs: unknown;
  export const Fragment: (props: { children?: import('react').ReactNode }) => J.Element;
}
declare module 'react-dom/client' {
  import type { ReactNode } from 'react';
  export function createRoot(el: Element): { render(node: ReactNode): void; unmount(): void };
}

declare module 'express' {
  import type { IncomingMessage, ServerResponse } from 'node:http';
  export interface Request extends IncomingMessage {
    path: string;
  }
  export interface Response extends ServerResponse {
    status(code: number): this;
    json(body: unknown): this;
    type(t: string): this;
    send(body: string | Buffer): this;
    sendFile(path: string, opts?: { headers?: Record<string, string> }): void;
  }
  export type Handler = (req: Request, res: Response, next: () => void) => void;
  export interface Express {
    (req: IncomingMessage, res: ServerResponse): void;
    disable(name: string): void;
    use(...h: Handler[]): void;
    get(path: string | RegExp, ...h: Handler[]): void;
  }
  function express(): Express;
  namespace express {
    function static_(
      dir: string,
      opts?: { index?: boolean; setHeaders?: (res: Response, file: string) => void },
    ): Handler;
    export { static_ as static };
  }
  export default express;
}

declare module 'ws' {
  import type { IncomingMessage, Server } from 'node:http';
  import type { EventEmitter } from 'node:events';
  export type RawData = Buffer | ArrayBuffer | Buffer[];
  export class WebSocket extends EventEmitter {
    static readonly OPEN: 1;
    constructor(url: string, opts?: { headers?: Record<string, string> });
    readonly readyState: number;
    readonly bufferedAmount: number;
    send(data: string): void;
    ping(): void;
    close(code?: number, reason?: string): void;
    terminate(): void;
    on(ev: 'message', cb: (data: RawData, isBinary: boolean) => void): this;
    on(ev: 'close', cb: (code: number, reason: Buffer) => void): this;
    on(ev: 'open' | 'pong', cb: () => void): this;
    on(ev: 'error', cb: (err: Error) => void): this;
  }
  export class WebSocketServer extends EventEmitter {
    constructor(opts: {
      server: Server;
      path?: string;
      maxPayload?: number;
      perMessageDeflate?: boolean;
      verifyClient?: (info: { origin?: string; req: IncomingMessage }) => boolean;
    });
    readonly clients: Set<WebSocket>;
    close(cb?: () => void): void;
    on(ev: 'connection', cb: (ws: WebSocket, req: IncomingMessage) => void): this;
    on(ev: 'error', cb: (err: Error) => void): this;
  }
}
