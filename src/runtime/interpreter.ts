import type { ASTNode, Expression, Statement } from "../ast/node";
import {
  Identifier,
  IntegerLiteral,
  FloatLiteral,
  StringLiteral,
  BooleanLiteral,
  NullLiteral,
  PrefixExpression,
  InfixExpression,
  IfExpression,
  FunctionLiteral,
  CallExpression,
  ArrayLiteral,
  IndexExpression,
  RangeExpression,
} from "../ast/expressions";
import {
  Program,
  ConstStatement,
  MutStatement,
  ReturnStatement,
  ExpressionStatement,
  BlockStatement,
  AssignmentStatement,
  WhileStatement,
  ForStatement,
  BreakStatement,
  ContinueStatement,
} from "../ast/statements";
import type { TypeAnnotation } from "../ast/types";
import { ArrayTypeNode, FunctionTypeNode } from "../ast/types";
import {
  type RuntimeValue,
  ValueType,
  IntValue,
  FloatValue,
  StringValue,
  BoolValue,
  NullValue,
  ArrayValue,
  FunctionValue,
  BuiltinValue,
  ReturnValue,
  BreakSignal,
  ContinueSignal,
  NULL_VALUE,
  TRUE_VALUE,
  FALSE_VALUE,
} from "./values";
import { Environment } from "./environment";
import { builtins } from "./builtins";
import { LeraTypeError, RuntimeError } from "../errors/errors";

export class Interpreter {
  eval(node: ASTNode, env: Environment): RuntimeValue {
    // --- Statements ---
    if (node instanceof Program) return this.evalProgram(node, env);
    if (node instanceof BlockStatement)
      return this.evalBlockStatement(node, env);
    if (node instanceof ConstStatement)
      return this.evalConstStatement(node, env);
    if (node instanceof MutStatement) return this.evalMutStatement(node, env);
    if (node instanceof ReturnStatement)
      return this.evalReturnStatement(node, env);
    if (node instanceof ExpressionStatement)
      return this.eval(node.expression, env);
    if (node instanceof AssignmentStatement)
      return this.evalAssignment(node, env);
    if (node instanceof WhileStatement)
      return this.evalWhileStatement(node, env);
    if (node instanceof ForStatement) return this.evalForStatement(node, env);
    if (node instanceof BreakStatement) return new BreakSignal();
    if (node instanceof ContinueStatement) return new ContinueSignal();

    // --- Expressions ---
    if (node instanceof IntegerLiteral) return new IntValue(node.value);
    if (node instanceof FloatLiteral) return new FloatValue(node.value);
    if (node instanceof StringLiteral) return new StringValue(node.value);
    if (node instanceof BooleanLiteral)
      return node.value ? TRUE_VALUE : FALSE_VALUE;
    if (node instanceof NullLiteral) return NULL_VALUE;
    if (node instanceof Identifier) return this.evalIdentifier(node, env);
    if (node instanceof PrefixExpression)
      return this.evalPrefixExpression(node, env);
    if (node instanceof InfixExpression)
      return this.evalInfixExpression(node, env);
    if (node instanceof IfExpression) return this.evalIfExpression(node, env);
    if (node instanceof FunctionLiteral)
      return this.evalFunctionLiteral(node, env);
    if (node instanceof CallExpression)
      return this.evalCallExpression(node, env);
    if (node instanceof ArrayLiteral) return this.evalArrayLiteral(node, env);
    if (node instanceof IndexExpression)
      return this.evalIndexExpression(node, env);
    if (node instanceof RangeExpression)
      return this.evalRangeExpression(node, env);

    throw new RuntimeError(`Unknown node type: ${node.constructor.name}`, 0, 0);
  }

  createGlobalEnv(): Environment {
    const env = new Environment();
    for (const [name, builtin] of builtins) {
      env.define(name, builtin, "builtin", false);
    }
    return env;
  }

  // --- Statement Evaluation ---

  private evalProgram(program: Program, env: Environment): RuntimeValue {
    let result: RuntimeValue = NULL_VALUE;
    for (const stmt of program.statements) {
      result = this.eval(stmt, env);
      if (result instanceof ReturnValue) return result.value;
    }
    return result;
  }

  private evalBlockStatement(
    block: BlockStatement,
    env: Environment,
  ): RuntimeValue {
    let result: RuntimeValue = NULL_VALUE;
    for (const stmt of block.statements) {
      result = this.eval(stmt, env);
      if (
        result instanceof ReturnValue ||
        result instanceof BreakSignal ||
        result instanceof ContinueSignal
      ) {
        return result;
      }
    }
    return result;
  }

  private evalConstStatement(
    node: ConstStatement,
    env: Environment,
  ): RuntimeValue {
    const value = this.eval(node.value, env);
    const expectedType = node.typeAnnotation.toString();
    this.checkType(expectedType, value, node.token.line, node.token.column);
    env.define(node.name.value, value, expectedType, false);
    return NULL_VALUE;
  }

  private evalMutStatement(node: MutStatement, env: Environment): RuntimeValue {
    const value = this.eval(node.value, env);
    const expectedType = node.typeAnnotation.toString();
    this.checkType(expectedType, value, node.token.line, node.token.column);
    env.define(node.name.value, value, expectedType, true);
    return NULL_VALUE;
  }

  private evalReturnStatement(
    node: ReturnStatement,
    env: Environment,
  ): RuntimeValue {
    const value = this.eval(node.value, env);
    return new ReturnValue(value);
  }

  private evalAssignment(
    node: AssignmentStatement,
    env: Environment,
  ): RuntimeValue {
    const entry = env.get(node.name.value);
    if (!entry) {
      throw new RuntimeError(
        `Undefined variable: ${node.name.value}`,
        node.token.line,
        node.token.column,
      );
    }
    if (!entry.mutable) {
      throw new LeraTypeError(
        `Cannot reassign immutable variable '${node.name.value}'`,
        node.token.line,
        node.token.column,
      );
    }

    const value = this.eval(node.value, env);
    this.checkType(entry.typeName, value, node.token.line, node.token.column);
    env.update(node.name.value, value);
    return NULL_VALUE;
  }

  private evalWhileStatement(
    node: WhileStatement,
    env: Environment,
  ): RuntimeValue {
    while (true) {
      const condition = this.eval(node.condition, env);
      if (!this.isTruthy(condition)) break;

      const bodyEnv = env.extend();
      const result = this.eval(node.body, bodyEnv);
      if (result instanceof ReturnValue) return result;
      if (result instanceof BreakSignal) break;
      // ContinueSignal just continues the loop
    }
    return NULL_VALUE;
  }

  private evalForStatement(node: ForStatement, env: Environment): RuntimeValue {
    const iterable = this.eval(node.iterable, env);

    let items: RuntimeValue[];
    if (iterable instanceof ArrayValue) {
      items = iterable.elements;
    } else {
      throw new RuntimeError(
        `Cannot iterate over ${iterable.type}`,
        node.token.line,
        node.token.column,
      );
    }

    for (const item of items) {
      const loopEnv = env.extend();
      const itemType = this.getValueTypeName(item);
      loopEnv.define(node.variable.value, item, itemType, false);

      const result = this.eval(node.body, loopEnv);
      if (result instanceof ReturnValue) return result;
      if (result instanceof BreakSignal) break;
      // ContinueSignal just continues
    }

    return NULL_VALUE;
  }

  // --- Expression Evaluation ---

  private evalIdentifier(node: Identifier, env: Environment): RuntimeValue {
    const entry = env.get(node.value);
    if (entry) return entry.value;

    const builtin = builtins.get(node.value);
    if (builtin) return builtin;

    throw new RuntimeError(
      `Undefined variable: ${node.value}`,
      node.token.line,
      node.token.column,
    );
  }

  private evalPrefixExpression(
    node: PrefixExpression,
    env: Environment,
  ): RuntimeValue {
    const right = this.eval(node.right, env);

    switch (node.operator) {
      case "-": {
        if (right instanceof IntValue) return new IntValue(-right.value);
        if (right instanceof FloatValue) return new FloatValue(-right.value);
        throw new LeraTypeError(
          `Operator '-' not supported for type ${right.type}`,
          node.token.line,
          node.token.column,
        );
      }
      case "not": {
        if (right instanceof BoolValue)
          return right.value ? FALSE_VALUE : TRUE_VALUE;
        throw new LeraTypeError(
          `Operator 'not' requires bool, got ${right.type}`,
          node.token.line,
          node.token.column,
        );
      }
      default:
        throw new RuntimeError(
          `Unknown prefix operator: ${node.operator}`,
          node.token.line,
          node.token.column,
        );
    }
  }

  private evalInfixExpression(
    node: InfixExpression,
    env: Environment,
  ): RuntimeValue {
    const left = this.eval(node.left, env);
    const right = this.eval(node.right, env);
    const line = node.token.line;
    const col = node.token.column;
    const op = node.operator;

    // Short-circuit logical operators
    if (op === "and") {
      this.expectBool(left, "and", line, col);
      this.expectBool(right, "and", line, col);
      return (left as BoolValue).value && (right as BoolValue).value
        ? TRUE_VALUE
        : FALSE_VALUE;
    }
    if (op === "or") {
      this.expectBool(left, "or", line, col);
      this.expectBool(right, "or", line, col);
      return (left as BoolValue).value || (right as BoolValue).value
        ? TRUE_VALUE
        : FALSE_VALUE;
    }

    // Equality — same type required
    if (op === "==" || op === "!=") {
      if (left.type !== right.type) {
        throw new LeraTypeError(
          `Cannot compare ${left.type} and ${right.type}`,
          line,
          col,
        );
      }
      const eq = this.isEqual(left, right);
      return op === "=="
        ? eq
          ? TRUE_VALUE
          : FALSE_VALUE
        : eq
          ? FALSE_VALUE
          : TRUE_VALUE;
    }

    // Integer arithmetic
    if (left instanceof IntValue && right instanceof IntValue) {
      return this.evalIntInfix(op, left.value, right.value, line, col);
    }

    // Float arithmetic
    if (left instanceof FloatValue && right instanceof FloatValue) {
      return this.evalFloatInfix(op, left.value, right.value, line, col);
    }

    // String concatenation
    if (left instanceof StringValue && right instanceof StringValue) {
      if (op === "+") return new StringValue(left.value + right.value);
      if (op === "<" || op === ">" || op === "<=" || op === ">=") {
        return this.evalStringComparison(op, left.value, right.value);
      }
      throw new LeraTypeError(
        `Operator '${op}' not supported between string and string`,
        line,
        col,
      );
    }

    // Bool comparisons handled above (== / !=)

    throw new LeraTypeError(
      `Operator '${op}' not supported between ${left.type} and ${right.type}`,
      line,
      col,
    );
  }

  private evalIntInfix(
    op: string,
    l: number,
    r: number,
    line: number,
    col: number,
  ): RuntimeValue {
    switch (op) {
      case "+":
        return new IntValue(l + r);
      case "-":
        return new IntValue(l - r);
      case "*":
        return new IntValue(l * r);
      case "/":
        if (r === 0) throw new RuntimeError("Division by zero", line, col);
        return new IntValue(Math.trunc(l / r));
      case "%":
        if (r === 0) throw new RuntimeError("Modulo by zero", line, col);
        return new IntValue(l % r);
      case "<":
        return l < r ? TRUE_VALUE : FALSE_VALUE;
      case ">":
        return l > r ? TRUE_VALUE : FALSE_VALUE;
      case "<=":
        return l <= r ? TRUE_VALUE : FALSE_VALUE;
      case ">=":
        return l >= r ? TRUE_VALUE : FALSE_VALUE;
      default:
        throw new RuntimeError(`Unknown operator: ${op}`, line, col);
    }
  }

  private evalFloatInfix(
    op: string,
    l: number,
    r: number,
    line: number,
    col: number,
  ): RuntimeValue {
    switch (op) {
      case "+":
        return new FloatValue(l + r);
      case "-":
        return new FloatValue(l - r);
      case "*":
        return new FloatValue(l * r);
      case "/":
        if (r === 0) throw new RuntimeError("Division by zero", line, col);
        return new FloatValue(l / r);
      case "%":
        if (r === 0) throw new RuntimeError("Modulo by zero", line, col);
        return new FloatValue(l % r);
      case "<":
        return l < r ? TRUE_VALUE : FALSE_VALUE;
      case ">":
        return l > r ? TRUE_VALUE : FALSE_VALUE;
      case "<=":
        return l <= r ? TRUE_VALUE : FALSE_VALUE;
      case ">=":
        return l >= r ? TRUE_VALUE : FALSE_VALUE;
      default:
        throw new RuntimeError(`Unknown operator: ${op}`, line, col);
    }
  }

  private evalStringComparison(op: string, l: string, r: string): RuntimeValue {
    switch (op) {
      case "<":
        return l < r ? TRUE_VALUE : FALSE_VALUE;
      case ">":
        return l > r ? TRUE_VALUE : FALSE_VALUE;
      case "<=":
        return l <= r ? TRUE_VALUE : FALSE_VALUE;
      case ">=":
        return l >= r ? TRUE_VALUE : FALSE_VALUE;
      default:
        return FALSE_VALUE;
    }
  }

  private evalIfExpression(node: IfExpression, env: Environment): RuntimeValue {
    const condition = this.eval(node.condition, env);

    if (this.isTruthy(condition)) {
      return this.eval(node.consequence, env.extend());
    } else if (node.alternative) {
      if (node.alternative instanceof BlockStatement) {
        return this.eval(node.alternative, env.extend());
      }
      // else if chain
      return this.eval(node.alternative as IfExpression, env);
    }

    return NULL_VALUE;
  }

  private evalFunctionLiteral(
    node: FunctionLiteral,
    env: Environment,
  ): RuntimeValue {
    return new FunctionValue(
      node.name,
      node.params,
      node.returnType,
      node.body,
      env,
    );
  }

  private evalCallExpression(
    node: CallExpression,
    env: Environment,
  ): RuntimeValue {
    const func = this.eval(node.func, env);
    const args = node.args.map((a) => this.eval(a, env));
    const line = node.token.line;
    const col = node.token.column;

    if (func instanceof BuiltinValue) {
      return func.fn(...args);
    }

    if (func instanceof FunctionValue) {
      if (args.length !== func.params.length) {
        throw new RuntimeError(
          `Function '${func.name ?? "<anonymous>"}' expects ${func.params.length} argument(s), got ${args.length}`,
          line,
          col,
        );
      }

      const funcEnv = func.closure.extend();

      for (let i = 0; i < func.params.length; i++) {
        const param = func.params[i]!;
        const arg = args[i]!;
        const expectedType = param.typeAnnotation.toString();
        this.checkType(
          expectedType,
          arg,
          line,
          col,
          `Argument ${i + 1} of '${func.name ?? "<anonymous>"}' expected ${expectedType}, got ${this.getValueTypeName(arg)}`,
        );
        funcEnv.define(param.name.value, arg, expectedType, false);
      }

      const result = this.eval(func.body, funcEnv);

      let returnVal: RuntimeValue;
      if (result instanceof ReturnValue) {
        returnVal = result.value;
      } else {
        returnVal = result;
      }

      // Check return type
      if (func.returnType) {
        const expectedReturn = func.returnType.toString();
        this.checkType(
          expectedReturn,
          returnVal,
          line,
          col,
          `Function '${func.name ?? "<anonymous>"}' must return ${expectedReturn}, got ${this.getValueTypeName(returnVal)}`,
        );
      }

      return returnVal;
    }

    throw new RuntimeError(`Not a function: ${func.type}`, line, col);
  }

  private evalArrayLiteral(node: ArrayLiteral, env: Environment): RuntimeValue {
    const elements = node.elements.map((e) => this.eval(e, env));

    if (elements.length === 0) {
      return new ArrayValue([], "null");
    }

    // All elements must be the same type
    const firstType = this.getValueTypeName(elements[0]!);
    for (let i = 1; i < elements.length; i++) {
      const elemType = this.getValueTypeName(elements[i]!);
      if (elemType !== firstType) {
        throw new LeraTypeError(
          `Array elements must all be the same type. Expected ${firstType}, got ${elemType} at index ${i}`,
          node.token.line,
          node.token.column,
        );
      }
    }

    return new ArrayValue(elements, firstType);
  }

  private evalIndexExpression(
    node: IndexExpression,
    env: Environment,
  ): RuntimeValue {
    const left = this.eval(node.left, env);
    const index = this.eval(node.index, env);

    if (left instanceof ArrayValue && index instanceof IntValue) {
      const idx = index.value;
      if (idx < 0 || idx >= left.elements.length) {
        throw new RuntimeError(
          `Index ${idx} out of bounds for array of length ${left.elements.length}`,
          node.token.line,
          node.token.column,
        );
      }
      return left.elements[idx]!;
    }

    if (left instanceof StringValue && index instanceof IntValue) {
      const idx = index.value;
      if (idx < 0 || idx >= left.value.length) {
        throw new RuntimeError(
          `Index ${idx} out of bounds for string of length ${left.value.length}`,
          node.token.line,
          node.token.column,
        );
      }
      return new StringValue(left.value[idx]!);
    }

    throw new LeraTypeError(
      `Index operator not supported for ${left.type}[${index.type}]`,
      node.token.line,
      node.token.column,
    );
  }

  private evalRangeExpression(
    node: RangeExpression,
    env: Environment,
  ): RuntimeValue {
    const start = this.eval(node.start, env);
    const end = this.eval(node.end, env);

    if (!(start instanceof IntValue) || !(end instanceof IntValue)) {
      throw new LeraTypeError(
        `Range requires int operands, got ${start.type}..${end.type}`,
        node.token.line,
        node.token.column,
      );
    }

    const elements: RuntimeValue[] = [];
    for (let i = start.value; i < end.value; i++) {
      elements.push(new IntValue(i));
    }

    return new ArrayValue(elements, "int");
  }

  // --- Type Checking ---

  private checkType(
    expectedType: string,
    value: RuntimeValue,
    line: number,
    col: number,
    customMsg?: string,
  ): void {
    const actualType = this.getValueTypeName(value);

    // Handle function types
    if (expectedType.startsWith("fn(")) {
      if (value instanceof FunctionValue || value instanceof BuiltinValue) {
        return; // Accept — detailed function type checking is a stretch goal
      }
      throw new LeraTypeError(
        customMsg ?? `Expected ${expectedType}, got ${actualType}`,
        line,
        col,
      );
    }

    // Handle array types: int[], string[], etc.
    if (expectedType.endsWith("[]")) {
      if (value instanceof ArrayValue) {
        const expectedElemType = expectedType.slice(0, -2);
        // Empty arrays are compatible with any array type
        if (value.elements.length === 0) return;
        if (value.elementType === expectedElemType) return;
      }
      throw new LeraTypeError(
        customMsg ?? `Expected ${expectedType}, got ${actualType}`,
        line,
        col,
      );
    }

    if (actualType !== expectedType) {
      throw new LeraTypeError(
        customMsg ?? `Expected ${expectedType}, got ${actualType}`,
        line,
        col,
      );
    }
  }

  private getValueTypeName(value: RuntimeValue): string {
    if (value instanceof ArrayValue) return `${value.elementType}[]`;
    if (value instanceof FunctionValue) return "function";
    if (value instanceof BuiltinValue) return "builtin";
    return value.type;
  }

  private isTruthy(value: RuntimeValue): boolean {
    if (value instanceof BoolValue) return value.value;
    if (value instanceof NullValue) return false;
    if (value instanceof IntValue) return value.value !== 0;
    return true;
  }

  private isEqual(a: RuntimeValue, b: RuntimeValue): boolean {
    if (a instanceof IntValue && b instanceof IntValue)
      return a.value === b.value;
    if (a instanceof FloatValue && b instanceof FloatValue)
      return a.value === b.value;
    if (a instanceof StringValue && b instanceof StringValue)
      return a.value === b.value;
    if (a instanceof BoolValue && b instanceof BoolValue)
      return a.value === b.value;
    if (a instanceof NullValue && b instanceof NullValue) return true;
    return false;
  }

  private expectBool(
    value: RuntimeValue,
    operator: string,
    line: number,
    col: number,
  ): void {
    if (!(value instanceof BoolValue)) {
      throw new LeraTypeError(
        `Operator '${operator}' requires bool, got ${value.type}`,
        line,
        col,
      );
    }
  }
}
