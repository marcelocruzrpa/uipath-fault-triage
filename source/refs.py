"""Put the content of activity-configurations.json references into a flow, or put the references back:
refs.py inline <flow> | refs.py restore <flow> <original flow>"""
import json,sys
mode,flow=sys.argv[1:3]
cfg=json.load(open('activity-configurations.json',encoding='utf8'))
d=json.load(open(flow,encoding='utf8'))
def ptr(r):
    o=cfg
    for k in r.split('#/')[1].split('/'): o=o[k]
    return o
def inline(o):
    if isinstance(o,dict):
        if set(o)=={'$ref'} and o['$ref'].startswith('./activity-configurations.json#/'): return ptr(o['$ref'])
        return {k:inline(v) for k,v in o.items()}
    if isinstance(o,list): return [inline(v) for v in o]
    return o
if mode=='inline': d=inline(d)
else:
    # put each reference back where the original had it
    orig={n['id']:n for n in json.load(open(sys.argv[3],encoding='utf8'))['nodes']}
    n_=0
    for n in d['nodes']:
        det=(orig.get(n['id'],{}).get('inputs') or {}).get('detail') or {}
        ref=det.get('optionalConfiguration')
        if isinstance(ref,dict) and '$ref' in ref:
            cur=n['inputs']['detail'].get('optionalConfiguration')
            assert cur==ptr(ref['$ref']),(n['id'],'configuration changed')
            n['inputs']['detail']['optionalConfiguration']=ref; n_+=1
    print('restored',n_)
json.dump(d,open(flow,'w',encoding='utf8',newline='\n'),indent=2,ensure_ascii=False)
