# Kucharz u fryzjera: skraca brodę (punkty siatki) i rozjaśnia włosy (tekstura). Źródła: dl/r.glb i tex-1.png, wyniki: r2.glb i tex.png.
import struct,json,numpy as np
from PIL import Image
b=open('dl/r.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);d=bytearray(b[28+n:])
def rd(i,w=False):
    a=j['accessors'][i];k={5123:np.uint16,5125:np.uint32,5126:np.float32}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    return np.frombuffer(d,k,a['count']*c,j['bufferViews'][a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
p=j['meshes'][0]['primitives'][0];P=rd(p['attributes']['POSITION']);NO=rd(p['attributes']['NORMAL']);U=rd(p['attributes']['TEXCOORD_0']);I=rd(p['indices']).reshape(-1,3).astype(int)
src=np.array(Image.open('tex-1.png').convert('RGB')).astype(float);N=len(src);im=src.copy();P0=P.copy().astype(float)
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# Broda: trójkąty ciemne i brązowe w środku.
mid=U[I].mean(1);c=src[np.clip((mid[:,1]*N).astype(int),0,N-1),np.clip((mid[:,0]*N).astype(int),0,N-1)];q=P0[I].mean(1)
dark=(c.mean(1)<120)&(c[:,0]-c[:,1]<42)&(q[:,1]>1.42)&(q[:,1]<1.56)&(q[:,2]>-.03)&(np.abs(q[:,0])<.12)
keys=[tuple(x) for x in np.round(P0,5)];beard={keys[v] for t in I[dark] for v in t}
sel=np.array([k in beard for k in keys])&(P0[:,1]<1.535);print('punkty brody',sel.sum(),'najniżej',P0[sel,1].min())
x,y,z=P0.T;low=step(1.535,1.46,y)*sel
ny=np.where(sel,1.535-(1.535-y)*.64,y);nx=x*(1-.07*low);nz=np.where(z>.05,z-(z-.05)*.2*low,z)
P[:]=np.stack([nx,ny,nz],1).astype(np.float32)
# Nowe normalne tylko tam, gdzie coś się ruszyło, wygładzone tak jak przedtem w obrębie jednego rogu.
acc=np.zeros_like(P0);f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
for k in range(3): np.add.at(acc,I[:,k],f)
acc/=np.linalg.norm(acc,axis=1)[:,None]+1e-12;NO[sel]=acc[sel].astype(np.float32)
# Włosy: jaśniejszy, cieplejszy blond; broda tylko odrobinę.
for t in I:
    g=P0[t]
    if g[:,1].min()<1.42 or np.abs(g[:,0]).max()>.13: continue
    uv=U[t]*N;lo=np.floor(uv.min(0)).astype(int)-3;hi=np.ceil(uv.max(0)).astype(int)+3
    X,Y=np.meshgrid(np.arange(max(0,lo[0]),min(N,hi[0])),np.arange(max(0,lo[1]),min(N,hi[1])));A,B,C=uv
    den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1])
    if abs(den)<1e-6: continue
    a=((B[1]-C[1])*(X+.5-C[0])+(C[0]-B[0])*(Y+.5-C[1]))/den;e=((C[1]-A[1])*(X+.5-C[0])+(A[0]-C[0])*(Y+.5-C[1]))/den;h=1-a-e
    ok=(a>-.08)&(e>-.08)&(h>-.08)
    if not ok.any(): continue
    X,Y=X[ok],Y[ok];W=a[ok][:,None]*g[0]+e[ok][:,None]*g[1]+h[ok][:,None]*g[2];o=src[Y,X];L=o.mean(1);wx,wy,wz=W.T
    hair=np.maximum(step(135,105,L),step(1.712,1.728,wy)*(o[:,2]<o[:,0]*.66)) # sama góra czupryny ma jasne pasma
    hair*=1-step(24,46,o[:,0]-o[:,1])*(wy<1.6)                                   # chustka
    face=(wz>.045)&(np.abs(wx)<.082)&(wy>1.575)&(wy<1.7);hair=np.where(face,0,hair)
    # Ten sam odcień wszędzie: trochę jaśniej niż na początku, a najjaśniejsze pasma czupryny przygaszone.
    light=o*1.22*np.array([1.03,1.0,.95])+np.array([6,4,2]);M=light.mean(1);light*=(np.where(M>95,95+(M-95)*.45,M)/np.maximum(M,1))[:,None]
    im[Y,X]=o*(1-hair[:,None])+light*hair[:,None]
Image.fromarray(im.clip(0,255).astype(np.uint8)).save('tex.png')
open('r2.glb','wb').write(b[:28+n]+bytes(d))
