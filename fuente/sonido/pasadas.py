# localiza cada pasada, ajusta el efecto Doppler y deduce velocidad y rpm reales
import sys; from motor import *; from scipy.signal import find_peaks; from scipy.optimize import minimize; from multiprocessing import Pool; import json
i,f0i,dist=int(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]) if len(sys.argv)>3 else 1.2; x=carga(i); sos=butter(4,[2000,9000],'band',fs=SR,output='sos'); e=np.sqrt(gaussian_filter1d(sosfiltfilt(sos,x)**2,.05*SR))[::480]; pk,_=find_peaks(e,height=np.percentile(e,90)*.6,distance=int(dist*100),prominence=np.percentile(e,95)*.25)
def dop(t,p): f0,v,d,tc=p; u=v*(t-tc); return f0/(1+v*u/(343*np.sqrt(d*d+u*u)))
def uno(k):
    tc=pk[k]/100; a=max(0,tc-1.3); y=x[int(a*SR):int((tc+1.6)*SR)]; n=4096; F,T,Z=stft(y,SR,nperseg=n,noverlap=n-512,nfft=8192); L=np.log(np.abs(Z)+1e-7); L-=uniform_filter1d(L,61,axis=0); L=np.clip(L,-1,3.5); df=F[1]; T=T+a; J=np.arange(len(T))
    def co(p):
        if not(20<p[1]<105 and 2<p[2]<60 and f0i*.8<p[0]<f0i*1.25 and abs(p[3]-tc)<.7): return 9
        f=dop(T,p); s=0
        for h,w in((.5,.5),(1,1),(1.5,.5),(2,1),(3,.8),(4,.5)): b=np.minimum(f*h/df,L.shape[0]-2); q=b.astype(int); u=b-q; s+=w*np.mean((L[q,J]*(1-u)+L[q+1,J]*u))
        return -s
    B=min(((co((f,v,d,tc+o)),(f,v,d,tc+o)) for f in np.arange(f0i*.84,f0i*1.2,6) for v in(60,72,82) for d in(6,12,25) for o in np.arange(-.3,.31,.1)),key=lambda q:q[0]); r=minimize(co,B[1],method='Nelder-Mead',options=dict(xatol=.01,fatol=1e-4,maxiter=600)); p=r.x; return dict(t=round(tc,2),f0=round(p[0],1),kmh=round(p[1]*3.6),d=round(p[2],1),tc=round(p[3],3),q=round(-r.fun,2),rpm3=round(p[0]*20),niv=round(float(e[pk[k]]/e.max()),2))
if __name__=='__main__':
    with Pool(4) as po: R=po.map(uno,range(len(pk)))
    for r in R: print(r)
    json.dump([{k:float(v) for k,v in r.items()} for r in R],open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pasadas',f'pas_{i}.json'),'w'))
