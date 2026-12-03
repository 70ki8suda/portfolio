---
translationOf: "software-moats-and-aluminum-foil"
sourceHash: "636340d6a88300944b470e5c4d2d226c8e56040e59447b38be327900f2a42326"
title: "Software Is Not Disappearing—Its Margins and Moats Are — The Unraveling of SaaS, Upstream UI Generation, and Code as Aluminum Foil"
description: "An analysis of investor Andrew Wilkinson's essay on how AI erodes traditional SaaS moats—focus, switching costs, and per-seat pricing—and how on-demand generation in the prompt box reshapes software economics, along with the limits of the thesis."
---

For two decades, SaaS was treated as one of the strongest business models in the economy. With high margins, locked-in customers, and predictable recurring revenue, private equity firms such as Vista, Thoma Bravo, and Constellation Software built vast fortunes treating software subscriptions as inflation-resistant tollbooths.

Investor Andrew Wilkinson, who spent twenty years buying and holding profitable, unglamorous internet and software businesses, argues in a November 2026 essay that "software is basically over as a category." Software itself is not disappearing; in fact, there will be more of it than ever. What Wilkinson sees dying are its margins, its competitive moats, and the fortunes of the people who build it.

## Does the Business Get Better as Models Get Smarter?

Wilkinson frames his analysis around investor Brad Gerstner's test: you want to own businesses that get better as AI models get smarter. Applied across the software industry, Wilkinson argues that the vast majority of companies sit on the opposite side, losing value with every model upgrade.

A common pushback inside the industry is that enterprise legacy systems, compliance-heavy niches, and sticky subscriptions will survive—much as record shops still exist after streaming. Wilkinson counters that the owner of a record-store chain in 1995 flew on a private jet, whereas today's shop owner drives an old sedan. Surviving is not the same as preserving high margins and enterprise value.

In his essay, Wilkinson cites a series of cases where product updates from OpenAI and Anthropic absorbed standalone products into native features:

- Developer Q&A (a steep drop in monthly questions on Stack Overflow) and AI coding wrapper startups pressured by Claude Code and Codex
- Study aids (Chegg), AI chat (Character.ai), slide generation (Tome), copywriting (Jasper), AI email (Notion Mail), research wrappers, and website builders
- Workflow plugins (a sharp drop in SaaS market capitalization following the release of Claude Cowork)

These specific examples and figures reflect Wilkinson's own case for urgency, and they share a common pattern: every expansion in native model capability and context windows swallows single-purpose SaaS tools first.

## Open-Source Clones Are Only a Bridge

Most founders already accept that lightweight wrapper apps face a race to the bottom, yet many assume that massive, complex suites like Adobe Creative Cloud or Microsoft Office remain safe.

Wilkinson challenges that assumption by pointing to engineer Brandon Thomas, who used Claude to build open-source Rust clones of seven flagship Adobe applications—Photoshop, Premiere, After Effects, Illustrator, Lightroom, InDesign, and Acrobat—in roughly ten days under a project called ArtCraft, followed shortly by Office clones. When critics dismiss the result as laggy or only 60% of Photoshop, Wilkinson argues they miss the point: one person with an AI subscription reached 60% in ten days and handed the codebase to developers and coding agents submitting pull requests around the clock.

Even so, Wilkinson views open-source clones as merely a three-year bridge. A free clone still carries switching friction: users must find it, download it, host it, migrate files, and learn a new interface.

The deeper shift, in Wilkinson's forecast, arrives when users never "switch" software at all. Just as Google intercepted searches for flights and hotels upstream—placing its own booking widget at the top of the page instead of sending traffic to Expedia or TripAdvisor—ChatGPT and Claude can intercept user intent inside the prompt box and generate the needed interface and software inline.

Wilkinson cites a report of Fable 5.2 rebuilding a working version of Microsoft Excel with formulas and pivot tables from scratch in roughly 50 hours, extrapolating that if the pace holds, generation time could fall to 7 hours in 2027, 57 minutes in 2028, 8 minutes in 2029, 1 minute in 2030, and 8 seconds in 2031. Within a few years, dropping a messy CSV into chat or asking to edit a video would spin up a tailored interface inside the window in seconds rather than sending the user to an external SaaS product.

## The End of Focus as a Moat and Per-Seat Pricing

Historically, a small software company's best defense against Big Tech was focus. Even Google had a finite number of top engineers, product managers, and designers, so pulling them off Search Ads to build niche software for dry cleaners or veterinary clinics carried an unacceptable opportunity cost.

When design, coding, and maintenance shift from scarce human headcount to background compute, that opportunity cost disappears. Frontier AI labs do not have to choose between a spreadsheet, a CRM, or dental-clinic software; they can run thousands of autonomous product teams in parallel for the cost of electricity.

Even if customers do not immediately rip out existing SaaS tools, Wilkinson argues that per-seat pricing faces a brutal math problem. When one manager supervising five AI agents does the work of a thirty-person support or sales team, the company may keep its contract while canceling twenty-nine seats. Moreover, companies needed dozens of SaaS interfaces only because humans cannot read raw databases; once agents operate directly, most UI becomes unnecessary.

The industry's latest pivot—building "agent-friendly APIs" so AI agents buy your tool—strikes Wilkinson as wishful thinking. Unemotional, rational agents route spend to the lowest-cost commodity provider, or bypass the API altogether and write the code themselves.

## Software Becomes Aluminum Foil

Wilkinson's preferred historical parallel for software is neither the printing press nor the internet, but aluminum.

Two hundred years ago, aluminum was one of the rarest metals on earth; royalty served state dinners on aluminum plates and artisans made fortunes crafting it. Once chemists learned to refine aluminum cheaply from bauxite, it became aluminum foil used to wrap a sandwich and throw away. The global aluminum industry is vastly larger today than in the 1800s, yet luxury aluminum artisans vanished, and profits belong only to players with cheap electricity and massive industrial scale.

AI is doing the same to code. Spinning up custom software is becoming like tearing off a sheet of aluminum foil, and Wilkinson argues that even design "taste"—translating a client's preferences into an interface through questioning—is being absorbed into models.

On the other side of this transition, software looks much like e-commerce: razor-thin margins and relentless competition. For twenty years, the real moat in SaaS was never the code, but switching costs, messy data migrations, and lock-in. When AI can rebuild a product inline and migrate databases automatically, that moat evaporates.

In Wilkinson's view, the survivors will be either giant AI labs with massive, low-cost compute, or rare businesses backed by real-world assets, proprietary networks, and distribution channels that do not depend on an AI gatekeeper.

## Assumptions and Limits of This Thesis

Wilkinson's essay draws on twenty years of buying SaaS businesses to make a sharp case for margin and moat compression. Several assumptions and limits, however, deserve scrutiny before taking the forecast at face value.

First are the timeline and extrapolation assumptions. Projecting from a 50-hour Excel rebuild to 8 seconds in 2031 assumes recent improvement rates continue smoothly without hitting compute-cost, latency, or complex edge-case ceilings. Likewise, several of the corporate declines cited in the essay involve broader management and market factors beyond AI alone.

Second is the weight of accountability and trust in enterprise software. Generating code may become cheap, yet in accounting, healthcare, finance, and payroll, purchasing decisions hinge on regulatory compliance, audit trails, SLAs, and legal liability when security or data integrity fails. Whether disposable UIs generated in seconds inside a prompt box can shoulder long-term audit and legal accountability remains unproven.

Third is the stickiness of systems of record. Even if UI and workflow layers are absorbed by AI, maintaining authoritative transaction histories, customer master data, access controls, and external payment rails demands operational track record and institutional trust distinct from code generation.

The collapse in the cost of producing software is already underway. In that environment, the decisive question is no longer who can write code, but where a business can anchor durable data, trust, accountability, or distribution that upstream AI platforms cannot easily absorb.

## References

- Andrew Wilkinson, [Software Ate the World. Now It’s Starving to Death.](https://x.com/awilkinson/status/2127434438682542350) (X Article, November 30, 2026)
