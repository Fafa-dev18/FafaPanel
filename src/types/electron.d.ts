export interface HardwareStats {
  cpu: { name: string; load: string };
  ram: { total: string; used: string; percent: string };
  storage: { drive: string; usedPercent: number; total: string; used: string }[];
  gpu: { name: string; vram: number }[];
  network: { interface: string; ping: string };
}

export interface InstalledApp {
  name: string;
  id: string;
}

export interface OptimizationResult {
  success: boolean;
  message?: string;
  error?: string;
  apps?: InstalledApp[];
}

declare global {
  interface Window {
    electronAPI: {
      onHardwareData: (callback: (data: HardwareStats) => void) => void;
      runOptimization: (id: string, enabled: unknown) => Promise<OptimizationResult>;
      onLogUpdate: (callback: (message: string) => void) => void;
      minimizeWindow: () => void;
      closeWindow: () => void;
    };
  }
}
