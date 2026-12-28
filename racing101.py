"""Gulf South Drags — Racing 101 permanent resource hub & guides.

Generates four permanent pages integrated into build.py:
  1. /racing-101/                                 (Hub page + existing First Time guide)
  2. /racing-101/how-to-read-a-time-slip/         (Interactive illustrated time slip)
  3. /racing-101/how-bracket-racing-works/        (Interactive two-car bracket simulator)
  4. /racing-101/parents-guide-junior-drag-racing/ (Parent's guide + Gulf South tracks)

Preserves the existing /news/first-time-at-the-drag-strip/ URL verbatim.
Stdlib only — zero external dependencies.
"""

RACING_101_UPDATED = "2026-12-27"

RACING_101_TOOLS_SCRIPT = '<script defer src="/assets/racing-101-tools.js?v=20261227-r101-v4"></script>'

RACING_101_RESOURCES = [
    {
        "slug": "first-time-at-the-drag-strip",
        "url": "/news/first-time-at-the-drag-strip/",
        "badge": "Spectator & First Visit",
        "title": "First Time at the Drag Strip",
        "summary": "What to bring, how the Christmas tree works, pit etiquette, and how to confirm track schedules before driving out.",
        "cta": "Read first-visit guide",
        "kind": "existing_article",
    },
    {
        "slug": "how-to-read-a-time-slip",
        "url": "/racing-101/how-to-read-a-time-slip/",
        "badge": "Interactive Tool",
        "title": "How to Read a Drag Racing Time Slip",
        "summary": "Explore an interactive 1/4-mile and 1/8-mile thermal time slip line by line — reaction time, 60-foot, 330-foot, ET, MPH, and why the faster car sometimes loses.",
        "cta": "Explore the time slip",
        "kind": "page",
    },
    {
        "slug": "how-bracket-racing-works",
        "url": "/racing-101/how-bracket-racing-works/",
        "badge": "Interactive Simulator",
        "title": "How Bracket Racing Works",
        "summary": "Adjust dial-ins, reaction times, and run times in a live two-car simulator to see handicaps, holeshots, breakouts, red lights, and winning margins in plain English.",
        "cta": "Launch bracket simulator",
        "kind": "page",
    },
    {
        "slug": "parents-guide-junior-drag-racing",
        "url": "/racing-101/parents-guide-junior-drag-racing/",
        "badge": "Family & Youth Guide",
        "title": "A Parent's Guide to Junior Drag Racing",
        "summary": "NHRA and IHRA age classes, ET limits, safety gear, realistic cost categories, questions to ask before buying, and where juniors race across the Gulf South.",
        "cta": "Read parent's guide",
        "kind": "page",
    },
]

RACING_101_PAGE_URLS = [
    ("/racing-101/", RACING_101_UPDATED, "0.9"),
    ("/racing-101/how-to-read-a-time-slip/", RACING_101_UPDATED, "0.8"),
    ("/racing-101/how-bracket-racing-works/", RACING_101_UPDATED, "0.8"),
    ("/racing-101/parents-guide-junior-drag-racing/", RACING_101_UPDATED, "0.8"),
]


def _card_html(item, e):
    return (
        f'<a class="r101-card" href="{e(item["url"])}">'
        f'<span class="r101-badge">{e(item["badge"])}</span>'
        f'<h3 class="r101-card-title">{e(item["title"])}</h3>'
        f'<p class="r101-card-summary">{e(item["summary"])}</p>'
        f'<span class="r101-card-cta">{e(item["cta"])} &rarr;</span>'
        f'</a>'
    )


def active_resources(published_slugs):
    """Return Racing 101 cards, filtering existing_article items to published slugs only."""
    return [
        item for item in RACING_101_RESOURCES
        if item["kind"] != "existing_article" or item["slug"] in published_slugs
    ]


def racing_101_homepage_section(e, published_slugs):
    """Prominent homepage Racing 101 hub block featuring all active core resources."""
    cards = "".join(_card_html(item, e) for item in active_resources(published_slugs))
    return f"""
<section class="section home-section alt wrap r101-home" id="racing-101">
<div class="home-section-head">
<span class="r101-eyebrow">Racing 101 Resource Hub</span>
<h2>New to the strip &mdash; or sharpening your bracket game?</h2>
<p class="home-section-sub">Plain-English guides and interactive tools built for Gulf South fans, first-time visitors, bracket racers, and Junior Dragster families.</p>
</div>
<div class="r101-grid">{cards}</div>
<p class="r101-home-more"><a class="btn" href="/racing-101/">Explore the Racing 101 Hub &rarr;</a></p>
</section>
"""


def _other_resources_html(current_url, e, published_slugs):
    cards = "".join(
        _card_html(item, e) for item in active_resources(published_slugs) if item["url"] != current_url
    )
    return (
        '<section class="section r101-related">'
        '<h2>More in Racing 101</h2>'
        f'<div class="r101-grid r101-grid-3">{cards}</div>'
        '</section>'
    )


def _sources_box(sources, note, e):
    items = "".join(
        f'<li><a href="{e(url)}" rel="noopener">{e(label)}</a></li>'
        for label, url in sources
    )
    return (
        '<section class="section feature-sources">'
        '<h2>Authoritative Sources &amp; Rule References</h2>'
        f'<ul>{items}</ul>'
        f'<p class="feature-sources-note">{e(note)}</p>'
        '</section>'
    )


def build_racing_101_hub(ctx):
    e = ctx["e"]
    base = ctx["base"]
    site = ctx["site"]
    pub = ctx["published_slugs"]
    res_list = active_resources(pub)
    cards = "".join(_card_html(item, e) for item in res_list)
    first_step = (
        '<li><strong>Before your first night out:</strong> Read <a href="/news/first-time-at-the-drag-strip/">First Time at the Drag Strip</a> for what to pack, hearing protection, and how to confirm schedules before you drive.</li>'
        if "first-time-at-the-drag-strip" in pub
        else ""
    )

    collection = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Racing 101 — Drag Racing Guides & Interactive Tools",
        "url": f"{base}/racing-101/",
        "description": (
            "Plain-English drag racing guides and interactive tools from Gulf South Drags: "
            "first-time visitor guide, interactive time slip reader, bracket racing simulator, "
            "and a parent's guide to Junior Drag Racing."
        ),
        "inLanguage": "en-US",
    }
    itemlist = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "Gulf South Drags Racing 101 Resources",
        "numberOfItems": len(res_list),
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": i,
                "name": r["title"],
                "url": base + r["url"],
            }
            for i, r in enumerate(res_list, 1)
        ],
    }
    bc = ctx["crumbs"]([("Gulf South Drags", "/"), ("Racing 101", "/racing-101/")])

    return ctx["head"](
        f'Racing 101: Drag Racing Guides & Interactive Tools — {site["name"]}',
        "Learn how drag racing works with interactive tools and verified guides: reading a time slip, bracket racing math, first-time strip tips, and Junior Drag Racing for parents.",
        "/racing-101/",
        [collection, itemlist, bc],
        RACING_101_UPDATED,
        og_image=f"{base}/assets/racing-101-first-time-drag-strip-og.jpg",
        og_image_alt="Gulf South Drags — Racing 101 Resource Hub",
        og_image_width=1200,
        og_image_height=630,
    ) + f"""
<main class="wrap r101-page">
<a class="back" href="/">&larr; Gulf South Drags</a>
<section class="tow-web-hero r101-hero">
<div class="tow-web-hero-copy">
<span class="tow-report-kicker">GSD Racing 101 &middot; Permanent Resource Hub</span>
<h1>Racing 101</h1>
<p>Clear, verified drag racing guides and hands-on interactive tools built for fans, first-time spectators, bracket racers, and Junior Dragster families across Mississippi, Louisiana, and Alabama.</p>
<p class="tow-report-meta">Updated {ctx["nice_date"](RACING_101_UPDATED)} &middot; Rules verified against NHRA &amp; IHRA documentation</p>
</div>
</section>

<section class="section">
<div class="home-section-head">
<h2>Start Learning</h2>
<p class="home-section-sub">Pick a guide or open one of our interactive tools below. Everything runs right in your browser with zero signups required.</p>
</div>
<div class="r101-grid">{cards}</div>
</section>

<section class="section r101-path">
<h2>Recommended Path for Beginners</h2>
<ol class="r101-steps">
{first_step}
<li><strong>At the fence or in the staging lanes:</strong> Open <a href="/racing-101/how-to-read-a-time-slip/">How to Read a Drag Racing Time Slip</a> to see what reaction time, 60-foot, ET, and MPH actually mean on a real slip.</li>
<li><strong>Understanding why the slower car leaves first:</strong> Test dial-ins, breakouts, holeshots, and red lights in <a href="/racing-101/how-bracket-racing-works/">How Bracket Racing Works</a>.</li>
<li><strong>Exploring youth motorsports:</strong> Review age limits, safety gear, and verified Gulf South tracks in <a href="/racing-101/parents-guide-junior-drag-racing/">A Parent&rsquo;s Guide to Junior Drag Racing</a>.</li>
</ol>
</section>

<section class="section r101-regional">
<h2>Ready to Watch or Race in the Gulf South?</h2>
<p>Before loading the car or driving out with the family, confirm which facilities are actually open and racing this weekend:</p>
<div class="r101-link-row">
<a class="btn" href="/drag-strips/mississippi/">Mississippi Tracks</a>
<a class="btn btn-ghost" href="/drag-strips/louisiana/">Louisiana Tracks</a>
<a class="btn btn-ghost" href="/drag-strips/alabama/">Alabama Tracks</a>
<a class="btn btn-ghost" href="/tow-report/">Weekend Tow Report</a>
</div>
</section>

{ctx["sponsor_placement"]("revmind", "racing-101-hub", "article")}
{ctx["founding_partner_slot"]()}
{ctx["tow_report_signup"]("racing-101-hub", compact=True)}
</main>
""" + ctx["foot"]


def build_time_slip_guide(ctx):
    e = ctx["e"]
    base = ctx["base"]
    site = ctx["site"]
    url = "/racing-101/how-to-read-a-time-slip/"

    faqs = [
        (
            "Is reaction time included in your elapsed time (ET)?",
            "No. Reaction time (R/T) measures the time between the green light illuminating and your front tires clearing the starting-line stage beam. Elapsed time (ET) starts only after your tires leave that beam and ends at the finish-line beam. Both numbers matter for winning a race, which is why a slower ET car can still win on a holeshot.",
        ),
        (
            "Why does a car with higher MPH sometimes lose the race?",
            "Trap speed (MPH) measures average speed through the final 66 feet of the track and mainly reflects horsepower. It does not tell you who left the starting line first, who hooked up better in the first 60 feet, or who broke out under a bracket dial-in. A quicker launch or better reaction time regularly beats higher top-end MPH.",
        ),
        (
            "What is a perfect reaction time on a drag racing time slip?",
            "Under modern NHRA and IHRA timing systems, 0.000 seconds is a mathematically perfect reaction time. Anything positive (such as 0.014) is a clean start; any negative number (such as -0.014) means the driver left before the green light and committed a red-light foul.",
        ),
        (
            "What is the difference between a 1/8-mile and 1/4-mile time slip?",
            "A 1/8-mile time slip ends at 660 feet (showing Dial-In, R/T, 60-foot, 330-foot, 1/8 ET, and 1/8 MPH). A 1/4-mile time slip continues past 660 feet to include 1,000-foot ET plus 1/4-mile (1,320-foot) ET and trap speed. Exact slip formatting varies by timing system manufacturer and host track.",
        ),
        (
            "What does MOV mean at the bottom of a time slip?",
            "MOV stands for Margin of Victory — the time difference between the winning car and the losing car crossing the finish line. In bracket racing, the slip may instead indicate a breakout or red-light foul if a rule infraction decided the round.",
        ),
    ]
    faq_html, faq_schema = ctx["faq_block"](faqs)

    article = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": "How to Read a Drag Racing Time Slip: Interactive Guide & Breakdown",
        "description": "Learn how to read every line on a drag racing time slip — reaction time, 60-foot, 330-foot, 1/8-mile and 1/4-mile ET, MPH, and why the faster car sometimes loses.",
        "datePublished": RACING_101_UPDATED,
        "dateModified": RACING_101_UPDATED,
        "author": {"@type": "Organization", "name": site["name"]},
        "publisher": {"@type": "Organization", "name": site["name"]},
        "image": f"{base}/assets/racing-101-first-time-drag-strip-og.jpg",
        "mainEntityOfPage": base + url,
        "articleSection": "Racing 101",
    }
    bc = ctx["crumbs"]([
        ("Gulf South Drags", "/"),
        ("Racing 101", "/racing-101/"),
        ("How to Read a Drag Racing Time Slip", url),
    ])

    sources = [
        ("NHRA — Drag Racing Basics & Timing", "https://www.nhra.com/nhra101"),
        ("IHRA — Official Competition & Timing Resources", "https://www.ihra.com/"),
    ]

    return ctx["head"](
        f'How to Read a Drag Racing Time Slip (Interactive Guide) — {site["name"]}',
        "Explore an interactive drag racing time slip for 1/4-mile and 1/8-mile tracks. Learn reaction time, 60-foot, 330-foot, ET, MPH, holeshots, and why the faster car sometimes loses.",
        url,
        [article, bc, faq_schema],
        RACING_101_UPDATED,
        og_type="article",
        og_image=f"{base}/assets/racing-101-first-time-drag-strip-og.jpg",
        og_image_alt="Interactive Drag Racing Time Slip Guide — Gulf South Drags",
        og_image_width=1200,
        og_image_height=630,
        published_time=RACING_101_UPDATED,
        extra_head=RACING_101_TOOLS_SCRIPT,
    ) + f"""
<main class="wrap tow-report-page r101-page">
<a class="back" href="/racing-101/">&larr; Racing 101 Hub</a>
<section class="tow-web-hero r101-hero">
<div class="tow-web-hero-copy">
<span class="tow-report-kicker">GSD Racing 101 &middot; Interactive Guide</span>
<h1>How to Read a Drag Racing Time Slip</h1>
<p>Every pass down a drag strip produces a thermal receipt packed with thousandth-of-a-second timing data. Tap any scenario or line on the interactive slip below to see what each number measures &mdash; and why the quicker or faster car does not always win.</p>
<p class="tow-report-meta">Published {ctx["nice_date"](RACING_101_UPDATED)} &middot; Covers 1/8-mile &amp; 1/4-mile timing</p>
</div>
</section>

<section class="section r101-tool-shell" data-timeslip-app aria-label="Interactive Drag Racing Time Slip Explorer">
<div class="r101-tool-bar">
<div class="r101-toggle-group" role="group" aria-label="Track distance">
<button type="button" class="r101-pill is-active" data-slip-dist="quarter" aria-pressed="true">1/4-Mile (1,320 ft)</button>
<button type="button" class="r101-pill" data-slip-dist="eighth" aria-pressed="false">1/8-Mile (660 ft)</button>
</div>
<div class="r101-scenario-bar" role="group" aria-label="Race outcome scenarios">
<button type="button" class="r101-chip is-active" data-slip-scenario="holeshot" aria-pressed="true">Holeshot Win</button>
<button type="button" class="r101-chip" data-slip-scenario="headsup" aria-pressed="false">Heads-Up Win</button>
<button type="button" class="r101-chip" data-slip-scenario="bracket" aria-pressed="false">Bracket Win</button>
<button type="button" class="r101-chip" data-slip-scenario="breakout" aria-pressed="false">Breakout Loss</button>
<button type="button" class="r101-chip" data-slip-scenario="redlight" aria-pressed="false">Red-Light Foul</button>
</div>
</div>

<div class="timeslip-layout">
<div class="timeslip-paper" aria-label="Illustrated drag racing time slip">
<div class="slip-header">
<span class="slip-track">GULF SOUTH DRAGS &middot; SAMPLE SLIP</span>
<span class="slip-meta" data-slip-meta>1/4-MILE (1,320 FT) &middot; HOLESHOT WIN (FASTER CAR LOSES)</span>
</div>
<div class="slip-lanes">
<div class="slip-lane-col">
<strong data-slip-left-car>LEFT #412</strong>
<span class="slip-win-stamp" data-slip-left-win>*** WINNER ***</span>
</div>
<div class="slip-lane-col slip-lane-right">
<strong data-slip-right-car>RIGHT #708</strong>
<span class="slip-win-stamp" data-slip-right-win hidden>*** WINNER ***</span>
</div>
</div>
<div class="slip-rows" data-slip-rows>
<noscript><p>Enable JavaScript to interactively inspect each line and switch race scenarios.</p></noscript>
</div>
<p class="slip-tap-hint">Tap any line above to inspect what that timing beam measures.</p>
</div>

<div class="timeslip-inspector">
<div class="r101-outcome-card">
<span class="r101-badge" data-slip-badge>Why the faster car lost</span>
<h3>What Happened on This Pass</h3>
<p data-slip-summary>Right Lane ran a quicker ET and higher trap speed, yet Left Lane turned on the win light because of a sharper reaction time at the starting line.</p>
</div>
<div class="r101-inspector-card" aria-live="polite">
<span class="r101-eyebrow">Selected Line Breakdown</span>
<h3 data-insp-title>Reaction Time (R/T)</h3>
<p class="r101-insp-vals" data-insp-values>Left Lane: 0.014 | Right Lane: 0.076</p>
<p><strong>What it measures:</strong> <span data-insp-what>Elapsed time from the green light turning on until the front tires roll out of the starting-line stage beam.</span></p>
<p><strong>Why it matters:</strong> <span data-insp-why>0.000 is mathematically perfect. Reaction time is not part of ET — it determines who leaves the line first.</span></p>
</div>
</div>
</div>
</section>

<section class="section prose r101-prose">
<h2>Every Line on a Drag Racing Time Slip, Explained</h2>
<p>Drag strips use infrared light beams spaced down the track to measure every stage of a pass down to thousandths (and on many systems ten-thousandths) of a second. While printed slip layouts differ slightly depending on whether a track uses Compulink, Portatree, or AccuTime hardware, the core timing measurements are universal across NHRA, IHRA, and independent strips.</p>

<h3>1. Reaction Time (R/T)</h3>
<p>Reaction time measures how quickly the driver leaves after the green light turns on &mdash; specifically, the elapsed time from green illumination until the front tires roll out of the starting-line stage beam. Under modern NHRA and IHRA timing conventions, <code>0.000</code> is a mathematically perfect start. A negative number (such as <code>-0.014</code>) means the car broke the beam early and triggered a red-light foul. Critically, <strong>reaction time is not included in your car&rsquo;s Elapsed Time (ET)</strong>.</p>

<h3>2. 60-Foot Time (60&rsquo;)</h3>
<p>The 60-foot clock measures how long the car took to cover the first 60 feet from the starting line. Racers treat the 60-foot mark as the most honest readout of traction, tire prep, clutch or torque-converter tuning, and suspension launch. Because early momentum compounds all the way down the track, losing a tenth of a second at 60 feet often costs a tenth and a half or more by the quarter-mile finish line.</p>

<h3>3. 330-Foot Time (330&rsquo;)</h3>
<p>At 330 feet &mdash; halfway to the 1/8-mile beam &mdash; the timing system records how cleanly the car transitions out of its launch and pulls through its early gears. If a car posts a strong 60-foot time but slows down between 60 and 330 feet, drivers look at wheelspin past the launch pad, shift points, or early fuel delivery.</p>

<h3>4. 1/8-Mile ET &amp; MPH (660 Feet)</h3>
<p>At 660 feet, the timing beams capture both elapsed time and an intermediate speed trap. Across the Gulf South, several active facilities &mdash; including <a href="/tracks/holiday-raceway/">Holiday Raceway</a>, <a href="/tracks/i-22-motorsports-park/">I-22 Motorsports Park</a>, <a href="/tracks/baileyton-goodtime-dragstrip/">Baileyton Goodtime Dragstrip</a>, and <a href="/tracks/twin-city-raceway/">Twin City Raceway</a> &mdash; run 1/8-mile racing exclusively, so 660 feet is the finish line. On 1/4-mile passes (such as <a href="/tracks/gulfport-dragway/">Gulfport Dragway</a>, <a href="/tracks/swamp-bottom-dragstrip/">Swamp Bottom Dragstrip</a>, <a href="/tracks/no-problem-raceway/">No Problem Raceway Park</a>, and <a href="/tracks/montgomery-international-dragway/">Montgomery International Dragway</a>), the 1/8-mile split tells you how strong the car was at halfway.</p>

<h3>5. 1,000-Foot Split &amp; 1/4-Mile ET (1,320 Feet)</h3>
<p>On a quarter-mile time slip, the 1,000-foot beam provides a late-track checkpoint before the 1,320-foot finish line. Your final <strong>Elapsed Time (ET)</strong> is the total duration from the instant your front tires cleared the starting-line stage beam until you broke the finish-line beam. Lower ET means a quicker pass.</p>

<h3>6. Trap Speed (MPH)</h3>
<p>MPH is not your instantaneous peak speed &mdash; it is your average speed calculated through a short timing trap (commonly the final 66 feet) ending at the finish line. Trap speed is a strong indicator of horsepower and aerodynamic pull, whereas ET reflects the whole package of traction, gearing, and acceleration.</p>

<h2>Why the Faster Car Sometimes Loses</h2>
<p>One of the most common points of confusion for first-time spectators is watching the scoreboard show a quicker ET or higher MPH in the losing lane. In drag racing, four everyday situations let the &ldquo;slower&rdquo; car turn on the win light:</p>
<ul>
<li><strong>Holeshot victory:</strong> Because ET does not include reaction time, the car that crosses the finish line first in a heads-up race is the one with the lower <em>total time</em> (<code>Reaction Time + ET</code>). In our interactive Holeshot example above, Left Lane ran <code>11.420</code> vs. Right Lane&rsquo;s <code>11.380</code>, but Left&rsquo;s <code>0.014</code> start beat Right&rsquo;s <code>0.076</code> start by <code>0.062</code> seconds &mdash; winning at the stripe by <code>0.022</code> seconds.</li>
<li><strong>High MPH with poor traction:</strong> A powerful car can spin its tires off the line, lose half a second in the first 60 feet, and still charge past 125 MPH at the top end while finishing behind a car with lower horsepower that hooked up cleanly.</li>
<li><strong>Bracket breakout:</strong> In handicap bracket racing, running quicker than your declared dial-in is a breakout foul. The faster car can cross the stripe first visually and still lose if it ran under its own number while the opponent stayed above theirs. Try this live in our <a href="/racing-101/how-bracket-racing-works/">Bracket Racing Simulator</a>.</li>
<li><strong>Red-light foul:</strong> Leaving even <code>0.001</code> second before the green light hands an automatic loss to the offending lane, no matter how quick or fast the pass looks down-track.</li>
</ul>

<div class="r101-callout">
<strong>Track-Specific Note:</strong> Individual tracks vary in whether they print incremental splits to three or four decimal places, whether left/right lanes are labeled with car numbers or dial-ins, and whether specific bracket events run 1/8-mile on a 1/4-mile facility. Always confirm the event distance and class rules at the host track.
</div>
</section>

{faq_html}
{_sources_box(sources, "Timing beam standards and definitions are cross-checked against published NHRA and IHRA drag racing competition resources. Exact time slip printout layouts vary by timing system vendor and host facility.", e)}
{_other_resources_html(url, e, ctx["published_slugs"])}
{ctx["sponsor_placement"]("revmind", "racing-101-time-slip", "article")}
{ctx["founding_partner_slot"]()}
{ctx["tow_report_signup"]("racing-101-time-slip", compact=True)}
</main>
""" + ctx["foot"]


def build_bracket_racing_guide(ctx):
    e = ctx["e"]
    base = ctx["base"]
    site = ctx["site"]
    url = "/racing-101/how-bracket-racing-works/"

    faqs = [
        (
            "How does the handicap head start work in bracket racing?",
            "Before each elimination round, both drivers submit a predicted elapsed time called a dial-in. The timing system subtracts the quicker dial-in from the slower dial-in and turns on the slower car's green light earlier by that exact difference. If both drivers leave with identical reaction times and run their exact dial-ins, they reach the finish line dead even.",
        ),
        (
            "What happens if both cars break out in bracket racing?",
            "In a double breakout (both cars run quicker than their dial-ins with clean green-light starts), the driver who breaks out by the smaller margin wins. For example, running 0.010 under your dial-in beats an opponent who ran 0.040 under theirs.",
        ),
        (
            "What happens if one driver red-lights and the other driver breaks out?",
            "The driver who red-lights loses. Leaving the starting line before the green bulb lights up is a foul start that happens first, so the red-lighting driver loses the round even if their opponent later runs quicker than their dial-in (breaks out) down-track, as long as the opponent makes a legal pass without a safety violation such as crossing the centerline.",
        ),
        (
            "What happens when both drivers red-light in a bracket race?",
            "Rules depend on the host track's timing software. Under traditional 'first red' rules, the slower car's tree drops first so the first driver to foul chronologically loses. Under Compulink's TruSTART ('worst red') system, the driver with the larger negative reaction time loses regardless of who left first. Always confirm which rule your track runs.",
        ),
        (
            "What is the difference between a Sportsman tree and a Pro tree?",
            "A Sportsman (full) tree — standard in most bracket racing — flashes the three amber bulbs sequentially top-to-bottom at 0.500-second intervals before green. A Pro tree flashes all three amber bulbs simultaneously with a 0.400-second delay to green.",
        ),
    ]
    faq_html, faq_schema = ctx["faq_block"](faqs)

    article = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": "How Bracket Racing Works: Interactive Two-Car Race Simulator & Rules Guide",
        "description": "Learn bracket racing dial-ins, handicaps, holeshots, breakouts, double breakouts, and red lights with an interactive two-car simulator and plain-English explanations.",
        "datePublished": RACING_101_UPDATED,
        "dateModified": RACING_101_UPDATED,
        "author": {"@type": "Organization", "name": site["name"]},
        "publisher": {"@type": "Organization", "name": site["name"]},
        "image": f"{base}/assets/racing-101-first-time-drag-strip-og.jpg",
        "mainEntityOfPage": base + url,
        "articleSection": "Racing 101",
    }
    bc = ctx["crumbs"]([
        ("Gulf South Drags", "/"),
        ("Racing 101", "/racing-101/"),
        ("How Bracket Racing Works", url),
    ])

    sources = [
        ("NHRA — Summit Racing E.T. Bracket Racing Overview", "https://www.nhra.com/nhra101"),
        ("IHRA — Sportsman & Bracket Racing Rules", "https://www.ihra.com/"),
    ]

    return ctx["head"](
        f'How Bracket Racing Works (Interactive Simulator) — {site["name"]}',
        "Test dial-ins, reaction times, handicaps, holeshots, breakouts, and red lights in our interactive two-car bracket racing simulator with plain-English race verdicts.",
        url,
        [article, bc, faq_schema],
        RACING_101_UPDATED,
        og_type="article",
        og_image=f"{base}/assets/racing-101-first-time-drag-strip-og.jpg",
        og_image_alt="Interactive Bracket Racing Simulator — Gulf South Drags",
        og_image_width=1200,
        og_image_height=630,
        published_time=RACING_101_UPDATED,
        extra_head=RACING_101_TOOLS_SCRIPT,
    ) + f"""
<main class="wrap tow-report-page r101-page">
<a class="back" href="/racing-101/">&larr; Racing 101 Hub</a>
<section class="tow-web-hero r101-hero">
<div class="tow-web-hero-copy">
<span class="tow-report-kicker">GSD Racing 101 &middot; Interactive Simulator</span>
<h1>How Bracket Racing Works</h1>
<p>Bracket racing lets a 14-second daily driver race a 9-second dragster on equal footing by rewarding precision and consistency over raw horsepower. Adjust dial-ins, reaction times, and elapsed times below to watch how every bracket outcome is decided.</p>
<p class="tow-report-meta">Published {ctx["nice_date"](RACING_101_UPDATED)} &middot; Includes Traditional &amp; TruSTART double-red toggle</p>
</div>
</section>

<section class="section r101-tool-shell" data-bracket-sim aria-label="Interactive Two-Car Bracket Race Simulator">
<div class="r101-tool-bar">
<div class="r101-scenario-bar" role="group" aria-label="Bracket race presets">
<button type="button" class="r101-chip is-active" data-bracket-preset="textbook">Textbook Finish</button>
<button type="button" class="r101-chip" data-bracket-preset="holeshot">Holeshot Win</button>
<button type="button" class="r101-chip" data-bracket-preset="breakout">Single Breakout</button>
<button type="button" class="r101-chip" data-bracket-preset="doubleBreakout">Double Breakout</button>
<button type="button" class="r101-chip" data-bracket-preset="redLight">Red-Light Foul</button>
<button type="button" class="r101-chip" data-bracket-preset="doubleRed">Double Red Light</button>
</div>
<div class="r101-toggle-group" role="group" aria-label="Double red-light track rule">
<button type="button" class="r101-pill is-active" data-red-rule="first" aria-pressed="true">First Red (Traditional)</button>
<button type="button" class="r101-pill" data-red-rule="worst" aria-pressed="false">Worst Red (TruSTART)</button>
</div>
</div>

<div class="sim-broadcast" aria-label="Broadcast-style two-lane drag strip simulator">
<div class="sim-hud">
<div class="sim-hud-left">
<span class="sim-phase-pill" data-bs-phase>FINAL</span>
<span class="sim-tree-spec">SPORTSMAN &middot; 0.500s TREE</span>
</div>
<div class="sim-hud-center">
<span class="sim-clock-label">CLOCK</span>
<span class="sim-clock-led" data-bs-clock>0.000s</span>
<span class="sim-hdcp-pill" data-bs-hdcp-pill>LEFT +1.70s</span>
</div>
<div class="sim-hud-right">
<button type="button" class="sim-audio-btn is-active" data-sim-audio aria-pressed="true" aria-label="Toggle realistic track sound"><span class="sim-audio-dot" aria-hidden="true"></span><span data-sim-audio-label>Sound: On</span></button>
<div class="sim-speed-group" role="group" aria-label="Replay speed">
<button type="button" class="sim-speed-btn is-active" data-sim-speed="1" aria-pressed="true">1&times; Broadcast</button>
<button type="button" class="sim-speed-btn" data-sim-speed="0.4" aria-pressed="false">0.4&times; Slow-Mo</button>
</div>
<button type="button" class="btn sim-run-btn" data-bracket-replay>Stage &amp; Run</button>
</div>
</div>

<div class="sim-arena">
<div class="sim-tree-tower" aria-label="Dual-lane starting line Christmas tree">
<div class="sim-tree-col" data-tree-col="left">
<span class="sim-tree-col-lbl">L</span>
<span class="sim-bulb sim-bulb-pre" data-bulb="left-pre" title="Left Pre-Stage"></span>
<span class="sim-bulb sim-bulb-stg" data-bulb="left-stg" title="Left Stage"></span>
<span class="sim-bulb sim-bulb-amb" data-bulb="left-a1" title="Left Amber 1"></span>
<span class="sim-bulb sim-bulb-amb" data-bulb="left-a2" title="Left Amber 2"></span>
<span class="sim-bulb sim-bulb-amb" data-bulb="left-a3" title="Left Amber 3"></span>
<span class="sim-bulb sim-bulb-grn" data-bulb="left-grn" title="Left Green"></span>
<span class="sim-bulb sim-bulb-red" data-bulb="left-red" title="Left Red Foul"></span>
</div>
<div class="sim-tree-spine" aria-hidden="true"></div>
<div class="sim-tree-col" data-tree-col="right">
<span class="sim-tree-col-lbl">R</span>
<span class="sim-bulb sim-bulb-pre" data-bulb="right-pre" title="Right Pre-Stage"></span>
<span class="sim-bulb sim-bulb-stg" data-bulb="right-stg" title="Right Stage"></span>
<span class="sim-bulb sim-bulb-amb" data-bulb="right-a1" title="Right Amber 1"></span>
<span class="sim-bulb sim-bulb-amb" data-bulb="right-a2" title="Right Amber 2"></span>
<span class="sim-bulb sim-bulb-amb" data-bulb="right-a3" title="Right Amber 3"></span>
<span class="sim-bulb sim-bulb-grn" data-bulb="right-grn" title="Right Green"></span>
<span class="sim-bulb sim-bulb-red" data-bulb="right-red" title="Right Red Foul"></span>
</div>
</div>

<div class="sim-strip">
<div class="sim-wall sim-wall-top" aria-hidden="true"></div>
<div class="sim-distance-marks" aria-hidden="true">
<span class="sim-mark sim-mark-start">START</span>
<span class="sim-mark sim-mark-60">60&prime;</span>
<span class="sim-mark sim-mark-330">330&prime;</span>
<span class="sim-mark sim-mark-eighth">1/8</span>
<span class="sim-mark sim-mark-finish">FINISH</span>
</div>

<div class="sim-track-lane sim-track-left" data-track-lane="left">
<div class="sim-groove" aria-hidden="true"></div>
<span class="sim-lane-watermark" aria-hidden="true">LEFT LANE &middot; DOOR CAR</span>
<span class="sim-beam sim-beam-start" aria-hidden="true"></span>
<span class="sim-beam sim-beam-finish" aria-hidden="true"></span>
<div class="sim-car-wrap sim-car-wrap-left" data-car="left" aria-hidden="true">
<span class="sim-launch-smoke" data-smoke="left"></span>
<svg class="sim-car-svg" viewBox="0 0 116 44" xmlns="http://www.w3.org/2000/svg" focusable="false">
<defs>
<linearGradient id="gsdDoorBody" x1="0" y1="0" x2="1" y2="0">
<stop offset="0%" stop-color="#c2490c"/>
<stop offset="52%" stop-color="#f26b1d"/>
<stop offset="100%" stop-color="#ff8c42"/>
</linearGradient>
<linearGradient id="gsdGlass" x1="0" y1="0" x2="1" y2="0">
<stop offset="0%" stop-color="#111921"/>
<stop offset="50%" stop-color="#2c3e4f"/>
<stop offset="100%" stop-color="#141e27"/>
</linearGradient>
</defs>
<ellipse cx="111" cy="11" rx="7" ry="3.5" fill="#fff3c4" opacity="0.28"/>
<ellipse cx="111" cy="33" rx="7" ry="3.5" fill="#fff3c4" opacity="0.28"/>
<rect x="19" y="2" width="22" height="7" rx="3" fill="#0c0f12" stroke="#2c333a" stroke-width="0.8"/>
<rect x="19" y="35" width="22" height="7" rx="3" fill="#0c0f12" stroke="#2c333a" stroke-width="0.8"/>
<rect x="78" y="4" width="16" height="5" rx="2.2" fill="#0c0f12" stroke="#2c333a" stroke-width="0.8"/>
<rect x="78" y="35" width="16" height="5" rx="2.2" fill="#0c0f12" stroke="#2c333a" stroke-width="0.8"/>
<path d="M9,9 C14,6 24,5 36,6 L82,6 C98,6 108,9 112,15 L112,29 C108,35 98,38 82,38 L36,38 C24,39 14,38 9,35 Z" fill="url(#gsdDoorBody)" stroke="#1a1f24" stroke-width="1"/>
<rect x="4" y="8" width="6" height="28" rx="1.5" fill="#1b2229" stroke="#3b4652" stroke-width="0.8"/>
<rect x="12" y="17.5" width="96" height="3" fill="#181e24" opacity="0.55"/>
<rect x="12" y="23.5" width="96" height="3" fill="#181e24" opacity="0.55"/>
<path d="M68,14 L99,15.5 L99,28.5 L68,30 Z" fill="#d45612" stroke="#7d2c05" stroke-width="0.7"/>
<path d="M66,18 L73,18.5 L73,25.5 L66,26 Z" fill="#14181c"/>
<path d="M31,11 L57,10.5 L66,14 L66,30 L57,33.5 L31,33 Z" fill="url(#gsdGlass)" stroke="#0d1217" stroke-width="0.9"/>
<path d="M35,13.5 L53,13.5 L53,30.5 L35,30.5 Z" fill="#212932" opacity="0.82"/>
<line x1="11" y1="11" x2="11" y2="17" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round"/>
<line x1="11" y1="27" x2="11" y2="33" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round"/>
<line x1="110" y1="12" x2="110" y2="17" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/>
<line x1="110" y1="27" x2="110" y2="32" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/>
</svg>
</div>
</div>

<div class="sim-center-line" aria-hidden="true"></div>

<div class="sim-track-lane sim-track-right" data-track-lane="right">
<div class="sim-groove" aria-hidden="true"></div>
<span class="sim-lane-watermark" aria-hidden="true">RIGHT LANE &middot; DRAGSTER</span>
<span class="sim-beam sim-beam-start" aria-hidden="true"></span>
<span class="sim-beam sim-beam-finish" aria-hidden="true"></span>
<div class="sim-car-wrap sim-car-wrap-right" data-car="right" aria-hidden="true">
<span class="sim-launch-smoke" data-smoke="right"></span>
<svg class="sim-car-svg sim-car-svg-dragster" viewBox="0 0 132 44" xmlns="http://www.w3.org/2000/svg" focusable="false">
<defs>
<linearGradient id="gsdDragBody" x1="0" y1="0" x2="1" y2="0">
<stop offset="0%" stop-color="#0b4a91"/>
<stop offset="55%" stop-color="#2c82dc"/>
<stop offset="100%" stop-color="#76b8f5"/>
</linearGradient>
</defs>
<rect x="13" y="1.5" width="23" height="9.5" rx="3.5" fill="#0b0e11" stroke="#313942" stroke-width="0.9"/>
<rect x="13" y="33" width="23" height="9.5" rx="3.5" fill="#0b0e11" stroke="#313942" stroke-width="0.9"/>
<line x1="108" y1="8" x2="108" y2="36" stroke="#8ea0ae" stroke-width="1.6"/>
<rect x="100" y="5.5" width="14" height="3.2" rx="1.4" fill="#0c0f12" stroke="#475569" stroke-width="0.7"/>
<rect x="100" y="35.3" width="14" height="3.2" rx="1.4" fill="#0c0f12" stroke="#475569" stroke-width="0.7"/>
<rect x="3" y="6" width="8.5" height="32" rx="1.5" fill="#182028" stroke="#60a5fa" stroke-width="0.9"/>
<line x1="11.5" y1="15" x2="21" y2="17" stroke="#64748b" stroke-width="1.4"/>
<line x1="11.5" y1="29" x2="21" y2="27" stroke="#64748b" stroke-width="1.4"/>
<path d="M18,12 L42,12 L74,15.5 L128,20.2 C130.5,20.8 130.5,23.2 128,23.8 L74,28.5 L42,32 L18,32 Z" fill="url(#gsdDragBody)" stroke="#0d1926" stroke-width="0.9"/>
<rect x="22" y="16" width="17" height="12" rx="2" fill="#202933" stroke="#94a3b8" stroke-width="0.7"/>
<line x1="25" y1="14" x2="36" y2="14" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="2 2"/>
<line x1="25" y1="30" x2="36" y2="30" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="2 2"/>
<rect x="44" y="16.2" width="22" height="11.6" rx="5.5" fill="#10161d" stroke="#93c5fd" stroke-width="0.9"/>
<circle cx="52" cy="22" r="4.2" fill="#f8fafc" stroke="#1e293b" stroke-width="0.8"/>
<rect x="54.2" y="20" width="2.4" height="4" rx="1" fill="#0f172a"/>
<line x1="72" y1="22" x2="122" y2="22" stroke="#e0f2fe" stroke-width="1.2" opacity="0.65"/>
</svg>
</div>
</div>

<div class="sim-wall sim-wall-bottom" aria-hidden="true"></div>
</div>
</div>

<div class="sim-scoreboards" aria-label="Illuminated finish-line scoreboards">
<div class="sim-board" data-board="left">
<div class="sim-board-top">
<span class="sim-board-lane sim-board-lane-left">LEFT LANE</span>
<span class="sim-win-beacon" data-win-beacon="left" aria-label="Left lane win light">WIN</span>
</div>
<div class="sim-board-digits">
<div class="sim-led-cell"><span>DIAL</span><b class="sim-led" data-sb-dial="left">12.50</b></div>
<div class="sim-led-cell"><span>R/T</span><b class="sim-led" data-sb-rt="left">.022</b></div>
<div class="sim-led-cell"><span>ET</span><b class="sim-led sim-led-et" data-sb-et="left">12.520</b></div>
</div>
<div class="sim-board-foot">
<span class="sim-board-status" data-board-status="left">CLEAN RUN</span>
</div>
</div>

<div class="sim-board" data-board="right">
<div class="sim-board-top">
<span class="sim-board-lane sim-board-lane-right">RIGHT LANE</span>
<span class="sim-win-beacon" data-win-beacon="right" aria-label="Right lane win light">WIN</span>
</div>
<div class="sim-board-digits">
<div class="sim-led-cell"><span>DIAL</span><b class="sim-led" data-sb-dial="right">10.80</b></div>
<div class="sim-led-cell"><span>R/T</span><b class="sim-led" data-sb-rt="right">.031</b></div>
<div class="sim-led-cell"><span>ET</span><b class="sim-led sim-led-et" data-sb-et="right">10.830</b></div>
</div>
<div class="sim-board-foot">
<span class="sim-board-status" data-board-status="right">CLEAN RUN</span>
</div>
</div>
</div>
</div>

<div class="sim-verdict" data-bs-verdict data-winner="left" aria-live="polite">
<h3 data-bs-headline>Left Lane Wins Cleanly</h3>
<p data-bs-explain>Adjust the sliders or choose any preset above to see how handicaps, holeshots, breakouts, and red lights decide the round.</p>
<div class="sim-metrics">
<div class="sim-metric"><span>Handicap Head Start</span><b data-bs-handicap>Left leaves 1.70s first</b></div>
<div class="sim-metric"><span>Left Lane Run</span><b data-bs-left-stat>+0.020 over dial</b></div>
<div class="sim-metric"><span>Right Lane Run</span><b data-bs-right-stat>+0.030 over dial</b></div>
<div class="sim-metric"><span>Winning Margin</span><b data-bs-mov>0.019s at stripe</b></div>
</div>
</div>

<div class="sim-controls-grid">
<fieldset class="sim-lane-card">
<legend>Left Lane Setup</legend>
<label for="bs-left-dial">Dial-In <output data-out="leftDial">12.50s</output></label>
<input id="bs-left-dial" type="range" min="6.00" max="16.00" step="0.01" value="12.50">

<label for="bs-left-rt">Reaction Time <small>(negative = red light)</small> <output data-out="leftRT">+0.022s</output></label>
<input id="bs-left-rt" type="range" min="-0.050" max="0.200" step="0.001" value="0.022">

<label for="bs-left-et">Actual Run ET <output data-out="leftET">12.52s</output></label>
<input id="bs-left-et" type="range" min="5.90" max="16.30" step="0.01" value="12.52">
</fieldset>

<fieldset class="sim-lane-card">
<legend>Right Lane Setup</legend>
<label for="bs-right-dial">Dial-In <output data-out="rightDial">10.80s</output></label>
<input id="bs-right-dial" type="range" min="6.00" max="16.00" step="0.01" value="10.80">

<label for="bs-right-rt">Reaction Time <small>(negative = red light)</small> <output data-out="rightRT">+0.031s</output></label>
<input id="bs-right-rt" type="range" min="-0.050" max="0.200" step="0.001" value="0.031">

<label for="bs-right-et">Actual Run ET <output data-out="rightET">10.83s</output></label>
<input id="bs-right-et" type="range" min="5.90" max="16.30" step="0.01" value="10.83">
</fieldset>
</div>
</section>

<section class="section prose r101-prose">
<h2>The Four Pillars of Bracket Racing</h2>

<h3>1. Dial-Ins &amp; the Handicap Tree</h3>
<p>Every driver makes time-trial passes before eliminations to see what elapsed time their car consistently runs under that day&rsquo;s weather and track prep. Before pulling to the starting line for eliminations, each driver submits a <strong>dial-in</strong> (usually written on the window in shoe polish or entered at the staging lanes). The tower calculates the difference between the two dial-ins and staggers the Christmas tree: the slower car gets its green light first, and the quicker car waits for the exact handicap gap before chasing it down.</p>

<h3>2. The Sportsman Tree vs. Pro Tree</h3>
<p>Most grassroots bracket classes use a <strong>Sportsman (full) tree</strong>, where the three yellow amber bulbs light sequentially top-to-bottom at <code>0.500-second</code> intervals before green. Heads-up and certain index classes instead use a <strong>Pro tree</strong>, where all three amber bulbs flash simultaneously <code>0.400 seconds</code> before green. Confirm which tree your class runs during time trials.</p>

<h3>3. The Breakout Rule (and Double Breakouts)</h3>
<p>Without a breakout rule, every driver could simply write a slow dial-in on the window to grab an unfair head start. Running quicker than your own dial-in is called <strong>breaking out</strong> and costs you the round when your opponent stays above their dial-in. If <em>both</em> drivers break out in the same round (a <strong>double breakout</strong>), the driver who stayed closer to their dial-in &mdash; breaking out by the smaller amount &mdash; wins.</p>

<h3>4. Red Light vs. Breakout &mdash; Who Loses?</h3>
<p>Leaving the starting line before your green bulb turns on triggers a <strong>red light</strong> (a foul start). If one driver red-lights and the other driver breaks out in the same race, <strong>the driver who red-lights loses</strong>. Because a red light happens first at the starting line, the race is already decided before the finish-line clocks are reached &mdash; so the other driver still advances even if they run quicker than their dial-in down-track (as long as they make a legal pass without a safety violation like crossing the centerline).</p>

<div class="r101-callout">
<strong>Track-Specific Rule Watch-Out:</strong> If <em>both</em> drivers red-light in a handicapped pair, tracks differ on who wins. Traditional bracket rules give the loss to the <strong>first car to leave early</strong> (typically the slower car, whose countdown finishes first). Many major bracket series and modern timing facilities instead use Compulink&rsquo;s <strong>TruSTART</strong> system, which gives the loss to the <strong>worst red light</strong> (the driver who jumped earliest before their own green light) regardless of who launched first. Try the <em>Double Red Light</em> preset above and toggle between <em>First Red</em> and <em>Worst Red</em> to see the winner flip. Track rules also vary on electronics (Box / Super Pro delay boxes vs. No-Box / Footbrake) and buybacks.
</div>

<h2>Connecting the Simulator to Your Time Slip</h2>
<p>In real competition, bracket racers evaluate their pass using their <strong>package</strong> &mdash; the sum of reaction time plus how far over their dial-in they ran (<code>R/T + (ET &minus; Dial-In)</code>). A <code>0.015</code> reaction time paired with running <code>0.010</code> over your dial produces a tough-to-beat <code>0.025</code> package. Want to see how all of those numbers appear on paper after a pass? Open our <a href="/racing-101/how-to-read-a-time-slip/">Interactive Time Slip Guide</a>.</p>
</section>

{faq_html}
{_sources_box(sources, "Bracket racing handicap, breakout, Sportsman/Pro tree, and TruSTART double-red rules are verified against published NHRA, IHRA, and standard track timing documentation. Always confirm local class rules (Box vs. No-Box, TruSTART vs. traditional red-light, and 1/8 vs. 1/4 mile) at the host track.", e)}
{_other_resources_html(url, e, ctx["published_slugs"])}
{ctx["sponsor_placement"]("revmind", "racing-101-bracket-racing", "article")}
{ctx["founding_partner_slot"]()}
{ctx["tow_report_signup"]("racing-101-bracket-racing", compact=True)}
</main>
""" + ctx["foot"]


def build_junior_drag_racing_guide(ctx):
    e = ctx["e"]
    base = ctx["base"]
    site = ctx["site"]
    url = "/racing-101/parents-guide-junior-drag-racing/"

    faqs = [
        (
            "How old does a child have to be to start Junior Drag Racing?",
            "Under the NHRA Summit Racing Jr. Drag Racing League, children can begin non-competitive single passes at age 5 (Trainee, 20.00 seconds or slower) and begin side-by-side competition at ages 6–7 (13.90 seconds or slower). IHRA's core license structure typically starts Beginner competition around ages 7–9 (with some local tracks offering age 5–6 beginner options). Always confirm the host track's sanctioning body and local age classes.",
        ),
        (
            "How fast do Junior Dragsters go?",
            "Junior Dragsters race over an 1/8-mile (660-foot) distance with strict age-based elapsed time limits. Entry-level 6–7 year olds in NHRA are capped at 13.90 seconds or slower, 8–9 at 11.90, 10–12 at 8.90, and 13–17 at 7.90 seconds (up to roughly 85 mph). IHRA also offers an Elite license for ages 16–17 running 7.50–7.90 seconds (up to 90 mph) with additional chassis, safety, and state driver's license requirements.",
        ),
        (
            "What safety gear is mandatory for a Junior Dragster driver?",
            "Both NHRA and IHRA require properly fitted SFI/Snell-rated safety equipment, including an approved full-face helmet with shield, SFI 38.1 head-and-neck restraint (or sanction-approved neck collar where permitted), SFI 16.1/16.2 5-point driver harness, SFI 3.2A/1 driving jacket, full-length non-nylon pants, non-nylon gloves, closed-toe shoes, and mandatory arm restraints.",
        ),
        (
            "How much does an NHRA Junior Drag Racing League license cost?",
            "Published NHRA Jr. Drag Racing League participant membership and license fees have been listed at roughly $34–$39 per year (or $19/year for non-driving members), though families should verify current annual dues directly on NHRA.com or IHRA.com before applying. Vehicle, safety gear, maintenance, and weekend travel are separate major budget items.",
        ),
        (
            "Where can kids race Junior Dragsters in Mississippi, Louisiana, and Alabama?",
            "Verified Gulf South tracks with Junior Dragster programs or events include Gulfport Dragway (MS), Swamp Bottom Dragstrip (MS, NHRA Member Track eligible for Summit Jr. Drag Racing League), Twin City Raceway (LA), No Problem Raceway Park (LA), Holiday Raceway (AL), Montgomery International Dragway (AL), and I-22 Motorsports Park (AL). Always verify each track's current season Jr. schedule directly before traveling.",
        ),
    ]
    faq_html, faq_schema = ctx["faq_block"](faqs)

    article = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": "A Parent's Guide to Junior Drag Racing in the Gulf South",
        "description": "What parents need to know before getting into Junior Dragster racing: NHRA and IHRA age classes, ET limits, mandatory safety gear, cost categories, questions to ask, and Gulf South tracks.",
        "datePublished": RACING_101_UPDATED,
        "dateModified": RACING_101_UPDATED,
        "author": {"@type": "Organization", "name": site["name"]},
        "publisher": {"@type": "Organization", "name": site["name"]},
        "image": f"{base}/assets/race-spotlight-jr-dragster-og.jpg",
        "mainEntityOfPage": base + url,
        "articleSection": "Racing 101",
    }
    bc = ctx["crumbs"]([
        ("Gulf South Drags", "/"),
        ("Racing 101", "/racing-101/"),
        ("A Parent's Guide to Junior Drag Racing", url),
    ])

    pub = ctx["published_slugs"]
    has_jr_story = "gulfport-junior-dragster-christmas-on-the-coast-2026-results" in pub
    has_first_time = "first-time-at-the-drag-strip" in pub
    jr_story_inline = (
        ' &mdash; as seen in our coverage of <a href="/news/gulfport-junior-dragster-christmas-on-the-coast-2026-results/">Gulfport Dragway&rsquo;s Junior Dragster Christmas on the Coast</a>.'
        if has_jr_story
        else "."
    )
    first_time_inline = (
        ' (see our <a href="/news/first-time-at-the-drag-strip/">First Time at the Drag Strip</a> checklist)'
        if has_first_time
        else ""
    )
    gulfport_jr_feature = (
        ' and the annual <a href="/news/gulfport-junior-dragster-christmas-on-the-coast-2026-results/">BTE King of the Coast Jr. Dragster Christmas on the Coast</a>.'
        if has_jr_story
        else " and the annual BTE King of the Coast Jr. Dragster Christmas on the Coast."
    )

    sources = [
        ("NHRA — Summit Racing Jr. Drag Racing League Official Portal", "https://www.nhra.com/jr-drag-racing-league"),
        ("NHRA Racer — Minor License, Medical & Waiver Forms", "https://www.nhraracer.com/"),
        ("IHRA — Official Rules & Junior Dragster Licensing", "https://www.ihra.com/"),
    ]
    if has_jr_story:
        sources.append(("Gulf South Drags — 2026 Gulfport Jr. Dragster Christmas on the Coast Coverage", "/news/gulfport-junior-dragster-christmas-on-the-coast-2026-results/"))

    return ctx["head"](
        f"A Parent's Guide to Junior Drag Racing — {site['name']}",
        "Everything parents need to research before starting Junior Drag Racing: NHRA vs. IHRA age groups and ET limits, SFI safety gear, cost categories, buyer questions, and verified Gulf South tracks.",
        url,
        [article, bc, faq_schema],
        RACING_101_UPDATED,
        og_type="article",
        og_image=f"{base}/assets/race-spotlight-jr-dragster-og.jpg",
        og_image_alt="Parent's Guide to Junior Drag Racing — Gulf South Drags",
        og_image_width=1200,
        og_image_height=630,
        published_time=RACING_101_UPDATED,
    ) + f"""
<main class="wrap tow-report-page r101-page">
<a class="back" href="/racing-101/">&larr; Racing 101 Hub</a>
<section class="tow-web-hero r101-hero">
<div class="tow-web-hero-copy">
<span class="tow-report-kicker">GSD Racing 101 &middot; Family &amp; Youth Guide</span>
<h1>A Parent&rsquo;s Guide to Junior Drag Racing</h1>
<p>Junior Dragsters give kids ages 5 to 17 a structured, bracket-racing entry into motorsports over an 1/8-mile drag strip. This researched reference walks parents through official NHRA and IHRA age classes, safety gear, real ownership cost categories, smart questions to ask before buying, and where juniors compete across the Gulf South.</p>
<p class="tow-report-meta">Published {ctx["nice_date"](RACING_101_UPDATED)} &middot; Rules verified against NHRA &amp; IHRA guidelines</p>
</div>
</section>

<section class="section prose r101-prose">
<h2>1. Getting Started: Visit Before You Buy</h2>
<p>Junior Dragsters are half-scale dragsters powered by single-cylinder racing engines (commonly Briggs &amp; Stratton or aftermarket billet-block clones) running strictly over an <strong>1/8-mile (660-foot)</strong> course under handicap bracket rules. Because bracket racing rewards starting-line reaction time and repeatable driving rather than buying the fastest engine, younger and newer racers can compete meaningfully right away{jr_story_inline}</p>
<p>The smartest first step for any family is <strong>not</strong> shopping online for a race car. Instead:</p>
<ol>
<li><strong>Attend two or three local Junior Dragster race days as spectators</strong>{first_time_inline}. Watch how staging, towing back through the pits, and bracket rounds work in person.</li>
<li><strong>Confirm which sanctioning body your nearest track uses (NHRA, IHRA, or independent)</strong> before buying chassis components, safety gear, or licenses.</li>
<li><strong>Complete official licensing paperwork early.</strong> Under the NHRA Summit Racing Jr. Drag Racing League, new drivers require an annual participant membership/license application, a certified copy of their birth certificate on file, a physician-completed medical/physical form, a notarized original Minor Release and Waiver of Liability signed by parents/legal guardians, and supervised license runs at a member track (physical license cards typically take several weeks to process). IHRA tracks maintain parallel sanctioning license requirements.</li>
</ol>

<h2>2. Age Requirements &amp; Racing Classes (NHRA vs. IHRA)</h2>
<p>Both NHRA and IHRA strictly govern how quick a Junior Dragster may run based on the driver&rsquo;s age. Exceeding an age group&rsquo;s elapsed time (ET) limit triggers warnings or immediate disqualification under sanctioning rules.</p>

<div class="r101-table-wrap">
<table class="r101-table">
<thead>
<tr>
<th>Sanction</th>
<th>Class / License Level</th>
<th>Age Range</th>
<th>1/8-Mile ET Limit</th>
<th>Key Notes</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>NHRA</strong></td>
<td>Trainee</td>
<td>Age 5</td>
<td>20.00s or slower</td>
<td>Non-competitive solo passes only; no side-by-side competition until age 6.</td>
</tr>
<tr>
<td><strong>NHRA</strong></td>
<td>Youth / Novice</td>
<td>Ages 6&ndash;7</td>
<td>13.90s or slower</td>
<td>Warning quicker than 13.70s; disqualification quicker than 13.50s.</td>
</tr>
<tr>
<td><strong>NHRA</strong></td>
<td>Novice / Intermediate</td>
<td>Ages 8&ndash;9</td>
<td>11.90s or slower</td>
<td>Warning quicker than 11.70s; disqualification quicker than 11.50s.</td>
</tr>
<tr>
<td><strong>NHRA</strong></td>
<td>Intermediate / Sportsman</td>
<td>Ages 10&ndash;12</td>
<td>8.90s or slower</td>
<td>Warning quicker than 8.70s; disqualification quicker than 8.50s.</td>
</tr>
<tr>
<td><strong>NHRA</strong></td>
<td>Advanced</td>
<td>Ages 13&ndash;17</td>
<td>7.90s or slower</td>
<td>Approx. 85 mph cap; eligible through Dec 31 of the year turning 18 under NHRA minor terms.</td>
</tr>
<tr>
<td><strong>IHRA</strong></td>
<td>Beginner</td>
<td>Ages 7&ndash;9*</td>
<td>11.90s or slower</td>
<td>*Some IHRA member tracks offer age 5&ndash;6 beginner or 12.90/13.90 local brackets.</td>
</tr>
<tr>
<td><strong>IHRA</strong></td>
<td>Advanced</td>
<td>Ages 10&ndash;17</td>
<td>8.90s or slower</td>
<td>Often sub-bracketed locally (e.g., 10&ndash;12) for weekly track points.</td>
</tr>
<tr>
<td><strong>IHRA</strong></td>
<td>Masters</td>
<td>Ages 12&ndash;17</td>
<td>7.90s or slower</td>
<td>Standard top weekly Junior bracket speed tier.</td>
</tr>
<tr>
<td><strong>IHRA</strong></td>
<td>Elite</td>
<td>Ages 16&ndash;17</td>
<td>7.50s&ndash;7.90s (90 mph max)</td>
<td>Requires chromoly chassis, SFI 45.1/45.2 cage padding, SFI 38.1 restraint, rear wing, and valid state driver&rsquo;s license.</td>
</tr>
</tbody>
</table>
</div>

<div class="r101-callout">
<strong>Track-Specific Rules Matter:</strong> Local tracks and regional touring series frequently group weekly trophy or points classes differently (for example, combining 6&ndash;9 and 10&ndash;17 brackets) while still enforcing the host sanctioning body&rsquo;s core age-based ET limits and safety specs. Always read the current year&rsquo;s official NHRA/IHRA rulebook and the host track&rsquo;s supplemental rules before tech inspection.
</div>

<h2>3. Equipment &amp; Ownership Cost Categories</h2>
<p>Used Junior Dragster markets, chassis builders, engine combinations, and regional entry fees shift constantly, so we do not guess or invent blanket price estimates. Instead, here are the actual cost categories families should price out locally before committing:</p>
<ul>
<li><strong>Sanctioning Membership &amp; License Fees:</strong> Published NHRA Jr. Drag Racing League annual participant dues have been listed in the $34&ndash;$39/year range (and $19/year for non-driving members; multi-year options also exist). Check current NHRA or IHRA fee schedules directly before applying.</li>
<li><strong>The Race Car (Used Turnkey vs. New Build):</strong> Entry-level used cars configured for slower beginner brackets cost dramatically less than late-model, adjustable-pedal, 7.90-capable cars with billet engines and high-end clutches. Ask local families whether a proven used car with spare parts is coming up for sale as a taller teen ages out.</li>
<li><strong>Engine, Clutch &amp; Consumables:</strong> Budget for race fuel or methanol (depending on engine build), engine oil, spark plugs, drive belts or chains, clutch weights/springs, and periodic engine refreshes &mdash; plus basic spares so a broken belt does not end a weekend early.</li>
<li><strong>Mandatory Personal Safety Gear (Factor in Growth):</strong> Kids outgrow helmets, SFI fire jackets, pants, gloves, and shoes. Never buy oversized safety gear hoping a child will &ldquo;grow into it&rdquo; &mdash; ill-fitting helmets and harnesses fail tech inspection and compromise protection.</li>
<li><strong>Transport &amp; Pit Support:</strong> Depending on what you already own, factor in a pickup bed ramp or enclosed trailer, ratchet tie-downs, a small pit tow vehicle or push handle, basic hand tools, tire pressure gauge, portable air tank, shade canopy, and chairs.</li>
<li><strong>Race-Weekend Operating Costs:</strong> Track gate admission, Junior class entry fees (which vary widely between local weekly points nights and big-money regional events), fuel, and any overnight lodging or RV hookups.</li>
</ul>

<h2>4. Safety Considerations &amp; Tech Inspection Essentials</h2>
<p>Junior Dragsters look playful in the pits, but 7.90-second cars exceed 80 mph in 660 feet. Both NHRA and IHRA enforce strict personal and vehicle safety standards:</p>
<ul>
<li><strong>Helmet:</strong> Full-face helmet carrying a current approved Snell or SFI specification with a functioning shield.</li>
<li><strong>Head &amp; Neck Protection:</strong> SFI 38.1 certified head-and-neck restraint system (mandatory under NHRA JDRL and IHRA Elite; check current IHRA rulebook specs for lower classes).</li>
<li><strong>5-Point Driver Harness:</strong> SFI 16.1 or 16.2 multi-point restraint system properly adjusted to the driver&rsquo;s frame &mdash; check the SFI certification expiration tag on any used car before buying.</li>
<li><strong>Fire-Resistant Apparel &amp; Arm Restraints:</strong> SFI 3.2A/1 driving jacket, full-length non-nylon pants (socks tucked in), non-nylon driving gloves, closed-toe/closed-heel shoes, and mandatory arm restraints to keep arms inside the cockpit.</li>
<li><strong>Chassis &amp; Cockpit Fit:</strong> The driver&rsquo;s helmeted head must remain completely inside the protective roll-cage containment area while seated, with working pedal reach, kill switch, and a functional rear tail light.</li>
<li><strong>Pit Road Safety:</strong> Junior Dragsters are generally not permitted to drive dynamically through pit areas &mdash; plan to shut the car down on the return road and tow or push it safely back to your pit stall.</li>
</ul>

<h2>5. Ten Questions Parents Should Ask Before Investing</h2>
<ol>
<li>Which nearby tracks actually run a regular Junior Dragster schedule we can attend without burning out on travel?</li>
<li>Are those tracks NHRA-sanctioned, IHRA-sanctioned, or independent &mdash; and do their age/ET rules align with the car we are looking at?</li>
<li>Has our child spent a full day in the stands and pits watching Junior Dragsters &mdash; and do <em>they</em> genuinely want to drive?</li>
<li>Can the chassis we are considering be adjusted (seat/pedal kit) as our child grows, or will they outgrow it in one season?</li>
<li>When do the SFI seatbelts, helmet rating, and chassis tags expire on a used car?</li>
<li>Who locally can help tune or rebuild the specific engine and clutch combination installed in this car?</li>
<li>What spare parts (belts, plugs, jets, clutch hardware, starter battery) come with the car or are easy to source locally?</li>
<li>How will we load, haul, and store the dragster and pit gear safely at home?</li>
<li>Can our family realistically support both the weekend schedule and routine between-race maintenance?</li>
<li>Are there experienced Junior Dragster families at our local track willing to walk us through our first test-and-tune night?</li>
</ol>

<h2>6. Junior Dragster Opportunities Across the Gulf South</h2>
<p>Verified open facilities across Mississippi, Louisiana, and Alabama host weekly Junior Dragster bracket classes and major regional youth events. Always confirm current season class dates directly with each track before towing:</p>
<ul>
<li><strong>Mississippi &mdash; <a href="/tracks/gulfport-dragway/">Gulfport Dragway</a> (Gulfport, MS · IHRA):</strong> Hosts active weekend Junior Dragster competition alongside marquee regional youth events including the <a href="/events/jr-dragster-5ft-trophy-nationals-2026/">Jr. Dragster 5ft Trophy Nationals</a>{gulfport_jr_feature}</li>
<li><strong>Mississippi &mdash; <a href="/tracks/swamp-bottom-dragstrip/">Swamp Bottom Dragstrip</a> (Columbia, MS · NHRA Member Track):</strong> Joined the NHRA Member Track Network (Division 4) in July 2026, making the concrete quarter-mile facility eligible to run the NHRA Summit Jr. Drag Racing League and Jr. Street. Confirm upcoming Junior dates directly with the track as its schedule develops.</li>
<li><strong>Louisiana &mdash; <a href="/tracks/twin-city-raceway/">Twin City Raceway</a> (Monroe, LA · IHRA):</strong> 1/8-mile facility whose four-class bracket program includes a dedicated Jr. Dragster class.</li>
<li><strong>Louisiana &mdash; <a href="/tracks/no-problem-raceway/">No Problem Raceway Park</a> (Belle Rose, LA · NHRA):</strong> NHRA facility hosting regional bracket weekends that feature Junior classes on select events &mdash; check the track&rsquo;s current schedule before traveling.</li>
<li><strong>Alabama &mdash; <a href="/tracks/holiday-raceway/">Holiday Raceway</a> (Woodstock, AL · IHRA):</strong> 1/8-mile strip running Saturday bracket racing with Junior Dragster alongside Pro and Footbrake.</li>
<li><strong>Alabama &mdash; <a href="/tracks/montgomery-international-dragway/">Montgomery International Dragway</a> (Montgomery, AL · IHRA):</strong> Hosts regional bracket weekends and Junior Dragster events throughout the season.</li>
<li><strong>Alabama &mdash; <a href="/tracks/i-22-motorsports-park/">I-22 Motorsports Park</a> (Eldridge, AL · Independent):</strong> 1/8-mile facility running Super Pro, Footbrake, and Jr. Dragster.</li>
</ul>
<p>Browse full verified track lists and last-checked operating statuses in our <a href="/drag-strips/mississippi/">Mississippi</a>, <a href="/drag-strips/louisiana/">Louisiana</a>, and <a href="/drag-strips/alabama/">Alabama</a> drag strip guides, and learn the handicap math every Junior driver uses in our <a href="/racing-101/how-bracket-racing-works/">Bracket Racing Simulator</a>.</p>
</section>

{faq_html}
{_sources_box(sources, "Age classes, ET limits, safety specifications, and licensing documentation are cross-checked against published NHRA Summit Racing Jr. Drag Racing League and IHRA Junior Dragster resources. Track programs are drawn from the verified Gulf South Drags track database. Always verify current rulebooks, fees, and schedules directly with the sanctioning body and host track before purchasing equipment or traveling.", e)}
{_other_resources_html(url, e, ctx["published_slugs"])}
{ctx["sponsor_placement"]("revmind", "racing-101-junior-drag-racing", "article")}
{ctx["founding_partner_slot"]()}
{ctx["tow_report_signup"]("racing-101-junior-drag-racing", compact=True)}
</main>
""" + ctx["foot"]
