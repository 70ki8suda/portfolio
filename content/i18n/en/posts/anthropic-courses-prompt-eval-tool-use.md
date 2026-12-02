---
translationOf: "anthropic-courses-prompt-eval-tool-use"
sourceHash: "773b1bfaa38120b0b4358388e63923ce5f566a8c2430d4808fecc77cec71fb2a"
title: "Foundational Design for Prompt Evaluation and Tool-Use Loops — Implementations in Anthropic's Official Courses and Caveats for Reuse"
description: "Drawing from the notebooks and Python code in Anthropic's educational course repository on GitHub (anthropics/courses), this post organizes patterns for structuring prompts, building evaluation pipelines with Promptfoo, and designing tool-use execution loops and output separation. It also examines the freshness of code written for the 2024 Claude 3 generation and what to watch out for when adapting it to current API features such as Structured Outputs."
---

When integrating LLMs into business applications or developer tools, the hardest bottlenecks are rarely how to write a one-off prompt. More often, teams get stuck on stabilizing outputs, measuring quality before and after changes, and controlling loops that call external tools. The educational course repository that Anthropic publishes for free under its official GitHub account ([anthropics/courses](https://github.com/anthropics/courses)) contains materials that implement this entire workflow using Jupyter Notebooks and Python code.

Although the repository's last update was in November 2025 (an external PR merge), the course contents are written assuming 2024 Claude 3 and 3.5 generation model IDs. Using the implementation code across the five courses, this article concretely organizes which patterns still serve as a solid design foundation today and where the code needs to be adapted to current API features.

## Table of Contents

- [Structure of the Five Courses and What Matters in Practice](#overview)
- [Prompt Design: XML Tag Separation and Where Prefill Stands Today](#prompting)
- [Evaluation Pipelines: From Code-Graded Evals to Model-Graded Evals with Promptfoo](#evaluations)
- [Tool Use: Execution Loops, Opus-Specific Thought Leakage, and Authentication for Destructive Actions](#tool-use)
- [Caveats for Reusing the Code in 2026 and Rough Edges in the Implementation](#tradeoffs)
- [References](#sources)

## Structure of the Five Courses and What Matters in Practice {#overview}

`anthropics/courses` is published under Anthropic's official GitHub organization and contains 67 notebooks, including variants for Amazon Bedrock and Google Vertex. The recommended order covers the following five courses:

1. `anthropic_api_fundamentals`: SDK setup, the Messages format (alternating `user` and `assistant` turns), `max_tokens`, `stop_sequences`, `temperature`, Streaming, and Vision basics.
2. `prompt_engineering_interactive_tutorial`: Interactive exercises across 9 chapters plus 3 appendix chapters covering XML tags, Prefill, separating reasoning steps, few-shot prompting, hallucination mitigation, and prompt chaining.
3. `real_world_prompting`: Step-by-step refinement of rough initial prompts using medical summarization, call transcript summarization, and customer support AI as case studies.
4. `prompt_evaluations`: Implementation moving from manual checks in the Workbench to code-based grading and automated/model-based evaluation with Promptfoo.
5. `tool_use`: Tool definitions, forcing JSON output via `tool_choice`, a complete Wikipedia search workflow, and a chatbot with multiple tools.

For engineers who have already worked with LLM APIs, skimming the first two is enough. The parts that connect directly to practical design decisions are the latter two: `prompt_evaluations` and `tool_use`.

## Prompt Design: XML Tag Separation and Where Prefill Stands Today {#prompting}

Consistent across `prompt_engineering_interactive_tutorial` and `real_world_prompting` is the stance of separating input data from instructions at the syntax level before relying on the model's reasoning ability.

### Separating Data and Instructions with XML Tags

When embedding user input or external documents into a prompt, writing them flat at the same level as the instruction text makes it easy for phrasing inside the document to be mistaken for instructions. The courses repeatedly use a pattern of wrapping data regions in XML tags such as `<article>` or `<transcript>`, and having the instruction side refer to them by tag name. This pairs well with templating where only variables are substituted, helping keep the structural skeleton of the instructions intact even as inputs vary.

### Prefill (Pre-Writing the Start of the Assistant Turn) and Adapting to the Current API

`05_Formatting_Output_and_Speaking_for_Claude.ipynb` covers a technique called Prefill, which places a short string with the `assistant` role at the end of the `messages` array (such as `<haiku>` or `{` in that notebook, and `<json>` in the evaluation script discussed later) to guide where generation begins. It is a technique for skipping preamble and steering the model into a machine-parseable format, and it is actively used in the evaluation script covered below.

However, Anthropic's official documentation ("Migrating away from prefilled responses" in Prompting best practices) explicitly states that prefilling the final `assistant` turn results in a 400 error on Claude 4.6 and later models. As a result, if you swap the course's model IDs for the current generation, the `"<json>"` prefill used in the grader (`custom_llm_eval.py`) described below will no longer run as-is. In new implementations where you want to guarantee a strict JSON schema, you should replace workarounds based on Prefill or `tool_choice` with native **Structured Outputs (`output_config.format`)**.

### Production Prompts Are Not Written in One Shot

In `real_world_prompting`'s medical summarization (`02_medical_prompt.ipynb`) and call summarization (`04_call_summarizer.ipynb`), the authors do not present a finished prompt from the start. They deliberately run a rough prompt to observe omissions and verbosity, then make one change at a time in order: adding a system prompt, structuring inputs, specifying output format, and adding examples. That habit of inspecting the diff after every change leads directly into the next course on evaluation.

## Evaluation Pipelines: From Code-Graded Evals to Model-Graded Evals with Promptfoo {#evaluations}

When you tweak a prompt and ship it to production based only on a subjective sense that "it feels better," you miss regressions where quality drops on other input cases. `prompt_evaluations` shows with concrete code how to build evaluations in stages.

### 1. Keep Rule-Measurable Checks in Code-Based Grading

In `03_code_graded_evals/03_code_graded.ipynb` and `04_code_graded_classification_evals`, match rates are measured with Python code for classification and extraction tasks that have fixed ground-truth labels. Because code grading is deterministic, fast, and free of inference cost, the baseline principle is to lock down everything that can be judged in code first.

### 2. Compare Multiple Prompts Side by Side with Promptfoo

Chapters `05` through `09` integrate the open-source evaluation tool Promptfoo. In [promptfooconfig.yaml](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/09_custom_model_graded_prompt_foo/promptfooconfig.yaml), three prompts—`basic_summarize`, `better_summarize`, and `best_summarize`—are batch-executed against eight article datasets so their scores can be compared under the same criteria.

### 3. The Model-Graded Implementation Serves as a Working Example of Earlier Techniques

For qualities that cannot be measured by code alone, such as summary readability or tone, the course uses model-based grading where an LLM acts as the judge. The implementation in [custom_llm_eval.py](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/09_custom_model_graded_prompt_foo/custom_llm_eval.py) includes the following design choices:

- It splits evaluation into three axes—"Conciseness," "Accuracy," and "Tone"—and defines prose criteria for each score level.
- It supplies concrete grading examples of good and bad summaries inside `<examples>` tags.
- It instructs the judge to return the three scores and a rationale (`explanation`) as JSON, and determines pass/fail based on whether the mean numeric score meets a threshold (default `4.5`).
- In the grader's own API call, it prefills `"<json>"` on the `assistant` role, stops generation with `stop_sequences=["</json>"]`, and parses the result with `json.loads`.

A clear pedagogical strength of this material is that the XML tags, Prefill, and `stop_sequences` learned in the prompt design section are put directly to work inside the evaluator implementation.

## Tool Use: Execution Loops, Opus-Specific Thought Leakage, and Authentication for Destructive Actions {#tool-use}

The `tool_use` course walks through the core architecture for connecting an LLM to external systems and databases across six notebooks.

### Division of Responsibilities in the Tool Execution Loop

In `04_complete_workflow.ipynb` and `06_chatbot_with_multiple_tools.ipynb`, the exchange between host-side code and the model is clearly separated:

1. The host calls the API with tool definitions (name, description, and input JSON Schema).
2. If the model's response has `stop_reason` equal to `"tool_use"`, the host extracts the tool name and arguments from the `tool_use` block in the response.
3. The host executes the local function (such as a Wikipedia search or reading/updating `FakeDatabase`).
4. The host appends the execution result to the `messages` history as a `tool_result` block with `role: "user"` and calls the API again.
5. This repeats until `stop_reason` indicates a normal response rather than `"tool_use"`.

It is the host-side code—not the model—that actually executes tools, so controlling which operations are permitted and what error messages to return in `tool_result` upon failure remains the application's responsibility.

### Claude 3 Opus-Specific Thought Leakage and `<reply>` Extraction

Near the end of [06_chatbot_with_multiple_tools.ipynb](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/tool_use/06_chatbot_with_multiple_tools.ipynb) (under `"An Opus-specific problem"`), the notebook addresses a behavior where Claude 3 Opus, when given tools, tends to spontaneously emit thinking notes such as `<thinking>` or `<reflection>` before its final answer. The course demonstrates instructing the model in the system prompt to wrap only the user-facing response in `<reply>` tags and extracting it on the host side using a regular expression (`extract_reply`).

### Authentication for Destructive Actions and Production Warnings

In the closing notes of the same notebook, it is explicitly stated that the demo is educational and cannot go straight to production. Specifically, it highlights that without domain-specific context (such as whether confirmation emails are sent), the model may guess answers; that thorough testing across all scenarios is required; and that **some form of authentication** is necessary because anyone who knows an email address or phone number could otherwise cancel someone else's order. Beyond the authentication noted in the course, production systems also need to consider placing authorization checks and human confirmation steps in front of destructive operations like order cancellation.

## Caveats for Reusing the Code in 2026 and Rough Edges in the Implementation {#tradeoffs}

While the repository offers a concise, free official foundation, several constraints and rough edges require care when reusing the code directly:

- **Model IDs remain on the 2024 Claude 3 / 3.5 generation**: To keep costs down, the notebooks center on `claude-3-haiku-20240307` alongside `claude-3-sonnet-20240229`, `claude-3-opus-20240229`, and `claude-3-5-sonnet-20240620`. You will need to replace these with current model IDs when running them.
- **Newer API features are out of scope**: Extended Thinking, native Structured Outputs, MCP (Model Context Protocol) integration, and similar additions are not covered.
- **Exercise code assumes a minimal single-tool setup**: As noted by a comment right inside `06_chatbot_with_multiple_tools.ipynb` (`"Naive approach assumes only 1 tool is called at a time"`), handling parallel tool calls, retries, timeouts, and authorization checks is omitted.
- **The evaluation rubric has rough spots if copied verbatim**: In `custom_llm_eval.py`'s grading prompt, the numbered items skip from `1, 2` to `4, 5`, and while Tone is described as "1–5," the rubric only defines levels 1, 2, and 3 even though the example grades tone as "5." Even when using it as a template for model-based grading, you should rewrite the rubric text to fit your own task.

Rather than treating this course collection as a catalog of the latest features, it is best positioned as hands-on material for verifying core engineering patterns: separating data and instruction boundaries, combining code-graded and model-graded evals, and controlling tool execution loops.

## References {#sources}

- Anthropic, [anthropics/courses](https://github.com/anthropics/courses) (Official GitHub repository, referenced commit `f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77`)
- Anthropic, [prompt_evaluations / 09_custom_model_graded_prompt_foo / custom_llm_eval.py](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/09_custom_model_graded_prompt_foo/custom_llm_eval.py)
- Anthropic, [tool_use / 06_chatbot_with_multiple_tools.ipynb](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/tool_use/06_chatbot_with_multiple_tools.ipynb)
- Anthropic Docs, [Structured outputs](https://docs.anthropic.com/en/docs/build-with-claude/structured-outputs) / [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- ismael. (`@n0tisma`), [X post (November 30, 2026)](https://x.com/n0tisma/status/2127538363137749121)
