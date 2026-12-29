"""Wycina ikony z arkuszy z Recraft: python3 tools/icons/cut.py katalog-z-arkuszami

Arkusz ma dziewięć ikon na jasnym tle. Które to znaki, mówi arkusze.txt: numer arkusza i dziewięć znaków po kolei.
Dopiski: "-" pomija, "!" wycina tło zamknięte w środku rysunku, "1" zostawia tylko największy kawałek, "^" pogrubia cienkie, ukośne rzeczy.
Arkusze nie trafiają do repozytorium. Po wycięciu dopisz nowe znaki do icons.txt i uruchom build.py.
"""
import sys
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageEnhance as E
here = Path(__file__).parent
SIZE=128
for line in open(here/'arkusze.txt'):
    p=line.split()
    im=np.array(Image.open(f'{sys.argv[1]}/{p[0]}.webp').convert('RGB')).astype(np.int16); H,W,_=im.shape
    bg=np.median(im.reshape(-1,3),0); d=np.abs(im-bg).max(2)
    solid=(d>13).astype(np.uint8)
    # tło: jasne miejsca połączone z brzegiem arkusza
    line_=cv2.morphologyEx(solid,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    n,lab=cv2.connectedComponents(1-line_,connectivity=4); outside=lab==lab[2,2]
    obj=(~outside).astype(np.uint8)
    n,cl,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(obj,np.ones((5,5),np.uint8)),connectivity=8)
    cells=[np.zeros((H,W),bool) for _ in range(9)]
    big=[{} for _ in range(9)]
    for i in range(1,n):
        a=st[i][4]; cx=st[i][0]+st[i][2]/2; cy=st[i][1]+st[i][3]/2
        k=min(2,int(cy*3/H))*3+min(2,int(cx*3/W)); big[k][i]=a
    for k,sign in enumerate(p[1:10]):
        if sign=='-': continue
        hole='!' in sign; only='1' in sign; fat='^' in sign; sign=sign.rstrip('!1^')
        top=max(big[k].values()); m=np.zeros((H,W),bool)
        for i,a in big[k].items():
            part=(cl==i)&(obj>0)
            if only and a<top*0.6: continue
            if a<max(110,top*0.004): continue
            if a<top*0.05 and d[part].mean()<45: continue   # blade kreski cienia
            m|=part
        gap=np.zeros((H,W),bool)
        if hole:
            n2,l2,s2,_=cv2.connectedComponentsWithStats(((d<=13)&m).astype(np.uint8),connectivity=4)
            for i in range(1,n2):
                if s2[i][4]>28: gap|=l2==i
        a=cv2.erode(m.astype(np.uint8)*255,np.ones((3,3),np.uint8)); a[gap]=0; a=cv2.GaussianBlur(a,(0,0),0.9)
        ys,xs=np.where(a>40); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
        rgb=im[y0:y1,x0:x1].clip(0,255).astype(np.uint8); al=a[y0:y1,x0:x1]
        # brzeg bez jasnej poświaty: kolor krawędzi bierze się z wnętrza
        edge=(al<250); src=cv2.erode(rgb,np.ones((3,3),np.uint8)); rgb=np.where(edge[...,None],src,rgb)
        pic=Image.fromarray(np.dstack([rgb,al]),'RGBA')
        if fat:
            pic=pic.rotate(45 if pic.width>pic.height*0.5 else 0,expand=True,resample=Image.BICUBIC); pic=pic.crop(pic.getbbox())
            wide=pic.width>pic.height; q=np.array(pic); 
            pic=pic.resize((pic.width,int(pic.height*1.7)) if wide else (int(pic.width*1.7),pic.height),Image.LANCZOS)
            pic=pic.rotate(45 if wide else -45,expand=True,resample=Image.BICUBIC); pic=pic.crop(pic.getbbox())
        s=SIZE/max(pic.size); pic=pic.resize((max(1,round(pic.width*s)),max(1,round(pic.height*s))),Image.LANCZOS)
        if sign in '⚫':
            q=np.array(pic).astype(float); g=q[...,:3].mean(2,keepdims=True); q[...,:3]=g*.42+8; pic=Image.fromarray(q.clip(0,255).astype(np.uint8),'RGBA')
        c=Image.new('RGBA',(SIZE,SIZE)); c.paste(pic,((SIZE-pic.width)//2,(SIZE-pic.height)//2))
        # lekko żywsze barwy, żeby ikona nie szarzała w małym rozmiarze
        al=c.getchannel('A'); r=E.Contrast(E.Color(c.convert('RGB')).enhance(1.35)).enhance(1.04); r.putalpha(al)
        name='-'.join(f'{ord(ch):x}' for ch in sign if ord(ch)!=0xfe0f); r.save(here/'obrazki'/f'{name}.webp',quality=88,method=6)
