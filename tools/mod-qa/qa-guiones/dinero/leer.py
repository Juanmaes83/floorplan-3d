import zipfile,re,sys
z=zipfile.ZipFile(sys.argv[1]);ss=re.findall(r'<si>.*?</si>',z.read('xl/sharedStrings.xml').decode(),re.S);ss=[re.sub('<[^>]+>','',s) for s in ss];t=0
for r in re.findall(r'<row.*?</row>',z.read('xl/worksheets/sheet1.xml').decode(),re.S):
  d={}
  for m in re.finditer(r'<c r="([A-Z]+)\d+"([^>]*?)(?:/>|>(.*?)</c>)',r,re.S):
    v=re.search('<v>(.*?)</v>',m[3] or '');v=v and v[1];d[m[1]]=('TEXTO:'+ss[int(v)]) if 't="s"' in m[2] else v
  print({k:d.get(k) for k in ['F','I','N','O','AA']})
  if d.get('AA') and not str(d['AA']).startswith('TEXTO'): t+=float(d['AA'])
print('SUMA(AA) en hoja es-ES:',t)
