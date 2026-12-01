"""Report observed static API/attribute names, not a complete JS call graph."""
import json, re, argparse
from collections import Counter
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output',type=Path,default=root/'bundle-audit.json');a=p.parse_args()
result={}
for f in sorted((root/'original/hbui').glob('*.js')):
    s=f.read_text(encoding='utf-8'); result[f.name]={
        'bindingAttributes':dict(Counter(re.findall(r'\bdata-bind-[\w-]+',s))),
        'resourceSchemes':dict(Counter(re.findall(r'\b(?:ui|paperdoll|geo-item|pack|id|qr)://',s))),
        'engineMemberCandidates':sorted(set(re.findall(r'\b(?:engine|window\.engine)\.([\w$]+)',s))),
        'protocolNames':sorted(set(re.findall(r'["\']((?:core|vanilla)[.:][\w.:-]+)["\']',s))),
        'commandGroups':sorted(set(re.findall(r'["\']([\w]+CommandGroup)["\']',s))),
        'cssPixelProperties':sorted(set(re.findall(r'\.([a-zA-Z]+PX)\b',s)))
    }
if not result:p.error('Import original resources first.')
a.output.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n',encoding='utf-8');print(f'{len(result)} bundles: {a.output}')
