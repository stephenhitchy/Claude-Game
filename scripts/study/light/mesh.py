import sys,json,struct,numpy as np
# glb -> triangles in the owl's own space (x right, y up, z ahead): 9 floats pos, 3 floats colour (linear)
def load(path,name=None):
    b=open(path,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); bin_=b[28+l:]
    T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t=T[a['componentType']]; n=N[a['type']]; off=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or n*np.dtype(t).itemsize
        raw=np.frombuffer(bin_,np.uint8,count=st*(a['count']-1)+n*np.dtype(t).itemsize,offset=off)
        idx=np.arange(a['count'])[:,None]*st+np.arange(n*np.dtype(t).itemsize)[None]
        o=np.frombuffer(raw[idx].tobytes(),t).reshape(-1,n).astype(np.float64)
        return o/np.iinfo(t).max if a.get('normalized') else o
    m=next(m for m in j['meshes'] if name is None or m['name']==name)
    out=[]
    for p in m['primitives']:
        P=acc(p['attributes']['POSITION'])[:,:3]; C=acc(p['attributes']['COLOR_0'])[:,:3]; I=acc(p['indices']).astype(int).reshape(-1,3)
        out.append(np.concatenate([P[I].reshape(-1,9),C[I].mean(1)],1))
    return np.concatenate(out)
G=sys.argv[1]+'/public/models/'
for n in ['vex','greg','tony','kevin','mochi']: t=load(G+n+'.glb'); t.astype(np.float32).tofile(f'{n}.tri'); print(n,len(t),t[:,9:].mean(0).round(3))
t=load(G+'props.glb','aurum'); t.astype(np.float32).tofile('aurum.tri'); print('aurum',len(t),t[:,:9].reshape(-1,3).min(0),t[:,:9].reshape(-1,3).max(0))
