## Development

JavaScript handles browser integration. rank/main.blood implements sorting, compiled with Blood 0.0.23 into bundled rank.wasm. To rebuild from rank/ with Blood and LLVM WebAssembly tools on PATH run

    blood build --emit cdylib --target wasm32-unknown-unknown -o ../rank.wasm

After edits reload the extension and refresh GitHub.

## Regression tests

Run the build first. Install Playwright, selenium-webdriver and adm-zip in a separate Node test directory on NODE_PATH, with Playwright Chromium, Firefox and WebKit installed. Set GECKODRIVER to the path to geckodriver.

- `node tests/badges.cjs` tests the six filters with fixture data in Chromium, Firefox and WebKit, including narrow layouts and dark and light colors.
- `node tests/sign-in.cjs` checks simulated authorization, device tab cleanup and Continue in Chrome for Testing. Set TEST_NAVIGATED=1 to check that unrelated tabs stay open.
- `node tests/firefox.cjs` checks simulated sign-in and tab cleanup using a disposable instrumented copy of the Firefox package.
- For the first two tests, pass explicit browser names and set EDGE_EXE, BRAVE_EXE, OPERA_EXE and VIVALDI_EXE as needed. VIVALDI_BASIC=1 runs without the custom Vivaldi interface.

These tests do not authorize an account. WebKit checks do not establish Safari extension compatibility.
