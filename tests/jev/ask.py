"""Ask Jev every question in bodies.json: ask.py 1 2 -> answers1.json, answers2.json
UIP_CLI: path of @uipath/cli/dist/index.js. JEV_CONNECTION: id of the TypeSafe connection."""
import json,os,subprocess,sys,concurrent.futures as cf
CLI=os.environ["UIP_CLI"]; CONNECTION=os.environ["JEV_CONNECTION"]
def ask(b):
    for _ in range(3):
        r=subprocess.run(["node",CLI,"is","resources","run","create","uipath-typesafe-typesafe","systemone","--connection-id",CONNECTION,"--body",json.dumps(b["body"]),"--output","json"],capture_output=True,text=True,encoding='utf-8')
        try:
            d=json.loads(r.stdout)
            def find(o):
                if isinstance(o,dict):
                    if 'answers' in o: return o
                    for v in o.values():
                        x=find(v)
                        if x: return x
            x=find(d)
            if x: return x
        except Exception: pass
    return {"failed":(r.stdout+r.stderr)[:400]}
B=json.load(open('bodies.json',encoding='utf-8'))
for run in sys.argv[1:]:
    with cf.ThreadPoolExecutor(5) as ex: R=list(ex.map(ask,B))
    json.dump(R,open(f'answers{run}.json','w',encoding='utf-8')); print(run,sum('answers' in x for x in R),'of',len(B),next((x['failed'] for x in R if 'failed' in x),''))
