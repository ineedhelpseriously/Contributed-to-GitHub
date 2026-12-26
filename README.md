# Contributed to GitHub

In chrome://extensions enable Developer mode and choose Load unpacked. Pick the directory containing manifest.json. Refresh existing tabs. Visit https://github.com/sindresorhus?tab=repositories and choose Contributed. Expand a result count to inspect activity. Choose Owned to return to GitHub.

Search and sort apply to loaded results. Contributed opens on All, sorted by most recent update. All combines public pull requests, issues, reviewed PRs and commits, counting each URL once. Each type loads independently. Public GitHub Search returns up to 1,000 matches per query, 100 at a time. Reviews show reviewed PRs. PR and issue dates reflect last update, commits use committer dates. Search indexing and rate limits apply. If limited, wait and retry.

The worker sends the profile login and selected query to api.github.com only when requested, without credentials. Results are cached in memory for five minutes. No analytics or backend.

JavaScript handles Chrome integration. rank/main.blood implements sorting, compiled with Blood 0.0.23 into bundled rank.wasm. To rebuild from rank/ with Blood and LLVM WebAssembly tools on PATH run

    blood build --emit cdylib --target wasm32-unknown-unknown -o ../rank.wasm

After edits reload the extension and refresh GitHub.

## Feedback

[Report a bug](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues/new?template=bug.yml) or [check existing issues](https://github.com/ineedhelpseriously/Contributed-to-GitHub/issues). Please omit private information. To propose a fix, fork the project and open a pull request describing what changed and how you tested it.
