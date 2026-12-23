import type { AdminState } from '@hiive/shared';

export function areAdminStatesEqual(a: AdminState, b: AdminState): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

export class SingleFlightRunner {
  private current: Promise<void> | null = null;

  run(task: () => Promise<void>): Promise<void> {
    if (this.current) {
      return this.current;
    }
    const promise = task().finally(() => {
      if (this.current === promise) {
        this.current = null;
      }
    });
    this.current = promise;
    return promise;
  }

  reset(): void {
    this.current = null;
  }
}
