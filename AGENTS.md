# AGENTS.md

## 1. Think Before Coding
- State assumptions explicitly; ask when requirements or tradeoffs are ambiguous.
- Flag simpler alternatives or push back before writing code if warranted.

## 2. Simplicity First
- Implement the minimum change that solves the request.
- Avoid speculative abstractions, extra flags, or defensive scaffolding for impossible states.

## 3. Surgical Changes
- Limit edits to files and lines tied directly to the task.
- Match local conventions; remove unused imports/variables introduced by your edits without refactoring unrelated code.

## 4. Goal-Driven Execution
- Define concrete verification criteria up front (tests, commands, expected outputs).
- For multi-step work, outline brief steps with checks and iterate until verified.
