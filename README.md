# Trading-R1 in Rattle

[![Trading-R1 in Rattle. Trace a valuation from question to cash flow.](docs/assets/cover.png)](https://henryzhangpku.github.io/trading-r1-rattle-demo/)

**An LLM financial research CLI that shows its math.** Ask a model to research a company, inspect the evidence behind its answer, or run a discounted cash flow valuation directly from your terminal.

This independent port of [Tauric Research’s Trading-R1](https://github.com/TauricResearch/Trading-R1) uses [Anthropic’s Rattle](https://github.com/anthropics/rattle) for the research loop and finance calculations. The offline examples need **no API key, model download or Python**.

[**Open the browser demo ↗**](https://henryzhangpku.github.io/trading-r1-rattle-demo/) · [**Run locally**](#quick-start) · [**Explore 15 valuations**](#how-much-does-the-discount-rate-matter) · [**Inside Rattle**](docs/research-loop.md) · [**CLI reference**](docs/reference.md)

Edit cash flows, explore 15 valuations, paste closing prices or export a report. The browser demo runs calculations and rule-based notes locally using WebAssembly. Live LLM research is available separately through the CLI. [Browser build details](docs/browser.md)

## Quick start

On macOS or Linux, install Git, Make, Rust 1.85+, Bash, curl and jq 1.6+. This path compiles the executable parts of the Rattle source with Rust. For the native compiler, see the [x86-64 Linux build](docs/reference.md#native-rattle-build).

```sh
git clone https://github.com/henryzhangpku/trading-r1-rattle.git
cd trading-r1-rattle
make
./trading-r1 --demo
```

```text
Research round 1
  · calc
Research round 2
Offline example · NPV at 25% [1] = 0

Evidence
[1] calc npv 0.25 -100 125
```

Would you pay 100 today for 125 in one period? At a discount rate of 25%, the future payment is worth exactly 100 today. The scripted model asks for the calculation. The engine computes the result and assigns it evidence ID `[1]`.

[See the JSON trace](examples/demo.json) · [Open the Markdown report](examples/report.md) · [Follow both rounds in the code](docs/research-loop.md)

## How much does the discount rate matter?

Keep three fictional annual cash flows fixed at **10, 11 and 12**. Assume they grow by 2% a year after year three. Changing the discount rate by four percentage points moves the present value from **190.16 to 113.36**.

[![Preview of the DCF explorer. The base case discounts 10, 11 and 12 at 10% with 2% perpetual growth for a present value of 142.15.](docs/assets/explorer.png)](examples/explorer.html)

**[View the 15-scenario table](examples/dcf.md)** on GitHub or open [`examples/explorer.html`](examples/explorer.html) in your browser after cloning. Select a cell to see its change from the base case and copy the exact CLI command. The explorer works offline, even before you build.

Generate a Markdown table with your own cash flows. The first number is next period’s cash flow. Use the same units throughout.

```sh
./examples/dcf.sh 10 11 12 > dcf.md
```

The [local calculator](docs/reference.md#local-calculations) also covers IRR, bonds, volatility, maximum drawdown, beta, correlation, RSI and Bollinger Bands.

## Research with a model

With `TAURIC_API_KEY` set, compare two companies and save the answer with its evidence. This example makes live requests and may incur charges.

```sh
./trading-r1 --profile tauric --mode analytical --verify --export revenue.md \
  "Compare the latest quarterly revenue for NVDA and AMD. Show dates and units."
```

| I want to… | Start here |
| --- | --- |
| Use OpenAI, Anthropic, Gemini, Tauric, Ollama or vLLM | [Model and data setup](docs/reference.md#research) |
| Ask follow-up questions | [Sessions and Markdown export](docs/reference.md#research) |
| See what happens when the agent runs out of time | [Round limits and review](docs/research-loop.md#what-stops-the-loop) |
| Read the Rattle implementation | [Research loop](src/research.rt) · [Finance](src/finance.rt) · [Contracts](src/policy.rt) |

`--verify` asks the model to check its figures. Review the evidence yourself. A local model can still send queries to external data services when their keys are configured.

## What has been tested?

The Rust compatibility build passes the [offline suite](tests/run.sh) on Apple Silicon and Ubuntu x86-64. Run `make test` to reproduce it. Native Rattle proof checking and live provider behavior remain unverified. [Compare the two build paths](docs/research-loop.md#what-the-contract-covers).

This is a [partial port](docs/reference.md#scope) of the research terminal. It does not train the Trading-R1 model or place trades. For research and education only.

## More finance projects in Rattle

| Project | Try it if you want to… |
| --- | --- |
| [TradingAgents in Rattle](https://github.com/henryzhangpku/tradingagents-rattle) | Follow a lead researcher as it delegates analysis to specialists. |
| [AI Hedge Fund in Rattle](https://github.com/henryzhangpku/ai-hedge-fund-rattle) | Replay a portfolio and inspect orders, costs and drawdowns. |

If you find a calculation worth checking, [open an issue](https://github.com/henryzhangpku/trading-r1-rattle/issues/new) with fictional inputs, the command and your expected result. Keep credentials and private financial data out of reports.

[Apache 2.0](LICENSE) · [Attribution](NOTICE) · Independent of Anthropic and Tauric Research

---

Part of [Awesome Rattle Finance](https://github.com/henryzhangpku/awesome-rattle-finance) · [Explore the free browser labs](https://henryzhangpku.github.io/awesome-rattle-finance/)
