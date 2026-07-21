declare module "poplib" {
  export interface PoplibOptions {
    hostname: string;
    port?: number;
    tls?: boolean;
    timeout?: number;
  }

  export default class Poplib {
    static createClient(
      port: number,
      hostname: string,
      options: Partial<{
        tlserrs: boolean;
        enabletls: boolean;
        ignoretlserrs: boolean;
        debug: boolean;
      }>
    ): Poplib;

    constructor(options: PoplibOptions);

    on(event: "connect", listener: () => void): this;
    on(event: "login", listener: (status: boolean, rawdata: string) => void): this;
    on(
      event: "list",
      listener: (status: boolean, msgcount: number, msgnumber: unknown, rawdata: string) => void
    ): this;
    on(
      event: "retr",
      listener: (status: boolean, msgnumber: number, data: unknown, rawdata: string) => void
    ): this;
    on(event: "error", listener: (err: Error) => void): this;
    on(event: "invalid-state", listener: (cmd: string) => void): this;

    login(username: string, password: string): void;
    list(): void;
    retr(msgnumber: number): void;
    quit(): void;
  }
}
