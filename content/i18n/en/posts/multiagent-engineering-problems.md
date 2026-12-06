---
translationOf: "multiagent-engineering-problems"
sourceHash: "780fd60b94539a6e391e461c9f0606f0f06329dff04d6e38f71ae137bb2824d9"
title: "Four New Engineering Problems in the Multiagent Era — Infrastructure, Authorization, Isolation, and Halting"
description: "An analysis of Katelyn Lesse's essay on the four technical challenges software engineers must solve as thousands of persistent, collaborating AI agents move into production: infrastructure, identity and authorization, security and isolation, and monitoring and halting."
---

As AI takes over more code generation, many software engineers are experiencing an identity crisis, wondering whether their skills still matter. In an October 2026 essay, AI engineer Katelyn Lesse argues that no matter how capable models become, AI cannot deliver its most ambitious outcomes unless software engineers solve a new class of infrastructure and systems problems.

What creates these problems is the shift from single human-in-the-loop chat sessions to long-running, cloud-hosted multiagent systems. An orchestrator spawns subagents—not only to execute tasks, but also to grade, advise, or explore—scaling toward thousands of persistent agents tackling research, discovery, and hardware design. Lesse organizes the resulting engineering challenges into four domains.

## 1. Infrastructure Needs to Evolve

Modern cloud infrastructure has been built around Kubernetes, which was designed for stateless replicated services or stable, numbered sets of stateful pods.

Agents behave very differently. They are isolated, stateful, single-instance workloads that can sit idle for arbitrary stretches while waiting on tools, model inference, other agents, or human input. Some workloads demand fast startup, others need to avoid burning idle compute, and others require extreme burst scale. New filesystems, sandboxing layers, and runtimes such as Google's Agent Substrate are emerging, yet no standard architecture has settled.

## 2. Agent Identity and Authorization

For authentication—identifying which agent took an action—engineers can borrow hardened patterns from microservices, such as workload identity backed by short-lived certificates rather than static keys.

Authorization—deciding what an agent is allowed to do—is far more open. Today, many agents act on behalf of (OBO) a human using that person's identity and credentials, which creates two hard problems:

- **Distinguishing the actor**: Recording whether an action was taken by the human or by an agent acting on their behalf.
- **Meaningful consent over long runs**: When a multiagent system works autonomously for weeks, how does a human meaningfully approve its permissions? Simple auto-approval for tool calls does not scale safely.

Once agents operate with their own identities and collaborate, an even less solved question arises: how one agent decides whether to trust a request coming from another agent.

## 3. Security and Execution Isolation

Lesse notes that vulnerabilities in core software—kernels, browsers, runtimes, and common libraries—have been surfacing faster than the industry can patch them. Running thousands of persistent agents on top of that stack, executing untrusted code and reading untrusted external content, magnifies the danger of unpatched flaws.

Multiagent systems add a second hazard: if one agent is compromised via prompt injection, it can pass malicious instructions to collaborating agents and write them into shared memory for future agents to trust. Limiting that blast radius requires hardening core software and running agents inside strongly isolated sandboxes.

## 4. Monitoring and Reliable Halting

Finally, teams need ways to verify that a multiagent system is moving in the right direction—and to stop it immediately when it is not.

Lesse points to OpenTelemetry (OTel) tracing across agents designed so no agent can tamper with its own or another agent's trace, paired with kill switches that monitoring can trigger to halt the entire system and revoke its credentials at once.

The hardest part is deciding when a system has gone off course. Repeatedly trying to reach a domain outside an allowlist, for instance, can look identical to malicious behavior even when it stems from well-intentioned persistence to solve a task.

## Practical Perspective and Limits

Lesse's essay clearly separates model capability from the missing systems layer required to run thousands of agents safely.

Engineers do not need to wait for thousand-agent deployments to confront these questions. Even putting a handful of agents into production immediately raises on-behalf-of permission boundaries, sandbox isolation, tamper-resistant audit logs, and credential revocation. As models make writing code cheaper, designing the infrastructure, authorization, isolation, and halting mechanisms that let agents run safely moves to the center of software engineering.

## References

- Katelyn Lesse, [The new set of problems for engineers to solve](https://x.com/katelyn_lesse/status/2114542280535318557) (X Article, October 26, 2026)
