import json,subprocess,sys,datetime as d,statistics as st
def dur(sha):
  out={}
  for p in (1,2,3):
    r=json.loads(subprocess.check_output(['gh','api',f'repos/Juanmaes83/floorplan-3d/commits/{sha}/check-runs?per_page=100&page={p}']))
    for j in r['check_runs']:
      if j['status']=='completed' and j['conclusion'] in('success','cancelled') and j.get('started_at') and j.get('completed_at'):
        t=lambda s:d.datetime.fromisoformat(s.replace('Z','+00:00'));v=(t(j['completed_at'])-t(j['started_at'])).total_seconds()
        if v>120:out[j['name']]=v
  return out
ctrl=dur('9f6ce5da7ed55e3e121f02488ff7e646a1c3a8e9')
for label,sha in [('28df','28df435c3cf3bec5412e8cc98997150377e2fcc7'),('66ef','66efc24bc8edea9dd40b4f587508bbe8ab88bb0f')]:
  c=dur(sha);common=[k for k in c if k in ctrl]
  rs=sorted(((c[k]/ctrl[k]),k) for k in common)
  print(f"{label} vs #335: {len(common)} trabajos >2 min; ratio mediano {st.median([r for r,_ in rs]):.2f}")
  for r,k in rs[-5:]:print(f"   {r:.2f}  {k}  {ctrl[k]/60:.1f}->{c[k]/60:.1f} min")
