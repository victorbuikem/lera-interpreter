import { Lexer } from "../lexer/lexer";
import { Token, TokenType } from "../lexer/token";
import type { Expression, Statement } from "../ast/node";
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
  FunctionParam,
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
import {
  TypeNode,
  ArrayTypeNode,
  FunctionTypeNode,
  type TypeAnnotation,
} from "../ast/types";
import { ParseError } from "../errors/errors";
import { Precedence, precedences } from "./precedence";

type PrefixParseFn = () => Expression;
type InfixParseFn = (left: Expression) => Expression;

export class Parser {
  private curToken!: Token;
  private peekToken!: Token;
  private errors: ParseError[] = [];

  private prefixParseFns = new Map<TokenType, PrefixParseFn>();
  private infixParseFns = new Map<TokenType, InfixParseFn>();

  constructor(private lexer: Lexer) {
    // Register prefix parse functions
    this.registerPrefix(TokenType.IDENT, () => this.parseIdentifier());
    this.registerPrefix(TokenType.INT, () => this.parseIntegerLiteral());
    this.registerPrefix(TokenType.FLOAT, () => this.parseFloatLiteral());
    this.registerPrefix(TokenType.STRING, () => this.parseStringLiteral());
    this.registerPrefix(TokenType.TRUE, () => this.parseBooleanLiteral());
    this.registerPrefix(TokenType.FALSE, () => this.parseBooleanLiteral());
    this.registerPrefix(TokenType.NULL, () => this.parseNullLiteral());
    this.registerPrefix(TokenType.MINUS, () => this.parsePrefixExpression());
    this.registerPrefix(TokenType.NOT, () => this.parsePrefixExpression());
    this.registerPrefix(TokenType.LPAREN, () => this.parseGroupedExpression());
    this.registerPrefix(TokenType.IF, () => this.parseIfExpression());
    this.registerPrefix(TokenType.FN, () => this.parseFunctionLiteral());
    this.registerPrefix(TokenType.LBRACKET, () => this.parseArrayLiteral());

    // Register infix parse functions
    this.registerInfix(TokenType.PLUS, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.MINUS, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.ASTERISK, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.SLASH, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.PERCENT, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.EQ, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.NOT_EQ, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.LT, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.GT, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.LT_EQ, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.GT_EQ, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.AND, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.OR, (l) => this.parseInfixExpression(l));
    this.registerInfix(TokenType.LPAREN, (l) => this.parseCallExpression(l));
    this.registerInfix(TokenType.LBRACKET, (l) => this.parseIndexExpression(l));
    this.registerInfix(TokenType.DOT_DOT, (l) => this.parseRangeExpression(l));

    // Seed curToken and peekToken
    this.nextToken();
    this.nextToken();
  }

  getErrors(): ParseError[] {
    return this.errors;
  }

  parseProgram(): Program {
    const program = new Program();

    while (this.curToken.type !== TokenType.EOF) {
      const stmt = this.parseStatement();
      if (stmt) {
        program.statements.push(stmt);
      }
    }

    return program;
  }

  // --- Statement Parsers ---

  private parseStatement(): Statement | null {
    switch (this.curToken.type) {
      case TokenType.CONST:
        return this.parseConstStatement();
      case TokenType.MUT:
        return this.parseMutStatement();
      case TokenType.RETURN:
        return this.parseReturnStatement();
      case TokenType.WHILE:
        return this.parseWhileStatement();
      case TokenType.FOR:
        return this.parseForStatement();
      case TokenType.BREAK:
        return this.parseBreakStatement();
      case TokenType.CONTINUE:
        return this.parseContinueStatement();
      case TokenType.FN:
        return this.parseFnStatement();
      default:
        return this.parseExpressionOrAssignment();
    }
  }

  private parseConstStatement(): ConstStatement | null {
    const token = this.curToken;

    if (!this.expectPeek(TokenType.IDENT)) return null;
    const name = new Identifier(this.curToken, this.curToken.literal);

    if (!this.expectPeek(TokenType.COLON)) return null;
    this.nextToken();
    const typeAnnotation = this.parseTypeAnnotation();

    if (!this.expectPeek(TokenType.ASSIGN)) return null;
    this.nextToken();
    const value = this.parseExpression(Precedence.LOWEST);

    if (!this.expectPeek(TokenType.SEMICOLON)) return null;
    this.nextToken();

    return new ConstStatement(token, name, typeAnnotation, value);
  }

  private parseMutStatement(): MutStatement | null {
    const token = this.curToken;

    if (!this.expectPeek(TokenType.IDENT)) return null;
    const name = new Identifier(this.curToken, this.curToken.literal);

    if (!this.expectPeek(TokenType.COLON)) return null;
    this.nextToken();
    const typeAnnotation = this.parseTypeAnnotation();

    if (!this.expectPeek(TokenType.ASSIGN)) return null;
    this.nextToken();
    const value = this.parseExpression(Precedence.LOWEST);

    if (!this.expectPeek(TokenType.SEMICOLON)) return null;
    this.nextToken();

    return new MutStatement(token, name, typeAnnotation, value);
  }

  private parseReturnStatement(): ReturnStatement | null {
    const token = this.curToken;
    this.nextToken();

    const value = this.parseExpression(Precedence.LOWEST);

    if (!this.expectPeek(TokenType.SEMICOLON)) return null;
    this.nextToken();

    return new ReturnStatement(token, value);
  }

  private parseWhileStatement(): WhileStatement | null {
    const token = this.curToken;
    this.nextToken();

    const condition = this.parseExpression(Precedence.LOWEST);

    if (!this.expectPeek(TokenType.LBRACE)) return null;
    const body = this.parseBlockStatement();
    this.nextToken();

    return new WhileStatement(token, condition, body);
  }

  private parseForStatement(): ForStatement | null {
    const token = this.curToken;

    if (!this.expectPeek(TokenType.IDENT)) return null;
    const variable = new Identifier(this.curToken, this.curToken.literal);

    if (!this.expectPeek(TokenType.IN)) return null;
    this.nextToken();

    const iterable = this.parseExpression(Precedence.LOWEST);

    if (!this.expectPeek(TokenType.LBRACE)) return null;
    const body = this.parseBlockStatement();
    this.nextToken();

    return new ForStatement(token, variable, iterable, body);
  }

  private parseBreakStatement(): BreakStatement {
    const token = this.curToken;
    if (this.peekTokenIs(TokenType.SEMICOLON)) {
      this.nextToken();
    }
    this.nextToken();
    return new BreakStatement(token);
  }

  private parseContinueStatement(): ContinueStatement {
    const token = this.curToken;
    if (this.peekTokenIs(TokenType.SEMICOLON)) {
      this.nextToken();
    }
    this.nextToken();
    return new ContinueStatement(token);
  }

  private parseFnStatement(): Statement {
    const fnToken = this.curToken;

    // Check if this is a named function statement: fn name(...)
    if (this.peekTokenIs(TokenType.IDENT)) {
      this.nextToken();
      const name = this.curToken.literal;

      if (!this.expectPeek(TokenType.LPAREN)) {
        return new ExpressionStatement(fnToken, new NullLiteral(fnToken));
      }

      const params = this.parseFunctionParams();

      let returnType: TypeAnnotation | null = null;
      if (this.peekTokenIs(TokenType.ARROW)) {
        this.nextToken();
        this.nextToken();
        returnType = this.parseTypeAnnotation();
      }

      if (!this.expectPeek(TokenType.LBRACE)) {
        return new ExpressionStatement(fnToken, new NullLiteral(fnToken));
      }

      const body = this.parseBlockStatement();
      this.nextToken();

      const fnLit = new FunctionLiteral(fnToken, name, params, returnType, body);
      const ident = new Identifier(fnToken, name);
      const typeAnnotation = this.buildFunctionType(params, returnType);

      return new ConstStatement(fnToken, ident, typeAnnotation, fnLit);
    }

    // Otherwise fall through to expression parsing (anonymous fn)
    return this.parseExpressionStatement();
  }

  private parseExpressionOrAssignment(): Statement | null {
    const token = this.curToken;
    const expr = this.parseExpression(Precedence.LOWEST);

    // Check if this is an assignment: ident = value;
    if (expr instanceof Identifier && this.peekTokenIs(TokenType.ASSIGN)) {
      this.nextToken(); // consume =
      this.nextToken(); // move to value
      const value = this.parseExpression(Precedence.LOWEST);

      if (!this.expectPeek(TokenType.SEMICOLON)) return null;
      this.nextToken();

      return new AssignmentStatement(token, expr, value);
    }

    if (this.peekTokenIs(TokenType.SEMICOLON)) {
      this.nextToken();
    }
    this.nextToken();

    return new ExpressionStatement(token, expr);
  }

  private parseExpressionStatement(): ExpressionStatement {
    const token = this.curToken;
    const expr = this.parseExpression(Precedence.LOWEST);

    if (this.peekTokenIs(TokenType.SEMICOLON)) {
      this.nextToken();
    }
    this.nextToken();

    return new ExpressionStatement(token, expr);
  }

  private parseBlockStatement(): BlockStatement {
    const token = this.curToken;
    const block = new BlockStatement(token);
    this.nextToken();

    while (
      this.curToken.type !== TokenType.RBRACE &&
      this.curToken.type !== TokenType.EOF
    ) {
      const stmt = this.parseStatement();
      if (stmt) {
        block.statements.push(stmt);
      }
    }

    return block;
  }

  // --- Expression Parsers (Pratt) ---

  private parseExpression(precedence: Precedence): Expression {
    const prefixFn = this.prefixParseFns.get(this.curToken.type);
    if (!prefixFn) {
      this.addError(
        `No prefix parse function for ${this.curToken.type} ("${this.curToken.literal}")`
      );
      this.nextToken();
      return new NullLiteral(this.curToken);
    }

    let left = prefixFn();

    while (
      !this.peekTokenIs(TokenType.SEMICOLON) &&
      precedence < this.peekPrecedence()
    ) {
      const infixFn = this.infixParseFns.get(this.peekToken.type);
      if (!infixFn) break;
      this.nextToken();
      left = infixFn(left);
    }

    return left;
  }

  private parseIdentifier(): Expression {
    return new Identifier(this.curToken, this.curToken.literal);
  }

  private parseIntegerLiteral(): Expression {
    const value = parseInt(this.curToken.literal, 10);
    if (isNaN(value)) {
      this.addError(`Could not parse "${this.curToken.literal}" as integer`);
    }
    return new IntegerLiteral(this.curToken, value);
  }

  private parseFloatLiteral(): Expression {
    const value = parseFloat(this.curToken.literal);
    if (isNaN(value)) {
      this.addError(`Could not parse "${this.curToken.literal}" as float`);
    }
    return new FloatLiteral(this.curToken, value);
  }

  private parseStringLiteral(): Expression {
    return new StringLiteral(this.curToken, this.curToken.literal);
  }

  private parseBooleanLiteral(): Expression {
    return new BooleanLiteral(
      this.curToken,
      this.curToken.type === TokenType.TRUE
    );
  }

  private parseNullLiteral(): Expression {
    return new NullLiteral(this.curToken);
  }

  private parsePrefixExpression(): Expression {
    const token = this.curToken;
    const operator = this.curToken.literal;
    this.nextToken();
    const right = this.parseExpression(Precedence.PREFIX);
    return new PrefixExpression(token, operator, right);
  }

  private parseInfixExpression(left: Expression): Expression {
    const token = this.curToken;
    const operator = this.curToken.literal;
    const prec = this.curPrecedence();
    this.nextToken();
    const right = this.parseExpression(prec);
    return new InfixExpression(token, left, operator, right);
  }

  private parseGroupedExpression(): Expression {
    this.nextToken();
    const expr = this.parseExpression(Precedence.LOWEST);
    if (!this.expectPeek(TokenType.RPAREN)) {
      return new NullLiteral(this.curToken);
    }
    return expr;
  }

  private parseIfExpression(): Expression {
    const token = this.curToken;
    this.nextToken();

    const condition = this.parseExpression(Precedence.LOWEST);

    if (!this.expectPeek(TokenType.LBRACE)) {
      return new NullLiteral(this.curToken);
    }

    const consequence = this.parseBlockStatement();

    let alternative: BlockStatement | IfExpression | null = null;
    if (this.peekTokenIs(TokenType.ELSE)) {
      this.nextToken(); // consume }
      this.nextToken(); // consume else

      if (this.curTokenIs(TokenType.IF)) {
        // else if
        alternative = this.parseIfExpression() as IfExpression;
      } else if (this.curTokenIs(TokenType.LBRACE)) {
        alternative = this.parseBlockStatement();
      }
    }

    return new IfExpression(token, condition, consequence, alternative);
  }

  private parseFunctionLiteral(): Expression {
    const token = this.curToken;
    let name: string | null = null;

    // Check for named function
    if (this.peekTokenIs(TokenType.IDENT)) {
      this.nextToken();
      name = this.curToken.literal;
    }

    if (!this.expectPeek(TokenType.LPAREN)) {
      return new NullLiteral(this.curToken);
    }

    const params = this.parseFunctionParams();

    let returnType: TypeAnnotation | null = null;
    if (this.peekTokenIs(TokenType.ARROW)) {
      this.nextToken();
      this.nextToken();
      returnType = this.parseTypeAnnotation();
    }

    if (!this.expectPeek(TokenType.LBRACE)) {
      return new NullLiteral(this.curToken);
    }

    const body = this.parseBlockStatement();

    return new FunctionLiteral(token, name, params, returnType, body);
  }

  private parseFunctionParams(): FunctionParam[] {
    const params: FunctionParam[] = [];

    if (this.peekTokenIs(TokenType.RPAREN)) {
      this.nextToken();
      return params;
    }

    this.nextToken();

    const ident = new Identifier(this.curToken, this.curToken.literal);
    if (!this.expectPeek(TokenType.COLON)) return params;
    this.nextToken();
    const type = this.parseTypeAnnotation();
    params.push(new FunctionParam(ident, type));

    while (this.peekTokenIs(TokenType.COMMA)) {
      this.nextToken(); // skip comma
      this.nextToken(); // move to param name

      const nextIdent = new Identifier(this.curToken, this.curToken.literal);
      if (!this.expectPeek(TokenType.COLON)) return params;
      this.nextToken();
      const nextType = this.parseTypeAnnotation();
      params.push(new FunctionParam(nextIdent, nextType));
    }

    if (!this.expectPeek(TokenType.RPAREN)) return params;

    return params;
  }

  private parseCallExpression(func: Expression): Expression {
    const token = this.curToken;
    const args = this.parseExpressionList(TokenType.RPAREN);
    return new CallExpression(token, func, args);
  }

  private parseArrayLiteral(): Expression {
    const token = this.curToken;
    const elements = this.parseExpressionList(TokenType.RBRACKET);
    return new ArrayLiteral(token, elements);
  }

  private parseExpressionList(end: TokenType): Expression[] {
    const list: Expression[] = [];

    if (this.peekTokenIs(end)) {
      this.nextToken();
      return list;
    }

    this.nextToken();
    list.push(this.parseExpression(Precedence.LOWEST));

    while (this.peekTokenIs(TokenType.COMMA)) {
      this.nextToken();
      this.nextToken();
      list.push(this.parseExpression(Precedence.LOWEST));
    }

    if (!this.expectPeek(end)) return list;

    return list;
  }

  private parseIndexExpression(left: Expression): Expression {
    const token = this.curToken;
    this.nextToken();
    const index = this.parseExpression(Precedence.LOWEST);
    if (!this.expectPeek(TokenType.RBRACKET)) {
      return new NullLiteral(this.curToken);
    }
    return new IndexExpression(token, left, index);
  }

  private parseRangeExpression(left: Expression): Expression {
    const token = this.curToken;
    this.nextToken();
    const end = this.parseExpression(Precedence.LOWEST);
    return new RangeExpression(token, left, end);
  }

  // --- Type Annotation Parser ---

  private parseTypeAnnotation(): TypeAnnotation {
    // fn(int, int) -> int
    if (this.curTokenIs(TokenType.FN)) {
      return this.parseFunctionTypeAnnotation();
    }

    // Primitive type: int, float, string, bool, null
    const typeName = this.curToken.literal;
    const baseType = new TypeNode(typeName);

    // Check for array type: int[]
    if (this.peekTokenIs(TokenType.LBRACKET)) {
      this.nextToken();
      if (!this.expectPeek(TokenType.RBRACKET)) return baseType;
      return new ArrayTypeNode(baseType);
    }

    return baseType;
  }

  private parseFunctionTypeAnnotation(): FunctionTypeNode {
    // Already on `fn`
    if (!this.expectPeek(TokenType.LPAREN)) {
      return new FunctionTypeNode([], null);
    }

    const paramTypes: TypeAnnotation[] = [];

    if (!this.peekTokenIs(TokenType.RPAREN)) {
      this.nextToken();
      paramTypes.push(this.parseTypeAnnotation());

      while (this.peekTokenIs(TokenType.COMMA)) {
        this.nextToken();
        this.nextToken();
        paramTypes.push(this.parseTypeAnnotation());
      }
    }

    if (!this.expectPeek(TokenType.RPAREN)) {
      return new FunctionTypeNode(paramTypes, null);
    }

    let returnType: TypeAnnotation | null = null;
    if (this.peekTokenIs(TokenType.ARROW)) {
      this.nextToken();
      this.nextToken();
      returnType = this.parseTypeAnnotation();
    }

    return new FunctionTypeNode(paramTypes, returnType);
  }

  private buildFunctionType(
    params: FunctionParam[],
    returnType: TypeAnnotation | null
  ): FunctionTypeNode {
    const paramTypes = params.map((p) => p.typeAnnotation);
    return new FunctionTypeNode(paramTypes, returnType);
  }

  // --- Helpers ---

  private nextToken(): void {
    this.curToken = this.peekToken;
    this.peekToken = this.lexer.nextToken();
  }

  private curTokenIs(t: TokenType): boolean {
    return this.curToken.type === t;
  }

  private peekTokenIs(t: TokenType): boolean {
    return this.peekToken.type === t;
  }

  private expectPeek(t: TokenType): boolean {
    if (this.peekTokenIs(t)) {
      this.nextToken();
      return true;
    }
    this.peekError(t);
    return false;
  }

  private peekPrecedence(): Precedence {
    return precedences.get(this.peekToken.type) ?? Precedence.LOWEST;
  }

  private curPrecedence(): Precedence {
    return precedences.get(this.curToken.type) ?? Precedence.LOWEST;
  }

  private peekError(t: TokenType): void {
    this.addError(
      `Expected next token to be ${t}, got ${this.peekToken.type} ("${this.peekToken.literal}") instead`
    );
  }

  private addError(msg: string): void {
    this.errors.push(
      new ParseError(msg, this.curToken.line, this.curToken.column)
    );
  }

  private registerPrefix(type: TokenType, fn: PrefixParseFn): void {
    this.prefixParseFns.set(type, fn);
  }

  private registerInfix(type: TokenType, fn: InfixParseFn): void {
    this.infixParseFns.set(type, fn);
  }
}
