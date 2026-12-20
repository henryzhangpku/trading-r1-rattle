# How Trading-R1 runs a financial research turn in Rattle

[Quick start](../README.md#quick-start) · [CLI reference](reference.md) · [Original terminal](https://github.com/TauricResearch/Trading-R1/tree/49610d553decaaa0537be85e38a79a4272f3e64f)

The shortest route through the engine is a two-round net present value question. Run these commands from the project root after `make`.

```sh
./trading-r1 --demo --json
./trading-r1 calc npv 0.25 -100 125
```

Both produce an NPV of zero. The first command also shows how the model gets that answer. The second isolates the arithmetic so you can check it independently.

## Round one — request a calculation

The [launcher](../trading-r1) supplies a scripted reply for the demo. With a configured provider, the same loop receives a model response over HTTPS. The [wire adapter](../src/wire.rt) reads the response as a turn containing a list of calls.

| Step | Input | What to look for |
| --- | --- | --- |
| Choose a tool | `calc` | [Tool definitions](../src/tools.rt) describe the calculator and expose data tools only when configured. |
| Dispatch the call | `npv 0.25 -100 125` | [Run::dispatch](../src/research.rt) preserves call order so each result has the correct ID. |
| Compute the value | −100 today, 125 next period | [npv](../src/finance.rt) works backwards through the flows. Here, −100 + 125 ÷ 1.25 = 0. |
| Record evidence | `[1] calc npv 0.25 -100 125` | [execute](../src/tools.rt) numbers successful results and sends their values back to the model. |

## Round two — inspect the answer

The next request includes the previous tool result. The scripted model returns the answer with `[1]`. Compare the [actual JSON output](../examples/demo.json) with the [exported report](../examples/report.md). Evidence numbering starts over on each new turn.

Try replacing 125 with 100 in the direct command. The present value falls to 80, so the net present value is −20. To vary several assumptions together, try the [DCF sensitivity example](../examples/dcf.md).

## What stops the loop?

[Run::drive](../src/research.rt) stops when the model answers, the provider fails or the research budget runs out. A final request with tools disabled lets the model summarize incomplete research. Try this offline and look for `budget_report` in the JSON.

```sh
TR1_ROUNDS=1 ./trading-r1 --demo --json
```

The time limit is checked between rounds. Ongoing HTTP requests and tool batches can overrun it. Optional review runs at the end of the turn, and its working messages stay out of saved sessions. If review fails, the original answer survives. See [runtime settings](reference.md#how-a-turn-runs).

## What the contract covers

[policy.rt](../src/policy.rt) contains the following Rattle declaration for the prompt compaction threshold.

```rust
#[total]
pub fn threshold(window: usize, output: usize, target: usize) -> usize
    ensures target_bound { result ≤ target }
    ensures window_bound { result ≤ window }
```

For a 32,768-token window, 4,096 reserved output tokens and a target of 26,214, the function returns 26,214. If the reserved output fills the window, the function returns zero. The two clauses ask the prover to establish upper bounds on that threshold.

| Build | What it exercises |
| --- | --- |
| `make test` | Compiles the executable function bodies with Rust after stripping Rattle annotations. Tests cover example values, error handling and provider fixtures. |
| [Native Bazel build](reference.md#native-rattle-build) | Uses the Rattle compiler and requests proof checking. No native verdict is claimed here. |

Those bounds say nothing about the accuracy of a token estimate, financial formula, citation or model answer. The shell and jq adapters also sit outside the Rattle proof boundary.

[Read Anthropic’s Rattle guide](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/GUIDE.md) · [Run the local tests](../tests/run.sh)
