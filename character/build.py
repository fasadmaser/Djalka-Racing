import numpy as np
from collections import defaultdict
V=[]; G=defaultdict(list)
for l in open('base.obj'):
 p=l.split()
 if l.startswith('v '):V.append(list(map(float,p[1:])))
 if l.startswith('g '):g=p[1]
 if l.startswith('f '):G[g].append([int(k.split('/')[0])-1 for k in p[1:]])
v=np.array(V)
for l in open('male.target'):
 if l[0].isdigit():
  i,*d=map(float,l.split());v[int(i)]+=d
v[:,1]-=v[:13380,1].min()
v*=1.83/v[:13380,1].max()
P=[];I=[];C=[];lookup={}
for g in ['body','helper-tights','helper-l-eye','helper-r-eye']:
 for f in G[g]:
  x,y,z=v[f].mean(0);a=abs(x)
  if g=='body' and y<1.53 and a<.395:continue
  if g=='helper-tights' and (y>1.59 or a>.51):continue
  t=[]
  for i in f:
   if i not in lookup:
    x,y,z=v[i];a=abs(x);s=np.sign(x)
    c='c68766'
    if g.endswith('eye'):c='34241c' if abs(x-.031*s)<.007 and abs(y-1.716)<.007 else 'ede4d9'
    elif g=='helper-tights':
     c='25334a' if y<1.045 else 'aa4628'
     if y<.135:c='e9e5d6' if y<.048 or z>.16 else '171b24'
     if y<.88:
      center=.21-.105*y
      x+=.016*np.tanh(50*(x-s*center))
      z+=.018*np.tanh(40*(z-.042))
     else:
      x*=1.04;z=(z-.03)*1.14+.03
     if 1.04<y<1.09 or a>.47 or y>1.55:c='30272a'
     if y>1.09 and a<.018 and z>.09:c='27252a'
    elif a>.395:c="c68766" if a>.48 else "aa4628"
    elif y>1.645+max(0,z-.02)*.98 and y>1.62:
     c='271c18';x*=1.08;y+=max(0,y-1.72)*.21;z=(z-.06)*1.1+.06
    elif 1.727<y<1.737 and .012<a<.055 and z>.13:c='432921'
    elif 1.647<y<1.659 and z>.153 and a<.026:c='974f42'
    elif 1.58<y<1.65 and z>.09 and y<1.61+a*.75:c='513930'
    lookup[i]=len(P);P.append([x,y,z]);C.extend(bytes.fromhex(c))
   t.append(lookup[i])
  for j in range(2,len(t)):I.extend([t[0],t[j-1],t[j]])
with open('man.bin','wb') as out:
 for arr,d in [([len(P)],'<u4'),(P,'<f4'),(I,'<u2'),(C,'u1')]:out.write(np.array(arr,d).tobytes())
print(len(P),len(I))
