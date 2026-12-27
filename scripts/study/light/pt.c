// A small path tracer for lighting studies. usage: pt scene.txt out.bin W H SPP camx camy camz yaw pitch dist
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <pthread.h>
typedef float f; typedef struct{f x,y,z;}V;
static inline V v(f x,f y,f z){V r={x,y,z};return r;} static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static inline V mul(V a,f k){return v(a.x*k,a.y*k,a.z*k);} static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);} static inline f dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} static inline V nor(V a){return mul(a,1/sqrtf(dot(a,a)+1e-20f));} static inline f cl(f x,f a,f b){return x<a?a:x>b?b:x;} static inline f ss(f a,f b,f x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);} static inline V mix(V a,V b,f k){return add(mul(a,1-k),mul(b,k));}
typedef struct{V a,b,c;/*box lo,hi | tri*/ V col;f e;int mat;/* -1 tri*/}P;
typedef struct{V lo,hi;int l,r,n;}N; // leaf: n>0, l=start
static P*ps;static int np,cap;static int*ix;static N*ns;static int nn;
typedef struct{V lo,hi,col;f e;f pw;int id;}L;static L ls[256];static int nl;static f ltot;
static void push(P p){if(np==cap){cap=cap?cap*2:1024;ps=realloc(ps,cap*sizeof(P));}ps[np++]=p;}
static void bb(P*p,V*lo,V*hi){if(p->mat>=0){*lo=p->a;*hi=p->b;return;}lo->x=fminf(p->a.x,fminf(p->b.x,p->c.x));lo->y=fminf(p->a.y,fminf(p->b.y,p->c.y));lo->z=fminf(p->a.z,fminf(p->b.z,p->c.z));hi->x=fmaxf(p->a.x,fmaxf(p->b.x,p->c.x));hi->y=fmaxf(p->a.y,fmaxf(p->b.y,p->c.y));hi->z=fmaxf(p->a.z,fmaxf(p->b.z,p->c.z));}
static f*key;static int cmp(const void*a,const void*b){f d=key[*(int*)a]-key[*(int*)b];return d<0?-1:d>0;}
static int build(int s,int e){int me=nn++;V lo=v(1e9,1e9,1e9),hi=v(-1e9,-1e9,-1e9),cl_=lo,ch=hi;for(int i=s;i<e;i++){V a,b;bb(&ps[ix[i]],&a,&b);lo=v(fminf(lo.x,a.x),fminf(lo.y,a.y),fminf(lo.z,a.z));hi=v(fmaxf(hi.x,b.x),fmaxf(hi.y,b.y),fmaxf(hi.z,b.z));V c=mul(add(a,b),.5f);cl_=v(fminf(cl_.x,c.x),fminf(cl_.y,c.y),fminf(cl_.z,c.z));ch=v(fmaxf(ch.x,c.x),fmaxf(ch.y,c.y),fmaxf(ch.z,c.z));}
 ns[me].lo=lo;ns[me].hi=hi;if(e-s<=3){ns[me].n=e-s;ns[me].l=s;return me;}
 // sort on the widest axis and cut where the surface-area cost is least
 int best=(s+e)/2,ba=0;f bc=1e30;int cnt=e-s;f*la=malloc(cnt*sizeof(f));for(int ax=0;ax<3;ax++){for(int i=s;i<e;i++){V a,b;bb(&ps[ix[i]],&a,&b);key[ix[i]]=ax==0?a.x+b.x:ax==1?a.y+b.y:a.z+b.z;}qsort(ix+s,cnt,sizeof(int),cmp);V l=v(1e9,1e9,1e9),h=v(-1e9,-1e9,-1e9);
  #define GROW(i) {V a,b;bb(&ps[ix[i]],&a,&b);l=v(fminf(l.x,a.x),fminf(l.y,a.y),fminf(l.z,a.z));h=v(fmaxf(h.x,b.x),fmaxf(h.y,b.y),fmaxf(h.z,b.z));} 
  #define AR ({V d=sub(h,l);d.x*d.y+d.y*d.z+d.z*d.x;})
  for(int i=0;i<cnt;i++){GROW(s+i);la[i]=AR;}l=v(1e9,1e9,1e9);h=v(-1e9,-1e9,-1e9);for(int i=cnt-1;i>0;i--){GROW(s+i);f c=AR*(cnt-i)+la[i-1]*i;if(c<bc){bc=c;best=s+i;ba=ax;}}}
 free(la);if(ba!=2){for(int i=s;i<e;i++){V a,b;bb(&ps[ix[i]],&a,&b);key[ix[i]]=ba==0?a.x+b.x:a.y+b.y;}qsort(ix+s,cnt,sizeof(int),cmp);}
 ns[me].n=0;int l=build(s,best),r=build(best,e);ns[me].l=l;ns[me].r=r;return me;}
typedef struct{f t;int id;V n;}H;
static inline int slab(V lo,V hi,V o,V iv,f tm,f*tn){f a=(lo.x-o.x)*iv.x,b=(hi.x-o.x)*iv.x,c=(lo.y-o.y)*iv.y,d=(hi.y-o.y)*iv.y,e=(lo.z-o.z)*iv.z,g=(hi.z-o.z)*iv.z;f n=fmaxf(fmaxf(fminf(a,b),fminf(c,d)),fminf(e,g)),x=fminf(fminf(fmaxf(a,b),fmaxf(c,d)),fmaxf(e,g));*tn=n;return x>=fmaxf(n,0)&&n<tm;}
static int hit(V o,V d,f tm,H*h,int any,int skipglass){V iv=v(1/(fabsf(d.x)<1e-7f?1e-7f:d.x),1/(fabsf(d.y)<1e-7f?1e-7f:d.y),1/(fabsf(d.z)<1e-7f?1e-7f:d.z));int st[64],sp=0;st[sp++]=0;h->t=tm;h->id=-1;while(sp){N*q=&ns[st[--sp]];f tn;if(!slab(q->lo,q->hi,o,iv,h->t,&tn))continue;if(q->n){for(int i=0;i<q->n;i++){int id=ix[q->l+i];P*p=&ps[id];if(p->mat>=0){if(skipglass&&p->mat==6)continue;f a=(p->a.x-o.x)*iv.x,b=(p->b.x-o.x)*iv.x,c=(p->a.y-o.y)*iv.y,e=(p->b.y-o.y)*iv.y,g=(p->a.z-o.z)*iv.z,k=(p->b.z-o.z)*iv.z;f x0=fminf(a,b),y0=fminf(c,e),z0=fminf(g,k),x1=fmaxf(a,b),y1=fmaxf(c,e),z1=fmaxf(g,k);f n=fmaxf(x0,fmaxf(y0,z0)),x=fminf(x1,fminf(y1,z1));if(x<n||x<1e-4f)continue;int in=n<1e-4f;f t=in?x:n;if(t>=h->t)continue;h->t=t;h->id=id;V m=v(0,0,0);if(!in){if(n==x0)m.x=d.x>0?-1:1;else if(n==y0)m.y=d.y>0?-1:1;else m.z=d.z>0?-1:1;}else{if(x==x1)m.x=d.x>0?-1:1;else if(x==y1)m.y=d.y>0?-1:1;else m.z=d.z>0?-1:1;}h->n=m;}
   else{V e1=sub(p->b,p->a),e2=sub(p->c,p->a),pv=cross(d,e2);f det=dot(e1,pv);if(fabsf(det)<1e-12f)continue;f id_=1/det;V tv=sub(o,p->a);f u=dot(tv,pv)*id_;if(u<0||u>1)continue;V qv=cross(tv,e1);f w=dot(d,qv)*id_;if(w<0||u+w>1)continue;f t=dot(e2,qv)*id_;if(t<1e-4f||t>=h->t)continue;h->t=t;h->id=id;V m=nor(cross(e1,e2));h->n=dot(m,d)>0?mul(m,-1):m;}
   if(any&&h->id>=0)return 1;}}else{st[sp++]=q->l;st[sp++]=q->r;}}return h->id>=0;}
static inline f rn(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216);}
static f h3(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffff)/65535.f;}
static f ns3(V p){int x=floorf(p.x),y=floorf(p.y),z=floorf(p.z);f a=p.x-x,b=p.y-y,c=p.z-z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 #define HH(i,j,k) h3(x+i,y+j,z+k)
 f q=(HH(0,0,0)*(1-a)+HH(1,0,0)*a)*(1-b)+(HH(0,1,0)*(1-a)+HH(1,1,0)*a)*b,r=(HH(0,0,1)*(1-a)+HH(1,0,1)*a)*(1-b)+(HH(0,1,1)*(1-a)+HH(1,1,1)*a)*b;return q*(1-c)+r*c;}
static f fb(V p,int o){f s=0,a=.5f,t=0;for(int i=0;i<o;i++){s+=a*ns3(p);t+=a;p=add(mul(p,2.03f),v(17.1f,9.2f,3.3f));a*=.5f;}return s/t;}
static int YARD;
typedef struct{V alb;f rough,f0;V n;}S;
static S surf(P*p,V x,V n){S s;s.alb=p->col;s.rough=.85f;s.f0=.04f;s.n=n;if(p->mat<0){s.rough=.7f;return s;}
 f ed=9;{f dx=fminf(x.x-p->a.x,p->b.x-x.x),dy=fminf(x.y-p->a.y,p->b.y-x.y),dz=fminf(x.z-p->a.z,p->b.z-x.z);if(!n.x)ed=fminf(ed,dx);if(!n.y)ed=fminf(ed,dy);if(!n.z)ed=fminf(ed,dz);}
 f nb=fb(mul(x,1.1f),4),nf=fb(mul(x,7),3);V rust=v(.16f,.065f,.03f);f along=n.x?x.y:x.x;
 switch(p->mat){
 case 0:{f m=.62f+.55f*nb+.18f*(nf-.5f);s.alb=mul(s.alb,m);f cr=fabsf(ns3(mul(x,1.7f))-.5f);if(cr<.0035f&&nb>.55f)s.alb=mul(s.alb,.62f);if(n.z>0){
   if(fabsf(fmodf(x.x+100,4.25f))<.02f||fabsf(fmodf(x.y+100,4)) <.02f)s.alb=mul(s.alb,.45f);
   // walkway line round the sorter, scuffed; a hazard edge round the well; tyre tracks
   f ax=fmaxf(9.75f-x.x,x.x-25.25f),ay=fmaxf(9.75f-x.y,x.y-19.75f),q=fmaxf(ax,ay);if(x.z>.9f&&x.z<1.1f){if(q>-.06f&&q<.06f&&nf>.36f)s.alb=v(.62f,.36f,.05f);
     f tr=fabsf(fabsf(x.y-22.4f-.25f*sinf(x.x*.35f))-.5f);if(tr<.12f&&nb>.42f)s.alb=mul(s.alb,.6f+.3f*nf);
     if(x.y>23.1f&&x.y<23.75f&&nf>.3f)s.alb=fmodf(x.x+x.y+100,1.f)<.5f?v(.55f,.32f,.04f):v(.03f,.03f,.03f);
     f wx=fmaxf(12.5f-x.x,x.x-22.5f),wy=fmaxf(12.5f-x.y,x.y-17);(void)wx;(void)wy;}
   f wet=ss(.5f,.62f,fb(add(mul(x,.55f),v(3,8,0)),3))*(x.y>18?1:.35f);s.rough=.75f-.6f*wet;s.f0=.04f+.03f*wet;s.alb=mul(s.alb,1-.45f*wet);}
   else {f dr=ss(.45f,.8f,ns3(v(along*2.2f,7,x.z*.3f)));s.alb=mul(s.alb,1-.35f*dr);if(x.z>.7f&&x.z<1.f&&nf>.33f)s.alb=fmodf(along+x.z+100,.8f)<.4f?v(.55f,.32f,.04f):v(.035f,.035f,.035f);}break;}
 case 1:case 13:{f w=ss(.05f,.0f,ed-.03f*nf);s.alb=mul(s.alb,.75f+.5f*nb);if(nf>.5f)s.alb=mix(s.alb,v(.3f,.32f,.33f),w*.8f);s.rough=.45f+.3f*nb;s.f0=.09f;f r=ss(.66f,.76f,nb*.7f+nf*.3f);s.alb=mix(s.alb,rust,r*.7f);break;}
 case 2:{f w=ss(.045f,0,ed-.03f*nf);s.alb=mul(s.alb,.7f+.45f*nb);if(nf>.45f)s.alb=mix(s.alb,v(.12f,.12f,.12f),w*.85f);f r=ss(.6f,.7f,nb*.6f+nf*.4f);s.alb=mix(s.alb,v(.1f,.075f,.05f),r*.75f);s.rough=.42f+.3f*nf;s.f0=.06f;break;}
 case 3:{f u=along*3.4f,k=u-floorf(u);if(!n.z){f sl=k<.2f?-1:k>.5f&&k<.7f?1:0;if(n.x)s.n=nor(v(n.x,sl*.6f,0));else s.n=nor(v(sl*.6f,n.y,0));}s.alb=mul(s.alb,.65f+.55f*nb);f r=ss(.56f,.72f,nb*.5f+nf*.3f+.25f*ss(.5f,0,x.z-p->a.z));s.alb=mix(s.alb,rust,r*.8f);if(ed<.1f)s.alb=mul(s.alb,.7f);s.rough=.6f;s.f0=.05f;break;}
 case 4:{s.alb=mul(s.alb,.7f+.7f*nf);f long_=(p->b.x-p->a.x>p->b.y-p->a.y)?x.x:x.y;if(fmodf(long_+100,1.5f)<.03f)s.alb=mul(s.alb,2.6f);f ctr=(p->b.x-p->a.x>p->b.y-p->a.y)?x.y-(p->a.y+p->b.y)/2:x.x-(p->a.x+p->b.x)/2;s.alb=mix(s.alb,v(.07f,.068f,.062f),.6f*ss(.7f,.1f,fabsf(ctr)));s.rough=.5f;s.f0=.05f;break;}
 case 5:{s.alb=mul(s.alb,.8f+.35f*nb);f c=(n.x?x.y-(p->a.y+p->b.y)/2:x.x-(p->a.x+p->b.x)/2);if(fabsf(c)<.045f)s.alb=mix(s.alb,v(.5f,.42f,.3f),.7f);if(ed<.02f)s.alb=mul(s.alb,.7f);
   if(!n.z){f cz=x.z-p->b.z+.16f;if(c>.08f&&c<.26f&&cz>-.09f&&cz<.05f)s.alb=fmodf(c*40+100,1)<.45f&&cz<0?v(.03f,.03f,.03f):v(.62f,.62f,.58f);}s.rough=.9f;break;}
 case 7:{if(!n.z){f u=along*2.6f,k=u-floorf(u);if(x.z>4.4f){f sl=k<.18f?-1:k>.5f&&k<.68f?1:0;if(n.x)s.n=nor(v(n.x,sl*.5f,0));else s.n=nor(v(sl*.5f,n.y,0));}else if(fmodf(along+100,2.6f)<.03f)s.alb=mul(s.alb,.5f);
   if(x.z<2.15f&&x.z>=.9f){s.alb=mix(s.alb,v(.055f,.085f,.12f),.85f);if(x.z>2.08f)s.alb=v(.5f,.3f,.05f);}}
   s.alb=mul(s.alb,.6f+.6f*nb);f dr=ss(.55f,.85f,ns3(v(along*1.6f,3,x.z*.22f)));s.alb=mul(s.alb,1-.4f*dr);f sc=ss(1.9f,1.1f,x.z)*ss(.45f,.7f,nf);s.alb=mul(s.alb,1-.45f*sc);s.rough=.6f;break;}
 case 9:{f pl=n.z?(x.x*4):(x.z*5);f k=pl-floorf(pl);s.alb=mul(s.alb,.6f+.6f*fb(v(x.x*(n.z?9:2),x.y*2,x.z*9),3));if(k<.08f)s.alb=mul(s.alb,.25f);s.rough=.9f;break;}
 case 10:{s.alb=mul(s.alb,.55f+.6f*nb+.3f*(nf-.5f));f wet=n.z>0?ss(.44f,.56f,fb(add(mul(x,.42f),v(1.3f,5.1f,0)),3)):0;f hz=YARD?1:.6f;s.rough=.42f-.4f*wet*hz;s.f0=.05f+.05f*wet;s.alb=mul(s.alb,1-.65f*wet);if(wet<.4f&&x.y>24.2f&&x.y<28.6f&&n.z>0){f l=fmodf(x.x+100-2.f,8.25f);if((l<.12f||(l>3.6f&&l<3.72f))&&nf>.42f)s.alb=v(.42f,.4f,.34f);}break;}
 case 11:{s.alb=mul(s.alb,.6f+.5f*nf);if(n.z>0){f a=fmodf(x.x*7+100,1),b=fmodf(x.y*7+100,1);if(a>.2f&&b>.2f)s.alb=mul(s.alb,.35f);}else if(!n.z&&ed<.05f)s.alb=v(.5f,.3f,.05f);s.rough=.5f;s.f0=.09f;break;}
 case 12:{f k=fmodf(along+x.z+100,.6f);s.alb=k<.3f?v(.68f,.4f,.05f):v(.03f,.03f,.03f);s.alb=mul(s.alb,.6f+.6f*nb);s.rough=.6f;break;}
 }return s;}
static V amb(V d){f u=cl(d.z*.5f+.5f,0,1);V a=mix(v(.06f,.045f,.034f),v(.022f,.032f,.052f),ss(.45f,.75f,u));f cloud=fb(v(d.x/(fabsf(d.z)+.25f)*1.4f,d.y/(fabsf(d.z)+.25f)*1.4f,2),4);return mul(a,.5f+1.1f*cloud);}
static V nee(V x,V n,int vol,unsigned*s){if(!nl)return v(0,0,0);f r=rn(s)*ltot;int i=0;while(i<nl-1&&(r-=ls[i].pw)>0)i++;L*l=&ls[i];V sz=sub(l->hi,l->lo);V q=v(l->lo.x+sz.x*rn(s),l->lo.y+sz.y*rn(s),l->lo.z+sz.z*rn(s)),m;f A;if(sz.z<=sz.x&&sz.z<=sz.y){A=sz.x*sz.y;int upw=l->lo.z<2.5f&&sz.z<.03f;m=v(0,0,upw?1:-1);q.z=upw?l->hi.z:l->lo.z;}else if(sz.x<=sz.y){A=sz.y*sz.z;m=v(x.x>q.x?1:-1,0,0);}else{A=sz.x*sz.z;m=v(0,x.y>q.y?1:-1,0);}
 q=add(q,mul(m,.003f));V d=sub(q,x);f d2=dot(d,d)+1e-4f,di=sqrtf(d2);d=mul(d,1/di);f c1=vol?1:dot(n,d),c2=-dot(m,d);if(c1<=0||c2<=0)return v(0,0,0);H h;if(hit(x,d,di-.01f,&h,1,1))return v(0,0,0);f k=l->e*c1*c2*A/(d2+.05f)*ltot/l->pw/(vol?12.566f:3.1416f);return mul(l->col,k);}
static V cosd(V n,unsigned*s){f a=6.2832f*rn(s),r=rn(s),q=sqrtf(r);V t=nor(fabsf(n.z)<.9f?cross(n,v(0,0,1)):cross(n,v(1,0,0))),b=cross(n,t);return nor(add(add(mul(t,cosf(a)*q),mul(b,sinf(a)*q)),mul(n,sqrtf(1-r))));}
#define FOG (YARD?.02f:.0075f)
static V trace(V o,V d,unsigned*s,V*A,V*Nn,f*D){V L_=v(0,0,0),T=v(1,1,1);int spec=1;for(int b=0;b<5;b++){H h;int ok=hit(o,d,200,&h,0,0);f t=ok?h.t:60;
  if(b==0){f tt=fminf(t,45),u=rn(s)*tt;V q=add(o,mul(d,u));L_=add(L_,mul(nee(q,d,1,s),FOG*tt*expf(-FOG*u)));}
  f tr=expf(-FOG*t);T=mul(T,tr);
  if(!ok){if(b==0){*A=v(1,1,1);*D=200;}L_=add(L_,had(T,amb(d)));break;}
  P*p=&ps[h.id];V x=add(o,mul(d,h.t));if(p->mat==8){V e=mul(p->col,p->e);if(b==0){*A=v(1,1,1);*D=h.t;*Nn=h.n;e=mul(e,fminf(1,6/(p->e+.01f)));}if(spec)L_=add(L_,had(T,e));break;}
  if(p->mat==6){f c=fabsf(dot(d,h.n)),F=.05f+.95f*powf(1-c,5);if(rn(s)<F){d=sub(d,mul(h.n,2*dot(d,h.n)));o=add(x,mul(d,.002f));}else{T=had(T,mix(v(1,1,1),p->col,.12f));o=add(x,mul(d,.07f));H g;(void)g;}continue;}
  S q=surf(p,x,h.n);if(b==0){*A=q.alb;*Nn=q.n;*D=h.t;}
  if(p->mat<0&&b==0){f g=1-fabsf(dot(q.n,d));L_=add(L_,mul(had(T,v(.5f,.62f,.75f)),powf(g,3)*.11f*(q.n.z*.5f+.5f)));}
  f c=fabsf(dot(d,q.n)),F=q.f0+(1-q.f0)*powf(1-c,5)*(1-q.rough*.8f);
  if(rn(s)<F){V r=sub(d,mul(q.n,2*dot(d,q.n)));V j=cosd(q.n,s);f k=q.rough*q.rough;d=nor(mix(r,j,k));if(dot(d,h.n)<=0)d=nor(add(d,mul(h.n,-1.05f*dot(d,h.n)+.01f)));spec=q.rough<.6f;if(!spec)L_=add(L_,had(T,mul(nee(add(x,mul(h.n,.002f)),q.n,0,s),.6f)));o=add(x,mul(h.n,.002f));continue;}
  T=had(T,q.alb);V xo=add(x,mul(h.n,.002f));V dl=nee(xo,q.n,0,s);L_=add(L_,had(T,dl));d=cosd(q.n,s);if(dot(d,h.n)<=0)break;o=xo;spec=0;
  if(b>1){f m=fmaxf(T.x,fmaxf(T.y,T.z));if(rn(s)>m)break;T=mul(T,1/m);}}
 f m=fmaxf(L_.x,fmaxf(L_.y,L_.z));if(m>3.5f)L_=mul(L_,3.5f/m);return L_;}
static int W,Hh,SP;static V eye,fw,rt,up;static f*buf;static int row;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*a){(void)a;for(;;){pthread_mutex_lock(&mu);int y=row++;pthread_mutex_unlock(&mu);if(y>=Hh)return 0;for(int x=0;x<W;x++){unsigned s=(y*W+x)*2654435761u+12345;if(!s)s=1;for(int i=0;i<4;i++)rn(&s);V c=v(0,0,0),A=v(0,0,0),M=v(0,0,0);f D=0;for(int i=0;i<SP;i++){f k=2*tanf(.5f*1.0123f)/Hh;f u=(x+rn(&s)-W*.5f)*k,w=(Hh*.5f-y-rn(&s))*k;V d=nor(add(fw,add(mul(rt,u),mul(up,w))));V a=v(0,0,0),n=v(0,0,0);f z=0;c=add(c,trace(eye,d,&s,&a,&n,&z));A=add(A,a);M=add(M,n);D+=z;}f*q=buf+(y*W+x)*10;f k=1.f/SP;q[0]=c.x*k;q[1]=c.y*k;q[2]=c.z*k;q[3]=A.x*k;q[4]=A.y*k;q[5]=A.z*k;q[6]=M.x*k;q[7]=M.y*k;q[8]=M.z*k;q[9]=D*k;}}}
static void model(const char*nm,f x,f y,f z,f a,f sc){char p[64];snprintf(p,64,"%s.tri",nm);FILE*g=fopen(p,"rb");if(!g)return;f t[12];f th=atan2f(cosf(a),sinf(a)),c=cosf(th),s=sinf(th);while(fread(t,4,12,g)==12){V q[3];for(int i=0;i<3;i++){f X=t[i*3]*sc,Y=t[i*3+1]*sc,Z=t[i*3+2]*sc;q[i]=v(x+X*c+Z*s,y-X*s+Z*c,z+Y);}P r={q[0],q[1],q[2],v(t[9],t[10],t[11]),0,-1};push(r);}fclose(g);}
int main(int n,char**a){(void)n;W=atoi(a[3]);Hh=atoi(a[4]);SP=atoi(a[5]);f cx=atof(a[6]),cy=atof(a[7]),cz=atof(a[8]),yaw=atof(a[9]),pit=atof(a[10]),dist=atof(a[11]);YARD=strstr(a[1],"yard")!=0;
 FILE*g=fopen(a[1],"r");char ln[256];while(fgets(ln,256,g)){if(ln[0]=='B'){P p;memset(&p,0,sizeof p);sscanf(ln+1,"%f %f %f %f %f %f %d %f %f %f %f",&p.a.x,&p.a.y,&p.a.z,&p.b.x,&p.b.y,&p.b.z,&p.mat,&p.col.x,&p.col.y,&p.col.z,&p.e);push(p);if(p.mat==8&&p.e>0&&nl<256){V s=sub(p.b,p.a);f A=fmaxf(s.x*s.y,fmaxf(s.y*s.z,s.x*s.z));ls[nl].lo=p.a;ls[nl].hi=p.b;ls[nl].col=p.col;ls[nl].e=p.e;V m=mul(add(p.a,p.b),.5f);V dd=sub(m,v(cx+cosf(yaw)*5,cy+sinf(yaw)*5,cz));ls[nl].pw=sqrtf(p.e*A)*(.25f+1/(1+.012f*dot(dd,dd)));ltot+=ls[nl].pw;nl++;}}
  else if(ln[0]=='O'||ln[0]=='P'){char nm[32],w[32];f x,y,z;sscanf(ln+1,"%31s %f %f %f %31s",nm,&x,&y,&z,w);f an=!strcmp(w,"VIEW")?yaw:atof(w);model(nm,x,y,z,an,ln[0]=='P'?1.15f:1);}}
 fclose(g);ix=malloc(np*sizeof(int));key=malloc(np*sizeof(f));ns=malloc(2*np*sizeof(N));for(int i=0;i<np;i++)ix[i]=i;build(0,np);
 f c=cosf(yaw),s=sinf(yaw),cp=cosf(pit),sp=sinf(pit);fw=v(c*cp,s*cp,-sp);rt=v(-s,c,0);up=cross(rt,fw);if(up.z<0)up=mul(up,-1);eye=add(v(cx-s*.55f,cy+c*.55f,cz+1.3f),mul(fw,-dist));
 buf=calloc(W*Hh*10,4);pthread_t t[2];for(int i=0;i<2;i++)pthread_create(&t[i],0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);FILE*o=fopen(a[2],"wb");fwrite(buf,4,W*Hh*10,o);fclose(o);fprintf(stderr,"%d pieces, %d lights\n",np,nl);}
