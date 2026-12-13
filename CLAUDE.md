## Codex Delegation

- Use Codex CLI only when I explicitly request it.
- Otherwise, handle tasks yourself.
- Executable: `/home/abhay/.local/bin/codex`
- Use `codex exec` with `-C /home/abhay/AIQuarium -s workspace-write --config 'approval_policy="never"'`.
- Capture the final response using `-o` with a unique temporary output filename.
- Before delegation, record `git status --short` and preserve existing changes.
- Never use `danger-full-access` or approval/sandbox bypass.
- Never read, print, expose or modify `.env` files or secrets.
- Exclude `.claude/` from project searches and modifications.
- Do not install dependencies or bypass network restrictions.
- Do not commit or modify Git history unless explicitly requested.
- Wait for Codex to finish and review its changes.
- Inspect `git diff` and `git status`, including relevant ignored files.
- Run appropriate tests based on the affected project components.
- Report changed files, test results and unresolved issues.
