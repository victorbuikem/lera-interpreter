import { describe, expect, test } from "bun:test";
import { Lexer } from "../lexer/lexer";
import { Parser } from "./parser";
import {
  Program,
  ConstStatement,
  MutStatement,
  ReturnStatement,
  ExpressionStatement,
  WhileStatement,
  ForStatement,
  BreakStatement,
  ContinueStatement,
  AssignmentStatement,
} from "../ast/statements";
import {
  IntegerLiteral,
  FloatLiteral,
  StringLiteral,
  BooleanLiteral,
  NullLiteral,
  Identifier,
  PrefixExpression,
  InfixExpression,
  IfExpression,
  FunctionLiteral,
  CallExpression,
  ArrayLiteral,
  IndexExpression,
  RangeExpression,
} from "../ast/expressions";

function parse(input: string): Program {
  const lexer = new Lexer(input);
  const parser = new Parser(lexer);
  const program = parser.parseProgram();
  const errors = parser.getErrors();
  if (errors.length > 0) {
    throw new Error(
      `Parser errors:\n${errors.map((e) => e.format()).join("\n")}`
    );
  }
  return program;
}

describe("Parser", () => {
  // --- Let Statements ---
  test("parses let statement with int", () => {
    const program = parse("const x: int = 5;");
    expect(program.statements).toHaveLength(1);
    const stmt = program.statements[0] as ConstStatement;
    expect(stmt).toBeInstanceOf(ConstStatement);
    expect(stmt.name.value).toBe("x");
    expect(stmt.typeAnnotation.toString()).toBe("int");
    expect((stmt.value as IntegerLiteral).value).toBe(5);
  });

  test("parses let statement with string", () => {
    const program = parse('const name: string = "hello";');
    const stmt = program.statements[0] as ConstStatement;
    expect(stmt.name.value).toBe("name");
    expect(stmt.typeAnnotation.toString()).toBe("string");
    expect((stmt.value as StringLiteral).value).toBe("hello");
  });

  test("parses let statement with bool", () => {
    const program = parse("const active: bool = true;");
    const stmt = program.statements[0] as ConstStatement;
    expect(stmt.typeAnnotation.toString()).toBe("bool");
    expect((stmt.value as BooleanLiteral).value).toBe(true);
  });

  test("parses let statement with float", () => {
    const program = parse("const pi: float = 3.14;");
    const stmt = program.statements[0] as ConstStatement;
    expect(stmt.typeAnnotation.toString()).toBe("float");
    expect((stmt.value as FloatLiteral).value).toBeCloseTo(3.14);
  });

  test("parses let statement with array type", () => {
    const program = parse("const nums: int[] = [1, 2, 3];");
    const stmt = program.statements[0] as ConstStatement;
    expect(stmt.typeAnnotation.toString()).toBe("int[]");
    const arr = stmt.value as ArrayLiteral;
    expect(arr.elements).toHaveLength(3);
  });

  // --- Mut Statements ---
  test("parses mut statement", () => {
    const program = parse("mut counter: int = 0;");
    expect(program.statements).toHaveLength(1);
    const stmt = program.statements[0] as MutStatement;
    expect(stmt).toBeInstanceOf(MutStatement);
    expect(stmt.name.value).toBe("counter");
    expect(stmt.typeAnnotation.toString()).toBe("int");
  });

  // --- Return Statements ---
  test("parses return statement", () => {
    const program = parse("return 42;");
    const stmt = program.statements[0] as ReturnStatement;
    expect(stmt).toBeInstanceOf(ReturnStatement);
    expect((stmt.value as IntegerLiteral).value).toBe(42);
  });

  test("parses return with expression", () => {
    const program = parse("return a + b;");
    const stmt = program.statements[0] as ReturnStatement;
    expect(stmt.value).toBeInstanceOf(InfixExpression);
  });

  // --- Expressions ---
  test("parses identifier expression", () => {
    const program = parse("foobar;");
    const stmt = program.statements[0] as ExpressionStatement;
    expect(stmt.expression).toBeInstanceOf(Identifier);
    expect((stmt.expression as Identifier).value).toBe("foobar");
  });

  test("parses integer literal", () => {
    const program = parse("5;");
    const stmt = program.statements[0] as ExpressionStatement;
    expect((stmt.expression as IntegerLiteral).value).toBe(5);
  });

  test("parses prefix expression with minus", () => {
    const program = parse("-15;");
    const stmt = program.statements[0] as ExpressionStatement;
    const expr = stmt.expression as PrefixExpression;
    expect(expr.operator).toBe("-");
    expect((expr.right as IntegerLiteral).value).toBe(15);
  });

  test("parses prefix expression with not", () => {
    const program = parse("not true;");
    const stmt = program.statements[0] as ExpressionStatement;
    const expr = stmt.expression as PrefixExpression;
    expect(expr.operator).toBe("not");
    expect((expr.right as BooleanLiteral).value).toBe(true);
  });

  test("parses infix expressions", () => {
    const tests = [
      { input: "5 + 5;", op: "+", left: 5, right: 5 },
      { input: "5 - 5;", op: "-", left: 5, right: 5 },
      { input: "5 * 5;", op: "*", left: 5, right: 5 },
      { input: "5 / 5;", op: "/", left: 5, right: 5 },
      { input: "5 % 2;", op: "%", left: 5, right: 2 },
      { input: "5 == 5;", op: "==", left: 5, right: 5 },
      { input: "5 != 5;", op: "!=", left: 5, right: 5 },
      { input: "5 < 5;", op: "<", left: 5, right: 5 },
      { input: "5 > 5;", op: ">", left: 5, right: 5 },
    ];

    for (const tt of tests) {
      const program = parse(tt.input);
      const stmt = program.statements[0] as ExpressionStatement;
      const expr = stmt.expression as InfixExpression;
      expect(expr.operator).toBe(tt.op);
      expect((expr.left as IntegerLiteral).value).toBe(tt.left);
      expect((expr.right as IntegerLiteral).value).toBe(tt.right);
    }
  });

  test("respects operator precedence", () => {
    const tests = [
      { input: "a + b * c;", expected: "(a + (b * c))" },
      { input: "a * b + c;", expected: "((a * b) + c)" },
      { input: "a + b + c;", expected: "((a + b) + c)" },
      { input: "-a * b;", expected: "((-a) * b)" },
      { input: "not true and false;", expected: "((not true) and false)" },
      { input: "a or b and c;", expected: "(a or (b and c))" },
    ];

    for (const tt of tests) {
      const program = parse(tt.input);
      const stmt = program.statements[0] as ExpressionStatement;
      expect(stmt.expression.toString()).toBe(tt.expected);
    }
  });

  test("parses grouped expression", () => {
    const program = parse("(a + b) * c;");
    const stmt = program.statements[0] as ExpressionStatement;
    expect(stmt.expression.toString()).toBe("((a + b) * c)");
  });

  // --- If Expressions ---
  test("parses if expression", () => {
    const program = parse("if x > 5 { 10; }");
    const stmt = program.statements[0] as ExpressionStatement;
    const ifExpr = stmt.expression as IfExpression;
    expect(ifExpr.condition).toBeInstanceOf(InfixExpression);
    expect(ifExpr.consequence.statements).toHaveLength(1);
    expect(ifExpr.alternative).toBeNull();
  });

  test("parses if-else expression", () => {
    const program = parse("if x > 5 { 10; } else { 20; }");
    const stmt = program.statements[0] as ExpressionStatement;
    const ifExpr = stmt.expression as IfExpression;
    expect(ifExpr.consequence.statements).toHaveLength(1);
    expect(ifExpr.alternative).not.toBeNull();
  });

  test("parses if-else if chain", () => {
    const program = parse("if x > 5 { 10; } else if x == 5 { 20; } else { 30; }");
    const stmt = program.statements[0] as ExpressionStatement;
    const ifExpr = stmt.expression as IfExpression;
    expect(ifExpr.alternative).toBeInstanceOf(IfExpression);
    const elseIf = ifExpr.alternative as IfExpression;
    expect(elseIf.alternative).not.toBeNull();
  });

  // --- Functions ---
  test("parses named function declaration", () => {
    const program = parse("fn add(a: int, b: int) -> int { return a + b; }");
    expect(program.statements).toHaveLength(1);
    const stmt = program.statements[0] as ConstStatement;
    const fn = stmt.value as FunctionLiteral;
    expect(fn.name).toBe("add");
    expect(fn.params).toHaveLength(2);
    expect(fn.params[0]!.name.value).toBe("a");
    expect(fn.params[0]!.typeAnnotation.toString()).toBe("int");
    expect(fn.returnType!.toString()).toBe("int");
  });

  test("parses function with no return type", () => {
    const program = parse("fn greet() { 1; }");
    const stmt = program.statements[0] as ConstStatement;
    const fn = stmt.value as FunctionLiteral;
    expect(fn.returnType).toBeNull();
  });

  test("parses function call", () => {
    const program = parse("add(1, 2);");
    const stmt = program.statements[0] as ExpressionStatement;
    const call = stmt.expression as CallExpression;
    expect((call.func as Identifier).value).toBe("add");
    expect(call.args).toHaveLength(2);
  });

  test("parses function call with no args", () => {
    const program = parse("greet();");
    const stmt = program.statements[0] as ExpressionStatement;
    const call = stmt.expression as CallExpression;
    expect(call.args).toHaveLength(0);
  });

  test("parses function type annotation", () => {
    const program = parse("const f: fn(int, int) -> int = add;");
    const stmt = program.statements[0] as ConstStatement;
    expect(stmt.typeAnnotation.toString()).toBe("fn(int, int) -> int");
  });

  // --- While / For ---
  test("parses while statement", () => {
    const program = parse("while x < 10 { x; }");
    const stmt = program.statements[0] as WhileStatement;
    expect(stmt).toBeInstanceOf(WhileStatement);
    expect(stmt.condition).toBeInstanceOf(InfixExpression);
    expect(stmt.body.statements).toHaveLength(1);
  });

  test("parses for-in statement with range", () => {
    const program = parse("for i in 0..10 { i; }");
    const stmt = program.statements[0] as ForStatement;
    expect(stmt).toBeInstanceOf(ForStatement);
    expect(stmt.variable.value).toBe("i");
    expect(stmt.iterable).toBeInstanceOf(RangeExpression);
  });

  test("parses break and continue", () => {
    const program = parse("break; continue;");
    expect(program.statements[0]).toBeInstanceOf(BreakStatement);
    expect(program.statements[1]).toBeInstanceOf(ContinueStatement);
  });

  // --- Arrays ---
  test("parses array literal", () => {
    const program = parse("[1, 2, 3];");
    const stmt = program.statements[0] as ExpressionStatement;
    const arr = stmt.expression as ArrayLiteral;
    expect(arr.elements).toHaveLength(3);
  });

  test("parses empty array", () => {
    const program = parse("[];");
    const stmt = program.statements[0] as ExpressionStatement;
    const arr = stmt.expression as ArrayLiteral;
    expect(arr.elements).toHaveLength(0);
  });

  test("parses index expression", () => {
    const program = parse("arr[0];");
    const stmt = program.statements[0] as ExpressionStatement;
    const idx = stmt.expression as IndexExpression;
    expect((idx.left as Identifier).value).toBe("arr");
    expect((idx.index as IntegerLiteral).value).toBe(0);
  });

  // --- Assignment ---
  test("parses assignment statement", () => {
    const program = parse("x = 10;");
    const stmt = program.statements[0] as AssignmentStatement;
    expect(stmt).toBeInstanceOf(AssignmentStatement);
    expect(stmt.name.value).toBe("x");
    expect((stmt.value as IntegerLiteral).value).toBe(10);
  });

  // --- Range ---
  test("parses range expression", () => {
    const program = parse("0..10;");
    const stmt = program.statements[0] as ExpressionStatement;
    const range = stmt.expression as RangeExpression;
    expect((range.start as IntegerLiteral).value).toBe(0);
    expect((range.end as IntegerLiteral).value).toBe(10);
  });

  // --- Null ---
  test("parses null literal", () => {
    const program = parse("null;");
    const stmt = program.statements[0] as ExpressionStatement;
    expect(stmt.expression).toBeInstanceOf(NullLiteral);
  });

  // --- Logical operators ---
  test("parses and/or/not", () => {
    const program = parse("true and false;");
    const stmt = program.statements[0] as ExpressionStatement;
    const expr = stmt.expression as InfixExpression;
    expect(expr.operator).toBe("and");
  });

  // --- Complex programs ---
  test("parses multi-statement program", () => {
    const input = `
      const x: int = 5;
      mut y: int = 10;
      const z: int = x + y;
    `;
    const program = parse(input.trim());
    expect(program.statements).toHaveLength(3);
  });
});
