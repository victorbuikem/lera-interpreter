import { describe, expect, test } from "bun:test";
import { Lexer } from "./lexer";
import { TokenType } from "./token";

function tokenize(input: string) {
  const lexer = new Lexer(input);
  const tokens = [];
  let token = lexer.nextToken();
  while (token.type !== TokenType.EOF) {
    tokens.push(token);
    token = lexer.nextToken();
  }
  tokens.push(token); // include EOF
  return tokens;
}

describe("Lexer", () => {
  test("tokenizes variable declaration", () => {
    const tokens = tokenize('const name: string = "hello";');
    const types = tokens.map((t) => t.type);
    expect(types).toEqual([
      TokenType.CONST,
      TokenType.IDENT,
      TokenType.COLON,
      TokenType.TYPE_STRING,
      TokenType.ASSIGN,
      TokenType.STRING,
      TokenType.SEMICOLON,
      TokenType.EOF,
    ]);
    expect(tokens[1]!.literal).toBe("name");
    expect(tokens[5]!.literal).toBe("hello");
  });

  test("tokenizes mutable variable with int", () => {
    const tokens = tokenize("mut counter: int = 42;");
    const types = tokens.map((t) => t.type);
    expect(types).toEqual([
      TokenType.MUT,
      TokenType.IDENT,
      TokenType.COLON,
      TokenType.TYPE_INT,
      TokenType.ASSIGN,
      TokenType.INT,
      TokenType.SEMICOLON,
      TokenType.EOF,
    ]);
    expect(tokens[5]!.literal).toBe("42");
  });

  test("tokenizes float literals", () => {
    const tokens = tokenize("const pi: float = 3.14;");
    const types = tokens.map((t) => t.type);
    expect(types).toEqual([
      TokenType.CONST,
      TokenType.IDENT,
      TokenType.COLON,
      TokenType.TYPE_FLOAT,
      TokenType.ASSIGN,
      TokenType.FLOAT,
      TokenType.SEMICOLON,
      TokenType.EOF,
    ]);
    expect(tokens[5]!.literal).toBe("3.14");
  });

  test("tokenizes boolean keywords", () => {
    const tokens = tokenize("const active: bool = true;");
    const types = tokens.map((t) => t.type);
    expect(types).toEqual([
      TokenType.CONST,
      TokenType.IDENT,
      TokenType.COLON,
      TokenType.TYPE_BOOL,
      TokenType.ASSIGN,
      TokenType.TRUE,
      TokenType.SEMICOLON,
      TokenType.EOF,
    ]);
  });

  test("tokenizes null", () => {
    const tokens = tokenize("null");
    expect(tokens[0]!.type).toBe(TokenType.NULL);
  });

  test("tokenizes function declaration", () => {
    const tokens = tokenize("fn add(a: int, b: int) -> int { return a + b; }");
    const types = tokens.map((t) => t.type);
    expect(types).toEqual([
      TokenType.FN,
      TokenType.IDENT,
      TokenType.LPAREN,
      TokenType.IDENT,
      TokenType.COLON,
      TokenType.TYPE_INT,
      TokenType.COMMA,
      TokenType.IDENT,
      TokenType.COLON,
      TokenType.TYPE_INT,
      TokenType.RPAREN,
      TokenType.ARROW,
      TokenType.TYPE_INT,
      TokenType.LBRACE,
      TokenType.RETURN,
      TokenType.IDENT,
      TokenType.PLUS,
      TokenType.IDENT,
      TokenType.SEMICOLON,
      TokenType.RBRACE,
      TokenType.EOF,
    ]);
  });

  test("tokenizes arithmetic operators", () => {
    const tokens = tokenize("a + b - c * d / e % f");
    const types = tokens.filter((t) => t.type !== TokenType.EOF && t.type !== TokenType.IDENT).map((t) => t.type);
    expect(types).toEqual([
      TokenType.PLUS,
      TokenType.MINUS,
      TokenType.ASTERISK,
      TokenType.SLASH,
      TokenType.PERCENT,
    ]);
  });

  test("tokenizes comparison operators", () => {
    const tokens = tokenize("== != < > <= >=");
    const types = tokens.filter((t) => t.type !== TokenType.EOF).map((t) => t.type);
    expect(types).toEqual([
      TokenType.EQ,
      TokenType.NOT_EQ,
      TokenType.LT,
      TokenType.GT,
      TokenType.LT_EQ,
      TokenType.GT_EQ,
    ]);
  });

  test("tokenizes logical keywords", () => {
    const tokens = tokenize("true and false or not true");
    const types = tokens.filter((t) => t.type !== TokenType.EOF).map((t) => t.type);
    expect(types).toEqual([
      TokenType.TRUE,
      TokenType.AND,
      TokenType.FALSE,
      TokenType.OR,
      TokenType.NOT,
      TokenType.TRUE,
    ]);
  });

  test("tokenizes control flow keywords", () => {
    const tokens = tokenize("if else while for in break continue");
    const types = tokens.filter((t) => t.type !== TokenType.EOF).map((t) => t.type);
    expect(types).toEqual([
      TokenType.IF,
      TokenType.ELSE,
      TokenType.WHILE,
      TokenType.FOR,
      TokenType.IN,
      TokenType.BREAK,
      TokenType.CONTINUE,
    ]);
  });

  test("tokenizes array syntax", () => {
    const tokens = tokenize("[1, 2, 3]");
    const types = tokens.filter((t) => t.type !== TokenType.EOF).map((t) => t.type);
    expect(types).toEqual([
      TokenType.LBRACKET,
      TokenType.INT,
      TokenType.COMMA,
      TokenType.INT,
      TokenType.COMMA,
      TokenType.INT,
      TokenType.RBRACKET,
    ]);
  });

  test("tokenizes range operator", () => {
    const tokens = tokenize("0..10");
    const types = tokens.filter((t) => t.type !== TokenType.EOF).map((t) => t.type);
    expect(types).toEqual([TokenType.INT, TokenType.DOT_DOT, TokenType.INT]);
  });

  test("skips single-line comments", () => {
    const tokens = tokenize("// this is a comment\nconst x: int = 5;");
    expect(tokens[0]!.type).toBe(TokenType.CONST);
  });

  test("skips multi-line comments", () => {
    const tokens = tokenize("/* comment\nstill comment */const x: int = 5;");
    expect(tokens[0]!.type).toBe(TokenType.CONST);
  });

  test("tracks line numbers", () => {
    const tokens = tokenize("const x: int = 5;\nconst y: int = 10;");
    expect(tokens[0]!.line).toBe(1); // let
    expect(tokens[7]!.line).toBe(2); // second let
  });

  test("handles escape characters in strings", () => {
    const tokens = tokenize('"hello\\"world"');
    expect(tokens[0]!.type).toBe(TokenType.STRING);
    expect(tokens[0]!.literal).toBe('hello\\"world');
  });

  test("distinguishes float from range", () => {
    // 3.14 is a float, but 3..5 is int DOT_DOT int
    const floatTokens = tokenize("3.14");
    expect(floatTokens[0]!.type).toBe(TokenType.FLOAT);

    const rangeTokens = tokenize("3..5");
    const types = rangeTokens.filter((t) => t.type !== TokenType.EOF).map((t) => t.type);
    expect(types).toEqual([TokenType.INT, TokenType.DOT_DOT, TokenType.INT]);
  });

  test("returns EOF for empty input", () => {
    const tokens = tokenize("");
    expect(tokens).toHaveLength(1);
    expect(tokens[0]!.type).toBe(TokenType.EOF);
  });

  test("handles identifiers with underscores", () => {
    const tokens = tokenize("my_var _private");
    expect(tokens[0]!.type).toBe(TokenType.IDENT);
    expect(tokens[0]!.literal).toBe("my_var");
    expect(tokens[1]!.type).toBe(TokenType.IDENT);
    expect(tokens[1]!.literal).toBe("_private");
  });
});
