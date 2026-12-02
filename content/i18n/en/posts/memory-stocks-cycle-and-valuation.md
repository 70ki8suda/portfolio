---
translationOf: "memory-stocks-cycle-and-valuation"
sourceHash: "238c880cce0d22d41417715097d61871a69c4d206ec6d7c09d7d747300d8c17b"
title: "Did Memory Stocks Really Crash? — Reading 30–70% Drops From the Peak, Forward P/Es of 2–5x, and the Conditions for Fair Value"
description: "An examination of semiconductor memory stocks from May to November 2026 using share prices and earnings disclosures from Micron, SK hynix, Samsung, Kioxia, and SanDisk. Separating six-month returns from drawdowns off highs, and trailing P/E from forward P/E, this piece evaluates both the peak-earnings and structural-change arguments before estimating conditional fair-value ranges under bear, base, and bull assumptions."
---

Semiconductor memory stocks are widely said to have plunged over the past six months. At the same time, earnings across the sector are at record highs, leaving P/E (price-to-earnings) ratios in an unfamiliar range of 2x to 5x. Strong earnings alongside low share prices can look cheap, yet memory stocks have formed this exact pattern in the past—only for earnings themselves to fall sharply afterward.

In this article, I first test two common premises against market data and financial disclosures: that memory stocks "crashed," and that their P/E ratios are "abnormally low." From there, I examine what future current share prices are discounting and what conditions determine fair value.

The reference date is November 11, 2026. All share prices use the November 11 closing price in each local market (4:00 p.m. local time in the US, and the day's market close in South Korea and Japan), with the six-month starting point set at the May 12 close. Asian markets on November 12 were still trading at the time of writing and were excluded. This article is not a recommendation to buy or sell any security, and all calculated figures are derived by the author from public disclosures.

The reference videos are embedded at [the end of the article](#videos).

## Table of Contents

- [Summary First](#summary)
- [The Five Companies Covered](#companies)
- [How Share Prices Moved Over Six Months](#prices)
- [What Happened in October and November](#timeline)
- [Earnings Remain at Record Highs](#earnings)
- [P/E Shifts More Than 2x Depending on Definition](#per)
- [Low P/E Ratios Are Nothing Unusual for Memory Stocks](#history)
- [Cyclical Trap or Structural Shift?](#debate)
- [What Share Prices Are Pricing In](#implied)
- [Conditional Fair-Value Ranges Using Micron](#scenarios)
- [Caveats When Applying This to the Other Four Companies](#others)
- [What We Can Watch Going Forward](#watch)
- [Reference Videos and Highlights](#videos)
- [Limitations of This Article](#limits)

## Summary First {#summary}

Whether there was a "crash" depends on where you measure from. From their mid- to late-June highs, all five stocks fell between 33% and 74%. Compared with six months earlier on May 12, however, SK hynix, Samsung, Kioxia, and SanDisk are down 26% to 38%, while Micron is up 5.8%. Compared with one year ago, all five still stand at roughly 2x to 3.5x their prior levels. This has been a sharp pullback after a rapid surge, not a long-term destruction of value.

The "low P/E" is real. On consensus analyst earnings estimates, P/E ratios stand around 3x to the 4x range on current-year estimates and around 2x to the 3x range on next-year estimates. However, this is not unusual for memory stocks. In an industry with wide profit swings, P/E appears lowest precisely when earnings are near a peak. What is unusual this time is not the P/E ratio, but operating margins running around 80%.

Fair value depends on how many years current earnings last and what level they settle at afterward. Modeling Micron under the author's assumptions yields a range from around $370 to around $1,250 per share, putting the November 11 close of $811 roughly in the middle. The current share price aligns roughly with a future in which elevated earnings last for about two more years and then decline to around 30% of current estimates. Whether the stock is cheap or expensive comes down to whether one expects a better or worse outcome than that baseline.

## The Five Companies Covered {#companies}

Memory consists of DRAM for working memory and NAND for storage. HBM is a type of DRAM stacked for AI servers. Even among "memory stocks," circumstances differ depending on which products a company makes.

| Company | Exchange and Currency (Share Class Used) | Memory Share of Business | Main Products |
| --- | --- | --- | --- |
| Micron | US Nasdaq, USD | Nearly pure-play | 73% of revenue from DRAM, 26% from NAND (quarter ended Sept. 3, 2026); also produces HBM in volume |
| SK hynix | Korea Exchange common shares, KRW | Nearly pure-play | Primarily DRAM; global #1 in HBM; NAND includes subsidiary Solidigm |
| Samsung Electronics | Korea Exchange common shares, KRW | One division of a conglomerate | DRAM, NAND, HBM; also smartphones, appliances, displays, foundry |
| Kioxia | Tokyo Stock Exchange, JPY | NAND pure-play | NAND and SSDs; does not manufacture DRAM |
| SanDisk | US Nasdaq, USD | NAND pure-play | NAND and SSDs; operates fabs jointly with Kioxia |

Micron's product breakdown comes from its [earnings prepared remarks](https://s25.q4cdn.com/621799436/files/doc_financials/2026/q4/Q4-FY26-Prepared-Remarks.pdf). In its [US listing prospectus](https://www.sec.gov/Archives/edgar/data/0002120882/000119312526299963/d32785d424b4.htm), SK hynix cites IDC data for Q1 2026 showing a 56.4% market share in HBM (#1 globally), 29.1% in overall DRAM including HBM, and 18.5% in NAND.

Three points are easy to mix up. First, SK hynix listed American Depositary Shares in July 2026 (ticker SKHY, where 10 ADSs equal 1 underlying share), but this article uses only the South Korean common shares. Second, although Samsung's semiconductor division generated 106.5 trillion won of its 107.4 trillion won Q3 operating profit, that division accounts for roughly 75% of revenue, so Samsung is not a memory pure-play ([earnings release](https://news.samsung.com/global/samsung-electronics-announces-third-quarter-2026-results)). Third, SanDisk is the NAND company spun off from Western Digital in February 2025, while the remaining Western Digital is a hard-disk drive company. Western Digital and Seagate are shown separately for reference in the table below.

## How Share Prices Moved Over Six Months {#prices}

The table below separates the return from the starting date (May 12) from the drawdown from the intra-period peak. Highs and lows are measured on a closing basis. Because Kioxia executed a 3-for-1 stock split on October 1, prior share prices were divided by 3 to adjust. SanDisk has scheduled an 8-for-1 stock split for November 19, so its November 11 price is pre-split.

| Stock | May 12 | Nov. 11 | 6-Month Return | Period High (Date) | Drawdown From High |
| --- | --- | --- | --- | --- | --- |
| Micron (USD) | 766.58 | 811.30 | +5.8% | 1,213.56 (6/25) | −33.1% |
| SanDisk (USD) | 1,452.02 | 977.69 | −32.7% | 2,335.00 (6/25) | −58.1% |
| SK hynix (KRW) | 1,835,000 | 1,277,000 | −30.4% | 2,919,000 (6/22) | −56.3% |
| Samsung (KRW) | 279,000 | 206,000 | −26.2% | 362,500 (6/18) | −43.2% |
| Kioxia (JPY) | 15,367 | 9,571 | −37.7% | 36,233 (6/22) | −73.6% |

Data are daily closing prices excluding dividends from Yahoo Finance. Even including dividends, the difference in six-month returns is at most 1.4 percentage points.

For comparison, here are other semiconductor stocks and market indexes over the same period.

| Stock / Index | 6-Month Return | Drawdown From High (High Date) |
| --- | --- | --- |
| Philadelphia Semiconductor Index (SOX) | −9.8% | −27.8% (6/22) |
| Nvidia | −21.3% | −27.4% (10/6) |
| TSMC (ADR) | +4.0% | −14.9% (10/5) |
| Broadcom | −17.7% | −28.3% (6/2) |
| Western Digital | −35.9% | −58.0% (6/18) |
| Seagate | −31.8% | −49.6% (6/22) |
| S&P 500 | +3.0% | −2.6% (10/6) |
| KOSPI (Korea Composite) | −29.7% | −41.0% (6/22) |
| Nikkei 225 | −2.4% | −15.4% (6/25) |

Semiconductors as a whole have pulled back, but the magnitude differs. Drawdowns from peaks are just under 30% for the SOX and Nvidia and 15% for TSMC, compared with 30% to 70% for memory and storage stocks. South Korea's benchmark index, heavily weighted toward memory, dropped 41% from its peak.

Currency movements also matter. Over the six-month window, the Korean won strengthened by about 10% against the US dollar (from 1,474 won to 1,342 won per dollar). Measured in US dollars, the six-month returns are −23.5% for SK hynix and −18.9% for Samsung—smaller declines than in won terms. The yen was roughly flat (157 to 159 yen per dollar), leaving Kioxia down 38% in dollar terms as well.

The table below shows performance over different reference windows.

| Stock | vs. 1 Year Ago (Nov. 12, 2025) | Post-Peak Low (Close, Date) | From Low to Nov. 11 |
| --- | --- | --- | --- |
| Micron | +231% | 656.39 (11/5) | +23.6% |
| SanDisk | +245% | 806.43 (11/5) | +21.2% |
| SK hynix | +107% | 1,132,000 (11/6) | +12.8% |
| Samsung | +100% | 188,700 (11/6) | +9.2% |
| Kioxia | +117% | 8,302 (11/9) | +15.3% |

Micron is positive over six months because its 58% rally from May to June slightly exceeded the decline that followed. It fell to $739 on July 29, rebounded above $1,000 in September, and then fell again in October and November. Rather than a one-way decline, these six months saw three sharp drops and two rebounds.

## What Happened in October and November {#timeline}

The October sell-off was reportedly triggered by an announcement from Chinese DRAM maker CXMT (ChangXin Memory Technologies). On October 10, CXMT's president stated that the company would release a new server DRAM architecture within the year capable of shrinking cell area by roughly one-third in theory ([Korea Herald](https://www.koreaherald.com/article/10906058)). According to CNBC, SK hynix fell 26%, Samsung 22%, and Micron roughly 11% over the ensuing five days, compounded by South Korean media reports raising the possibility of oversupply in 2029 ([CNBC](https://www.cnbc.com/2026/10/15/memory-stocks-micron-sk-hynix-samsung-china.html)). The same article also cited analysts questioning CXMT's yields and doubting the news would alter supply-demand balances.

In late October, the companies reported earnings. Although the headline numbers were record highs, Kioxia guided Q4 (October–December) revenue to 2.5 trillion yen, nearly flat from 2.48 trillion yen in Q3 ([earnings summary](https://www.release.tdnet.info/inbs/140120261030561535.pdf)). The summary cited unfavorable foreign-exchange assumptions, and its presentation attributed a 55 billion yen hit to operating profit to currency effects. According to EE Times Japan, management also explained at the briefing that some shipments were pulled forward into July–September and that data-center orders carry longer lead times, pushing part of those shipments into the following quarter ([EE Times Japan](https://eetimes.itmedia.co.jp/ee/articles/2611/02/news034.html)). Kioxia's stock fell 41% between October 29 (the day before earnings) and November 6. It also emerged later that Toshiba had sold 11.24 million shares on October 27 ([Gendai Business](https://gendai.media/articles/-/172793)).

The November drop was not specific to memory. Following the November 3 US midterm elections, the SOX index fell 12.2% in a single day on November 5. The S&P 500 dropped 4.4%, Micron 17.5%, and SanDisk 22.3%, with reports pointing to fears of tighter regulation on AI and data centers ([24/7 Wall St.](https://247wallst.com/investing/2026/11/06/asias-chip-stocks-crashed-overnight-with-sk-hynix-down-11-7-and-taiwan-off-more-than-8-now-nasdaq-futures-are-pointing-higher/)). Korean and Japanese stocks had already declined during November 5 (SK hynix down 9.5%, Kioxia down 13.1%) and fell further on November 6 after the US sell-off. Kioxia's drop on the 6th was reportedly amplified by forced margin selling ([Investing.com Japan](https://jp.investing.com/news/stock-market-news/article-93CH-1746373)).

Prices have bounced back somewhat since. On November 11, Micron rose 11.9%, leaving all five companies 9% to 24% above their recent lows. With daily swings exceeding 10% continuing, shifting the reference date by a single day changes the multiples in this article by roughly 10%.

## Earnings Remain at Record Highs {#earnings}

The share-price decline did not coincide with deteriorating results. The latest quarterly earnings are shown below.

| Company | Period | Revenue | Operating Profit (Margin) | Company Guidance / Outlook |
| --- | --- | --- | --- | --- |
| Micron | 3 months ended Sept. 3 | $54.2 billion | $43.8 billion (80.7%) | Next quarter revenue around $61.5 billion |
| SK hynix | July–Sept. | 104.6 trillion won | 83.3 trillion won (approx. 80%) | Oct.–Dec. DRAM bit shipments up mid-20% range |
| Samsung | July–Sept. | 195.3 trillion won | 107.4 trillion won (55%) | 2027 AI demand far exceeds supply |
| Kioxia | July–Sept. | 2.48 trillion yen | 1.9947 trillion yen (approx. 80%) | Oct.–Dec. revenue of 2.5 trillion yen |
| SanDisk | 3 months from early July | $11.0 billion | 80.4% margin (non-GAAP) | Next quarter revenue $12.2B–$12.6B |

Sources, in order: Micron's [earnings release](https://www.sec.gov/Archives/edgar/data/0000723125/000072312526000018/a2026q4ex991-pressrelease.htm), SK hynix's [earnings call transcript](https://www.investing.com/news/transcripts/earnings-call-transcript-sk-hynix-posts-record-q3-2026-results-shares-jump-after-hours-93CH-4977343), Samsung's [earnings release](https://news.samsung.com/global/samsung-electronics-announces-third-quarter-2026-results), Kioxia's [earnings summary](https://www.release.tdnet.info/inbs/140120261030561535.pdf), and SanDisk's [earnings call transcript](https://www.tradingkey.com/news/transcripts/262256404-tradingkey). Accounting standards differ across US GAAP, Korean IFRS, and Japanese IFRS. Micron's operating profit is on a US GAAP basis; on a company non-GAAP basis it was $44.6 billion (82.3%). Kioxia's figure is IFRS; on a company non-GAAP basis it was 1.9883 trillion yen. Figures for the two Korean companies are preliminary unaudited numbers, and SanDisk's are drawn from call commentary because the official release could not be read directly.

Micron's revenue was 4.8 times its level a year earlier, driven largely by pricing. Sequentially, Micron's DRAM shipments rose in the mid-single-digit percentages while prices rose in the high teens; NAND shipments increased about 10% while prices jumped about 30%. SK hynix similarly reported that average selling prices rose in the high 20s percent for DRAM and mid-20s percent for NAND. Profits generated by price rather than volume can evaporate just as fast when prices fall.

SK hynix comes with an important caveat. Its Q3 net income was 39.8 trillion won—less than half its operating profit—due to 11.6 trillion won in foreign-exchange losses from a stronger won and 22.9 trillion won in valuation losses on investment assets. Conversely, in Q2, net income (93.9 trillion won) far exceeded operating profit (60.5 trillion won). Because its net income swings sharply with asset revaluations, a P/E calculated from net income does not accurately reflect underlying operating earnings.

## P/E Shifts More Than 2x Depending on Definition {#per}

P/E is share price divided by earnings per share, so the result depends heavily on which earnings period is used. Taking Micron at its $811.30 share price and dividing by five different earnings definitions illustrates the spread.

| Earnings Basis | Earnings Per Share | P/E |
| --- | --- | --- |
| Trailing full year (ended Sept. 3, 2026, US GAAP) | $74.33 | 10.9x |
| Same period, company non-GAAP | $75.52 | 10.7x |
| Latest quarter non-GAAP EPS annualized (×4) | $133.68 | 6.1x |
| Midpoint of next-quarter company guidance annualized (×4) | $152.60 | 5.3x |
| Consensus analyst estimate (FY ending Aug. 2027) | $176.50 | 4.6x |

Micron's fiscal year ends in late August or early September (most recently September 3). For convenience, this article refers to it below as the August fiscal year.

Because earnings have grown rapidly every quarter (up 33% sequentially in the latest quarter), dividing by older earnings yields a higher P/E and dividing by forward earnings yields a lower one. News reports citing "roughly 5x" and market screens displaying "roughly 11x" for Micron are both correct—they simply use different denominators. Non-GAAP earnings are company-defined figures excluding items such as stock-based compensation; for Micron, the gap with US GAAP is small and does not alter the conclusion.

To compare all five companies, we need a consistent definition. The table below shows forward P/E ratios calculated from consensus analyst estimates (non-GAAP basis). Estimates are taken from stockanalysis.com (updated between November 5 and 11 for Micron, SanDisk, and Kioxia; update dates are not displayed for the two Korean companies), and because fiscal calendars differ, the covered periods are noted explicitly.

| Company | Current-Year Forward P/E (Period) | Next-Year Forward P/E (Period) |
| --- | --- | --- |
| Micron | 4.6x (Sept. 2026–Aug. 2027) | 3.9x (through Aug. 2028) |
| SanDisk | 4.3x (July 2026–June 2027) | 3.4x (through June 2028) |
| SK hynix | 3.5x (Jan.–Dec. 2026) | 2.4x (Jan.–Dec. 2027) |
| Samsung | 4.3x (Jan.–Dec. 2026) | 2.7x (Jan.–Dec. 2027) |
| Kioxia | 2.9x (April 2026–March 2027) | 1.9x (through March 2028) |

Data come from each company's forecast page ([Micron](https://stockanalysis.com/stocks/mu/forecast/), [SanDisk](https://stockanalysis.com/stocks/sndk/forecast/), [SK hynix](https://stockanalysis.com/quote/krx/000660/forecast/), [Samsung](https://stockanalysis.com/quote/krx/005930/forecast/), [Kioxia](https://stockanalysis.com/quote/tyo/285A/forecast/)). Only Kioxia lacks an explicit indication of whether estimates are adjusted. Moreover, for the two Korean companies, more than 10 months of the "current year" have already elapsed, whereas Micron's "current year" is only two months in. Even within the same column, the underlying time horizons are offset by more than half a year.

On a trailing basis, the figures are as follows. Because definitions differ by company, they are listed individually rather than in a table.

- SanDisk: 7.8x on trailing 12-month US GAAP earnings, which include over $500 million in valuation gains on equity holdings in the latest quarter.
- SK hynix: 4.9x on trailing 12-month net income, though as noted above, net income swings with asset revaluations. Dividing enterprise value (market cap minus net cash) by trailing 12-month operating profit gives 4.1x, or 2.5x using annualized Q3 operating profit.
- Samsung: 6.3x on trailing 12-month earnings (data provider aggregate).
- Kioxia: 2.8x when annualizing the latest quarter's non-GAAP earnings (×4).

For reference, on the same date Nvidia traded at 22x trailing and 14x forward earnings, while TSMC traded at 28x trailing and 20x forward earnings ([Nvidia](https://stockanalysis.com/stocks/nvda/statistics/), [TSMC](https://stockanalysis.com/stocks/tsm/statistics/)). The five memory makers' current-year forward P/Es are roughly one-third to one-seventh of those multiples.

Measured against net assets, the picture flips. Price-to-book (P/B) ratios stand at 6.6x for Micron, 5.2x for Kioxia, roughly 3.0x for SK hynix, and roughly 2.1x for Samsung. Micron's net income for its latest fiscal year (ended September 3, 2026) equaled roughly 60% of year-end book value; if that return on equity persists, a high P/B makes sense. If it does not, P/B is flagging overvaluation. P/E says "cheap," while P/B says "expensive"—that contradiction is precisely what makes valuing memory stocks difficult today.

## Low P/E Ratios Are Nothing Unusual for Memory Stocks {#history}

Memory chips are largely interchangeable components across suppliers. When supply is tight, prices surge; once companies build new fabs and supply catches up, prices collapse. Profits swing dramatically on that spread.

Micron's net income fell 80% in two years from $14.1 billion in FY2018 (ended August) to $6.3 billion in FY2019 and $2.7 billion in FY2020. It recovered to $8.7 billion in FY2022, only to swing to a $5.8 billion net loss in FY2023—making P/E meaningless in loss-making years. SK hynix similarly swung from 12.4 trillion won in operating profit in 2021 to a 7.7 trillion won operating loss in 2023. Micron figures are from [stockanalysis.com](https://stockanalysis.com/stocks/mu/financials/) (2022–2026) and [Wikipedia's financial table](https://en.wikipedia.org/wiki/Micron_Technology) (2018–2021); SK hynix figures are from [stockanalysis.com](https://stockanalysis.com/quote/krx/000660/financials/).

Investors familiar with these swings refuse to pay a high multiple at peak earnings because they do not expect next year's profits to repeat. In fact, Micron's trailing P/E sat in the 7x range at the start of September 2022—right before the company fell into losses the following fiscal year and P/E ceased to exist ([stockanalysis.com quarterly ratios](https://stockanalysis.com/stocks/mu/financials/ratios/?p=quarterly)). Low P/Es marked the earnings ceiling, not a bargain entry point.

Accordingly, "a 2–5x P/E means the stock is cheap" does not hold. A low P/E simply reflects the market's expectation that earnings will decline. The real question is how far and how soon earnings are expected to fall, and whether that expectation is overly pessimistic.

## Cyclical Trap or Structural Shift? {#debate}

There are arguments both that this cycle is different from the past and that it will play out the same way. Let us set out the evidence on each side.

### Arguments That the Structure Has Changed

First is long-term agreements (LTAs). Micron has signed 26 multi-year volume commitment contracts with customers, estimated at over 35% of cumulative revenue through 2030. Three-quarters include pricing frameworks, over half of which establish floor and ceiling prices. Customer financial commitments total $32 billion, mostly in cash deposits ([Micron earnings prepared remarks](https://s25.q4cdn.com/621799436/files/doc_financials/2026/q4/Q4-FY26-Prepared-Remarks.pdf)). SK hynix states that LTAs with 14 customers cover more than 50% of its 2027 and 2028 capacity, and Kioxia reports that its 2027 capacity is already allocated and that LTAs will cover well over 50% of 2028 shipments ([Kioxia earnings presentation](https://ssl4.eir-parts.net/doc/285A/ir_material_for_fiscal_ym3/216816/00.pdf)).

Second is constrained supply growth. Producing HBM requires far more wafer capacity per bit of storage than conventional DRAM. As HBM output rises, capacity left for standard DRAM shrinks. Micron projects industry DRAM bit supply growth in the low-20% range for both 2027 and 2028, expecting supply to remain short of demand in both years and stating it cannot yet foresee when the market will return to balance. Micron's own major new fabs will not begin wafer production until mid-2027 through late 2028.

Third is balance-sheet strength. Net cash (cash and investments minus debt) is positive across the pure-plays: $68.3 billion at Micron, 98.7 trillion won at SK hynix, and 812.7 billion yen at Kioxia. Even if prices fall, liquidity distress is not an immediate risk.

### Arguments That Earnings Are Near a Peak

First, capital spending to expand supply is already underway. Micron plans to invest roughly $25 billion in the first half of FY2027 alone and more in the second half, compared with $27.4 billion for all of FY2026. Samsung's 2026 capex is roughly 84.4 trillion won, and SK hynix has flagged a substantial increase in 2027. Investor and writer Paul Kedrosky has called this capex wave the largest supply response in memory history, arguing that while shortages may persist into early 2027, risks tilt the other way thereafter ([August post](https://paulkedrosky.com/monday-signal-the-memory-supercycle-and-how-it-ends/); only the free portion was readable).

Second is Chinese competition. CXMT raised 57.9 billion yuan in a July listing and is reportedly poised to more than double its capacity across new fabs in Shanghai and Hefei. According to TrendForce, CXMT held a 9.5% share of DRAM revenue in Q2 2026 (both figures via [Korea Herald](https://www.koreaherald.com/article/10906058)). The paper notes that expanded capacity and customer reach pose a greater threat to Korean rivals than the new cell architecture itself. On the other hand, CXMT does not disclose its manufacturing nodes or yields, and US semiconductor equipment export controls remain a constraint.

Third, high prices are beginning to erode demand. On November 11, TrendForce reported that notebook PC shipments fell 15.8% quarter-over-quarter in Q3 and that some PC makers facing rising finished-goods inventories are revising down their 2027 memory procurement plans. Contract prices for PC DRAM are still projected to rise 13–18% in Q4, but at a slower pace than in the prior quarter ([TrendForce](https://www.trendforce.com/presscenter/news/20261111-13303.html)). In its [late-September outlook](https://www.trendforce.com/presscenter/news/20260930-13258.html), TrendForce noted that while server demand remains tight, enterprise SSDs are the only segment where price increases are still accelerating.

Fourth is whether buyers will sustain their spending. LTA counterparties include major cloud hyperscalers (SK hynix refers to 14 key customers). In its October earnings report, Microsoft trimmed its full-year capex forecast from $175 billion to $170 billion, and its CFO cited rising component costs as one reason capital spending accelerated in the first half of 2027 ([CNBC](https://www.cnbc.com/2026/10/29/microsoft-google-ai-capex-estimates.html)). Higher memory prices represent higher costs for buyers. The November sell-off demonstrated how quickly sentiment toward AI capex can shift on a single regulatory concern.

Geopolitically, SK hynix operates fabs in Wuxi and Dalian, China, and warns in its listing prospectus that failure to obtain necessary export licenses in a timely manner could materially disrupt production there.

### Middle-Ground Views

Korea Invest Insights, a newsletter analyzing South Korean equities, estimates that whereas node shrinks alone expanded industry DRAM supply by more than 20% annually in 2018, they now yield only 6–11% per year. Combined with HBM consuming roughly 30% of DRAM wafers in 2027, the newsletter argues oversupply is unlikely before 2028, though conventional DRAM supply could jump 21–34% in 2029 and resemble the 2019 glut. It adds that if HBM growth drops below 20% in 2028, oversupply could arrive a year earlier ([November 8 post](https://koreainvestinsights.substack.com/p/if-a-2019-style-dram-glut-returns); figures are the newsletter's estimates and cited third-party forecasts).

A Counterpoint analyst forecasts DRAM prices falling roughly 23% year-over-year in 2028—yet still remaining about 230% above 2025 levels ([CNBC](https://www.cnbc.com/2026/10/15/memory-stocks-micron-sk-hynix-samsung-china.html)).

All sides agree that the shortage will end eventually. Where they diverge is whether that turn comes in 2027 or in 2029 and beyond, and whether post-peak profits fall back to historical norms or stabilize at an elevated plateau.

## What Share Prices Are Pricing In {#implied}

Before estimating fair value, let us examine what current share prices imply by working backward.

The simplest gauge is payback period: subtract net cash per share from the share price, then divide by consensus EPS. This shows how many years it would take to earn back the share price if current forecast profits persisted.

| Company | Forecast Earnings Period Used | Payback Period | Net Cash as % of Share Price |
| --- | --- | --- | --- |
| Micron | Sept. 2026–Aug. 2027 | 4.3 years | approx. 6% |
| SanDisk | July 2026–June 2027 | 4.1 years | approx. 4% |
| SK hynix | Jan.–Dec. 2027 | 2.1 years | approx. 11% |
| Samsung | Jan.–Dec. 2027 | 2.3 years | approx. 15% |
| Kioxia | April 2026–March 2027 | 2.7 years | approx. 5% |

Micron's net cash is computed after deducting $12.7 billion in customer deposits. Samsung's net cash comes from a data provider aggregate whose exact cutoff date could not be verified. Because not 100% of earnings converts into distributable cash, actual payback takes longer than these headline years.

The table indicates that the market is only pricing two to four years of earnings into these stocks. Put differently, if current forecast profits hold for just two to four years, the share prices are justified even if the remaining terminal value of the business were zero. SK hynix and Kioxia state that LTAs lock in over half of their 2027–2028 output (and Micron cites over 35% of revenue through 2030). The implied payback periods roughly match that visibility window: the market is paying for the contracted period and assigning almost nothing beyond it.

Sell-side analyst price targets rest on a different premise. Micron's consensus target averages $1,562, or 8.9x FY2027 earnings estimates. A Rakuten Securities analyst lowered Kioxia's price target from ¥46,667 to ¥25,000, still using 7–8x FY2027 (ending March) estimates ([Rakuten Securities Toushiru](https://media.rakuten-sec.net/articles/-/53923)). Bullish broker Rosenblatt sees SK hynix rerating toward roughly 9x next-12-month earnings ([24/7 Wall St. article](https://finance.yahoo.com/markets/stocks/articles/sk-hynix-crumbled-25-over-134504212.html)). Analysts apply 7–9x multiples to near-peak earnings, while the market applies only 2–5x. Since both sides are looking at the same EPS forecasts, the roughly twofold gap between share prices and price targets stems primarily from differing views on how long those earnings will last.

## Conditional Fair-Value Ranges Using Micron {#scenarios}

What follows is the author's own illustrative model—not company guidance or analyst consensus. Micron was chosen because it is a memory pure-play with detailed disclosures and a single share class, making the arithmetic transparent.

The framework is straightforward: per-share value equals the sum of three components.

```text
Value per share = Net cash
                + Cash accumulated during high-earnings years (discounted to present value)
                + Normalized post-peak earnings × multiple (also discounted)
```

The shared assumptions are as follows:

- Net cash: $68.3 billion in cash and investments minus debt at period-end, less $12.7 billion in customer deposits, divided by 1.15 billion diluted shares, yielding roughly $48 per share. (The P/B figure earlier used roughly 1.13 billion basic shares outstanding.)
- Free cash flow conversion: 70% of earnings. In FY2026, Micron generated $62.3 billion in cash after capex against $86.8 billion in non-GAAP net income (72%).
- Discount rate: 10% annually.
- EPS during the elevated period: $176.50 in Year 1 and $207.76 in Year 2 and beyond (consensus analyst estimates). Only the bear case uses $150, roughly matching the annualized run-rate of next quarter's company guidance.

Under those shared inputs, three scenarios are modeled:

| | Bear | Base | Bull |
| --- | --- | --- | --- |
| Duration of elevated earnings | 1 year | 2 years | 4 years |
| Normalized post-peak EPS | $25 | $45 | $80 |
| Multiple on normalized earnings | 10x | 12x | 14x |
| Net cash | 48 | 48 | 48 |
| Cash accumulated in elevated years | 95 | 232 | 441 |
| Present value of post-peak business | 227 | 446 | 765 |
| Estimated value per share (approx.) | ~$370 | ~$730 | ~$1,250 |
| Difference vs. Nov. 11 close ($811) | −54% | −10% | +55% |

The normalized EPS figures correspond to the following benchmarks. The bear case of $25 assumes revenue drops roughly in half from current estimates to $140 billion with a 20% net margin—close to the 19% aggregate ratio of net income to revenue across the eight years from 2018 to 2025. The base case of $45 assumes $140–$150 billion in revenue at a 35% net margin, and the bull case of $80 assumes $200 billion in revenue at a 45% net margin. Even the bear case is far above FY2025 actual EPS ($7.59), assuming AI demand has permanently enlarged the business severalfold compared with prior cycles.

Three takeaways emerge from this table.

First, across every scenario, roughly 60% of total value comes from the "post-peak business." What you assume for normalized earnings several years out moves the valuation far more than whether next quarter beats estimates—and no one can observe that future number today.

Second, the $811 share price sits close to the base case. Working backward from $811 after two years of elevated earnings, the market is pricing normalized EPS at roughly $53 on a 12x multiple, $64 on a 10x multiple, or $43 on a 15x multiple. At $53, earnings are roughly 30% of the FY2027 consensus forecast—yet still roughly seven times FY2025 actual earnings. "Profits fall 70%, but stop at seven times prior levels" is the assumption embedded in today's stock price. Considering that Micron's earnings fell 80% from peak in past cycles, that cannot be called extreme pessimism.

Third, small shifts in assumptions move the answer dramatically. Fixing elevated earnings at two years and varying only normalized EPS and the exit multiple produces the following matrix of per-share values:

| Normalized EPS | 8x | 10x | 12x | 15x |
| --- | --- | --- | --- | --- |
| $20 | 413 | 446 | 479 | 529 |
| $30 | 479 | 529 | 578 | 653 |
| $45 | 578 | 653 | 727 | 839 |
| $60 | 678 | 777 | 876 | 1,025 |
| $80 | 810 | 942 | 1,074 | 1,273 |
| $100 | 942 | 1,107 | 1,273 | 1,521 |

The consensus analyst target of $1,562 sits outside the bottom-right corner of this table. Reaching it requires believing that normalized EPS settles above $100—meaning more than half of FY2027's peak forecast persists indefinitely.

Pick any earnings and multiple freely and you can justify any stock price. The purpose of this exercise is not to declare a price target, but to make explicit what future one has to believe in for a given share price to make sense.

## Caveats When Applying This to the Other Four Companies {#others}

I avoided mechanically applying the same model to the other four companies, because estimating normalized earnings poses different challenges for each.

SK hynix has roughly half Micron's payback period and lower forward P/Es (3.5x for 2026 and 2.4x for 2027). Under the same arithmetic, the market is pricing a steeper earnings drop for SK hynix than for Micron. Possible reasons include heavier HBM exposure and concentration in specific customers, its manufacturing footprint in China, and the 40% pullback across the broader South Korean market—though it is impossible to disentangle how much weight each factor carries. The company plans roughly 100 trillion won in shareholder returns in 2026, equal to about 11% of its November 11 market cap.

Samsung's P/E looks low, yet semiconductors supplied nearly all of its operating profit while smartphones and consumer electronics posted operating losses in Q3. Assessing how much those other divisions can cushion a memory downturn requires a separate analysis.

Kioxia and SanDisk are NAND pure-plays. Historically, NAND has had more competitors and lower margins than DRAM, and it lacks HBM's structural wafer-consumption bottleneck. At the same time, despite flat Q4 revenue guidance, Kioxia states that its 2027 capacity is already allocated. Yet even between two NAND pure-plays, forward P/E differs sharply—2.9x for Kioxia versus 4.3x for SanDisk—which product mix alone cannot explain. As explained in the Nikkei CNBC segment introduced below, Kioxia's stock moves with more than four times the volatility of the Nikkei 225, making it heavily sensitive to short-term trading flows.

One point applies to all four companies with calculable P/Bs: their P/B ratios are high, ranging from 2x to nearly 7x. Measured against net assets, current share prices still assume profitability well above historical norms. If return on equity reverts toward past averages, P/B points to further downside room. Whether one trusts P/E or P/B comes down to the same question: how long elevated earnings endure.

## What We Can Watch Going Forward {#watch}

Future earnings cannot be observed, but upcoming disclosures will show which scenario is playing out:

- Contract price growth: TrendForce publishes quarterly forecasts. Watch whether moderating price gains spread from PCs to servers.
- Supplier and customer inventories: Micron's days of inventory stand at 129, which management expects to decline. Watch whether inventories start building again instead.
- LTA terms: Track the share of revenue covered by contracts, whether price floors are included, whether customer deposits keep growing, and whether reports emerge of buyers seeking renegotiations.
- Capex plans: Watch Micron's second-half spending, 2027 capex budgets from SK hynix and Samsung, and whether timelines for new fabs are pulled forward.
- CXMT's products: Check whether the new DRAM architecture promised for this year actually ships, and at what performance and price.
- Buyer spending: Watch 2027 capex guidance from major cloud providers and the trajectory of US data-center regulation debates.
- Earnings calendar: Micron is scheduled to report next on December 16 ([stockanalysis.com](https://stockanalysis.com/stocks/mu/statistics/)). Watch whether revenue and margin guidance still holds to September's statement that revenue will grow sequentially every quarter this fiscal year.

## Reference Videos and Highlights {#videos}

Three videos representing different viewpoints are listed below. I reviewed the transcripts for all three. Comments reflect the time of recording, and share prices have declined since each aired.

### Debating "Why a 5x P/E Isn't Necessarily Cheap" (The Motley Fool, Oct. 15)

```youtube
q_WfpCyz0M8
Should You Buy Micron After the 23% Sell-Off? — The Motley Fool
```

Two analysts from a US investment site discuss Micron following CXMT's announcement. The host leans bearish on a three-to-five-year horizon, pointing to overlapping capacity expansions across suppliers from late 2027 through 2029, high prices incentivizing buyers to design around memory usage, and Chinese producers expanding for strategic reasons unlike the traditional three players. His summary of the debate—"the bull case is no new supply until 2028; the bear case is 2028 is right around the corner"—captures the divide well. No fair-value target is offered.

### Explaining Kioxia's Valuation From Cash Generation (Nikkei CNBC, Oct. 18)

```youtube
W1GZZxX-TBc
キオクシアの復活あるか／メモリー大手5社の事業内容早見表 — 日経CNBC（日本経済新聞社 田中彰一氏）
```

Recorded prior to Kioxia's earnings release, the commentator argues strongly that the share price fails to reflect fundamentals, citing Kioxia's focus on NAND rather than CXMT's DRAM turf, growing LTAs, and a commitment to sustained dividends, while noting the nearly threefold gap between analyst targets and the stock price. The stock traded around ¥13,000 at the time of recording; after flat Q4 guidance, it closed at ¥9,571 on November 11. Comparing that undervaluation thesis with the subsequent price action illustrates that a low P/E alone does not halt a sell-off.

### How Management Describes Long-Term Agreements (CNBC, Oct. 1)

```youtube
i_BS-znnyYk
Micron 'delivered an exceptional quarter,' says CEO Sanjay Mehrotra — CNBC Television
```

A roughly four-minute interview with Micron's CEO the day after earnings, describing how LTAs grew from 16 in August to 26, how existing customers are adding incremental demand, and how contract durations now extend to 2031. While management stresses supply shortages, emphasizing strong demand is standard practice for executives during a boom. Contract shares and pricing terms should be read alongside the figures in the [earnings prepared remarks](https://s25.q4cdn.com/621799436/files/doc_financials/2026/q4/Q4-FY26-Prepared-Remarks.pdf).

## Limitations of This Article {#limits}

The precision of figures varies by source. For Micron and Kioxia, I read company filings directly. SK hynix's Q3 figures rely on an earnings call transcript, and Samsung's rely on an official release and call transcript; both sets are preliminary and unaudited, and parts of the transcripts were reviewed via summaries. For SanDisk, the official release could not be retrieved, so figures rely on the call transcript, and the GAAP quarterly earnings used in its trailing P/E (7.8x) come from a data provider. I could not verify the underlying assets behind SK hynix's investment valuation loss, nor the breakdown of why Samsung's net income came in well below operating profit.

Consensus analyst estimates come from a single data provider, with update dates varying by stock and unknown for the two Korean companies. If estimates were revised down after the November sell-off, the forward P/Es shown here will understate actual multiples. SK hynix's share count reflects issued shares after its July capital raise and does not adjust for subsequent share buybacks.

The scenario inputs are the author's own; reasonable analysts could choose different numbers for peak duration, normalized earnings, multiples, or discount rates. In a market moving 10% in a single day, reference-date prices become stale almost immediately. The figures in this article are meant to clarify what the market was pricing in as of November 11, 2026.
