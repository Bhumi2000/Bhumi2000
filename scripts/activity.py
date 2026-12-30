"""Build the profile cards and the public, date-only contribution history."""
from datetime import datetime, date, timedelta
from pathlib import Path
import json
import subprocess
import sys
import time
from zoneinfo import ZoneInfo

OUT = Path(__file__).resolve().parents[1] / "site"
TODAY = datetime.now(ZoneInfo("Asia/Kolkata")).date()
FIRST = 2021
DAY = timedelta(days=1)


def download():
    fields = []
    for y in range(FIRST, TODAY.year + 1):
        end = min(date(y, 12, 31), TODAY)
        fields.append(f'y{y}: contributionsCollection(from:"{y}-01-01T00:00:00Z",to:"{end}T23:59:59Z") '
                      '{ contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } }')
    query = 'query { user(login:"Bhumi2000"){ ' + ' '.join(fields) + ' } }'
    for attempt in range(3):
        try:
            response = subprocess.check_output(["gh","api","graphql","-f","query="+query], timeout=40)
            return json.loads(response)
        except (subprocess.SubprocessError, ValueError):
            if attempt == 2:
                raise
            time.sleep(4 * (attempt + 1))


def collect(result):
    days = {}
    for name, data in result["data"]["user"].items():
        graph = data["contributionCalendar"]
        items = {d["date"]:d["contributionCount"] for w in graph["weeks"] for d in w["contributionDays"]}
        if sum(items.values()) != graph["totalContributions"] or not items:
            raise ValueError("Incomplete contribution calendar for " + name)
        days.update({key:n for key,n in items.items() if key.startswith(name[1:]) and key <= str(TODAY) and n > 0})
    return dict(sorted(days.items()))


def streaks(days, today):
    """Keep yesterday's streak open until the current day ends."""
    end = today if str(today) in days else today - DAY
    active = 0
    while str(end - DAY * active) in days:
        active += 1
    best = length = 0
    previous = None
    for key in sorted(days):
        d = date.fromisoformat(key)
        length = length + 1 if previous and d == previous + DAY else 1
        best = max(best, length)
        previous = d
    return active, best


def card(stats, counts, dark):
    ink, sub, line, accent, pale = (
        ("#edf2f7","#a3adbd","#303844","#83e7d3","#414b5a") if dark
        else ("#16202a","#4f5a70","#d4dce5","#087b73","#cbd6df"))
    a, b, total = stats["current"], stats["best"], sum(counts)
    def days(n):
        return f'{n} day' + ('' if n == 1 else 's')
    labels = [(32,"Daily streak",days(a)), (240,"Longest streak",days(b)), (478,"Past year contributions",f"{total:,}")]
    content = []
    for x,label,value in labels:
        content.append(f'<text x="{x}" y="36" fill="{sub}" font-size="20">{label}</text>'
                       f'<text x="{x-1}" y="82" font-size="36" font-weight="600">{value}</text>')
    for x in (208,446):
        content.append(f'<path d="M{x} 23v60" stroke="{line}"/>')
    # 52 equal-width weeks, including the end of today. Keep day 365 in the first bar.
    bars = [sum(counts[:8])] + [sum(counts[i:i+7]) for i in range(8,365,7)]
    for idx,n in enumerate(bars):
        h = 3 + round(48*(n/max(1,max(bars)))**0.52)
        fill = accent if n else pale
        content.append(f'<rect x="{707+idx*5.1:.1f}" y="{82-h}" width="3.4" height="{h}" rx="1.7" fill="{fill}"/>')
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 110" width="1000" height="110">
<title>{days(a)} current streak, {days(b)} best, {total} contributions over the past year</title>
<rect x=".6" y=".6" width="998.8" height="108.8" rx="16" fill="none" stroke="{line}" stroke-width="1.2"/>
<g font-family="Segoe UI,Arial,sans-serif" fill="{ink}">
{''.join(content)}
</g></svg>"""


def compact(stats, counts):
    values = [(94,"Daily streak",stats['current']), (285,"Best streak",stats['best']), (485,"Contributions",sum(counts))]
    text = []
    for x,title,value in values:
        unit = "past year" if x == 485 else "day" if value == 1 else "days"
        text.append(f'<text x="{x}" y="45" fill="#bec9d7" font-size="24">{title}</text>'
                    f'<text x="{x}" y="107" fill="#eff5ff" font-size="54">{value}</text>'
                    f'<text x="{x}" y="146" fill="#90ebd4" font-size="23">{unit}</text>')
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="600" height="180" viewBox="0 0 600 180">
<rect width="600" height="180" rx="18" fill="#101723"/>
<g font-family="Segoe UI,Arial,sans-serif" text-anchor="middle">{''.join(text)}</g></svg>"""


def build(result):
    days = collect(result)
    active, best = streaks(days, TODAY)
    counts = [days.get(str(TODAY - i * DAY), 0) for i in reversed(range(365))]
    stats = {"asOf":str(TODAY), "current":active, "best":best, "days":days, "firstYear":FIRST}
    (OUT/"activity.json").write_text(json.dumps(stats,separators=(',',':')), encoding="utf-8")
    (OUT/"stats-mobile.svg").write_text(compact(stats,counts), encoding="utf-8")
    for theme in ("light", "dark"):
        (OUT/f"stats-{theme}.svg").write_text(card(stats,counts,theme=="dark"), encoding="utf-8")
    print(f"{TODAY} | Current streak {active}, longest {best}, last 365 days {sum(counts)}")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        build(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")))
    else:
        build(download())
