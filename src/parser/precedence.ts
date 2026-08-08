import { TokenType } from "../lexer/token";

export enum Precedence {
  LOWEST = 1,
  OR,          // or
  AND,         // and
  EQUALS,      // == !=
  LESSGREATER, // < > <= >=
  SUM,         // + -
  PRODUCT,     // * / %
  PREFIX,      // -x  not x
  CALL,        // fn()
  INDEX,       // arr[i]
}

export const precedences = new Map<TokenType, Precedence>([
  [TokenType.OR, Precedence.OR],
  [TokenType.AND, Precedence.AND],
  [TokenType.EQ, Precedence.EQUALS],
  [TokenType.NOT_EQ, Precedence.EQUALS],
  [TokenType.LT, Precedence.LESSGREATER],
  [TokenType.GT, Precedence.LESSGREATER],
  [TokenType.LT_EQ, Precedence.LESSGREATER],
  [TokenType.GT_EQ, Precedence.LESSGREATER],
  [TokenType.PLUS, Precedence.SUM],
  [TokenType.MINUS, Precedence.SUM],
  [TokenType.ASTERISK, Precedence.PRODUCT],
  [TokenType.SLASH, Precedence.PRODUCT],
  [TokenType.PERCENT, Precedence.PRODUCT],
  [TokenType.LPAREN, Precedence.CALL],
  [TokenType.LBRACKET, Precedence.INDEX],
  [TokenType.DOT_DOT, Precedence.SUM],
]);
