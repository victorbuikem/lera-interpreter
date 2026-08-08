import type { ASTNode } from "./node";

export class TypeNode implements ASTNode {
  constructor(public name: string) {}

  tokenLiteral(): string {
    return this.name;
  }

  toString(): string {
    return this.name;
  }
}

export class ArrayTypeNode implements ASTNode {
  constructor(public elementType: TypeNode) {}

  tokenLiteral(): string {
    return `${this.elementType.name}[]`;
  }

  toString(): string {
    return `${this.elementType.toString()}[]`;
  }
}

export class FunctionTypeNode implements ASTNode {
  constructor(
    public paramTypes: (TypeNode | ArrayTypeNode | FunctionTypeNode)[],
    public returnType: TypeNode | ArrayTypeNode | FunctionTypeNode | null
  ) {}

  tokenLiteral(): string {
    return "fn";
  }

  toString(): string {
    const params = this.paramTypes.map((p) => p.toString()).join(", ");
    const ret = this.returnType ? ` -> ${this.returnType.toString()}` : "";
    return `fn(${params})${ret}`;
  }
}

export type TypeAnnotation = TypeNode | ArrayTypeNode | FunctionTypeNode;
