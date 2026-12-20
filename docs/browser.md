# Trading-R1 browser demo

[Open GitHub Pages](https://henryzhangpku.github.io/trading-r1-rattle-demo/) · [Public static files](https://github.com/henryzhangpku/trading-r1-rattle-demo)

The demo uses synthetic scenarios or values entered locally. There is no LLM, remote data provider, telemetry service or API key in the page. GitHub serves the static assets. Visitors can download a Markdown report containing their inputs and results.

## Rebuild locally

Use a Rust 2024 toolchain, rustup and Bash. Run from the private project root.

```sh
rustup target add wasm32-unknown-unknown
./scripts/build-demo.sh
node tests/browser-engine.mjs
```

Serve `.build/pages` with a local HTTP server. Browsers generally block fetching the module from a file URL. The public deployment has a separate Git history. Only the allowlisted files in the build script belong there. Keep the port sources, build directory and CLI credentials private.

## Runtime boundaries

[The bridge](../web/bridge.rs) compiles the existing [finance](../src/finance.rt) and [series](../src/series.rt) modules from Rattle’s Rust dialect with rustc for WebAssembly. It exposes a fixed byte buffer and a length-checked call. The browser runs the CLI formulas and builds the chart, sensitivity grid and explanatory notes around them. This path does not check AnTT proofs.

[Trading-R1 by Tauric Research](https://github.com/TauricResearch/Trading-R1) provided the upstream financial research workflow. [Rattle by Anthropic](https://github.com/anthropics/rattle) provided the language and Rust dialect. This independent demo has no upstream endorsement.
