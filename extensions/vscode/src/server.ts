import {
  createConnection,
  TextDocuments,
  ProposedFeatures,
  InitializeParams,
  InitializeResult,
  TextDocumentSyncKind,
  Diagnostic,
  DiagnosticSeverity,
} from "vscode-languageserver/node";
import { TextDocument } from "vscode-languageserver-textdocument";
import { Lexer } from "../../../src/lexer/lexer";
import { Parser } from "../../../src/parser/parser";
import { LexerError, ParseError, LeraError } from "../../../src/errors/errors";

const connection = createConnection(ProposedFeatures.all);
const documents = new TextDocuments(TextDocument);

connection.onInitialize((_params: InitializeParams): InitializeResult => {
  return {
    capabilities: {
      textDocumentSync: TextDocumentSyncKind.Incremental,
    },
  };
});

documents.onDidChangeContent((change) => {
  validateDocument(change.document);
});

function validateDocument(textDocument: TextDocument): void {
  const text = textDocument.getText();
  const diagnostics: Diagnostic[] = [];

  try {
    const lexer = new Lexer(text);
    const parser = new Parser(lexer);
    parser.parseProgram();

    const errors = parser.getErrors();
    for (const error of errors) {
      diagnostics.push(leraErrorToDiagnostic(error));
    }
  } catch (error) {
    if (error instanceof LeraError) {
      diagnostics.push(leraErrorToDiagnostic(error));
    }
  }

  connection.sendDiagnostics({
    uri: textDocument.uri,
    diagnostics,
  });
}

function leraErrorToDiagnostic(error: LeraError): Diagnostic {
  const line = Math.max(0, error.line - 1);
  const col = Math.max(0, error.column - 1);

  return {
    severity: DiagnosticSeverity.Error,
    range: {
      start: { line, character: col },
      end: { line, character: col + 1 },
    },
    message: error.message,
    source: "lera",
  };
}

documents.listen(connection);
connection.listen();
