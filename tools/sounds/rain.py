import numpy as np, subprocess, wave
SR=44100; T=20; N=SR*T
def shaped(rng, lo, hi, tilt):
    # szum kształtowany w widmie jest okresowy, więc pętla nie ma szwu
    f=np.fft.rfftfreq(N,1/SR); X=np.fft.rfft(rng.standard_normal(N))
    g=(np.maximum(f,1)/1000)**(-tilt) / (1+(lo/np.maximum(f,1))**6) / (1+(f/hi)**4)
    y=np.fft.irfft(X*g,N); return y/np.sqrt(np.mean(y*y))
def drops(rng, per_s, f_lo, f_hi, ms, level):
    y=np.zeros(N)
    for _ in range(int(per_s*T)):
        f=rng.uniform(f_lo,f_hi); n=int(SR*ms/1000*rng.uniform(.6,1.6)); t=np.arange(n)/SR
        d=np.sin(2*np.pi*f*t)*np.exp(-t/(n/SR/4))*np.minimum(1,t/0.001)
        d*=level*min(2.0, rng.lognormal(0,.45))
        i=rng.integers(N); y[(i+np.arange(n))%N]+=d
    return y
def swell(depth, waves, phase):
    t=np.arange(N)/N
    return 1+depth*sum(np.sin(2*np.pi*k*t+p) for k,p in zip(waves,phase))/len(waves)
kinds={
 "1-delikatny": dict(seed=3, bed=(700,7000,.35,.55), fine=(260,1800,6000,4,.9), soft=(25,900,2200,9,.9), mod=.12),
 "2-sredni":    dict(seed=8, bed=(400,9000,.45,.85), fine=(600,1500,6500,4,.8), soft=(60,700,2000,10,.9), mod=.15),
 "3-ulewa":     dict(seed=15,bed=(250,10000,.6,1.25), fine=(1400,1200,7000,3.5,.7), soft=(140,500,1600,11,.8), mod=.12),
 "4-zmienny":   dict(seed=21,bed=(450,8500,.45,.8), fine=(550,1500,6500,4,.85), soft=(50,700,2000,10,.9), mod=.55),
}
for name,k in kinds.items():
    rng=np.random.default_rng(k["seed"])
    lo,hi,tilt,lvl=k["bed"]
    y=lvl*shaped(rng,lo,hi,tilt)
    y+=drops(rng,*k["fine"])+drops(rng,*k["soft"])
    y*=swell(k["mod"],(1,2,3) if name!="4-zmienny" else (1,2),(0.3,2.1,4.4))
    f=np.fft.rfftfreq(N,1/SR); y=np.fft.irfft(np.fft.rfft(y)/(1+(180/np.maximum(f,1))**8),N)  # bez dudnienia i stuknięć
    target={"1-delikatny":.055,"2-sredni":.085,"3-ulewa":.13,"4-zmienny":.085}[name]
    y*=target/np.sqrt(np.mean(y*y)); y=np.tanh(y/.7)*.7
    two=(np.concatenate([y,y])*32767).astype(np.int16)
    with wave.open(name+".wav","wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(two.tobytes())
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",name+".wav","-b:a","96k","deszcz-"+name+".mp3"],check=True)
    # sprawdzian: najgłośniejsze 50 ms względem średniej
    b=y[:N//2205*2205].reshape(-1,2205); r=np.sqrt((b*b).mean(1)); print(name, "szczyt/srednia %.2f"%(r.max()/r.mean()), "szew %.3f"%abs(y[0]-y[-1]))
