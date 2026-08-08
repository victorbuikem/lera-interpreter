import { Repl } from "./src/repl/repl";
import { FileRunner } from "./src/runner/runner";

const args = process.argv.slice(2);

if (args.length === 0) {
  const repl = new Repl();
  await repl.start();
} else if (args[0] === "--help" || args[0] === "-h") {
  console.log("Lera Interpreter v0.1.0");
  console.log();
  console.log("Usage:");
  console.log("  bun run index.ts              Start the REPL");
  console.log("  bun run index.ts <file.lera>  Run a .lera file");
  console.log("  bun run index.ts --help       Show this message");
} else {
  const runner = new FileRunner();
  await runner.run(args[0]!);
}
