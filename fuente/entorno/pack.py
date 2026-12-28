import pickle,json,zlib,base64,sys,numpy as np
r=pickle.load(open(sys.argv[1],'rb'))
# nombre, lugar, país(ISO), ancho, bioma, nivel del agua (None=sin agua), colores de piano
M={
'es-ascari':('Race Resort Ascari','Ronda, Málaga','ES',11,'mediterraneo',None,'rb'),
'es-jerez':('Circuito de Jerez – Ángel Nieto','Jerez de la Frontera','ES',12,'mediterraneo',None,'rw'),
'es-1991':('Circuit de Barcelona-Catalunya','Montmeló','ES',12.5,'mediterraneo',None,'rw'),
'es-2026':('Madring','Madrid','ES',12.5,'urbano',None,'ry'),
'mc-1929':('Circuit de Monaco','Monte Carlo','MC',9.6,'urbano',.4,'rw'),
'be-1925':('Circuit de Spa-Francorchamps','Stavelot','BE',12.5,'bosque',None,'ry'),
'it-1922':('Autodromo Nazionale Monza','Monza','IT',11.5,'bosque',None,'rwg'),
'gb-1948':('Silverstone Circuit','Silverstone','GB',14,'pradera',None,'rwb'),
'de-nord':('Nürburgring Nordschleife','Nürburg','DE',9.2,'bosque',None,'rw'),
'fr-lemans':('Circuit de la Sarthe','Le Mans','FR',11.5,'bosque',None,'bw'),
'jp-1962':('Suzuka Circuit','Suzuka','JP',12,'bosque',None,'rw'),
'br-1940':('Autódromo José Carlos Pace – Interlagos','São Paulo','BR',12.5,'tropical',None,'gy'),
'at-1969':('Red Bull Ring','Spielberg','AT',12.5,'alpino',None,'rw'),
'us-laguna':('WeatherTech Raceway Laguna Seca','Monterey','US',13,'seco',None,'rw'),
'us-2012':('Circuit of the Americas','Austin','US',14,'pradera',None,'rwb'),
'au-bathurst':('Mount Panorama','Bathurst','AU',10.5,'seco',None,'rw'),
'gb-brands':('Brands Hatch','Fawkham','GB',10.5,'bosque',None,'rw'),
'it-1953':('Autodromo Enzo e Dino Ferrari','Imola','IT',12,'mediterraneo',None,'rwg'),
'it-1914':('Autodromo del Mugello','Scarperia','IT',13.5,'mediterraneo',None,'rwg'),
'pt-2008':('Autódromo do Algarve','Portimão','PT',13.5,'mediterraneo',None,'rg'),
'pt-1972':('Autódromo do Estoril','Estoril','PT',12.5,'mediterraneo',None,'rg'),
'nl-1948':('Circuit Zandvoort','Zandvoort','NL',12,'dunas',.2,'ob'),
'hu-1986':('Hungaroring','Mogyoród','HU',12,'pradera',None,'rwg'),
'de-1932':('Hockenheimring','Hockenheim','DE',13,'bosque',None,'ry'),
'de-1927':('Nürburgring Grand Prix','Nürburg','DE',12.5,'bosque',None,'rw'),
'fr-1969':('Circuit Paul Ricard','Le Castellet','FR',12.5,'ricard',None,'bw'),
'fr-1960':('Circuit de Nevers Magny-Cours','Magny-Cours','FR',12,'pradera',None,'bw'),
'ca-1978':('Circuit Gilles-Villeneuve','Montréal','CA',11.5,'parque',10.6,'rw'),
'au-1953':('Albert Park Circuit','Melbourne','AU',13,'parque',None,'yg'),
'us-1909':('Indianapolis (trazado mixto)','Indianápolis','US',14,'pradera',None,'rw'),
'us-1956':('Watkins Glen International','Watkins Glen','US',12,'bosque',None,'bw'),
'us-2022':('Miami International Autodrome','Miami Gardens','US',13,'tropicalurbano',None,'tw'),
'us-2023':('Las Vegas Strip Circuit','Las Vegas','US',13,'urbano',None,'rw'),
'mx-1962':('Autódromo Hermanos Rodríguez','Ciudad de México','MX',13,'parque',None,'rwg'),
'ar-1952':('Autódromo Oscar y Juan Gálvez','Buenos Aires','AR',13,'pradera',None,'bw'),
'sg-2008':('Marina Bay Street Circuit','Singapur','SG',11.5,'tropicalurbano',None,'rw'),
'cn-2004':('Shanghai International Circuit','Shanghái','CN',14,'parque',None,'ry'),
'my-1999':('Sepang International Circuit','Sepang','MY',16,'tropical',None,'by'),
'ae-2009':('Yas Marina Circuit','Abu Dabi','AE',13.5,'desierto',.3,'bw'),
'bh-2002':('Bahrain International Circuit','Sakhir','BH',14.5,'desierto',None,'rw'),
'qa-2004':('Lusail International Circuit','Lusail','QA',12.5,'desierto',None,'pw'),
'sa-2021':('Jeddah Corniche Circuit','Yeda','SA',12,'tropicalurbano',.3,'gw'),
'az-2016':('Baku City Circuit','Bakú','AZ',11.5,'urbano',-27.4,'rb'),
'tr-2005':('Intercity Istanbul Park','Estambul','TR',14.5,'mediterraneo',None,'rw'),
'za-1961':('Kyalami Grand Prix Circuit','Midrand','ZA',12.5,'seco',None,'gy'),
}
out=[];tot=0
def enc(a):
    a=np.asarray(np.round(a),dtype=np.int64); d=np.diff(np.concatenate([[0],a])); assert abs(d).max()<32767,abs(d).max()
    return ((d.astype(np.int16).astype(np.int32)<<1)^(d.astype(np.int32)>>31)).astype(np.uint16)
for k,m in M.items():
    t=r[k]; n=len(t['X']); ny,nx=t['g'].shape
    p=[enc(t['X']*10),enc(t['Y']*10),enc((t['h']-t['h'].min())*20),enc((t['g'].ravel()-t['h'].min())*5),enc((t['far'].ravel()-t['h'].min())*2)]
    raw=np.concatenate(p); b=(raw&255).astype(np.uint8).tobytes()+(raw>>8).astype(np.uint8).tobytes()
    c=zlib.compressobj(9,zlib.DEFLATED,-15); z=c.compress(b)+c.flush(); tot+=len(z)
    lab=[]
    for s,nm in (t['labels'] or []):
        if nm and not any(q in nm for q in('Circuito de Jerez','Route ','Circuit','Boxen')) and (not lab or lab[-1][1]!=nm): lab.append([int(s),nm])
    out.append(dict(id=k,name=m[0],loc=m[1],cc=m[2],h0=round(float(t['h'].min()),1),w=m[3],bio=m[4],water=m[5],kerb=m[6],street=bool(t['street']),lat=round(float(t['lat']),3),n=n,L=round(float(t['L']),1),nx=nx,ny=ny,bx=[round(float(v),1) for v in t['bx']],by=[round(float(v),1) for v in t['by']],lab=lab,d=base64.b64encode(z).decode()))
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'))
import os; print(len(out),'circuitos',tot,os.path.getsize(sys.argv[2])); print([ (o['id'],o['lab'][:4]) for o in out if o['lab']])
