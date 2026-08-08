import type { FunctionParam } from "../ast/expressions";
import type { BlockStatement } from "../ast/statements";
import type { TypeAnnotation } from "../ast/types";
import type { Environment } from "./environment";

export enum ValueType {
  INT = "int",
  FLOAT = "float",
  STRING = "string",
  BOOL = "bool",
  NULL = "null",
  ARRAY = "array",
  FUNCTION = "function",
  BUILTIN = "builtin",
  RETURN_VALUE = "return_value",
  BREAK_SIGNAL = "break_signal",
  CONTINUE_SIGNAL = "continue_signal",
}

export interface RuntimeValue {
  type: ValueType;
  inspect(): string;
}

export class IntValue implements RuntimeValue {
  type = ValueType.INT as const;
  constructor(public value: number) {}
  inspect(): string {
    return this.value.toString();
  }
}

export class FloatValue implements RuntimeValue {
  type = ValueType.FLOAT as const;
  constructor(public value: number) {}
  inspect(): string {
    return this.value.toString();
  }
}

export class StringValue implements RuntimeValue {
  type = ValueType.STRING as const;
  constructor(public value: string) {}
  inspect(): string {
    return this.value;
  }
}

export class BoolValue implements RuntimeValue {
  type = ValueType.BOOL as const;
  constructor(public value: boolean) {}
  inspect(): string {
    return this.value.toString();
  }
}

export class NullValue implements RuntimeValue {
  type = ValueType.NULL as const;
  inspect(): string {
    return "null";
  }
}

export class ArrayValue implements RuntimeValue {
  type = ValueType.ARRAY as const;
  constructor(
    public elements: RuntimeValue[],
    public elementType: string
  ) {}
  inspect(): string {
    return `[${this.elements.map((e) => e.inspect()).join(", ")}]`;
  }
}

export class FunctionValue implements RuntimeValue {
  type = ValueType.FUNCTION as const;
  constructor(
    public name: string | null,
    public params: FunctionParam[],
    public returnType: TypeAnnotation | null,
    public body: BlockStatement,
    public closure: Environment
  ) {}
  inspect(): string {
    const name = this.name ?? "<anonymous>";
    return `<fn ${name}>`;
  }
}

export class BuiltinValue implements RuntimeValue {
  type = ValueType.BUILTIN as const;
  constructor(
    public name: string,
    public fn: (...args: RuntimeValue[]) => RuntimeValue
  ) {}
  inspect(): string {
    return `<builtin ${this.name}>`;
  }
}

export class ReturnValue implements RuntimeValue {
  type = ValueType.RETURN_VALUE as const;
  constructor(public value: RuntimeValue) {}
  inspect(): string {
    return this.value.inspect();
  }
}

export class BreakSignal implements RuntimeValue {
  type = ValueType.BREAK_SIGNAL as const;
  inspect(): string {
    return "break";
  }
}

export class ContinueSignal implements RuntimeValue {
  type = ValueType.CONTINUE_SIGNAL as const;
  inspect(): string {
    return "continue";
  }
}

export const NULL_VALUE = new NullValue();
export const TRUE_VALUE = new BoolValue(true);
export const FALSE_VALUE = new BoolValue(false);
