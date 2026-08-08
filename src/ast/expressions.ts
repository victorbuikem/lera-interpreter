import { Token } from "../lexer/token";
import type { Expression, Statement } from "./node";
import type { TypeAnnotation } from "./types";

export class Identifier implements Expression {
  constructor(
    public token: Token,
    public value: string
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return this.value;
  }
}

export class IntegerLiteral implements Expression {
  constructor(
    public token: Token,
    public value: number
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return this.token.literal;
  }
}

export class FloatLiteral implements Expression {
  constructor(
    public token: Token,
    public value: number
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return this.token.literal;
  }
}

export class StringLiteral implements Expression {
  constructor(
    public token: Token,
    public value: string
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return `"${this.value}"`;
  }
}

export class BooleanLiteral implements Expression {
  constructor(
    public token: Token,
    public value: boolean
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return this.token.literal;
  }
}

export class NullLiteral implements Expression {
  constructor(public token: Token) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return "null";
  }
  toString(): string {
    return "null";
  }
}

export class PrefixExpression implements Expression {
  constructor(
    public token: Token,
    public operator: string,
    public right: Expression
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    const space = this.operator === "not" ? " " : "";
    return `(${this.operator}${space}${this.right.toString()})`;
  }
}

export class InfixExpression implements Expression {
  constructor(
    public token: Token,
    public left: Expression,
    public operator: string,
    public right: Expression
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return `(${this.left.toString()} ${this.operator} ${this.right.toString()})`;
  }
}

export class IfExpression implements Expression {
  constructor(
    public token: Token,
    public condition: Expression,
    public consequence: BlockStatement,
    public alternative: BlockStatement | IfExpression | null
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return "if";
  }
  toString(): string {
    let out = `if ${this.condition.toString()} ${this.consequence.toString()}`;
    if (this.alternative) {
      out += ` else ${this.alternative.toString()}`;
    }
    return out;
  }
}

export class FunctionParam {
  constructor(
    public name: Identifier,
    public typeAnnotation: TypeAnnotation
  ) {}

  toString(): string {
    return `${this.name.toString()}: ${this.typeAnnotation.toString()}`;
  }
}

export class FunctionLiteral implements Expression {
  constructor(
    public token: Token,
    public name: string | null,
    public params: FunctionParam[],
    public returnType: TypeAnnotation | null,
    public body: BlockStatement
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return "fn";
  }
  toString(): string {
    const params = this.params.map((p) => p.toString()).join(", ");
    const ret = this.returnType ? ` -> ${this.returnType.toString()}` : "";
    const name = this.name ? ` ${this.name}` : "";
    return `fn${name}(${params})${ret} ${this.body.toString()}`;
  }
}

export class CallExpression implements Expression {
  constructor(
    public token: Token,
    public func: Expression,
    public args: Expression[]
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return "(";
  }
  toString(): string {
    const args = this.args.map((a) => a.toString()).join(", ");
    return `${this.func.toString()}(${args})`;
  }
}

export class ArrayLiteral implements Expression {
  constructor(
    public token: Token,
    public elements: Expression[]
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return "[";
  }
  toString(): string {
    const els = this.elements.map((e) => e.toString()).join(", ");
    return `[${els}]`;
  }
}

export class IndexExpression implements Expression {
  constructor(
    public token: Token,
    public left: Expression,
    public index: Expression
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return "[";
  }
  toString(): string {
    return `(${this.left.toString()}[${this.index.toString()}])`;
  }
}

export class RangeExpression implements Expression {
  constructor(
    public token: Token,
    public start: Expression,
    public end: Expression
  ) {}

  expressionNode(): void {}
  tokenLiteral(): string {
    return "..";
  }
  toString(): string {
    return `(${this.start.toString()}..${this.end.toString()})`;
  }
}

// Importing here to avoid circular deps — BlockStatement is used by expressions above
import { BlockStatement } from "./statements";
