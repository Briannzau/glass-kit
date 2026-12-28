# Security

Please report a problem privately through **Security > Report a vulnerability** on GitHub, not in a public issue. You'll get an answer within a week.

What the kit does on a machine:

- The installer (`bin/glass-kit.mjs`) is one file of plain Node with no dependencies. It writes inside the project you point it at and runs your package manager to install the packages listed in [INSTALL.md](INSTALL.md). `--no-install` and `--no-wire` turn those parts off.
- The kit makes no network calls and has no tracking. Themes and layouts are saved in the browser's local storage unless you pass your own `persist`.
- `glassBootScript()` returns an inline script. With a strict Content Security Policy, give that `<script>` tag your nonce.

Fixes go into the latest version.
