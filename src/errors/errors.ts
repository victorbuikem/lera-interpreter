export class LeraError extends Error {
  constructor(
    public override message: string,
    public line: number,
    public column: number,
  ) {
    super(message);
    this.name = "LeraError";
  }

  format(): string {
    return `[line ${this.line}, col ${this.column}] ${this.name}: ${this.message}`;
  }
}

export class LexerError extends LeraError {
  constructor(message: string, line: number, column: number) {
    super(message, line, column);
    this.name = "LexerError";
  }
}

export class ParseError extends LeraError {
  constructor(message: string, line: number, column: number) {
    super(message, line, column);
    this.name = "ParseError";
  }
}

export class LeraTypeError extends LeraError {
  constructor(message: string, line: number, column: number) {
    super(message, line, column);
    this.name = "TypeError";
  }
}

export class RuntimeError extends LeraError {
  constructor(message: string, line: number, column: number) {
    super(message, line, column);
    this.name = "RuntimeError";
  }
}
