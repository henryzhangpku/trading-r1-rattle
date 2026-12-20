# Trading-R1 CLI reference

[Back to the project](../README.md) · [Follow a research turn](research-loop.md) · [DCF example](../examples/dcf.md)

A standalone, partial port of the [Trading-R1 research terminal](https://github.com/TauricResearch/Trading-R1/tree/49610d553decaaa0537be85e38a79a4272f3e64f). The engine in `src/*.rt` uses [Rattle's Rust dialect](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/dialect). Bash, curl and jq provide terminal I/O, HTTPS and JSON translation. No Python or upstream service installation is needed.

## Try it locally

On macOS or Linux, install Make, Rust 1.85+ (2024 edition), Bash, curl and jq 1.6+. The compatibility build generates temporary Rust files from the Rattle source by removing the dialect, target and proof annotations. It uses overflow checks. It does not check Rattle contracts.

```sh
make
./trading-r1 --demo
./trading-r1 calc npv 0.1 -100 121
./trading-r1 calc risk 252 100 110 90 120
make test
```

The demo supplies scripted model replies. The engine performs the calculation and returns it to the simulated model. Tests use deterministic fixtures without credentials. The compatibility build, tests and a local HTTP round trip were exercised on Apple Silicon. The compatibility tests also passed on Ubuntu x86-64. Live services and native Rattle compilation remain unverified.

## Native Rattle build

Use x86-64 Linux with AVX2 and the prerequisites in [Rattle's build guide](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md#building-from-source). Bootstrap needs Bazelisk as `bazel`, rustup and roughly 32 GiB of RAM. A matching checkout can also be symlinked at `.toolchain`.

```sh
git clone https://github.com/anthropics/rattle .toolchain
git -C .toolchain checkout 3237c1496bb7566637d2bacf51c67d8c984d4e56
(cd .toolchain/antt && rustup target add x86_64-unknown-linux-musl)
(cd .toolchain/rattle && ./bootstrap.sh)
make native
export TR1_ENGINE="$PWD/bazel-bin/engine"
bash tests/run.sh
./trading-r1 --demo
```

The Bazel rule requests proof checking. The context threshold bounds in `src/policy.rt` are proof obligations. No native verdict has been obtained. The formulas, transport and provider responses have no formal correctness guarantee.

## Research

Set a provider key in your shell or start a local OpenAI-compatible server. Use `TR1_MODEL` to select a model that supports function calls. Profiles are listed in automatic selection order. Ollama requires explicit selection.

| Profile | Configuration |
|---|---|
| gpt | OPENAI_API_KEY, Chat Completions |
| anthropic | ANTHROPIC_API_KEY, Messages |
| gemini | GEMINI_API_KEY, OpenAI-compatible endpoint |
| tauric | TAURIC_API_KEY, also enables financial data with any model |
| vllm | TR1_VLLM_BASE_URL defaults to `http://127.0.0.1:8000/v1`, optional TR1_VLLM_KEY |
| ollama | TR1_OLLAMA_BASE_URL defaults to `http://127.0.0.1:11434/v1` |

```sh
./trading-r1 --profile tauric --mode analytical --verify --session chips \
  --export revenue.md "Compare quarterly revenue for NVDA and AMD."
./trading-r1 --session chips "Which periods did you compare?"
./trading-r1 --mode research --ground --json "Summarize recent news for MSFT."
./trading-r1 --profile ollama
```

Without a question, the terminal accepts one line per turn, `/mode auto`, `/mode analytical`, `/mode research`, `/new` and `/quit`. Modes change guidance while keeping all configured tools available. A named session stores question and answer pairs as plaintext JSONL under `~/.trading-r1-rattle` or `TR1_HOME`. Unnamed sessions are temporary. Follow-ups send prior conversation text to the selected model. Evidence numbering restarts each turn. Use `--json` or `--export FILE` to keep the records. Export replaces FILE on each successful turn.

The model can request calculations, Tauric company profiles, quotes, history, analyst data, filings, calendars, annual and quarterly financial facts, news, yield curves and macro series search. Set `BRAVE_SEARCH_API_KEY` for web search. Even local models can send queries to configured data services and receive excerpts. Without data keys only calculations are available. The client never submits trades.

## How a turn runs

- `research.rt` owns the conversation, ordered tool dispatch, context trimming, review and final report. `TR1_ROUNDS` defaults to 12. `TR1_SECONDS` defaults to 180 and is a soft deadline between rounds. An HTTP call or batch can exceed it. At the limit, one final request runs without tools.
- `--verify` allows up to `TR1_CHECKS` additional rounds (default 2) to check figures before synthesis. `--ground` requests one review without tools. Both require successful evidence. An unsuccessful review keeps the original draft. Citations are model-generated and require human checking.
- `policy.rt` sets the mode and context budget from `TR1_WINDOW` (default 32768 tokens). Compaction removes older turns and trims older tool bodies. The estimate cannot guarantee provider acceptance.
- `tools.rt` validates tool input and numbers successful records. Daily history uses up to 63 recent closes, 252 periods per year, 14-period RSI and 20-period moving average and bands where available. Other remote results are capped at 12,000 characters. Financial facts are selected raw US GAAP concepts without fiscal-period reconstruction.
- `wire.rt` emits requests over a pipe. The launcher handles credentials, fixed endpoints, HTTP retries and provider JSON. Progress goes to stderr. JSON output includes text, termination, round count and evidence.

## Local calculations

Use `./trading-r1 calc OP ...` with space-separated numbers. Rates are decimal fractions per period. Series run oldest to newest. Invalid arguments or nonfinite results exit with status 2.

| Operation | Arguments |
|---|---|
| sum, mean, stdev | Values. Standard deviation uses the sample denominator. |
| sub, mul, div, pow, growth | Two operands. Growth is new divided by old minus one. |
| npv, irr | NPV takes a rate followed by flows starting at time zero. IRR takes only flows and bisects between −99% and 1000%. Multiple roots can be ambiguous. |
| bond | Face, periodic coupon rate, periodic yield, integer period count |
| dcf | Discount rate, perpetual growth rate, one or more future flows starting at period one |
| risk | Periods per year and at least three prices. Returns total return, annualized sample volatility and maximum drawdown. |
| sma, ema, rsi, bands | Window and prices. EMA uses an SMA seed. RSI uses Wilder smoothing. Bands use two population standard deviations. |
| beta, correlation | Alternating asset and benchmark prices for at least three matching dates, computed on simple returns |

## Scope

The original full-screen TUI, background service, scheduling, Telegram and email, PDF rendering, remote sync, streaming, custom skills, full tool catalog and model-specific recovery behavior are outside this port. The CLI supports Markdown and JSON. This is research software and does not provide investment advice. See [NOTICE](../NOTICE) and [LICENSE](../LICENSE).
