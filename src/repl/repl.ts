import { Lexer } from "../lexer/lexer";
import { Parser } from "../parser/parser";
import { Interpreter } from "../runtime/interpreter";
import { Environment } from "../runtime/environment";
import { NullValue } from "../runtime/values";
import { LeraError } from "../errors/errors";

const PROMPT = "lera> ";

export class Repl {
  private interpreter = new Interpreter();
  private env = this.interpreter.createGlobalEnv();

  async start(): Promise<void> {
    console.log(
      "Lera v0.1.0 — Type expressions or statements. Ctrl+C to exit.",
    );
    console.log();

    const reader = Bun.stdin.stream().getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    process.stdout.write(PROMPT);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      while (buffer.includes("\n")) {
        const newlineIdx = buffer.indexOf("\n");
        const line = buffer.slice(0, newlineIdx).trimEnd();
        buffer = buffer.slice(newlineIdx + 1);

        if (line === "") {
          process.stdout.write(PROMPT);
          continue;
        }

        if (line === "exit" || line === "quit") {
          console.log("Goodbye!");
          return;
        }

        try {
          const lexer = new Lexer(line);
          const parser = new Parser(lexer);
          const program = parser.parseProgram();

          const errors = parser.getErrors();
          if (errors.length > 0) {
            for (const err of errors) {
              console.log(`  ${err.format()}`);
            }
            process.stdout.write(PROMPT);
            continue;
          }

          const result = this.interpreter.eval(program, this.env);
          if (!(result instanceof NullValue)) {
            console.log(result.inspect());
          }
        } catch (err) {
          if (err instanceof LeraError) {
            console.log(`  ${err.format()}`);
          } else if (err instanceof Error) {
            console.log(`  Error: ${err.message}`);
          }
        }

        process.stdout.write(PROMPT);
      }
    }
  }
}
