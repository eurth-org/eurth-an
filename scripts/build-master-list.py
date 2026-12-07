"""Build the global master list of Eurth nations from every known source.

Run from the repository root:  python3 -I scripts/build-master-list.py
Reads data/sources/*.csv and data/sources/iiwiki.json, writes data/nations-master.json and .csv.

Decisions (owner, 2026-12-05):
- Every nation from every source goes in, with a status:
    member      in the main sheet or Template:Countries_of_Eurth (shown on /stats)
    former      marked as former on IIWiki, or only found in the sheet's old ranking tabs
    npc         only in the NPC list
    unverified  only in the IIWiki category or the Country Log; needs checking
- Figures are seeded from the main sheet. Where another source disagrees, the sheet value is kept and a
  review flag is added; /stats turns each flag into an ANSO data request for the nation's player.
- Marcendy is not in the sheet; its figures come from the IIWiki countries table and are flagged.
"""
import csv, json, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'data' / 'sources'


def key(name):
    s = unicodedata.normalize('NFKD', name or '').encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\s*\((eurth|country)\)\s*$', '', s)
    return re.sub(r'[^a-z0-9]+', '', s)


def slug(name):
    s = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\s*\((eurth|country)\)\s*$', '', s)
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def num(v):
    v = str(v or '').strip().replace('$', '').replace(',', '')
    if not re.match(r'^-?\d+(\.\d+)?$', v):
        return None
    f = float(v)
    return int(f) if f.is_integer() else f


def rows(name, skip, col=0):
    """Rows after `skip` header rows whose column `col` (the name) is not empty."""
    with open(SRC / name, newline='', encoding='utf-8') as fh:
        return [r for r in list(csv.reader(fh))[skip:] if len(r) > col and r[col].strip()]


iiwiki = json.loads((SRC / 'iiwiki.json').read_text())
FIELDS = ('capital', 'area_km2', 'population', 'gdp_per_capita')
REGISTRY = json.loads((ROOT / 'data' / 'indicators.json').read_text())
EMPTY = {'', '-', '--', '—', '–', '?', 'n/a', 'N/A', '#VALUE!', '#DIV/0!', '#N/A', '$0'}
# Rows of each source by nation key, filled while reading the sources (see sources() below).
LOG_ROWS, NPC_ROWS = {}, {}
LISTS = json.loads((SRC / 'iiwiki-lists.json').read_text())
IIWIKI_ROWS = {}  # 'page|table' -> {name: row}
GOV_TYPE = re.compile(r'republic|monarchy|one-party|junta|theocracy|dictatorship', re.I)
for ref, name_col in REGISTRY['iiwiki_tables'].items():
    page, t = ref.split('|')
    table = LISTS['pages'][page]['tables'][int(t)]
    IIWIKI_ROWS[ref] = {}
    for r in table[1:]:
        # Heads list: a row with a missing cell puts the government type under "Head of government" (Tavok, Pentium,
        # Centennia Cardina, Stedoria). Drop it: government type comes from the second table of the same page.
        if ref == 'List of current heads of state and government in Eurth|0' and len(r) == 3 and GOV_TYPE.search(r[2]):
            r = [r[0], r[1], '']
        if len(r) > name_col and r[name_col].strip() and len(r) >= 2:
            IIWIKI_ROWS[ref].setdefault(re.sub(r'[†✝*‡]', '', r[name_col]).strip(), r)
UNIT = re.compile(r'(\s*(%|V|Hz|bbl(/day)?)\s*)$')
nations = {}


def clean(ind, raw):
    """A sheet cell as a fact value: a number for number/money/percent indicators, else trimmed text."""
    v = (raw or '').strip()
    if v in EMPTY:
        return None
    if ind['kind'] in ('number', 'money', 'percent'):
        return num(UNIT.sub('', v).replace('AD$', '').lstrip('$'))
    return 'Unknown' if v == '???' else v


def sources(ind):
    s = ind['source']
    return s if isinstance(s, list) else [s]


def lookup(src, n):
    """The raw cell for nation n in one source ('log:<col>', 'npc:<col>' or 'iiwiki:<page>|<table>|<col>')."""
    kind, ref = src.split(':', 1)
    if kind in ('log', 'npc'):
        rows, col = (LOG_ROWS if kind == 'log' else NPC_ROWS), int(ref)
    else:
        page, t, col = ref.rsplit('|', 2)
        rows, col = IIWIKI_INDEX[f'{page}|{t}'], int(col)
    for name in [n['name'], *n['aliases']]:
        r = rows.get(key(name))
        if r is not None and col < len(r):
            return r[col]
    return None


ALIAS_FILE = json.loads((ROOT / 'data' / 'aliases.json').read_text())
ALIASES = {key(a): c for a, c in ALIAS_FILE['aliases'].items()}
IDS = ALIAS_FILE['ids']


def nation(name):
    canonical = ALIASES.get(key(name))
    if canonical:
        n = nation(canonical)
        if name not in n['aliases']:
            n['aliases'].append(name)
        nations[key(name)] = n
        return n
    k = key(name)
    if k not in nations:
        nations[k] = dict(id=IDS.get(name, slug(name)), name=name, aliases=[], status=None, capital=None, area_km2=None,
                          population=None, gdp_per_capita=None, contributor=None, continent=None,
                          subcontinent=None, npc=None, sources=[], review=[], facts={})
    return nations[k]


def add_source(n, s):
    if s not in n['sources']:
        n['sources'].append(s)


def flag(n, field, other, source, note):
    n['review'].append(dict(field=field, seeded=n[field], other=other, source=source, note=note))


# 1. Main sheet: the members and their seeded figures.
for r in rows('sheet-countries.csv', 1):
    n = nation(r[0].strip())
    n.update(status='member', capital=r[1].strip() or None, area_km2=num(r[4]), population=num(r[5]),
             gdp_per_capita=num(r[6]))
    c = r[11].strip() if len(r) > 11 else ''
    n['contributor'] = None if c in ('', '?') else c
    add_source(n, 'sheet')

# 2. IIWiki template and countries table.
for name in iiwiki['template_countries_of_eurth']['extra']:
    n = nation(name)
    n['status'] = 'member'
    add_source(n, 'iiwiki-template')
for name, row in iiwiki['eurth_countries_table']['rows'].items():
    n = nation(name)
    add_source(n, 'iiwiki-table')
    if 'sheet' not in n['sources']:
        n.update(row)
        for f in FIELDS:
            flag(n, f, None, 'iiwiki-table', 'Not in the main sheet; figure taken from IIWiki. Ask the player to confirm.')
        continue
    for f in FIELDS:
        if row.get(f) is not None and row[f] != n[f]:
            flag(n, f, row[f], 'iiwiki-table', 'IIWiki has a different (newer) figure. Ask the player which is current.')
for old, new in ((v, k) for k, v in iiwiki['eurth_countries_table']['renamed'].items()):
    n = nation(new)
    n['aliases'].append(old)
    nations[key(old)] = n

# 3. Sheet ranking tabs (Area, GDPPC): older copies; members get flags, unknown names are former nations.
for fname, col, field in (('sheet-area-tab.csv', 1, 'area_km2'), ('sheet-gdppc-tab.csv', 2, 'gdp_per_capita')):
    for r in rows(fname, 1):
        n = nation(r[0].strip())
        add_source(n, 'sheet-tabs')
        v = num(r[col])
        if n['status'] == 'member' and v is not None and n[field] is not None and v != n[field]:
            flag(n, field, v, 'sheet-tabs', f'The sheet\'s own {"Area" if field == "area_km2" else "GDPPC"} tab has another figure.')
        elif n['status'] is None and n[field] is None:
            n[field] = v

# 4. Country Log (WurldLog): mostly stale (100 of 107 rows marked not updated).
for r in rows('country-log.csv', 2):
    r = r + [''] * (55 - len(r))
    n = nation(r[0].strip())
    add_source(n, 'country-log')
    LOG_ROWS[key(n['name'])] = r
    n['continent'] = n['continent'] or (r[6].strip() or None)
    n['subcontinent'] = n['subcontinent'] or (r[7].strip() or None)
    other = dict(capital=r[29].strip() or None, area_km2=num(r[8]), population=num(r[21]), gdp_per_capita=num(r[11]))
    for f in FIELDS:
        if other[f] is None:
            continue
        if n['status'] == 'member':
            if n[f] is not None and other[f] != n[f]:
                flag(n, f, other[f], 'country-log', 'The Country Log has another figure.')
        elif n[f] is None:
            n[f] = other[f]

# 5. NPC list.
for r in rows('npc-list.csv', 5, col=1):
    if len(r) < 8 or r[1].startswith('zzz'):
        continue
    n = nation(r[1].strip())
    add_source(n, 'npc-list')
    n['npc'] = dict(player=r[2].strip() or None, category=r[3].strip() or None, status=r[7].strip() or None)
    NPC_ROWS[key(n['name'])] = r

# 6. IIWiki category and GDP list.
cat = iiwiki['category_countries_eurth']
for name in cat['extra']:
    add_source(nation(name), 'iiwiki-category')
for long, short in cat['aliases'].items():
    nation(short)['aliases'].append(long)
    nations[key(long)] = nation(short)
gdp = iiwiki['list_of_countries_by_gdp']
for name in gdp['former']:
    n = nation(name)
    add_source(n, 'iiwiki-gdp-list')
    if n['status'] != 'member':
        n['status'] = 'former'
for name in gdp['extra_not_former']:
    add_source(nation(name), 'iiwiki-gdp-list')

# IIWiki rows by nation key. A row that names several Member States (a shared currency: "Andalla Giokto")
# counts for each of them.
member_names = sorted((x['name'] for x in {id(v): v for v in nations.values()}.values() if x['status'] == 'member'), key=len, reverse=True)
IIWIKI_INDEX = {}
for ref, rows_by_name in IIWIKI_ROWS.items():
    idx = IIWIKI_INDEX[ref] = {}
    for name, r in rows_by_name.items():
        if key(name) in nations:
            idx.setdefault(key(nations[key(name)]['name']), r)
            continue
        for m in member_names:
            if re.search(r'(^|\s)' + re.escape(m) + r'(\s|$)', name):
                idx.setdefault(key(m), r)

# 7. Names in the IIWiki lists that match no nation (sub-headings, territories, unknown countries) are not added:
#    they are written to data/sources/iiwiki-unmatched.txt for a person to check.
unmatched = set()
for ref, rows_by_name in IIWIKI_ROWS.items():
    for name, r in rows_by_name.items():
        if ref.startswith('ANCAO') and not r[0].strip():
            continue  # region header rows
        if key(name) not in nations and not any(re.search(r'(^|\s)' + re.escape(m) + r'(\s|$)', name) for m in member_names):
            unmatched.add(f'{name}  ({ref.split("|")[0]})')
(SRC / 'iiwiki-unmatched.txt').write_text(
    '# Names in the IIWiki lists that match no nation in the master list (not imported). Check by hand:\n'
    '# a spelling variant can go in the aliases; a real country can be added to the main sheet.\n'
    + '\n'.join(sorted(unmatched)) + '\n')

# 8. Facts: for every indicator outside the main sheet, the first source with a value wins.
for n in {id(x): x for x in nations.values()}.values():
    n['facts_source'] = {}
    for ind in REGISTRY['indicators']:
        if ind['source'] == 'sheet':
            continue
        for src in sources(ind):
            v = clean(ind, lookup(src, n))
            if v is not None:
                n['facts'][ind['id']] = v
                n['facts_source'][ind['id']] = src
                if src.startswith('iiwiki:'):
                    add_source(n, 'iiwiki-lists')
                break

# 9. The Eurth map (map.eurth.org): a separate, actively kept source. For known nations its record is kept under
#    'map' (figures are not taken over: see HANDOFF §5). Nations only the map knows are added with its figures:
#    player nations as unverified (not in the main sheet), staff and owned NPCs as npc.
MAP = json.loads((SRC / 'eurth-map.json').read_text())['nations']
DECISIONS = json.loads((ROOT / 'data' / 'decisions.json').read_text())
NEW_MEMBERS = {key(x) for x in DECISIONS['new_members']['nations']}
MAP_CHOICES = DECISIONS['map_figures']['choices']
MAP_FIELDS = (('population', 'population'), ('gdppc', 'gdp_per_capita'), ('landArea', 'area_km2'), ('capital', 'capital'))
for map_key, v in MAP.items():
    name = map_key.replace('-', ' ')  # map keys use hyphens for spaces; key() ignores both
    known = key(name) in nations or key(name) in ALIASES
    n = nation(name)
    add_source(n, 'eurth-map')
    n['map'] = {f: v.get(f) for f in ('name', 'population', 'gdppc', 'landArea', 'capital', 'status')}
    if known:
        # Owner decision (data/decisions.json, map_figures): the owner reviews each difference per nation. Keep our
        # value and record the map's (n['map_diff'], listed in docs/map-review.md); take the map's only where the owner
        # chose it for that nation and field ("map"). The value it replaces is kept in n['replaced'].
        chosen = MAP_CHOICES.get(n['name'], {})
        for mf, f in MAP_FIELDS:
            mv = v.get(mf)
            if mv is None or mv == n[f]:
                continue
            if chosen.get(f) == 'map':
                n.setdefault('replaced', {})[f] = n[f]
                n[f] = mv
            elif chosen.get(f) != 'ours':
                n.setdefault('map_diff', {})[f] = {'ours': n[f], 'map': mv}
        continue
    n.update(capital=v.get('capital'), population=v.get('population'), gdp_per_capita=v.get('gdppc'), area_km2=v.get('landArea'))
    m = re.match(r'^(\w+)\s*\(([^)]*)\)', v.get('status') or '')
    if key(name) in NEW_MEMBERS:
        n['status'] = 'member'  # owner decision: data/decisions.json, new_members
    elif v.get('status') == 'Player':
        n['status'] = 'unverified'
    else:
        n['status'] = 'npc'
        if m:
            n['facts'].update(npc_category=m.group(1), npc_player=m.group(2))
            n['facts_source'] = {'npc_category': 'map', 'npc_player': 'map'}

# Statuses for everything that is not a member or former yet.
for n in nations.values():
    if n['status']:
        continue
    if set(n['sources']) - {'iiwiki-lists', 'eurth-map'} <= {'sheet-tabs', 'iiwiki-gdp-list'} and 'iiwiki-category' not in n['sources']:
        n['status'] = 'former'
    elif n['npc']:
        n['status'] = 'npc'
    else:
        n['status'] = 'unverified'

unique = {id(n): n for n in nations.values()}.values()
out = sorted(unique, key=lambda n: (['member', 'npc', 'unverified', 'former'].index(n['status']), n['name']))
ids = [n['id'] for n in out]
assert len(ids) == len(set(ids)), 'duplicate ids'

(ROOT / 'data' / 'nations-master.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
with open(ROOT / 'data' / 'nations-master.csv', 'w', newline='', encoding='utf-8') as fh:
    w = csv.writer(fh)
    # One wide row per nation: every indicator in the registry is a column (the master data sheet).
    extra = [i['id'] for i in REGISTRY['indicators'] if i['source'] != 'sheet']
    w.writerow(['id', 'name', 'status', 'capital', 'area_km2', 'population', 'gdp_per_capita', 'contributor']
               + extra + ['sources', 'review'])
    for n in out:
        w.writerow([n['id'], n['name'], n['status'], n['capital'], n['area_km2'], n['population'], n['gdp_per_capita'],
                    n['contributor']] + [n['facts'].get(i) for i in extra] + [
                    ' '.join(n['sources']),
                    '; '.join(f"{x['field']}: {x['seeded']} vs {x['other']} ({x['source']})" for x in n['review'])])

counts = {}
for n in out:
    counts[n['status']] = counts.get(n['status'], 0) + 1
print('nations:', len(out), counts)
print('members with review flags:', sum(1 for n in out if n['status'] == 'member' and n['review']),
      '| flags:', sum(len(n['review']) for n in out if n['status'] == 'member'))
for s in ('npc', 'unverified', 'former'):
    print(f'{s}:', ', '.join(n['name'] for n in out if n['status'] == s))
