---
translationOf: "ontology-for-ai-workflows"
sourceHash: "5511f174a48330a93b1d44f402ae1cffaa87b326582f28cb97b2f05d7c74c27b"
title: "What to Write Down Before Handing Work to AI — Inside an Ontology, and How Standards Differ from Products"
description: "When the word 'ontology' comes up in discussions about bringing AI agents into business workflows, it spans distinct kinds of definitions: objects, relationships, constraints, actions, permissions, and state transitions. Using a fictional refund-handling workflow as an example, this article walks through what gets written down and how. It maps the differences and overlaps with glossaries, database schemas, taxonomies, knowledge graphs, and semantic layers, and compares W3C standards (RDF, OWL, SHACL) with product ontologies in Palantir Foundry and Microsoft Fabric IQ based on official documentation and videos as of November 2026. It also covers where ontologies fit or aren't needed, their costs, and the limits of permissions and data quality."
---

Suppose a refund request arrives. A staff member checks the order, verifies the payment record, escalates to a manager if the amount is large, processes the refund once approved, and notifies the customer. When you try to have an AI agent assist with this job, you immediately run into practical questions. Which row in which table represents an "order"? Under what conditions is an item "refundable"? Whose approval is required? Where is it recorded that the request has been processed?

The staff member knows all of this. The trouble is that this knowledge sits scattered across table definitions, internal policies, UI screens, and people's heads. The reason "ontology" has started coming up alongside integrating AI into business operations is the idea of gathering that scattered knowledge into a single place of definitions that both humans and machines can read.

Yet the word points to quite different things depending on who is using it. Some people mean W3C standards; others mean a feature inside a specific vendor product. Drawing on official specifications, documentation, and videos as of November 2026, let's separate what is inside and check each piece.

## Table of Contents

- [What the Word "Ontology" Points To](#what)
- [Thinking Through One Workflow: Handling Refunds](#example)
- [Differences and Overlaps with Neighboring Terms](#neighbors)
- [Standard Ontologies: RDF, OWL, and SHACL](#standards)
- [Product Ontologies: Palantir and Microsoft](#products)
- [What AI Actually Uses It For](#agent)
- [Steps to Start Small](#steps)
- [Where It Fits, Where It Isn't Needed, and What It Costs](#fit)
- [Four Claims That Easily Go Too Far](#limits)
- [References](#sources)
- [Reference Videos and Highlights](#videos)

## What the Word "Ontology" Points To {#what}

Originally a term from philosophy, ontology is the branch that asks what exists. In computer science, it took on a different meaning in AI research during the 1980s, and in the 1990s definitions focused on interoperability between systems spread more widely. A frequently cited definition is Tom Gruber's: an ontology is a set of representational primitives with which to model a domain of knowledge. Those primitives are typically classes (kinds of things), attributes, and relationships, accompanied by their meanings and constraints for consistent use ([Gruber, Encyclopedia of Database Systems](https://tomgruber.org/writing/definition-of-ontology)). Gruber himself notes that this definition has been criticized as broad enough to encompass everything from glossaries to logical systems, and adds that in practice it is an engineering artifact defined by what it is used for.

In the context of business workflows and AI, the handling of actions moves to the foreground. In an official overview video, Palantir calls an ontology "the nouns and verbs that power your enterprise," explaining that decision-making requires three things: data, logic, and actions ([0:00–](https://www.youtube.com/watch?v=YDAxITCNcko&t=0s)). Objects and relationships correspond to nouns, while actions correspond to verbs. In Palantir's product, the ontology includes not just describing actions, but also the capability to execute them.

In this article, we will divide what goes into a business ontology into seven categories.

| What to Write | Question It Answers |
|---|---|
| Concepts | What do the terms used in this workflow refer to? |
| Objects | What kinds of things exist, and what attributes do they have? |
| Relationships | How do objects connect to one another? |
| Constraints | Which states are permitted, and which are forbidden? |
| Actions | What may be changed, and what happens when it is changed? |
| Permissions | Who may view something, and who may change it? |
| State transitions | From which state can an object move to which state? |

This seven-part breakdown is the author's own way of organizing the topic. Neither the standards nor the products use this exact seven-way classification. Separating them out makes it easier to see how far a given tool goes, and where responsibility shifts to a separate mechanism.

## Thinking Through One Workflow: Handling Refunds {#example}

From here on, we will use a hypothetical example created by the author: handling refund requests at a small e-commerce company. It does not represent the operations of any real company.

Let's fill in the seven rows for this job.

| What to Write | Contents for Handling Refunds (Hypothetical Example) |
|---|---|
| Concepts | "Refund" means returning all or part of a paid amount to the customer. Compensation in store points is not included. |
| Objects | Customer, Order, Payment, Refund Request. A Refund Request has an amount, reason, status, and received date. |
| Relationships | A Customer has Orders. An Order has Payments. A Refund Request is submitted against a single Order. |
| Constraints | The refund amount must be greater than 0 and must not exceed the payment amount for that order. Requests must be received within 30 days of delivery. |
| Actions | Approve refund, return request, execute refund. Executing a refund sends a refund instruction to the payment service and sends a notification to the customer. |
| Permissions | A staff member can view requests and approve those up to 50,000 yen. Only a manager can approve requests exceeding 50,000 yen. Card numbers are never shown to anyone. |
| State transitions | Received → Pending Approval → Approved → Refunded. Returning a request is only possible from Pending Approval. Once Refunded, there is no going back. |

Once filled in, it becomes clear that these seven rows normally live in different places. Objects and relationships sit in database tables. Concepts live in an internal glossary or in someone's head. Constraints and permissions are split between policy documents and business-system code. Actions and state transitions are UI buttons and the processing behind them.

A human staff member ties these pieces together through training and experience. An AI agent needs to be handed them in a connected form. Handing over only table definitions will not tell it that "over 50,000 yen requires a manager"—that rule isn't written anywhere in the tables.

## Differences and Overlaps with Neighboring Terms {#neighbors}

Several related terms sit right next to ontology. Lining them up by which of the seven rows they primarily cover makes the differences clearer.

| Term | Primary Scope | In the Refund Example |
|---|---|---|
| Glossary | Concepts | The written definition of "refund" |
| Database schema | Objects, relationships, some constraints | The refund-request table, foreign key to orders, and a numeric type for amount |
| Taxonomy | Hierarchical relationships among concepts | A tree dividing refund reasons into "defective," "wrong item," and "customer preference," and further subcategories |
| Knowledge graph | Concrete instances of objects and relationships | A collection of specific links such as "Refund Request 77 for Tanaka's Order 1024" |
| Semantic layer | Concepts and how metrics are calculated | A single definition stating that "refund rate" is refunded amount divided by sales |
| Ontology | Brings together the definitions above and adds constraints; in some products, extends to actions and permissions | All seven rows, or a subset of them |

The overlaps are substantial, and different people and products draw the boundaries differently. Even so, three distinctions are particularly useful to keep straight.

First is the difference from a schema. A schema defines how data is stored. An ontology defines how a business names and treats it. Gruber gives the example that a database primary key is an identifier added for design convenience, not something that refers to an entity in the domain. Palantir's documentation approaches this from the opposite direction, providing a mapping table in which object types correspond to tables, objects to rows, properties to columns, and links to joins ([Core concepts](https://www.palantir.com/docs/foundry/ontology/core-concepts/)). In practice, this often means layering business names and meanings on top of an existing schema.

Second is the difference from a knowledge graph. The usual distinction is that an ontology defines the types, while a knowledge graph is a collection of concrete instances following those types. However, creating an ontology does not mean you have to store your data in graph form. We will verify this point later in Microsoft's documentation.

Third is the difference from a semantic layer. Semantic layers grew up as a layer for analytics. Snowflake's semantic views define logical tables representing business entities along with their relationships, facts, dimensions, and metrics—allowing a cryptic column name like `amt_ttl_pre_dsc` to be treated as "Gross Sales" and fixing the formula for "Net Sales" in one place ([Snowflake, Overview of semantic views](https://docs.snowflake.com/en/user-guide/views-semantic/overview)). The focus is on aggregating numbers accurately. While semantic views also support read access permissions, defining business actions and authorizing their execution are not normally the job of this layer.

## Standard Ontologies: RDF, OWL, and SHACL {#standards}

The W3C has spent more than twenty years building standards for writing ontologies. Knowing three of them, each with a distinct role, is enough to get your bearings.

RDF is a data model that expresses information as triples of "subject, predicate, object"—for instance, "Refund Request 77," "for order," "Order 1024." OWL 2 is an ontology language built on top of it to define classes, properties, and individuals so that their meaning is formally specified ([OWL 2 Overview](https://www.w3.org/TR/owl2-overview/)). It allows automated reasoning to derive new facts from definitions. SHACL is a language for validating whether RDF data satisfies defined conditions, writing those conditions as "shapes" ([SHACL](https://www.w3.org/TR/shacl/)).

Let's also check their current status. The Second Edition of OWL 2 became a W3C Recommendation in December 2012, and SHACL became a Recommendation in July 2017; both remain active standards today. Work on successors is underway: the core RDF 1.2 specification is a Candidate Recommendation Draft dated November 16, 2026, and SHACL 1.2 Core is a Working Draft of the same date ([RDF 1.2 Concepts](https://www.w3.org/TR/rdf12-concepts/), [SHACL 1.2 Core](https://www.w3.org/TR/shacl12-core/)). Neither has reached Recommendation status yet.

Let's write the constraints from our refund example in SHACL. The following code is meant to illustrate the notation and has not been run through a validator.

```turtle
@prefix ex:  <https://example.com/shop#> .
@prefix sh:  <http://www.w3.org/ns/shacl#> .
@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .

ex:RefundRequestShape
    a sh:NodeShape ;
    sh:targetClass ex:RefundRequest ;
    sh:property [
        sh:path ex:forOrder ;          # Exactly one target order
        sh:class ex:Order ;
        sh:minCount 1 ;
        sh:maxCount 1 ;
    ] ;
    sh:property [
        sh:path ex:amount ;            # Exactly one refund amount, greater than 0
        sh:datatype xsd:decimal ;
        sh:minExclusive 0 ;
        sh:minCount 1 ;
        sh:maxCount 1 ;
    ] ;
    sh:property [
        sh:path ex:status ;            # Exactly one status, from a fixed set of values
        sh:in ( "Received" "Pending Approval" "Approved" "Refunded" "Returned" ) ;
        sh:minCount 1 ;
        sh:maxCount 1 ;
    ] .
```

What this manages to capture are three rules: a refund request has one order, one positive amount, and one status chosen from five values. "The refund amount must not exceed the order's payment amount" requires traversing from the refund request to the order and comparing against another value, so this notation alone is not enough. You would supplement it with something like a SPARQL-based extension or checks on the application side.

There are also parts this snippet does not touch at all: state transitions ("can only be returned from Pending Approval"), permissions ("over 50,000 yen requires a manager"), and actions ("executing a refund instructs the payment service"). This example represents neither transitions nor actors as data. While you can describe them in RDF or OWL and check conditions with SHACL, what SHACL returns is simply a validation result indicating whether the supplied data meets the criteria. Turning that result into actual approvals or payments, blocking unauthorized operations, and logging what happened requires a separate execution mechanism. It is roughly accurate to think of RDF, OWL, and SHACL as directly covering the description and validation of four of our seven rows: concepts, objects, relationships, and constraints.

As an example of building an agent foundation on top of standards, AWS offers an architectural guide. It combines W3C standards such as RDF, OWL, SPARQL, and SHACL with a virtual knowledge graph (querying existing data via an ontology without moving it), an OWL reasoner, and a SHACL validator, exposing them to agents through interfaces such as MCP ([AWS Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph.html)). It is a design guide rather than a report of a specific production deployment.

## Product Ontologies: Palantir and Microsoft {#products}

Two products use the same name, "ontology," to provide capabilities with different scopes. Neither is a direct implementation of W3C standards.

### Palantir Foundry: Extending to Actions

Palantir's documentation calls the ontology the "operational layer" of an organization and explains that it consists of two kinds of elements: semantic elements (objects, properties, links) and kinetic elements (actions, functions, dynamic security) ([Ontology overview](https://www.palantir.com/docs/foundry/ontology/overview/)).

At the center of the kinetic elements are action types. An action type defines a bundled set of changes to objects, properties, and links, including side effects that accompany those changes ([Action types](https://www.palantir.com/docs/foundry/action-types/overview/)). Side effects include notifications and webhooks that send requests to external systems. In our refund example, an "Execute refund" action type would update the refund request's status, call the payment service, and notify the customer.

Constraints and permissions also live on the action side. Submission criteria specify conditions under which an action may be submitted, combining user attributes and parameter values. A documentation example from an airline restricts an action that reassigns an aircraft to a flight so that only users belonging to the flight dispatchers group can submit it, and only for aircraft currently in service ([Submission criteria](https://www.palantir.com/docs/foundry/action-types/submission-criteria/)). "Refunds over 50,000 yen require a manager" is the kind of condition that can be written with this mechanism. On the read side, security policies restrict visibility at the row and column level ([Object and property security policies](https://www.palantir.com/docs/foundry/object-permissioning/object-security-policies/)).

For audit history, there is an action log feature: for action types configured with logging, each successful submission is recorded as an object and linked to the objects it modified ([Action log](https://www.palantir.com/docs/foundry/action-types/action-log/)).

In 2026, there were updates around connecting external agents. Ontology MCP exposes object types, action types, and query functions included in an application as MCP tools for external agents; it became generally available in an announcement dated June 25, 2026 ([Announcements, June 2026](https://www.palantir.com/docs/foundry/announcements/2026-06)). The similarly named Palantir MCP is a separate tool aimed at developers creating or editing ontology types, and is distinguished by the fact that it cannot write data into the ontology ([Ontology MCP](https://www.palantir.com/docs/foundry/ontology-mcp/overview/)).

### Microsoft Fabric IQ: Centering on Semantics and Binding

Microsoft's Fabric IQ also includes an item called an ontology. Its documentation defines it as a shared, machine-understandable representation of a business that defines entity types, properties, relationships, rules, and metrics, and binds them to real data ([What is ontology (preview)?](https://learn.microsoft.com/en-us/fabric/iq/ontology/overview)). As of November 2026, it is in preview, and the documentation notes that the older user interface version will be retired on January 31, 2027.

Compared with Palantir, three differences stand out.

First is how rules are written. Fabric rules are written in natural language. A documentation example defines a "cold-chain exception" as when a refrigeration unit storing frozen goods exceeds that product's maximum temperature for more than 20 minutes, attaching the rule to the relevant entity types and properties ([Create and manage business rules](https://learn.microsoft.com/en-us/fabric/iq/ontology/how-to-use-rules)). According to the documentation, rules are passed as context that supported consumers can use during reasoning. From here is the author's reading: you should not assume that merely defining a rule guarantees non-compliant operations will be blocked at execution time; operations that must be stopped should have separate enforcement checks built on the execution side.

Second is how data is stored. The ontology is a layer holding definitions and bindings—it is not itself a query engine, and data stays in its original systems. A graph is an optional execution layer, onto which only the needed data is loaded when multi-hop relationship queries matter. Standard search, aggregations, and metrics continue to run on the underlying systems.

Third is interoperability with standards. Fabric can import Turtle, RDF, and OWL files into an empty ontology and export back to Turtle or RDF. However, the documentation carries a caveat: even if an import reports "Preserved" or a 100% success rate, full preservation of the original semantics is not guaranteed, and unsupported constructs such as OWL restrictions are not individually reported ([Import and export ontologies](https://learn.microsoft.com/en-us/fabric/iq/ontology/how-to-import-export)). Moving definitions written in standards into a product can drop parts along the way.

As for actions, there is no "action" item in Fabric's ontology definition list. In an official walkthrough video, actions such as "Assign ground crew" and "Request visual inspection" are added on the side of an Operations Agent that reads the ontology as knowledge ([7:00–](https://www.youtube.com/watch?v=S3x8VKjn43M&t=420s)). On screen at that point, the action parameters are explained as passing values into a Power Automate flow, and a prompt indicates that actions requiring approval send a request in Microsoft Teams before running.

### Comparing the Three Side by Side

| What to Write | RDF, OWL, SHACL | Palantir Foundry | Microsoft Fabric IQ (Preview) |
|---|---|---|---|
| Concepts, objects, relationships | RDF and OWL classes and properties | Object types, properties, link types, interfaces | Entity types, properties, relationships, namespaces |
| Binding to existing data | Mapped via separate specs such as R2RML | Maps datasets to object types | Data binding; data remains in place |
| Constraints | OWL axioms, SHACL shapes | Action submission criteria, types | Natural-language rules |
| Actions | Can be described; execution is a separate implementation | Action types, functions, side effects | Outside the ontology; configured on the agent side |
| Permissions | Can be described; access control is a separate implementation | Security policies, submission criteria | Follows Fabric permissions and row/column controls on source data |
| Change history | Can be described; generating and storing logs is a separate implementation | Action logs, edit history | Named version history (for ontology definitions) |

This table reflects the author's breakdown to separate definition, validation, and execution. The left column is limited to RDF, OWL, and SHACL covered in this article. "Separate implementation" does not mean "impossible"—it means those specifications do not include an execution engine and must be paired with other mechanisms. Because product capabilities evolve, the date of reference also matters.

## What AI Actually Uses It For {#agent}

Let's look at where an ontology helps by dividing an agent's work into four phases: retrieval, planning, execution, and verification.

**Retrieval.** Deciding which data to look at to answer a question. One experiment shows that showing only table and column names versus showing business terms and their mappings can change answer accuracy. Researchers at data.world reported a benchmark using an enterprise insurance schema in which GPT-4 achieved 16% accuracy querying a SQL database directly, compared with 54% when querying a knowledge graph expressing the same data with an ontology and mappings. Note that this compared a SQL-querying setup against a SPARQL-querying setup over a knowledge graph, rather than simply adding descriptive text to the same setup ([Sequeda et al., 2023](https://arxiv.org/abs/2311.07509)). It is a 2023 result on a single schema and a single model, and the authors belong to a company that builds knowledge-graph products. It indicates a direction, not a benchmark figure you can carry over directly to other workflows or current models.

**Planning.** Knowing what is possible to do. An agent assembles steps from the list of tools it is given. In a Palantir developer conference demo, a small project-management ontology is exposed over MCP, and actions such as create project, assign task, and update budget appear one by one in the tool list of an assistant built in Microsoft Copilot Studio ([11:30–](https://www.youtube.com/watch?v=QMKRMEuCoaU&t=690s)). The speaker explains that every action becomes a tool.

There is a telling moment in that demo involving planning and tools. The speaker asks the assistant to delete a project, saying that because it has write access as well as read access, it will actually delete it ([13:00–](https://www.youtube.com/watch?v=QMKRMEuCoaU&t=780s)). Yet on the screen shown in the published video at that moment, the assistant replies that with its currently available tools it can list items, update budgets, and assign tasks, and does not have a delete capability. The narration and the screen do not match. On screen, the assistant explains it cannot perform the task because the capability is missing from its available tools—though from that response alone, one cannot determine the actual tool configuration or whether a deletion occurred.

**Execution.** Actually changing something. Here is where action definitions take effect. Instead of rewriting tables directly, the agent invokes a defined action like "Approve refund" with defined parameters. Palantir's documentation states for Ontology MCP that agents can only execute predefined actions, and which actions are available is scoped by application settings. In a later DevCon 5 talk, a nurse persona works with a voice agent to draft a revised operating-room schedule inside a sandboxed "scenario" workspace without touching production data, and the changes are only applied to production after a manager approves them ([2:30–](https://www.youtube.com/watch?v=dz20P3j3GMc&t=150s)). The speaker notes that some of the features shown were still in development at the time.

**Verification.** Checking whether an action is allowed and confirming afterward what was done. Before execution, there are mechanical checks—such as submission criteria or SHACL—and human approvals. In Microsoft's video, a notification arrives in Teams warning that a runway's effective width has dropped below 25 meters, and a staff member selects whether to proceed with the recommended response ([7:45–](https://www.youtube.com/watch?v=S3x8VKjn43M&t=465s)). After execution, there is the audit log.

Across all four phases, what an ontology gives an agent is not intelligence, but boundaries: what things refer to, what can be done, and how far it is allowed to go. Parts the model used to fill in by guessing are replaced with definitions. To the exact extent you replace guessing with definitions, your results begin to depend on whether those definitions are right.

## Steps to Start Small {#steps}

Returning to the refund example, let's lay out the steps. These are not instructions for a particular product, but stages synthesized by the author that apply regardless of tooling.

**1. Build a minimal model for one workflow.** Resist trying to map the entire company. For refund handling, four objects—Customer, Order, Payment, and Refund Request—their relationships, and a filled-in seven-row table make a solid starting point. The classic guide *Ontology Development 101* likewise lists determining the domain and scope as the first step, noting that creating an ontology is not a goal in itself ([Noy & McGuinness, 2001](https://protege.stanford.edu/publications/ontology_development/ontology101.pdf)).

**2. Bind it to existing data.** Connect objects and attributes to real data—mapping "Order" to the core system's orders table, "Payment" to the payment service's transaction records, and so on. This is where problems surface: the same customer having different IDs in two systems, or rows with blank received dates. Microsoft's documentation lists having clean, properly transformed data as a prerequisite for binding ([Bind data](https://learn.microsoft.com/en-us/fabric/iq/ontology/how-to-bind-data)). An ontology does not clean dirty data.

**3. Pass the AI only the context it needs.** Show the agent the subset of the model required for its job, not the whole thing. A refund-handling agent does not need procurement or HR definitions. In a talk, a Palantir engineer noted that avoiding situations with twelve nearly identical-looking object types and instead unifying shared structure makes context management easier for both humans and agents ([4:00–](https://www.youtube.com/watch?v=_b2qsKz_Ifk&t=240s)).

**4. Restrict execution to approved actions.** Slice the tools given to the agent at the granularity of business tasks—such as "Approve refund request" or "Return request"—rather than handing over a broad "Update refund-request table" tool. Put amount limits and state conditions not only in tool descriptions, but enforce them mechanically on the execution side.

**5. Add human approval and audit logs.** For refunds over 50,000 yen, let the agent prepare the proposal and execute it only after a manager approves. Record who approved what, when, and on what basis, in a form that can be queried later.

**6. Establish procedures for changes and maintenance.** Policies change. When the limit rises from 50,000 yen to 100,000 yen, who updates which part of the definition, who verifies it, and when does it take effect? Version the definitions and keep a place to test changes before pushing them to production. Microsoft's ontology has named version history, and Palantir provides branching to test multiple changes together before merging ([Global Branching](https://www.palantir.com/docs/foundry/foundry-branching/overview/)). Regardless of tool, unless someone owns the definitions, they will drift away from reality.

## Where It Fits, Where It Isn't Needed, and What It Costs {#fit}

**Where it fits.** When the same entity goes by different names across multiple systems and you want an agent to work across them. When an agent is allowed to write—meaning it changes state. When you want to reuse the same definitions across multiple agents, UIs, and analytics. When policies and permissions are too intricate to enforce reliably through written prompt instructions alone.

**Where it isn't needed.** Work confined to a single table and a single system. Read-only tasks where a human will immediately spot an error. Work centered on searching and summarizing documents, where defining objects and relationships adds little value. Workflows that are still in flux and change every week. In these cases, well-written instructions, a small set of tools, and existing schemas are usually enough, and the overhead of building an ontology outweighs the benefit.

**Costs.** Costs show up in three places. First is the time spent by people who know the business and people who know the data aligning on what terms mean—no tool can decide for you whether "refund" includes store-point compensation. Second is the work required to get the data into a bindable state. Third, and easiest to overlook, is maintenance: every time a policy, org structure, or system changes, someone has to update the definitions.

If you adopt a vendor product, lock-in costs are added on top. Actions and permissions are expressed differently in each product, and product-specific execution semantics and permission enforcement cannot necessarily be reproduced as-is in another tool. As Fabric's import warning illustrates, even definitions written in standards can lose pieces when moving across products.

## Four Claims That Easily Go Too Far {#limits}

**"You need a graph database."** Not necessarily. An ontology is a set of definitions, separate from the storage format. Microsoft's documentation treats the graph as an optional execution layer to use only when multi-hop relationship queries matter. Palantir's mapping table shows object types corresponding to relational tables and links corresponding to joins.

**"With an ontology, you don't need document search."** One does not replace the other. An ontology covers what can be defined as objects and relationships. Policy texts, past support tickets, and contracts still need to be searched and read separately. Microsoft presents Fabric IQ, which handles business entities and data context, alongside a separate mechanism handling context from policies and official documents ([What is Fabric IQ?](https://learn.microsoft.com/en-us/fabric/iq/overview)).

**"Give the AI definitions and it will stop making mistakes."** Some errors can be reduced, while others remain. Mix-ups over which table represents "Order" can be reduced through data binding. Errors caused by stale definitions, missing data, or situations not covered by the definitions will still happen. Do not treat natural-language rules as guaranteeing runtime rejection; for operations that must be blocked, build separate checks on the execution side.

**"Scoping down to actions makes automation safe."** Scoping is one condition for safety, not a sufficient one. Palantir's own documentation explicitly notes several limits. In AIP Logic, row- and column-level access controls apply when the model reads data, not to the model's output or edits it constructs ([AIP Logic](https://www.palantir.com/docs/foundry/logic/overview/)). In submission criteria, using a negative condition such as "not in group" can let tokens carrying only a subset of permissions pass the check, granting broader access than intended. Action logs record only successful submissions—failures are not logged, and changes made outside actions are not logged either. When connecting external models via MCP, data from the environment is sent to an external client, so the documentation also warns to verify that doing so aligns with organizational policy.

Even within the scope of permitted actions, an agent can run the right action on the wrong target. If it misjudges whether a request qualifies for a refund, a procedurally valid refund goes out to the wrong customer. Amount limits, human approvals, ways to undo changes, and audit reviews are still needed after actions are defined.

An ontology writes down what people already know about a workflow in a form machines can use. In the act of writing it down, you uncover places where definitions varied from person to person or where policies diverged from actual operations. Although AI adoption has brought the term into wider circulation, in the author's view much of the effort involved is the same work of aligning business language that existed long before AI arrived.

## References {#sources}

**Definitions and Standards**

- Tom Gruber, [Ontology](https://tomgruber.org/writing/definition-of-ontology) (Encyclopedia of Database Systems, 2009)
- Natalya F. Noy, Deborah L. McGuinness, [Ontology Development 101: A Guide to Creating Your First Ontology](https://protege.stanford.edu/publications/ontology_development/ontology101.pdf) (2001)
- W3C, [OWL 2 Web Ontology Language Document Overview (Second Edition)](https://www.w3.org/TR/owl2-overview/) (Recommendation, December 11, 2012)
- W3C, [Shapes Constraint Language (SHACL)](https://www.w3.org/TR/shacl/) (Recommendation, July 20, 2017)
- W3C, [SHACL 1.2 Core](https://www.w3.org/TR/shacl12-core/) (Working Draft, November 16, 2026)
- W3C, [RDF 1.2 Concepts and Abstract Data Model](https://www.w3.org/TR/rdf12-concepts/) (Candidate Recommendation Draft, November 16, 2026)

**Palantir**

- [Ontology overview](https://www.palantir.com/docs/foundry/ontology/overview/), [Core concepts](https://www.palantir.com/docs/foundry/ontology/core-concepts/)
- [Action types](https://www.palantir.com/docs/foundry/action-types/overview/), [Submission criteria](https://www.palantir.com/docs/foundry/action-types/submission-criteria/), [Action log](https://www.palantir.com/docs/foundry/action-types/action-log/)
- [Object and property security policies](https://www.palantir.com/docs/foundry/object-permissioning/object-security-policies/), [AIP Logic](https://www.palantir.com/docs/foundry/logic/overview/)
- [Ontology MCP](https://www.palantir.com/docs/foundry/ontology-mcp/overview/), [Sample architecture](https://www.palantir.com/docs/foundry/ontology-mcp/sample-architecture/), [Global Branching](https://www.palantir.com/docs/foundry/foundry-branching/overview/)
- [Announcements, June 2026](https://www.palantir.com/docs/foundry/announcements/2026-06) (General availability of Ontology MCP and Palantir MCP)

**Microsoft**

- [What is Fabric IQ?](https://learn.microsoft.com/en-us/fabric/iq/overview), [What is ontology (preview)?](https://learn.microsoft.com/en-us/fabric/iq/ontology/overview)
- [Create and manage business rules in ontology (preview)](https://learn.microsoft.com/en-us/fabric/iq/ontology/how-to-use-rules), [Bind data](https://learn.microsoft.com/en-us/fabric/iq/ontology/how-to-bind-data)
- [Import and export ontologies (preview)](https://learn.microsoft.com/en-us/fabric/iq/ontology/how-to-import-export), [Get started with agent integration for ontology (preview)](https://learn.microsoft.com/en-us/fabric/iq/ontology/concepts-agent-integration)

**Other**

- Snowflake, [Overview of semantic views](https://docs.snowflake.com/en/user-guide/views-semantic/overview)
- AWS Prescriptive Guidance, [Semantic Layer for Agentic AI using Ontology, Symbolic Reasoning, and Virtual Knowledge Graph](https://docs.aws.amazon.com/prescriptive-guidance/latest/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph/semantic-layer-agentic-ai-ontology-reasoning-virtual-knowledge-graph.html)
- Juan Sequeda, Dean Allemang, Bryon Jacob, [A Benchmark to Understand the Role of Knowledge Graphs on Large Language Model's Accuracy for Question Answering on Enterprise SQL Databases](https://arxiv.org/abs/2311.07509) (2023)

Product documentation and videos reflect each vendor's own descriptions, and feature availability is as of November 2026.

## Reference Videos and Highlights {#videos}

### Palantir — Palantir Ontology Overview (November 2025)

```youtube
YDAxITCNcko
Palantir Ontology Overview
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=YDAxITCNcko)

- [0:00: Ontology as the "nouns and verbs" of the enterprise](https://www.youtube.com/watch?v=YDAxITCNcko&t=0s)
- [0:40: Three elements needed for decisions: data, logic, actions](https://www.youtube.com/watch?v=YDAxITCNcko&t=40s)
- [3:00: Passing the ontology to language models as context](https://www.youtube.com/watch?v=YDAxITCNcko&t=180s)

### Microsoft Mechanics — Operations Context for AI | Ontology in Fabric IQ (April 2026)

```youtube
S3x8VKjn43M
Operations Context for AI | Ontology in Fabric IQ
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=S3x8VKjn43M)

- [1:15: Generating an ontology from an existing semantic model](https://www.youtube.com/watch?v=S3x8VKjn43M&t=75s)
- [4:45: Adding rules to the ontology](https://www.youtube.com/watch?v=S3x8VKjn43M&t=285s)
- [6:00: Loading the ontology into an Operations Agent](https://www.youtube.com/watch?v=S3x8VKjn43M&t=360s)
- [7:00: Adding actions to the agent](https://www.youtube.com/watch?v=S3x8VKjn43M&t=420s)
- [7:45: Notifications arriving in Teams and human approval](https://www.youtube.com/watch?v=S3x8VKjn43M&t=465s)

### Palantir Developers — Product Launch: AIP Agents and Ontology-MCP | DevCon 4 (February 2026)

```youtube
QMKRMEuCoaU
Product Launch: AIP Agents and Ontology-MCP | DevCon 4
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=QMKRMEuCoaU)

- [2:00: Small demo ontology: projects, tasks, people, reports](https://www.youtube.com/watch?v=QMKRMEuCoaU&t=120s)
- [11:30: Actions appearing in Copilot Studio's tool list](https://www.youtube.com/watch?v=QMKRMEuCoaU&t=690s)
- [13:00: Asking for deletion; spoken explanation diverges from on-screen response](https://www.youtube.com/watch?v=QMKRMEuCoaU&t=780s)
- [15:45: Permission model: service user versus end-user permissions](https://www.youtube.com/watch?v=QMKRMEuCoaU&t=945s)

### Palantir Developers — Product Launch: Ontology Foundations | DevCon 5 (March 2026)

```youtube
dz20P3j3GMc
Product Launch: Ontology Foundations | DevCon 5
```

[Watch the original video on YouTube](https://www.youtube.com/watch?v=dz20P3j3GMc)

- [2:30: "Scenarios" for testing proposals without touching production](https://www.youtube.com/watch?v=dz20P3j3GMc&t=150s)
- [4:05: Manager approval and applying changes to production](https://www.youtube.com/watch?v=dz20P3j3GMc&t=245s)
- [9:00: Security policies changing visibility by role](https://www.youtube.com/watch?v=dz20P3j3GMc&t=540s)
- [14:20: Making multiple changes all-or-nothing](https://www.youtube.com/watch?v=dz20P3j3GMc&t=860s)
