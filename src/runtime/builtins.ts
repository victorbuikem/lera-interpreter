import {
  BuiltinValue,
  IntValue,
  FloatValue,
  StringValue,
  ArrayValue,
  NullValue,
  NULL_VALUE,
  type RuntimeValue,
  ValueType,
} from "./values";
import { RuntimeError } from "../errors/errors";

function expectArgCount(name: string, args: RuntimeValue[], expected: number): void {
  if (args.length !== expected) {
    throw new RuntimeError(
      `${name}() takes ${expected} argument(s), got ${args.length}`,
      0,
      0
    );
  }
}

export const builtins = new Map<string, BuiltinValue>([
  [
    "print",
    new BuiltinValue("print", (...args: RuntimeValue[]): RuntimeValue => {
      const output = args.map((a) => a.inspect()).join(" ");
      console.log(output);
      return NULL_VALUE;
    }),
  ],

  [
    "len",
    new BuiltinValue("len", (...args: RuntimeValue[]): RuntimeValue => {
      expectArgCount("len", args, 1);
      const arg = args[0]!;
      if (arg instanceof StringValue) {
        return new IntValue(arg.value.length);
      }
      if (arg instanceof ArrayValue) {
        return new IntValue(arg.elements.length);
      }
      throw new RuntimeError(
        `len() not supported for type ${arg.type}`,
        0,
        0
      );
    }),
  ],

  [
    "type_of",
    new BuiltinValue("type_of", (...args: RuntimeValue[]): RuntimeValue => {
      expectArgCount("type_of", args, 1);
      return new StringValue(args[0]!.type);
    }),
  ],

  [
    "to_string",
    new BuiltinValue("to_string", (...args: RuntimeValue[]): RuntimeValue => {
      expectArgCount("to_string", args, 1);
      return new StringValue(args[0]!.inspect());
    }),
  ],

  [
    "to_int",
    new BuiltinValue("to_int", (...args: RuntimeValue[]): RuntimeValue => {
      expectArgCount("to_int", args, 1);
      const arg = args[0]!;
      if (arg instanceof StringValue) {
        const val = parseInt(arg.value, 10);
        if (isNaN(val)) {
          throw new RuntimeError(
            `to_int(): cannot convert "${arg.value}" to int`,
            0,
            0
          );
        }
        return new IntValue(val);
      }
      if (arg instanceof FloatValue) {
        return new IntValue(Math.trunc(arg.value));
      }
      if (arg instanceof IntValue) {
        return arg;
      }
      throw new RuntimeError(
        `to_int() not supported for type ${arg.type}`,
        0,
        0
      );
    }),
  ],

  [
    "to_float",
    new BuiltinValue("to_float", (...args: RuntimeValue[]): RuntimeValue => {
      expectArgCount("to_float", args, 1);
      const arg = args[0]!;
      if (arg instanceof StringValue) {
        const val = parseFloat(arg.value);
        if (isNaN(val)) {
          throw new RuntimeError(
            `to_float(): cannot convert "${arg.value}" to float`,
            0,
            0
          );
        }
        return new FloatValue(val);
      }
      if (arg instanceof IntValue) {
        return new FloatValue(arg.value);
      }
      if (arg instanceof FloatValue) {
        return arg;
      }
      throw new RuntimeError(
        `to_float() not supported for type ${arg.type}`,
        0,
        0
      );
    }),
  ],

  [
    "input",
    new BuiltinValue("input", (...args: RuntimeValue[]): RuntimeValue => {
      expectArgCount("input", args, 1);
      const prompt = args[0]!;
      if (!(prompt instanceof StringValue)) {
        throw new RuntimeError(
          `input() expects a string prompt, got ${prompt.type}`,
          0,
          0
        );
      }
      process.stdout.write(prompt.value);
      // Synchronous readline for the REPL/interpreter
      const buf = Buffer.alloc(1024);
      const bytesRead = require("fs").readSync(0, buf, 0, 1024, null);
      const line = buf.toString("utf8", 0, bytesRead).trimEnd();
      return new StringValue(line);
    }),
  ],

  [
    "push",
    new BuiltinValue("push", (...args: RuntimeValue[]): RuntimeValue => {
      expectArgCount("push", args, 2);
      const arr = args[0]!;
      const val = args[1]!;
      if (!(arr instanceof ArrayValue)) {
        throw new RuntimeError(
          `push() expects an array as first argument, got ${arr.type}`,
          0,
          0
        );
      }
      return new ArrayValue([...arr.elements, val], arr.elementType);
    }),
  ],
]);
