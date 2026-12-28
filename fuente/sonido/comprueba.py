"""Hoja de control del seguimiento de rpm: python comprueba.py salida.png [banco,banco…]"""
import sys; from motor import *; from fuentes import F; from PIL import Image,ImageDraw; from multiprocessing import Pool
W,H=336,250
def uno(a):
    k,s=a; s=segmento(dict(s)); t0,t1=s['G'][0][0],s['G'][-1][0]; Y=s['Y']; n=len(Y); fm=max(w for _,w in s['G'])*3.4; x=carga(s['i'],max(0,t0-.05),t1+.05); FF,T,Z=stft(x,SR,nperseg=4096,noverlap=4096-max(96,len(x)//400),nfft=16384); S=20*np.log10(np.abs(Z[FF<=fm])+1e-7); S=np.clip((S-np.percentile(S,45))/(np.percentile(S,99.7)-np.percentile(S,45)),0,1)[::-1]; g=Image.fromarray((S*255).astype('uint8')).resize((W-4,H)).convert('RGB'); D=ImageDraw.Draw(g); tt,f=s['f']
    for h,c in((1,(255,60,60)),(2,(255,170,0))): D.line([((u-tt[0])/(tt[-1]-tt[0])*(W-4),H-v*h/fm*H) for u,v in zip(tt,f)],fill=c)
    # nitidez de los armónicos una vez alineados los ciclos: energía en múltiplos exactos frente al resto
    M=min(n,24); q=[]
    for a0 in range(0,n-M+1,max(1,M//2)): P=np.abs(np.fft.rfft((Y[a0:a0+M]*np.hanning(M*Y.shape[1]).reshape(M,-1)).ravel()))**2; b=np.arange(len(P)); of=np.abs((b+M/2)%M-M/2); up=b<M*s['b']*6; q.append(P[(of<=1.5)&up].sum()/P[up].sum())
    return k,s['i'],s['c'],g,f"{k} {s['i']} {s['c']} rpm {s['r'].min():.0f}-{s['r'].max():.0f} arm {np.median(q)*100:.0f}% n{n}"
L=[(k,s) for k in (sys.argv[2].split(',') if len(sys.argv)>2 else F) for s in F[k]]
with Pool(4) as po: R=po.map(uno,L)
im=Image.new('RGB',(W*5,(H+16)*((len(R)+4)//5))); d=ImageDraw.Draw(im)
for q,(k,i,c,g,t) in enumerate(R): im.paste(g,((q%5)*W,(q//5)*(H+16)+16)); d.text(((q%5)*W+2,(q//5)*(H+16)+2),t,fill=(255,220,80)); print(t)
im.save(sys.argv[1])
