export {};

declare global {
  interface Window {
    __PERSONAL_WORKBENCH_BOOT__?: Array<{
      step: string;
      at: number;
      detail: unknown;
    }>;
    __PERSONAL_WORKBENCH_MARK__?: (step: string, detail?: unknown) => void;
  }
}
