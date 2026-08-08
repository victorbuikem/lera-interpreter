import { Lexer } from "../lexer/lexer";
import { Parser } from "../parser/parser";
import { Interpreter } from "../runtime/interpreter";
import { LeraError } from "../errors/errors";

export class FileRunner {
  private interpreter = new Interpreter();

  async run(filePath: string): Promise<void> {
    if (!filePath.endsWith(".lera")) {
      console.error(`Error: Expected a .lera file, got "${filePath}"`);
      process.exit(1);
    }

    const file = Bun.file(filePath);
    const exists = await file.exists();
    if (!exists) {
      console.error(`Error: File not found: ${filePath}`);
      process.exit(1);
    }

    const source = await file.text();

    try {
      const lexer = new Lexer(source);
      const parser = new Parser(lexer);
      const program = parser.parseProgram();

      const errors = parser.getErrors();
      if (errors.length > 0) {
        console.error(`Parse errors in ${filePath}:`);
        for (const err of errors) {
          console.error(`  ${err.format()}`);
        }
        process.exit(1);
      }

      const env = this.interpreter.createGlobalEnv();
      this.interpreter.eval(program, env);
    } catch (err) {
      if (err instanceof LeraError) {
        console.error(`${filePath}: ${err.format()}`);
        process.exit(1);
      }
      throw err;
    }
  }
}
