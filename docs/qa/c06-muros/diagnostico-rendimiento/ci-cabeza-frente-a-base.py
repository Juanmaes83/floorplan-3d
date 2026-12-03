import json,subprocess,sys,datetime as d,statistics as st
def jobs(sha):
  out=[]
  for p in (1,2,3):
    r=json.loads(subprocess.check_output(['gh','api',f'repos/Juanmaes83/floorplan-3d/commits/{sha}/check-runs?per_page=100&page={p}']))
    out+=r['check_runs']
  return out
t=lambda s:d.datetime.fromisoformat(s.replace('Z','+00:00'))
for label,sha in [(a.split('=')[0],a.split('=')[1]) for a in sys.argv[1:]]:
  js=[j for j in jobs(sha) if j['status']=='completed' and j['conclusion']=='success' and j.get('started_at') and j.get('completed_at')]
  dur={j['name']:(t(j['completed_at'])-t(j['started_at'])).total_seconds() for j in js}
  pairs=[]
  for n,v in dur.items():
    if n.startswith('presentation-regressions (') :
      b=n.replace('presentation-regressions (','presentation-regressions-base (')
      if b in dur:pairs.append((n[26:-1],v,dur[b]))
  if not pairs:print(label,'sin pares');continue
  rs=[h/b for _,h,b in pairs]
  print(f"{label}: {len(pairs)} pares, cabeza/base mediana {st.median(rs):.2f} (min {min(rs):.2f}, max {max(rs):.2f}); suma cabeza {sum(h for _,h,_ in pairs)/60:.1f} min, base {sum(b for _,_,b in pairs)/60:.1f} min")
