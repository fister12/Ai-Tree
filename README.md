# TreeAI

Deterministic reflection CLI powered by a JSON decision tree.

## What It Includes

- Tree validator for broken flows (missing targets, unreachable nodes, dead ends, malformed rules)
- Debug traversal logs for step-by-step routing visibility
- Sample reflection tree with 30 nodes in `tree/reflection-tree.json`
- Clean interactive CLI UX with numbered choices and validation

## Requirements

- Node.js 18+
- npm

## Quick Start

```bash
npm install
npm start
```

## Common Commands

```bash
# Run interactive session
npm start

# Run with debug traversal logs
npm run start:debug

# Validate tree only (no session)
npm run validate

# Validate through main entrypoint
npm start -- --validate

# Build TypeScript
npm run build

# Generate Mermaid visualization markdown
npm run visualize
```

## CLI Flags

Use with `npm start --`:

- `--debug` enable detailed traversal logs
- `--validate` validate the tree and exit
- `--tree=<file>` load a different tree file from the `tree/` folder
- `--help` show usage

Example:

```bash
npm start -- --debug --tree=reflection-tree.json
```

## Tree File Format (Minimal)

Each node has an `id`, `type`, and optional routing fields.

```json
{
	"start": { "id": "start", "type": "start", "text": "...", "target": "q1" },
	"q1": {
		"id": "q1",
		"type": "question",
		"text": "...",
		"options": ["A", "B"],
		"target": "d1"
	},
	"d1": {
		"id": "d1",
		"type": "decision",
		"rules": "answer=A:path_a;answer=B:path_b"
	}
}
```

Supported node types: `start`, `question`, `decision`, `reflection`, `bridge`, `summary`, `end`.
