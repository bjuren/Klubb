#!/usr/bin/env python3
"""Bygger nettsiden til Årdal Dartklubb til docs/ (GitHub Pages).

Sidene ligger i src/pages og starter med en kommentar:
<!-- title: Sidetittel | page: id | nav: terminliste | desc: Beskrivelse -->

Innholdet (terminliste, nyheter, fakta om klubben) ligger i docs/innhold/*.json
og leses av nettleseren direkte, så det kan endres uten å bygge på nytt.
build.py lager også docs/kalender.ics (abonnement på terminlisten).

Kjør: python3 build.py
"""
import datetime
import json
import math
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
OUT = ROOT / "docs"
KEEP = {"innhold", "bilder", "CNAME"}  # redigeres for hånd – røres ikke av byggingen

NAV = [
    ("terminliste.html", "Terminliste"),
    ("resultater.html", "Resultater"),
    ("nyheter.html", "Nyheter"),
    ("ardal-open.html", "Årdal Open"),
    ("bli-med.html", "Bli med"),
    ("om-klubben.html", "Om klubben"),
]

# Standard dartboard order, clockwise from the top
ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
# Regulation radii (mm): bull 6.35, outer bull 15.9, treble 99-107, double 162-170
R = dict(bull=6.35, obull=15.9, t_in=99, t_out=107, d_in=162, d_out=170, edge=225)
C = dict(red="#c8102e", green="#146b45", black="#000000", sisal="#e8dcc2", wire="#b9b2a2")


def pt(r, deg):
    a = math.radians(deg - 90)
    return f"{r * math.cos(a):.2f} {r * math.sin(a):.2f}"


def wedge(r1, r2, a1, a2, fill, cls=""):
    c = f' class="{cls}"' if cls else ""
    return (f'<path{c} fill="{fill}" d="M{pt(r1, a1)} L{pt(r2, a1)} A{r2} {r2} 0 0 1 {pt(r2, a2)} '
            f'L{pt(r1, a2)} A{r1} {r1} 0 0 0 {pt(r1, a1)}Z"/>')


def board(with_numbers=True, with_dart=False, title="Dartskive"):
    parts = []
    edge = R["edge"] if with_numbers else R["d_out"] + 6
    parts.append(f'<circle r="{edge}" fill="{C["black"]}"/>')
    for i, n in enumerate(ORDER):
        a1, a2 = i * 18 - 9, i * 18 + 9
        single = C["black"] if i % 2 == 0 else C["sisal"]
        ring = C["red"] if i % 2 == 0 else C["green"]
        parts.append(wedge(R["obull"], R["t_in"], a1, a2, single))
        parts.append(wedge(R["t_in"], R["t_out"], a1, a2, ring, "t20-hit" if (n == 20 and with_dart) else ""))
        parts.append(wedge(R["t_out"], R["d_in"], a1, a2, single))
        parts.append(wedge(R["d_in"], R["d_out"], a1, a2, ring))
    # wire
    for r in (R["obull"], R["t_in"], R["t_out"], R["d_in"], R["d_out"]):
        parts.append(f'<circle r="{r}" fill="none" stroke="{C["wire"]}" stroke-width="0.8"/>')
    for i in range(20):
        a = i * 18 - 9
        parts.append(f'<line x1="{pt(R["obull"], a).split()[0]}" y1="{pt(R["obull"], a).split()[1]}" '
                     f'x2="{pt(R["d_out"], a).split()[0]}" y2="{pt(R["d_out"], a).split()[1]}" stroke="{C["wire"]}" stroke-width="0.8"/>')
    parts.append(f'<circle r="{R["obull"]}" fill="{C["green"]}" stroke="{C["wire"]}" stroke-width="0.8"/>')
    parts.append(f'<circle r="{R["bull"]}" fill="{C["red"]}"/>')
    if with_numbers:
        for i, n in enumerate(ORDER):
            x, y = pt(197, i * 18).split()
            parts.append(f'<text x="{x}" y="{y}" fill="#fff" font-size="26" font-weight="800" '
                         f'text-anchor="middle" dominant-baseline="central" font-family="Archivo, sans-serif" '
                         f'style="font-variation-settings:\'wdth\' 110">{n}</text>')
    if with_dart:
        parts.append(
            '<g class="dart"><g transform="translate(0 -103) rotate(-38) scale(1.35)">'
            '<line x1="0" y1="0" x2="34" y2="0" stroke="#c9ced6" stroke-width="2.5" stroke-linecap="round"/>'
            '<rect x="32" y="-5.5" width="58" height="11" rx="4" fill="#8d96a3"/>'
            '<g stroke="#5f6874" stroke-width="1.4">'
            + "".join(f'<line x1="{x}" y1="-5" x2="{x}" y2="5"/>' for x in range(40, 86, 6))
            + '</g>'
            '<rect x="88" y="-3" width="46" height="6" rx="2" fill="#13203a" stroke="#fff" stroke-width="1"/>'
            '<path d="M126 0 L168 -26 L178 -26 L160 0 L178 26 L168 26 Z" fill="#c8102e" stroke="#fff" stroke-width="1.5"/>'
            '<line x1="126" y1="0" x2="176" y2="0" stroke="#fff" stroke-width="1.5"/>'
            '</g></g>')
    vb = f"{-edge - (0 if not with_dart else 10)} {-edge - (0 if not with_dart else 150)} {2 * edge + (0 if not with_dart else 160)} {2 * edge + (0 if not with_dart else 150)}"
    label = f'role="img" aria-label="{title}"' if title else 'aria-hidden="true" class="mc-board"'
    return (f'<svg viewBox="{vb}" {label} xmlns="http://www.w3.org/2000/svg">'
            + "".join(parts) + "</svg>")


MARK = ('<svg viewBox="-50 -50 100 100" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'
        '<circle r="48" fill="#fff"/><circle r="40" fill="#c8102e"/><circle r="32" fill="#fff"/>'
        '<circle r="22" fill="#146b45"/><circle r="12" fill="#fff"/><circle r="6" fill="#c8102e"/></svg>')



def mountains():
    """Fjellsilhuett for toppen av forsiden (stilisert, Årdal ligger innerst i Sognefjorden)."""
    return ('<svg class="mountains" viewBox="0 0 1440 260" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'
            '<path fill="#16393f" d="M0 170 L120 95 L210 150 L330 40 L430 120 L520 70 L640 150 L760 60 L880 135 L1000 30 L1120 120 L1230 80 L1340 140 L1440 90 V260 H0Z"/>'
            '<path fill="#0b2226" d="M0 210 L150 150 L260 195 L400 120 L540 190 L680 140 L800 200 L950 130 L1080 190 L1210 150 L1340 200 L1440 170 V260 H0Z"/>'
            '</svg>')


def ics_escape(s):
    return str(s).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def build_ics():
    data = json.loads((OUT / "innhold/terminliste.json").read_text(encoding="utf-8"))
    club = json.loads((OUT / "innhold/klubb.json").read_text(encoding="utf-8"))
    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Årdal Dartklubb//Terminliste//NO",
             "CALSCALE:GREGORIAN", "METHOD:PUBLISH", f"X-WR-CALNAME:{ics_escape(club['navn'])}",
             "X-WR-TIMEZONE:Europe/Oslo", "REFRESH-INTERVAL;VALUE=DURATION:PT12H"]
    for e in data["arrangementer"]:
        start = e["dato"].replace("-", "")
        end_date = datetime.date.fromisoformat(e.get("sluttdato") or e["dato"]) + datetime.timedelta(days=1)
        lines += ["BEGIN:VEVENT", f"UID:{e['id']}@ardal-dartklubb", f"DTSTAMP:{stamp}"]
        if e.get("tid") and not e.get("sluttdato"):
            hh, mm = e["tid"].split(":")[:2]
            lines.append(f"DTSTART;TZID=Europe/Oslo:{start}T{hh}{mm}00")
            end_h = min(23, int(hh) + 4)
            lines.append(f"DTEND;TZID=Europe/Oslo:{start}T{end_h:02d}{mm}00")
        else:
            lines += [f"DTSTART;VALUE=DATE:{start}", f"DTEND;VALUE=DATE:{end_date.strftime('%Y%m%d')}"]
        lines += [f"SUMMARY:{ics_escape(e['navn'])}", f"LOCATION:{ics_escape(e.get('sted', ''))}",
                  f"DESCRIPTION:{ics_escape(e.get('info', ''))}", "END:VEVENT"]
    lines.append("END:VCALENDAR")
    (OUT / "kalender.ics").write_text("\r\n".join(lines) + "\r\n", encoding="utf-8")
    print("bygget kalender.ics", len(data["arrangementer"]), "arrangementer")


def main():
    head = (SRC / "partials/head.html").read_text(encoding="utf-8")
    foot = (SRC / "partials/foot.html").read_text(encoding="utf-8")
    OUT.mkdir(exist_ok=True)
    for child in OUT.iterdir():
        if child.name in KEEP:
            continue
        shutil.rmtree(child) if child.is_dir() else child.unlink()
    shutil.copytree(ROOT / "assets", OUT / "assets")
    (OUT / "assets/favicon.svg").write_text(MARK.replace('aria-hidden="true" ', ""), encoding="utf-8")
    (OUT / ".nojekyll").write_text("", encoding="utf-8")

    hero_board = board(with_numbers=True, with_dart=True, title="Dartskive med en pil i trippel 20")
    for page in sorted((SRC / "pages").glob("*.html")):
        raw = page.read_text(encoding="utf-8")
        m = re.match(r"<!--(.*?)-->\s*", raw, re.S)
        meta = {k.strip(): v.strip() for k, v in (p.split(":", 1) for p in m.group(1).split("|"))}
        body = raw[m.end():]
        nav = "\n        ".join(
            f'<li><a href="{href}"{" aria-current=\"page\"" if meta.get("nav") == href.split(".")[0] else ""}>{label}</a></li>'
            for href, label in NAV)
        html = (head.replace("{{title}}", meta["title"]).replace("{{desc}}", meta["desc"])
                .replace("{{page}}", meta["page"]).replace("{{nav}}", nav).replace("{{mark}}", MARK)
                + body + foot)
        html = html.replace("{{board}}", hero_board).replace("{{mountains}}", mountains())
        (OUT / page.name).write_text(html, encoding="utf-8")
        print("bygget", page.name)
    build_ics()


if __name__ == "__main__":
    main()
