import { Token, TokenType } from "./token";
import { lookupIdentifier } from "./keywords";
import { LexerError } from "../errors/errors";

export class Lexer {
  private position: number = 0;
  private readPosition: number = 0;
  private ch: string = "\0";
  private line: number = 1;
  private column: number = 0;

  constructor(private source: string) {
    this.readChar();
  }

  nextToken(): Token {
    this.skipWhitespaceAndComments();

    const line = this.line;
    const col = this.column;

    let token: Token;

    switch (this.ch) {
      case "+":
        token = new Token(TokenType.PLUS, "+", line, col);
        break;
      case "-":
        if (this.peekChar() === ">") {
          this.readChar();
          token = new Token(TokenType.ARROW, "->", line, col);
        } else {
          token = new Token(TokenType.MINUS, "-", line, col);
        }
        break;
      case "*":
        token = new Token(TokenType.ASTERISK, "*", line, col);
        break;
      case "/":
        token = new Token(TokenType.SLASH, "/", line, col);
        break;
      case "%":
        token = new Token(TokenType.PERCENT, "%", line, col);
        break;
      case "=":
        if (this.peekChar() === "=") {
          this.readChar();
          token = new Token(TokenType.EQ, "==", line, col);
        } else {
          token = new Token(TokenType.ASSIGN, "=", line, col);
        }
        break;
      case "!":
        if (this.peekChar() === "=") {
          this.readChar();
          token = new Token(TokenType.NOT_EQ, "!=", line, col);
        } else {
          token = new Token(TokenType.ILLEGAL, "!", line, col);
        }
        break;
      case "<":
        if (this.peekChar() === "=") {
          this.readChar();
          token = new Token(TokenType.LT_EQ, "<=", line, col);
        } else {
          token = new Token(TokenType.LT, "<", line, col);
        }
        break;
      case ">":
        if (this.peekChar() === "=") {
          this.readChar();
          token = new Token(TokenType.GT_EQ, ">=", line, col);
        } else {
          token = new Token(TokenType.GT, ">", line, col);
        }
        break;
      case "(":
        token = new Token(TokenType.LPAREN, "(", line, col);
        break;
      case ")":
        token = new Token(TokenType.RPAREN, ")", line, col);
        break;
      case "{":
        token = new Token(TokenType.LBRACE, "{", line, col);
        break;
      case "}":
        token = new Token(TokenType.RBRACE, "}", line, col);
        break;
      case "[":
        token = new Token(TokenType.LBRACKET, "[", line, col);
        break;
      case "]":
        token = new Token(TokenType.RBRACKET, "]", line, col);
        break;
      case ";":
        token = new Token(TokenType.SEMICOLON, ";", line, col);
        break;
      case ":":
        token = new Token(TokenType.COLON, ":", line, col);
        break;
      case ",":
        token = new Token(TokenType.COMMA, ",", line, col);
        break;
      case ".":
        if (this.peekChar() === ".") {
          this.readChar();
          token = new Token(TokenType.DOT_DOT, "..", line, col);
        } else {
          token = new Token(TokenType.ILLEGAL, ".", line, col);
        }
        break;
      case '"':
        return this.readString(line, col);
      case "\0":
        token = new Token(TokenType.EOF, "", line, col);
        return token;
      default:
        if (isLetter(this.ch)) {
          const ident = this.readIdentifier();
          const type = lookupIdentifier(ident);
          return new Token(type, ident, line, col);
        } else if (isDigit(this.ch)) {
          return this.readNumber(line, col);
        } else {
          token = new Token(TokenType.ILLEGAL, this.ch, line, col);
        }
    }

    this.readChar();
    return token;
  }

  private readChar(): void {
    if (this.readPosition >= this.source.length) {
      this.ch = "\0";
    } else {
      this.ch = this.source[this.readPosition]!;
    }
    this.position = this.readPosition;
    this.readPosition++;

    if (this.ch === "\n") {
      this.line++;
      this.column = 0;
    } else {
      this.column++;
    }
  }

  private peekChar(): string {
    if (this.readPosition >= this.source.length) {
      return "\0";
    }
    return this.source[this.readPosition]!;
  }

  private readIdentifier(): string {
    const start = this.position;
    while (isLetter(this.ch) || isDigit(this.ch)) {
      this.readChar();
    }
    return this.source.slice(start, this.position);
  }

  private readNumber(line: number, col: number): Token {
    const start = this.position;
    let isFloat = false;

    while (isDigit(this.ch)) {
      this.readChar();
    }

    if (this.ch === "." && this.peekChar() !== ".") {
      isFloat = true;
      this.readChar(); // consume the dot
      if (!isDigit(this.ch)) {
        throw new LexerError(
          "Expected digit after decimal point",
          line,
          this.column
        );
      }
      while (isDigit(this.ch)) {
        this.readChar();
      }
    }

    const literal = this.source.slice(start, this.position);
    return new Token(
      isFloat ? TokenType.FLOAT : TokenType.INT,
      literal,
      line,
      col
    );
  }

  private readString(line: number, col: number): Token {
    this.readChar(); // skip opening quote
    const start = this.position;

    while (this.ch !== '"' && this.ch !== "\0") {
      if (this.ch === "\\") {
        this.readChar(); // skip escape character
      }
      this.readChar();
    }

    if (this.ch === "\0") {
      throw new LexerError("Unterminated string literal", line, col);
    }

    const literal = this.source.slice(start, this.position);
    this.readChar(); // skip closing quote
    return new Token(TokenType.STRING, literal, line, col);
  }

  private currentChar(): string {
    return this.ch;
  }

  private skipWhitespaceAndComments(): void {
    while (true) {
      // Skip whitespace
      while (
        this.ch === " " ||
        this.ch === "\t" ||
        this.ch === "\n" ||
        this.ch === "\r"
      ) {
        this.readChar();
      }

      // Skip single-line comment
      if (this.ch === "/" && this.peekChar() === "/") {
        this.readChar();
        while (this.currentChar() !== "\n" && this.currentChar() !== "\0") {
          this.readChar();
        }
        continue;
      }

      // Skip multi-line comment
      if (this.ch === "/" && this.peekChar() === "*") {
        this.readChar(); // skip /
        this.readChar(); // skip *
        while (
          !(this.currentChar() === "*" && this.peekChar() === "/") &&
          this.currentChar() !== "\0"
        ) {
          this.readChar();
        }
        if (this.currentChar() === "\0") {
          throw new LexerError(
            "Unterminated multi-line comment",
            this.line,
            this.column
          );
        }
        this.readChar(); // skip *
        this.readChar(); // skip /
        continue;
      }

      break;
    }
  }
}

function isLetter(ch: string): boolean {
  return (
    (ch >= "a" && ch <= "z") ||
    (ch >= "A" && ch <= "Z") ||
    ch === "_"
  );
}

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}
