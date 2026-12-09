#!/usr/bin/env python3
"""Prepare local review files only. Never edits repository or runs Git."""
import argparse, hashlib, json, re, shutil, sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
HOME_SHA='7bc08d607504f0b78c9d75cf8e4e89d1f1677a20'
SPLIT=r'(<(?:script|style)\b[^>]*>[\s\S]*?</(?:script|style)\s*>)'
SCRIPT=r'<script\b[^>]*>[\s\S]*?</script\s*>'
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def transform(s,e):
    orig=s
    for r in e['rules']:
        z=re.split(SPLIT,s,flags=re.I)
        count=sum(x.count(r['old']) for x in z[::2])
        if count!=r['count']:raise ValueError(f"Unexpected occurrence count: {r['old'][:150]} ({count}/{r['count']})")
        for i in range(0,len(z),2):z[i]=z[i].replace(r['old'],r['new'])
        s=''.join(z)
    if s.count('</head>')!=1:raise ValueError('Missing unique head closing tag')
    s=s.replace('</head>',e['css']+'</head>',1)
    if re.findall(SCRIPT,s,re.I)!=re.findall(SCRIPT,orig,re.I):raise ValueError('Script preservation check failed')
    return s

def main():
    p=argparse.ArgumentParser();p.add_argument('--repo',required=True);p.add_argument('--out',required=True);a=p.parse_args()
    repo=Path(a.repo).expanduser().resolve();out=Path(a.out).expanduser().resolve()
    if out==repo or repo in out.parents or out in repo.parents:raise SystemExit('Choose a new review directory outside the repository.')
    if out.exists():raise SystemExit('Review output already exists. Choose a new empty path.')
    home=repo/'index.html'
    if not home.is_file() or blob(home.read_bytes())!=HOME_SHA:raise SystemExit('INPUT BLOCKED: Home differs from the uploaded/verified baseline. Review local changes and port only the approved edits.')
    generated={};manifest=json.loads((HERE/'display-patches.json').read_text())
    for path,e in manifest.items():
        f=repo/path
        if not f.is_file():raise SystemExit('INPUT BLOCKED: missing '+path)
        raw=f.read_bytes()
        if blob(raw)!=e['sha']:raise SystemExit('INPUT BLOCKED: local '+path+' differs from the verified remote source; do not overwrite. Review local changes and port exact display edits.')
        generated[path]=transform(raw.decode('utf-8'),e)
    shutil.copytree(HERE/'candidate',out)
    for path,s in generated.items():
        f=out/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(s,encoding='utf-8')
    print('Prepared candidate HTML and cover only:',out)
    print('Repository unchanged. Media assets remain in the repository; verify relative paths in actual local integration.')
if __name__=='__main__':main()
