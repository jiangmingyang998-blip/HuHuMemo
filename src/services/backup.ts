import { WorkbenchData } from "@/types/models";

export interface WorkbenchBackup {
  app: "personal-workbench";
  version: 1;
  exportedAt: string;
  data: Partial<WorkbenchData>;
}

export const createBackupPayload = (data: Partial<WorkbenchData>): WorkbenchBackup => ({
  app: "personal-workbench",
  version: 1,
  exportedAt: new Date().toISOString(),
  data
});

export const downloadBackup = (payload: WorkbenchBackup) => {
  if (typeof document === "undefined") return;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `personal-workbench-backup-${payload.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const selectBackupFile = () =>
  new Promise<WorkbenchBackup>((resolve, reject) => {
    if (typeof document === "undefined") {
      reject(new Error("File import is only available in the web app."));
      return;
    }

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json,.json";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        reject(new Error("No file selected."));
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as WorkbenchBackup;
          if (parsed.app !== "personal-workbench" || parsed.version !== 1) {
            reject(new Error("This is not a compatible backup file."));
            return;
          }
          resolve(parsed);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(reader.error ?? new Error("Failed to read backup file."));
      reader.readAsText(file);
    };
    input.click();
  });
