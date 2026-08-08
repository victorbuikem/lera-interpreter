# Lera Language

A strictly-typed programming language interpreter built in TypeScript.

## Getting Started

### Install dependencies

```bash
bun install
```

### Run a Lera program

```bash
bun run index.ts examples/hello.lera
```

### Start the REPL

```bash
bun run index.ts
```

### Run tests

```bash
bun test
```

## VSCode Extension

The repo includes a VSCode extension at `extensions/vscode/` that provides syntax highlighting, language configuration, and real-time diagnostics via a Language Server (LSP).

### Running the extension locally

1. Install the extension dependencies:

```bash
cd extensions/vscode
bun install
```

2. Compile the extension:

```bash
npx tsc -p ./
```

3. Open the extension in VSCode:

```bash
code extensions/vscode
```

4. Press **F5** (or **Run > Start Debugging**) to launch a new Extension Development Host window.

5. In the new window, open any `.lera` file — you'll get syntax highlighting and parse-error diagnostics.

### What it provides

- **Syntax highlighting** — keywords, types, strings, comments, numbers, and function names are all colored via a TextMate grammar.
- **Language configuration** — bracket matching, auto-closing pairs, comment toggling (`Cmd+/`), and indentation rules.
- **LSP diagnostics** — the language server re-parses your file on every change and shows parse errors as red squiggles with line/column info.
- **File icon** — `.lera` files display a custom icon in the file explorer.
