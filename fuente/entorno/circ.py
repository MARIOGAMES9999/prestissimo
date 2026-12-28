import json,math,os,io,sys,concurrent.futures as cf,urllib.request,subprocess
import numpy as np
from PIL import Image
from scipy.interpolate import splprep,splev
from scipy.ndimage import gaussian_filter,gaussian_filter1d,minimum_filter,map_coordinates,grey_opening
D=sys.argv[1]; OUT=sys.argv[2]
geo=json.load(open(D+'/f1.geojson'))
T={}
for f in geo['features']: T[f['properties']['id']]=dict(p=f['properties'],c=[(b,a) for a,b,*_ in f['geometry']['coordinates']])
def load(n): return json.load(open(f'{D}/{n}.json'))['elements']
def chain(ways,start,excl=()):
    W={w['id']:[(g['lat'],g['lon']) for g in w['geometry']] for w in ways if w['type']=='way'}
    nm={w['id']:w.get('tags',{}).get('name') or '' for w in ways}
    cur=start; pts=list(W[start]); used=[start]; labels=[(0,nm[start])]
    for _ in range(300):
        end=pts[-1]
        nx=[i for i,g in W.items() if i not in used and g[0]==end and not any(e in nm[i] for e in excl)]
        if not nx: break
        i=nx[0]; labels.append((len(pts)-1,nm[i])); pts+=W[i][1:]; used.append(i)
        if pts[-1]==pts[0]: break
    return pts,labels
asc=[e for e in load('ascari') if e['id']==169907092][0]
T['es-ascari']=dict(c=[(g['lat'],g['lon']) for g in asc['geometry']])
p,l=chain(load('nord'),41395670,('Boxen','Sprint','Anbind','Rally')); T['de-nord']=dict(c=p,l=l); print('nord',len(p),p[0]==p[-1])
p,l=chain(load('laguna'),1315957507,('Pit',)); T['us-laguna']=dict(c=p); print('laguna',len(p),p[0]==p[-1])
rel=[e for e in load('bathurst') if e['id']==6942508][0]; pts=[]
segs=[[(g['lat'],g['lon']) for g in m['geometry']] for m in rel['members'] if m['role']=='circuit']
pts=segs.pop(0)
while segs:
    for k,s in enumerate(segs):
        if s[0]==pts[-1]: pts+=s[1:]; break
        if s[-1]==pts[-1]: pts+=s[::-1][1:]; break
    else: print('bath break',len(segs)); break
    segs.pop(k)
T['au-bathurst']=dict(c=pts); print('bath',len(pts),pts[0]==pts[-1])
for n,i in(('jerez2','es-jerez'),):
    if os.path.exists(f'{D}/{n}.json'):
        for e in load(n): print(n,e['id'],e.get('tags',{}).get('name'),e.get('tags',{}).get('oneway'),len(e['geometry']),(e['geometry'][0]['lat'],e['geometry'][0]['lon']),(e['geometry'][-1]['lat'],e['geometry'][-1]['lon']))
import xml.etree.ElementTree as ET
def osmx(fn):
    R=ET.parse(f'{D}/{fn}.osm').getroot(); nd={x.get('id'):(float(x.get('lat')),float(x.get('lon'))) for x in R.iter('node')}
    W=[]
    for w in R.iter('way'):
        t={a.get('k'):a.get('v') for a in w.findall('tag')}
        W.append(dict(type='way',id=int(w.get('id')),tags=t,geometry=[dict(lat=nd[x.get('ref')][0],lon=nd[x.get('ref')][1]) for x in w.findall('nd')]))
    return W,R
def chain2(ways,start):
    W={w['id']:[(g['lat'],g['lon']) for g in w['geometry']] for w in ways}; nm={w['id']:w['tags'].get('name') or '' for w in ways}
    pts=list(W.pop(start)); lab=[(0,nm[start])]
    while pts[-1]!=pts[0]:
        for i,g in W.items():
            if g[0]==pts[-1]: break
        else:
            for i,g in W.items():
                if g[-1]==pts[-1]: g=g[::-1]; break
            else: print('chain2 break',len(W),pts[-1]); break
        lab.append((len(pts)-1,nm[i])); pts+=g[1:]; W.pop(i)
    return pts,lab
W,_=osmx('jerez'); p,l=chain([w for w in W if w['tags'].get('highway')=='raceway'],773658483,('Pit','lane','Senna')); T['es-jerez']=dict(c=p,l=l); print('jerez',len(p),p[0]==p[-1])
W,R=osmx('brandsrel'); W=[w for w in W if w['tags'].get('name')!='Pit Lane']; p,l=chain2(W,25805012); T['gb-brands']=dict(c=p,l=l); print('brands',len(p),p[0]==p[-1])
W,R=osmx('mansrel'); rel=[x for x in R.iter('relation')][0]; ok={int(m.get('ref')) for m in rel.findall('member') if m.get('type')=='way' and m.get('role')==''}
p,l=chain2([w for w in W if w['id'] in ok],773623628); T['fr-lemans']=dict(c=p,l=l); print('mans',len(p),p[0]==p[-1])
OSM={'de-nord','es-ascari','us-laguna','au-bathurst','es-jerez','gb-brands','fr-lemans'}
START={'us-laguna':(36.5860,-121.7549),'es-jerez':(36.7091,-6.0322),'gb-brands':(51.3600,0.2599),'fr-lemans':(47.9500,.20775)}
CAP={'be-1925':18,'au-bathurst':16,'de-nord':18,'us-laguna':15,'us-2012':12,'at-1969':12,'za-1961':9,'br-1940':10,'jp-1962':10,'pt-2008':11,'it-1914':10,'mc-1929':11,'es-ascari':12,'gb-brands':11}
DZ={'mx-1962':2.8,'ar-1952':7,'sg-2008':5.3,'my-1999':22,'it-1922':12.8,'ae-2009':10,'cn-2004':7,'it-1953':32,'us-1909':2}
os.makedirs(D+'/tiles',exist_ok=True)
def tile(z,x,y):
    x%=2**z; fn=f'{D}/tiles/{z}_{x}_{y}.png'
    if not os.path.exists(fn):
        for k in range(4):
            try:
                b=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',timeout=30).read(); open(fn,'wb').write(b); break
            except Exception as e: err=e
        else: print('tile fail',z,x,y,err); return np.zeros((256,256))
    a=np.asarray(Image.open(fn).convert('RGB')).astype(float)
    return a[...,0]*256+a[...,1]+a[...,2]/256-32768
class Dem:
    def __init__(s,lat0,lon0,lat1,lon1,z):
        n=2**z; fx=lambda lo:(lo+180)/360*n; fy=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
        s.fx,s.fy=fx,fy; s.x0=int(fx(lon0)); s.x1=int(fx(lon1)); s.y0=int(fy(lat1)); s.y1=int(fy(lat0))
        ks=[(x,y) for y in range(s.y0,s.y1+1) for x in range(s.x0,s.x1+1)]
        with cf.ThreadPoolExecutor(16) as ex: r=list(ex.map(lambda k:tile(z,*k),ks))
        W=s.x1-s.x0+1; s.a=np.vstack([np.hstack(r[i*W:(i+1)*W]) for i in range(s.y1-s.y0+1)])
        s.mpp=156543.03*math.cos(math.radians((lat0+lat1)/2))/n
    def __call__(s,lat,lon,arr=None):
        lat=np.asarray(lat,float); lon=np.asarray(lon,float); n=1
        X=(np.vectorize(s.fx)(lon)-s.x0)*256-.5; Y=(np.vectorize(s.fy)(lat)-s.y0)*256-.5
        return map_coordinates(s.a if arr is None else arr,[Y,X],order=1,mode='nearest')
for _k in('fr-1969','sg-2008'): T[_k]['c']=T[_k]['c'][:1]+T[_k]['c'][1:][::-1]
STREET={'us-1909x','mc-1929','sg-2008','az-2016','sa-2021','us-2023','us-2022','au-1953','ru-2014','es-2026','ca-1978'}
res={}
def proc(k):
    c=T[k]['c']; c=c[:-1] if c[0]==c[-1] else c
    c=[c[i] for i in range(len(c)) if c[i]!=c[i-1]]
    la=np.array([a for a,b in c]); lo=np.array([b for a,b in c]); la0,lo0=(la.min()+la.max())/2,(lo.min()+lo.max())/2
    mx=111320*math.cos(math.radians(la0)); my=110950
    x=(lo-lo0)*mx; y=(la-la0)*my
    m=len(x); nx_,ny_,src=[],[],[]
    for i in range(m):
        x0,y0,x1,y1=x[i],y[i],x[(i+1)%m],y[(i+1)%m]; d=math.hypot(x1-x0,y1-y0); nx_.append(x0); ny_.append(y0); src.append(i)
        if d>45:
            q=int(d//14); e=11/d
            for f in np.linspace(e,1-e,q): nx_.append(x0+(x1-x0)*f); ny_.append(y0+(y1-y0)*f); src.append(i)
    lab=T[k].get('l'); ox,oy=x,y
    x=np.array(nx_+[nx_[0]]); y=np.array(ny_+[ny_[0]])
    s=.4 if k in OSM or k=='mc-1929' else 1.0
    (tck,u)=splprep([x,y],s=len(x)*s*s,per=1,k=3)
    uu=np.linspace(0,1,40001); X,Y=splev(uu,tck)
    def resamp(X,Y,step):
        X=np.append(X,X[0]) if X[0]!=X[-1] or Y[0]!=Y[-1] else X; Y=np.append(Y,Y[0]) if len(Y)<len(X) else Y
        S=np.concatenate([[0],np.cumsum(np.hypot(np.diff(X),np.diff(Y)))]); L=S[-1]; n=int(round(L/step)); si=np.arange(n)*L/n
        return np.interp(si,S,X),np.interp(si,S,Y),L
    X,Y,L=resamp(X,Y,4.0)
    sg=.8 if k=='mc-1929' else 1.6; X=gaussian_filter1d(X,sg,mode='wrap'); Y=gaussian_filter1d(Y,sg,mode='wrap')
    Rm=8.6 if k=='mc-1929' else 14.
    def curv(X,Y):
        dx=(np.roll(X,-1)-np.roll(X,1))/2;dy=(np.roll(Y,-1)-np.roll(Y,1))/2;ddx=np.roll(X,-1)-2*X+np.roll(X,1);ddy=np.roll(Y,-1)-2*Y+np.roll(Y,1)
        return (dx*ddy-dy*ddx)/(dx*dx+dy*dy)**1.5
    for it in range(4000):
        c=np.abs(curv(X,Y)); w=(c>1/Rm).astype(float)
        if not w.any(): break
        w=np.clip(gaussian_filter1d(w,3,mode='wrap')*2,0,1)*.5
        X=X+w*((np.roll(X,1)+np.roll(X,-1))/2-X); Y=Y+w*((np.roll(Y,1)+np.roll(Y,-1))/2-Y)
        if it%20==19: X,Y,L=resamp(X,Y,4.0)
    # separar tramos demasiado juntos
    sepmin=17 if k=='mc-1929' else 22 if k in STREET else 26
    if k!='jp-1962':
        for it in range(60):
            n=len(X); dst=np.hypot(X[:,None]-X[None],Y[:,None]-Y[None]); ii=np.abs(np.arange(n)[:,None]-np.arange(n)[None]); ii=np.minimum(ii,n-ii)
            dst[ii<25]=1e9; j=dst.argmin(1); dm=dst[np.arange(n),j]; bad=dm<sepmin
            if not bad.any(): break
            px=np.where(bad,(X-X[j])/np.maximum(dm,.5)*(sepmin-dm)*.35,0); py=np.where(bad,(Y-Y[j])/np.maximum(dm,.5)*(sepmin-dm)*.35,0)
            X=X+gaussian_filter1d(px,6,mode='wrap')*1.5; Y=Y+gaussian_filter1d(py,6,mode='wrap')*1.5
        X=gaussian_filter1d(X,1.2,mode='wrap'); Y=gaussian_filter1d(Y,1.2,mode='wrap')
    X,Y,L=resamp(X,Y,8.0); n=len(X)
    off=0
    if k in START: q=START[k]; off=int(np.argmin(np.hypot(X-(q[1]-lo0)*mx,Y-(q[0]-la0)*my)))
    elif k=='es-ascari':
        c=gaussian_filter1d(np.abs(curv(X,Y)),2,mode='wrap')<1/500; best=(0,0); run=0
        for i in range(2*n):
            run=run+1 if c[i%n] else 0
            if run>best[0] and run<n: best=(run,i)
        off=(best[1]-int(best[0]*.5))%n; print('ascari recta',best[0]*8)
    X=np.roll(X,-off); Y=np.roll(Y,-off)
    if lab: lab=[(int(np.argmin(np.hypot(X-ox[i%len(ox)],Y-oy[i%len(oy)])))*8,t) for i,t in lab]
    tr=lambda X,Y:(la0+np.asarray(Y)/my,lo0+np.asarray(X)/mx)
    M=750; bx=[X.min()-M,X.max()+M]; by=[Y.min()-M,Y.max()+M]
    a,b=tr([bx[0],bx[1]],[by[0],by[1]]); dem=Dem(a[0],b[0],a[1],b[1],14)
    arr=dem.a; r=max(1,int(round(30/dem.mpp)))
    street=k in STREET
    if street: arr=grey_opening(gaussian_filter(arr,1),size=int(90/dem.mpp)|1)
    arr=gaussian_filter(arr,(40 if street else 18)/dem.mpp)
    lt,ln=tr(X,Y); h=dem(lt,ln,arr); hs=gaussian_filter1d(h,(75 if street else 32)/8,mode='wrap')
    n=len(X); ds=L/n; cap=CAP.get(k,8)/100
    if k in DZ: hs=hs.mean()+(hs-hs.mean())*DZ[k]/np.ptp(hs)
    for it in range(3000):
        g_=np.abs(np.roll(hs,-1)-hs)/ds; b_=(g_>cap).astype(float)
        if not b_.any(): break
        w=np.clip(gaussian_filter1d(b_,4,mode='wrap')*2,0,1)*.5; hs=hs+w*((np.roll(hs,1)+np.roll(hs,-1))/2-hs)
    if k=='jp-1962':
        D2=np.hypot(X[:,None]-X[None],Y[:,None]-Y[None]); ii=np.abs(np.arange(n)[:,None]-np.arange(n)[None]); D2[np.minimum(ii,n-ii)<25]=1e9; i,j=np.unravel_index(D2.argmin(),D2.shape); i,j=min(i,j),max(i,j)
        gap=hs[j]-hs[i]; need=7.2-gap; ar=np.arange(n); hs=hs-need*.55*np.exp(-((ar-i)*ds/110)**2)+need*.45*np.exp(-((ar-j)*ds/110)**2); print('suzuka cruce',i*ds,j*ds,gap,hs[j]-hs[i])
    G=160 if k=='de-nord' else 112
    ex=bx[1]-bx[0]; ey=by[1]-by[0]; nx=G if ex>=ey else max(40,int(G*ex/ey)); ny=G if ey>ex else max(40,int(G*ey/ex))
    gx,gy=np.meshgrid(np.linspace(*bx,nx),np.linspace(by[1],by[0],ny)); a,b=tr(gx,gy); g=dem(a,b,arr)
    R=np.geomspace(1200,32000,18); A=np.arange(144)*2*math.pi/144
    a,b=tr([-33000,33000],[-33000,33000]); far=Dem(a[0],b[0],a[1],b[1],10)
    ax,ay=np.meshgrid(A,R); fxx=np.sin(ax)*ay; fyy=np.cos(ax)*ay; a,b=tr(fxx,fyy); fh=far(a,b,gaussian_filter(far.a,1))
    area=np.sum(X*np.roll(Y,-1)-np.roll(X,-1)*Y)/2
    dh=np.diff(np.append(hs,hs[0]))/(L/n)
    print(f'{k:12s} L={L:7.0f} ref={T[k].get("p",{}).get("length")} {"CCW" if area>0 else "CW"} dz={hs.max()-hs.min():5.1f} maxgrad={abs(dh).max()*100:4.1f}% grid={nx}x{ny} far={fh.min():.0f}..{fh.max():.0f}',flush=True)
    return k,dict(L=L,X=X,Y=Y,h=hs,raw=h,bx=bx,by=by,g=g,far=fh,street=street,lat=la0,lon=lo0,labels=lab,area=area,orig=(ox,oy))
with cf.ThreadPoolExecutor(4) as ex:
    for k,r in ex.map(proc,[k for k in T if k not in('br-1977','ru-2014')]): res[k]=r
import pickle; pickle.dump(res,open(OUT,'wb'))
