export class CircuitOpenError extends Error {
  readonly circuitState = "open";
  constructor() {
    super(
      "ANTHROPIC NLP circuit breaker is open — service temporarily unavailable",
    );
    this.name = "CircuitOpenError";
  }
}

export type CircuitState = "closed" | "open" | "half_open";

export interface CircuitBreakerConfig {
  failureThreshold: number;
  recoveryTimeoutMs: number;
  successThreshold: number;
}

export const DEFAULT_CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 3,
  recoveryTimeoutMs: 30_000,
  successThreshold: 1,
};

export interface CircuitBreakerStatus {
  state: CircuitState;
  failureCount: number;
  lastFailureAt: Date | null;
}

export class AnthropicCircuitBreaker {
  private state: CircuitState = "closed";
  private failureCount = 0;
  private lastFailureAt: Date | null = null;
  private halfOpenSuccesses = 0;
  private readonly config: CircuitBreakerConfig;

  constructor(config: Partial<CircuitBreakerConfig> = {}) {
    this.config = { ...DEFAULT_CIRCUIT_BREAKER_CONFIG, ...config };
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === "open") {
      if (
        this.lastFailureAt &&
        Date.now() - this.lastFailureAt.getTime() >=
          this.config.recoveryTimeoutMs
      ) {
        this.transitionTo("half_open");
      } else {
        throw new CircuitOpenError();
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      if (error instanceof CircuitOpenError) throw error;
      this.onFailure();
      throw error;
    }
  }

  getStatus(): CircuitBreakerStatus {
    return {
      state: this.state,
      failureCount: this.failureCount,
      lastFailureAt: this.lastFailureAt,
    };
  }

  // Exposed for testing only
  _reset(): void {
    this.state = "closed";
    this.failureCount = 0;
    this.lastFailureAt = null;
    this.halfOpenSuccesses = 0;
  }

  private onSuccess(): void {
    if (this.state === "half_open") {
      this.halfOpenSuccesses++;
      if (this.halfOpenSuccesses >= this.config.successThreshold) {
        this.transitionTo("closed");
      }
    } else {
      this.failureCount = 0;
    }
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureAt = new Date();
    if (
      this.state === "half_open" ||
      this.failureCount >= this.config.failureThreshold
    ) {
      this.transitionTo("open");
    }
  }

  private transitionTo(newState: CircuitState): void {
    this.state = newState;
    if (newState === "closed") {
      this.failureCount = 0;
      this.halfOpenSuccesses = 0;
    } else if (newState === "half_open") {
      this.halfOpenSuccesses = 0;
    }
  }
}

// Module-level singleton — state persists across requests within a process
export const anthropicCircuitBreaker = new AnthropicCircuitBreaker();
