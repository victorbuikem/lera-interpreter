import { Token } from "../lexer/token";
import type { Expression, Statement } from "./node";
import type { Identifier } from "./expressions";
import type { TypeAnnotation } from "./types";

export class Program {
  constructor(public statements: Statement[] = []) {}

  tokenLiteral(): string {
    if (this.statements.length > 0) {
      return this.statements[0]!.tokenLiteral();
    }
    return "";
  }

  toString(): string {
    return this.statements.map((s) => s.toString()).join("\n");
  }
}

export class ConstStatement implements Statement {
  constructor(
    public token: Token,
    public name: Identifier,
    public typeAnnotation: TypeAnnotation,
    public value: Expression
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "const";
  }
  toString(): string {
    return `const ${this.name.toString()}: ${this.typeAnnotation.toString()} = ${this.value.toString()};`;
  }
}

export class MutStatement implements Statement {
  constructor(
    public token: Token,
    public name: Identifier,
    public typeAnnotation: TypeAnnotation,
    public value: Expression
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "mut";
  }
  toString(): string {
    return `mut ${this.name.toString()}: ${this.typeAnnotation.toString()} = ${this.value.toString()};`;
  }
}

export class ReturnStatement implements Statement {
  constructor(
    public token: Token,
    public value: Expression
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "return";
  }
  toString(): string {
    return `return ${this.value.toString()};`;
  }
}

export class ExpressionStatement implements Statement {
  constructor(
    public token: Token,
    public expression: Expression
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return this.expression.toString();
  }
}

export class BlockStatement implements Statement {
  constructor(
    public token: Token,
    public statements: Statement[] = []
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "{";
  }
  toString(): string {
    return `{ ${this.statements.map((s) => s.toString()).join(" ")} }`;
  }
}

export class AssignmentStatement implements Statement {
  constructor(
    public token: Token,
    public name: Identifier,
    public value: Expression
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return this.token.literal;
  }
  toString(): string {
    return `${this.name.toString()} = ${this.value.toString()};`;
  }
}

export class WhileStatement implements Statement {
  constructor(
    public token: Token,
    public condition: Expression,
    public body: BlockStatement
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "while";
  }
  toString(): string {
    return `while ${this.condition.toString()} ${this.body.toString()}`;
  }
}

export class ForStatement implements Statement {
  constructor(
    public token: Token,
    public variable: Identifier,
    public iterable: Expression,
    public body: BlockStatement
  ) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "for";
  }
  toString(): string {
    return `for ${this.variable.toString()} in ${this.iterable.toString()} ${this.body.toString()}`;
  }
}

export class BreakStatement implements Statement {
  constructor(public token: Token) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "break";
  }
  toString(): string {
    return "break;";
  }
}

export class ContinueStatement implements Statement {
  constructor(public token: Token) {}

  statementNode(): void {}
  tokenLiteral(): string {
    return "continue";
  }
  toString(): string {
    return "continue;";
  }
}
