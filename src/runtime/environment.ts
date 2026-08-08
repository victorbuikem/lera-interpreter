import type { RuntimeValue } from "./values";

export interface VariableEntry {
  value: RuntimeValue;
  typeName: string;
  mutable: boolean;
}

export class Environment {
  private store = new Map<string, VariableEntry>();

  constructor(private outer: Environment | null = null) {}

  get(name: string): VariableEntry | undefined {
    const entry = this.store.get(name);
    if (entry !== undefined) return entry;
    if (this.outer) return this.outer.get(name);
    return undefined;
  }

  define(
    name: string,
    value: RuntimeValue,
    typeName: string,
    mutable: boolean
  ): void {
    this.store.set(name, { value, typeName, mutable });
  }

  update(name: string, value: RuntimeValue): VariableEntry {
    const entry = this.store.get(name);
    if (entry !== undefined) {
      entry.value = value;
      return entry;
    }
    if (this.outer) {
      return this.outer.update(name, value);
    }
    throw new Error(`Undefined variable: ${name}`);
  }

  extend(): Environment {
    return new Environment(this);
  }
}
