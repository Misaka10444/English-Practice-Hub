import csv,json,gzip,base64,re,sys,pathlib
# Build from the upstream ECDICT CSV and Kaikki English JSONL gzip.
def build(csvfile, wikifile):
    words={}
    with open(csvfile,encoding='utf-8',newline='') as rows:
        for row in csv.DictReader(rows):
            term=row['word'].strip()
            if not re.fullmatch("[a-z][a-z '-]*",term): continue
            if not (row['tag'] or row['collins'] or row['oxford'] or 0<int(row['frq'] or 0)<=15000 or re.search(r' (out|off|on|up|over|down|into|away|for|through|back|after|with|of)$',term)): continue
            gloss='；'.join(x for x in row['translation'].split('\\n') if not x.startswith('['))
            if len(gloss)<=500 and re.search('[一-龥]',gloss):
                words[term]=[gloss,row['phonetic']]
    variants={}
    with gzip.open(wikifile,'rt',encoding='utf-8') as rows:
        for line in rows:
            entry=json.loads(line)
            term=entry.get('word')
            if entry.get('lang_code')!='en' or term not in words: continue
            for sound in entry.get('sounds') or []:
                tags=sound.get('tags',[])
                ipa=sound.get('ipa','')
                if not re.fullmatch('/[^/…-]{1,70}/',ipa): continue
                if re.search('rare|dated|historical|dialectal|nonstandard|uncommon|obsolete|archaic|regional|formerly|less common',' '.join(tags)+' '+sound.get('note',''),re.I): continue
                rank=0 if 'General-American' in tags else 1 if 'US' in tags else 2 if not tags else 3
                if rank==3: continue
                choices=variants.setdefault(term,{})
                choices[ipa]=min(rank,choices.get(ipa,3))
    sounds={}
    for term, choices in variants.items():
        ipa=min(choices,key=lambda v:(choices[v],'(' in v))
        us=choices[ipa]<2
        sounds[term]=[ipa,us,sum((v<2)==us for v in choices.values())>1]
    for name,data in [('glosses',words),('sounds',sounds)]:
        raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
        compressed=base64.b64encode(gzip.compress(raw,mtime=0)).decode()
        pathlib.Path('docs',name+'.js').write_text('// See dictionary.txt for source and license.\nwindow.'+name+'Data="'+compressed+'";\n',encoding='utf-8')
        print(name,len(data),len(compressed))
if __name__=='__main__':
    build(*sys.argv[1:])
