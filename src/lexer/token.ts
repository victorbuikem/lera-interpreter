export enum TokenType {
  // Literals
  INT = "INT",
  FLOAT = "FLOAT",
  STRING = "STRING",

  // Identifier
  IDENT = "IDENT",

  // Keywords — Variables
  CONST = "CONST",
  MUT = "MUT",

  // Keywords — Functions
  FN = "FN",
  RETURN = "RETURN",

  // Keywords — Control flow
  IF = "IF",
  ELSE = "ELSE",
  WHILE = "WHILE",
  FOR = "FOR",
  IN = "IN",
  BREAK = "BREAK",
  CONTINUE = "CONTINUE",

  // Keywords — Logical
  AND = "AND",
  OR = "OR",
  NOT = "NOT",

  // Keywords — Literals
  TRUE = "TRUE",
  FALSE = "FALSE",
  NULL = "NULL",

  // Keywords — Type names
  TYPE_INT = "TYPE_INT",
  TYPE_FLOAT = "TYPE_FLOAT",
  TYPE_STRING = "TYPE_STRING",
  TYPE_BOOL = "TYPE_BOOL",

  // Operators — Arithmetic
  PLUS = "PLUS",
  MINUS = "MINUS",
  ASTERISK = "ASTERISK",
  SLASH = "SLASH",
  PERCENT = "PERCENT",

  // Operators — Assignment
  ASSIGN = "ASSIGN",

  // Operators — Comparison
  EQ = "EQ",
  NOT_EQ = "NOT_EQ",
  LT = "LT",
  GT = "GT",
  LT_EQ = "LT_EQ",
  GT_EQ = "GT_EQ",

  // Delimiters
  LPAREN = "LPAREN",
  RPAREN = "RPAREN",
  LBRACE = "LBRACE",
  RBRACE = "RBRACE",
  LBRACKET = "LBRACKET",
  RBRACKET = "RBRACKET",
  SEMICOLON = "SEMICOLON",
  COLON = "COLON",
  COMMA = "COMMA",
  ARROW = "ARROW",
  DOT_DOT = "DOT_DOT",

  // Special
  EOF = "EOF",
  ILLEGAL = "ILLEGAL",
}

export class Token {
  constructor(
    public type: TokenType,
    public literal: string,
    public line: number,
    public column: number
  ) {}
}
