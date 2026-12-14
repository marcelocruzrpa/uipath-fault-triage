import json
D=json.load(open('cases.json',encoding='utf-8')); R=[json.load(open(f'answers{i}.json',encoding='utf-8')) for i in (1,2)]
print(R[0][0].get('model')); n=len(D['cases'])
print(f"{'case':28}{'want':13} {'real':>9} {'cred':>9} {'infra':>9} {'code':>9} {'fix':>9} {'ui':>9} {'text':>9} {'inv':>9} {'score':>9} {'conf':>9} {'p2+p3':>9} {'app':>9}")
for i,(name,act,lane,size,_) in enumerate(D['cases']):
    row=[]
    for r in R:
        a=r[i]['answers']; p=a['cause']['probabilities']; x=a['fix_complexity']
        row.append([a['is_real']['noul'],p['credentials'],p['infrastructure'],p['code_defect'],a['fix_in_code']['noul'],a['ui_step']['noul'],a['text_enough']['noul'],a['needs_investigation']['noul'],x['score'],x.get('confidence') or 0,x['probabilities']['2']+x['probabilities']['3'],a['app']['probabilities']['app_1']])
    print(f"{name:28}{lane+' '+size:13} "+' '.join(f"{a:.2f}/{b:.2f}" for a,b in zip(*row)))
print()
for k,(same,name,_,_) in enumerate(D['pairs']):
    print('SAME' if same else 'DIFF',f"{name:34}",*[r[n+k]['answers']['earlier_1']['noul'] for r in R])
