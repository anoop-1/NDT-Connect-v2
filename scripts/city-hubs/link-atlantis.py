"""Hyperlink the first mention of Atlantis NDT training/consulting services in each content JSON (max 3 links per page).
NDT-Connect is owned by Atlantis NDT; these phrases point readers to the matching atlantisndt.com page.
Idempotent: skips phrases already linked. Usage: python3 scripts/city-hubs/link-atlantis.py"""
import glob, json, os, re
A = 'https://atlantisndt.com'
MAP = [
 (r'outsourced (?:ASNT )?(?:NDT )?Level III', '/consulting/ndt-consulting-level-iii'),
 (r'Level III consult(?:ing|ant|ants)', '/consulting/ndt-consulting-level-iii'),
 (r'written practices?', '/ndt-written-practice-development'),
 (r'procedure (?:writing|development)', '/consulting/ndt-technical-procedure-development'),
 (r'online NDT (?:training|courses?)', '/ndt-training-online'),
 (r'Level III (?:exam prep(?:aration)?|training)', '/asnt-level-iii-training'),
 (r'AWS CWI (?:exam prep(?:aration)?|training|course)', '/aws-cwi-training'),
 (r'API 510 (?:exam prep(?:aration)?|training|course)', '/api-510-training'),
 (r'API 570 (?:exam prep(?:aration)?|training|course)', '/api-570-training'),
 (r'API 653 (?:exam prep(?:aration)?|training|course)', '/api-653-training'),
 (r'NDT consulting', '/consulting'),
 (r'NDT training(?: (?:courses?|programmes?|programs?))?', '/training'),
 (r'(?:SNT-TC-1A|ASNT) (?:certification|qualification) (?:programmes?|programs?)', '/consulting/ndt-consulting-level-iii'),
 (r'Level III (?:services|support|review)', '/consulting/ndt-consulting-level-iii'),
]
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'lib', 'content')
tot = 0
for f in sorted(glob.glob(ROOT + '/*/data/*.json')):
    c = json.load(open(f, encoding='utf-8')); raw = open(f, encoding='utf-8').read()
    st = {'have': raw.count('](https://atlantisndt.com')}; used = set(re.findall(r'\]\(https://atlantisndt\.com([^)?]+)', raw))
    if st['have'] >= 3: continue
    def link_in(s):
        for pat, path in MAP:
            if st['have'] >= 3 or path in used: continue
            m = None
            for mm in re.finditer(r'(?<![\[\w])(' + pat + r')(?![\w\]])', s, re.I):
                pre = s[:mm.start()]
                if pre.count('[') > pre.count(']') or pre.count('**') % 2: continue
                m = mm; break
            if m:
                s = s[:m.start()] + f'[{m.group(1)}]({A}{path})' + s[m.end():]; used.add(path); st['have'] += 1
        return s
    for sec in c.get('sections', []):
        sec['paragraphs'] = [link_in(p) for p in sec['paragraphs']]
    for q in c.get('faqs', []): q['a'] = link_in(q['a'])
    new = json.dumps(c, indent=1, ensure_ascii=False) + '\n'
    if new != raw:
        open(f, 'w', encoding='utf-8').write(new); tot += 1
print('files linked:', tot)
