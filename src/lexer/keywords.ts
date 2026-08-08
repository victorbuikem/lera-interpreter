import { TokenType } from "./token";

const keywords = new Map<string, TokenType>([
  ["const", TokenType.CONST],
  ["mut", TokenType.MUT],
  ["fn", TokenType.FN],
  ["return", TokenType.RETURN],
  ["if", TokenType.IF],
  ["else", TokenType.ELSE],
  ["while", TokenType.WHILE],
  ["for", TokenType.FOR],
  ["in", TokenType.IN],
  ["break", TokenType.BREAK],
  ["continue", TokenType.CONTINUE],
  ["and", TokenType.AND],
  ["or", TokenType.OR],
  ["not", TokenType.NOT],
  ["true", TokenType.TRUE],
  ["false", TokenType.FALSE],
  ["null", TokenType.NULL],
  ["int", TokenType.TYPE_INT],
  ["float", TokenType.TYPE_FLOAT],
  ["string", TokenType.TYPE_STRING],
  ["bool", TokenType.TYPE_BOOL],
]);

export function lookupIdentifier(ident: string): TokenType {
  return keywords.get(ident) ?? TokenType.IDENT;
}
