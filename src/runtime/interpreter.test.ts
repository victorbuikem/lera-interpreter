import { describe, expect, test } from "bun:test";
import { Lexer } from "../lexer/lexer";
import { Parser } from "../parser/parser";
import { Interpreter } from "./interpreter";
import {
  IntValue,
  FloatValue,
  StringValue,
  BoolValue,
  NullValue,
  ArrayValue,
  NULL_VALUE,
  type RuntimeValue,
} from "./values";
import { LeraTypeError, RuntimeError } from "../errors/errors";

function run(input: string): RuntimeValue {
  const lexer = new Lexer(input);
  const parser = new Parser(lexer);
  const program = parser.parseProgram();
  const errors = parser.getErrors();
  if (errors.length > 0) {
    throw new Error(errors.map((e) => e.format()).join("\n"));
  }
  const interpreter = new Interpreter();
  const env = interpreter.createGlobalEnv();
  return interpreter.eval(program, env);
}

describe("Interpreter", () => {
  // --- Literals ---
  test("evaluates integer literal", () => {
    const result = run("5;");
    expect(result).toBeInstanceOf(IntValue);
    expect((result as IntValue).value).toBe(5);
  });

  test("evaluates float literal", () => {
    const result = run("3.14;");
    expect(result).toBeInstanceOf(FloatValue);
    expect((result as FloatValue).value).toBeCloseTo(3.14);
  });

  test("evaluates string literal", () => {
    const result = run('"hello";');
    expect(result).toBeInstanceOf(StringValue);
    expect((result as StringValue).value).toBe("hello");
  });

  test("evaluates boolean literal", () => {
    expect((run("true;") as BoolValue).value).toBe(true);
    expect((run("false;") as BoolValue).value).toBe(false);
  });

  test("evaluates null literal", () => {
    expect(run("null;")).toBeInstanceOf(NullValue);
  });

  // --- Arithmetic ---
  test("evaluates integer arithmetic", () => {
    expect((run("5 + 3;") as IntValue).value).toBe(8);
    expect((run("10 - 4;") as IntValue).value).toBe(6);
    expect((run("3 * 7;") as IntValue).value).toBe(21);
    expect((run("10 / 3;") as IntValue).value).toBe(3); // integer division
    expect((run("10 % 3;") as IntValue).value).toBe(1);
  });

  test("evaluates float arithmetic", () => {
    expect((run("5.0 + 3.0;") as FloatValue).value).toBeCloseTo(8.0);
    expect((run("10.0 / 3.0;") as FloatValue).value).toBeCloseTo(3.333, 2);
  });

  test("evaluates string concatenation", () => {
    const result = run('"hello" + " " + "world";');
    expect((result as StringValue).value).toBe("hello world");
  });

  test("evaluates unary minus", () => {
    expect((run("-5;") as IntValue).value).toBe(-5);
    expect((run("-3.14;") as FloatValue).value).toBeCloseTo(-3.14);
  });

  test("evaluates not operator", () => {
    expect((run("not true;") as BoolValue).value).toBe(false);
    expect((run("not false;") as BoolValue).value).toBe(true);
  });

  // --- Comparisons ---
  test("evaluates comparison operators", () => {
    expect((run("5 == 5;") as BoolValue).value).toBe(true);
    expect((run("5 != 3;") as BoolValue).value).toBe(true);
    expect((run("3 < 5;") as BoolValue).value).toBe(true);
    expect((run("5 > 3;") as BoolValue).value).toBe(true);
    expect((run("5 <= 5;") as BoolValue).value).toBe(true);
    expect((run("3 >= 5;") as BoolValue).value).toBe(false);
  });

  // --- Logical operators ---
  test("evaluates and/or", () => {
    expect((run("true and true;") as BoolValue).value).toBe(true);
    expect((run("true and false;") as BoolValue).value).toBe(false);
    expect((run("false or true;") as BoolValue).value).toBe(true);
    expect((run("false or false;") as BoolValue).value).toBe(false);
  });

  // --- Let/Mut ---
  test("evaluates let statement", () => {
    const result = run("const x: int = 42; x;");
    expect((result as IntValue).value).toBe(42);
  });

  test("evaluates mut statement and reassignment", () => {
    const result = run("mut x: int = 1; x = 2; x;");
    expect((result as IntValue).value).toBe(2);
  });

  // --- Type Errors ---
  test("throws on let type mismatch", () => {
    expect(() => run('const x: int = "hello";')).toThrow(LeraTypeError);
  });

  test("throws on reassigning immutable variable", () => {
    expect(() => run("const x: int = 5; x = 10;")).toThrow(LeraTypeError);
  });

  test("throws on reassign type mismatch", () => {
    expect(() => run('mut x: int = 5; x = "hello";')).toThrow(LeraTypeError);
  });

  test("throws on mixed int/float arithmetic", () => {
    expect(() => run("5 + 3.0;")).toThrow(LeraTypeError);
  });

  test("throws on comparing different types", () => {
    expect(() => run('5 == "5";')).toThrow(LeraTypeError);
  });

  test("throws on undefined variable", () => {
    expect(() => run("x;")).toThrow(RuntimeError);
  });

  // --- If/Else ---
  test("evaluates if expression", () => {
    const result = run("if true { 10; } else { 20; }");
    expect((result as IntValue).value).toBe(10);
  });

  test("evaluates else branch", () => {
    const result = run("if false { 10; } else { 20; }");
    expect((result as IntValue).value).toBe(20);
  });

  test("evaluates if-else if chain", () => {
    const result = run(`
      const x: int = 5;
      if x > 10 { 1; } else if x > 3 { 2; } else { 3; }
    `);
    expect((result as IntValue).value).toBe(2);
  });

  // --- Functions ---
  test("evaluates function declaration and call", () => {
    const result = run(`
      fn add(a: int, b: int) -> int {
        return a + b;
      }
      add(3, 4);
    `);
    expect((result as IntValue).value).toBe(7);
  });

  test("evaluates recursive function", () => {
    const result = run(`
      fn factorial(n: int) -> int {
        if n <= 1 { return 1; }
        return n * factorial(n - 1);
      }
      factorial(5);
    `);
    expect((result as IntValue).value).toBe(120);
  });

  test("evaluates closure", () => {
    const result = run(`
      fn make_adder(x: int) -> fn(int) -> int {
        fn adder(y: int) -> int {
          return x + y;
        }
        return adder;
      }
      const add5: fn(int) -> int = make_adder(5);
      add5(3);
    `);
    expect((result as IntValue).value).toBe(8);
  });

  test("throws on wrong argument type", () => {
    expect(() =>
      run(`
        fn add(a: int, b: int) -> int { return a + b; }
        add(1, "two");
      `),
    ).toThrow(LeraTypeError);
  });

  test("throws on wrong return type", () => {
    expect(() =>
      run(`
        fn bad() -> int { return "hello"; }
        bad();
      `),
    ).toThrow(LeraTypeError);
  });

  test("throws on wrong argument count", () => {
    expect(() =>
      run(`
        fn add(a: int, b: int) -> int { return a + b; }
        add(1);
      `),
    ).toThrow(RuntimeError);
  });

  // --- While ---
  test("evaluates while loop", () => {
    const result = run(`
      mut sum: int = 0;
      mut i: int = 0;
      while i < 5 {
        sum = sum + i;
        i = i + 1;
      }
      sum;
    `);
    expect((result as IntValue).value).toBe(10);
  });

  test("evaluates break in while loop", () => {
    const result = run(`
      mut i: int = 0;
      while true {
        if i == 3 { break; }
        i = i + 1;
      }
      i;
    `);
    expect((result as IntValue).value).toBe(3);
  });

  test("evaluates continue in while loop", () => {
    const result = run(`
      mut sum: int = 0;
      mut i: int = 0;
      while i < 5 {
        i = i + 1;
        if i == 3 { continue; }
        sum = sum + i;
      }
      sum;
    `);
    // sum = 1 + 2 + 4 + 5 = 12 (skips 3)
    expect((result as IntValue).value).toBe(12);
  });

  // --- For ---
  test("evaluates for-in with range", () => {
    const result = run(`
      mut sum: int = 0;
      for x in 0..5 {
        sum = sum + x;
      }
      sum;
    `);
    expect((result as IntValue).value).toBe(10);
  });

  // --- Arrays ---
  test("evaluates array literal", () => {
    const result = run("[1, 2, 3];");
    expect(result).toBeInstanceOf(ArrayValue);
    expect((result as ArrayValue).elements).toHaveLength(3);
  });

  test("evaluates array indexing", () => {
    const result = run("const arr: int[] = [10, 20, 30]; arr[1];");
    expect((result as IntValue).value).toBe(20);
  });

  test("throws on out-of-bounds index", () => {
    expect(() => run("const arr: int[] = [1, 2, 3]; arr[5];")).toThrow(
      RuntimeError,
    );
  });

  test("throws on mixed array types", () => {
    expect(() => run('[1, "two", 3];')).toThrow(LeraTypeError);
  });

  // --- Built-in: len ---
  test("evaluates len() on array", () => {
    const result = run("len([1, 2, 3]);");
    expect((result as IntValue).value).toBe(3);
  });

  test("evaluates len() on string", () => {
    const result = run('len("hello");');
    expect((result as IntValue).value).toBe(5);
  });

  // --- Built-in: type_of ---
  test("evaluates type_of()", () => {
    expect((run("type_of(42);") as StringValue).value).toBe("int");
    expect((run("type_of(3.14);") as StringValue).value).toBe("float");
    expect((run('type_of("hi");') as StringValue).value).toBe("string");
    expect((run("type_of(true);") as StringValue).value).toBe("bool");
    expect((run("type_of(null);") as StringValue).value).toBe("null");
  });

  // --- Built-in: to_string, to_int, to_float ---
  test("evaluates to_string()", () => {
    expect((run("to_string(42);") as StringValue).value).toBe("42");
  });

  test("evaluates to_int()", () => {
    expect((run('to_int("42");') as IntValue).value).toBe(42);
    expect((run("to_int(3.7);") as IntValue).value).toBe(3);
  });

  test("evaluates to_float()", () => {
    expect((run("to_float(42);") as FloatValue).value).toBeCloseTo(42.0);
    expect((run('to_float("3.14");') as FloatValue).value).toBeCloseTo(3.14);
  });

  // --- Built-in: push ---
  test("evaluates push()", () => {
    const result = run("push([1, 2], 3);");
    expect(result).toBeInstanceOf(ArrayValue);
    expect((result as ArrayValue).elements).toHaveLength(3);
  });

  // --- Division by zero ---
  test("throws on division by zero", () => {
    expect(() => run("5 / 0;")).toThrow(RuntimeError);
  });

  // --- Scoping ---
  test("inner scope can read outer scope", () => {
    const result = run(`
      const x: int = 10;
      if true {
        x;
      }
    `);
    expect((result as IntValue).value).toBe(10);
  });

  // --- Complex program ---
  test("evaluates fibonacci", () => {
    const result = run(`
      fn fib(n: int) -> int {
        if n <= 1 { return n; }
        return fib(n - 1) + fib(n - 2);
      }
      fib(10);
    `);
    expect((result as IntValue).value).toBe(55);
  });
});
