import {readdirSync,readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';

// Nonogram solver: line solver exact + propagasi + search bercabang.
// Deterministik penuh: tanpa Date, Math.random, atau baca jam.
const IN=process.env.MAKEFUN_INPUT_DIR||'/input';
const OUT=process.env.MAKEFUN_OUTPUT_DIR||'/output';
const CAPC=1e12,CAPF=1e15;
let budget=0,work=0;
// Scratch module-level, dipakai ulang.
let pre:number[]=[],suf:number[]=[],pe:number[]=[],pf:number[]=[];
let cp:number[]=[],cs:number[]=[],lb:number[]=[],snap:number[]=[];
let fc:number[]=[],ec:number[]=[];

function prefix(c:number[],n:number):void{
  pe[0]=0;pf[0]=0;
  for(let i=0;i<n;i++){pe[i+1]=pe[i]+(c[i]===2?1:0);pf[i+1]=pf[i]+(c[i]===1?1:0);}
}
// Akhir bersih: j blok pertama di [0..s), sel s-1 kosong (atau s==0).
function cleanE(c:number[],s:number,j:number,W:number):number{
  return s===0?(j===0?1:0):(c[s-1]!==1?pre[(s-1)*W+j]:0);
}
// Awal bersih: blok [j..k) di [e..n), sel e kosong (atau e==n).
function cleanS(c:number[],e:number,j:number,n:number,k:number,W:number):number{
  return e===n?(j===k?1:0):(c[e]!==1?suf[(e+1)*W+j]:0);
}

// Selesaikan satu baris (sel: 0 belum tahu, 1 terisi, 2 kosong).
// Kembali: jumlah sel berubah, -1 kontradiksi, -2 budget habis.
function solveLine(c:number[],n:number,b:number[]):number{
  if(++work>budget)return -2;
  const k=b.length,W=k+1;
  prefix(c,n);
  for(let i=0;i<=n;i++)pre[i*W]=pf[i]===0?1:0;
  for(let j=1;j<=k;j++){
    const L=b[j-1];
    for(let i=0;i<=n;i++){
      let v=0;
      if(i>0&&pre[(i-1)*W+j]&&c[i-1]!==1)v=1;
      else{const s=i-L;if(s>=0&&pe[i]-pe[s]===0&&cleanE(c,s,j-1,W))v=1;}
      pre[i*W+j]=v;
    }
  }
  if(!pre[n*W+k])return -1;
  for(let i=0;i<=n;i++)suf[i*W+k]=pf[n]-pf[i]===0?1:0;
  for(let j=k-1;j>=0;j--){
    const L=b[j];
    for(let i=n;i>=0;i--){
      let v=0;
      if(i<n&&suf[(i+1)*W+j]&&c[i]!==1)v=1;
      else{const e=i+L;if(e<=n&&pe[e]-pe[i]===0&&cleanS(c,e,j+1,n,k,W))v=1;}
      suf[i*W+j]=v;
    }
  }
  let ch=0;
  for(let x=0;x<n;x++){
    if(c[x]!==0)continue;
    let ce=0,cf=0;
    for(let j=0;j<=k;j++)if(pre[x*W+j]&&suf[(x+1)*W+j]){ce=1;break;}
    for(let j=0;j<k&&!cf;j++){
      const L=b[j];
      for(let s=x-L+1;s<=x;s++){
        if(s<0)continue;
        const e=s+L;
        if(e>n||pe[e]-pe[s]!==0)continue;
        if(cleanE(c,s,j,W)&&cleanS(c,e,j+1,n,k,W)){cf=1;break;}
      }
    }
    if(!ce&&!cf)return -1;
    if(ce&&!cf){c[x]=2;ch++;}
    else if(cf&&!ce){c[x]=1;ch++;}
  }
  return ch;
}

// Tabel counting maju/mundur (cap). Kembali: jumlah penempatan total.
function countTables(c:number[],n:number,b:number[],cap:number):number{
  const k=b.length,W=k+1;
  prefix(c,n);
  for(let i=0;i<=n;i++)cp[i*W]=pf[i]===0?1:0;
  for(let j=1;j<=k;j++){
    const L=b[j-1];
    for(let i=0;i<=n;i++){
      let v=0;
      if(i>0&&c[i-1]!==1)v=cp[(i-1)*W+j];
      const s=i-L;
      if(s>=0&&pe[i]-pe[s]===0){
        v+=s===0?(j-1===0?1:0):(c[s-1]!==1?cp[(s-1)*W+j-1]:0);
      }
      cp[i*W+j]=v>cap?cap:v;
    }
  }
  for(let i=0;i<=n;i++)cs[i*W+k]=pf[n]-pf[i]===0?1:0;
  for(let j=k-1;j>=0;j--){
    const L=b[j];
    for(let i=n;i>=0;i--){
      let v=0;
      if(i<n&&c[i]!==1)v=cs[(i+1)*W+j];
      const e=i+L;
      if(e<=n&&pe[e]-pe[i]===0){
        v+=e===n?(j+1===k?1:0):(c[e]!==1?cs[(e+1)*W+j+1]:0);
      }
      cs[i*W+j]=v>cap?cap:v;
    }
  }
  return cp[n*W+k];
}

// Hitung per-sel fill/empty count (cap 1e15) ke fc/ec. Kembali: total.
function cellCounts(c:number[],n:number,b:number[]):number{
  const k=b.length,W=k+1;
  const total=countTables(c,n,b,CAPF);
  for(let x=0;x<n;x++){fc[x]=0;ec[x]=0;}
  for(let x=0;x<n;x++){
    if(c[x]!==0)continue;
    let e=0;
    for(let j=0;j<=k;j++)e+=cp[x*W+j]*cs[(x+1)*W+j];
    ec[x]=e>CAPF?CAPF:e;
    let f=0;
    for(let j=0;j<k;j++){
      const L=b[j];
      for(let s=x-L+1;s<=x;s++){
        if(s<0)continue;
        const en=s+L;
        if(en>n||pe[en]-pe[s]!==0)continue;
        const ce=s===0?(j===0?1:0):(c[s-1]!==1?cp[(s-1)*W+j]:0);
        const ca=en===n?(j+1===k?1:0):(c[en]!==1?cs[(en+1)*W+j+1]:0);
        f+=ce*ca;
      }
    }
    fc[x]=f>CAPF?CAPF:f;
  }
  return total;
}

// Propagasi sampai fixpoint. Kembali: 0 ok, -1 kontradiksi, -2 budget.
function propagate(g:number[][],W:number,H:number,rc:number[][],cc:number[][]):number{
  const qr:number[]=[],qc:number[]=[];
  const inR=new Uint8Array(H),inC=new Uint8Array(W);
  for(let i=0;i<H;i++){qr.push(i);inR[i]=1;}
  for(let j=0;j<W;j++){qc.push(j);inC[j]=1;}
  let hr=0,hc=0;
  while(hr<qr.length||hc<qc.length){
    while(hr<qr.length){
      const r=qr[hr++];inR[r]=0;
      for(let x=0;x<W;x++)snap[x]=g[r][x];
      const res=solveLine(g[r],W,rc[r]);
      if(res<0)return res;
      if(res>0)for(let x=0;x<W;x++)
        if(g[r][x]!==snap[x]&&!inC[x]){qc.push(x);inC[x]=1;}
    }
    while(hc<qc.length){
      const c=qc[hc++];inC[c]=0;
      for(let r=0;r<H;r++)lb[r]=g[r][c];
      const res=solveLine(lb,H,cc[c]);
      if(res<0)return res;
      if(res>0)for(let r=0;r<H;r++)
        if(g[r][c]!==lb[r]){g[r][c]=lb[r];if(!inR[r]){qr.push(r);inR[r]=1;}}
    }
  }
  return 0;
}

// Search rekursif dengan propagasi. Kembali: 0 ok, -1 kontradiksi, -2 budget.
function search(g:number[][],W:number,H:number,rc:number[][],cc:number[][]):number{
  const p=propagate(g,W,H,rc,cc);
  if(p!==0)return p;
  let full=true;
  outer:for(let r=0;r<H;r++)for(let x=0;x<W;x++)
    if(g[r][x]===0){full=false;break outer;}
  if(full)return 0;
  let bk=-1,bi=-1,bc=Infinity;
  for(let r=0;r<H;r++){
    let has=false;
    for(let x=0;x<W;x++)if(g[r][x]===0){has=true;break;}
    if(!has)continue;
    const t=countTables(g[r],W,rc[r],CAPC);
    if(t>1&&t<bc){bk=0;bi=r;bc=t;}
  }
  for(let c=0;c<W;c++){
    let has=false;
    for(let r=0;r<H;r++)if(g[r][c]===0){has=true;break;}
    if(!has)continue;
    for(let r=0;r<H;r++)lb[r]=g[r][c];
    const t=countTables(lb,H,cc[c],CAPC);
    if(t>1&&t<bc){bk=1;bi=c;bc=t;}
  }
  if(bk<0)return 0;
  let line:number[],n:number,b:number[];
  if(bk===0){line=g[bi];n=W;b=rc[bi];}
  else{for(let r=0;r<H;r++)lb[r]=g[r][bi];line=lb;n=H;b=cc[bi];}
  const total=cellCounts(line,n,b);
  let bx=-1,bd=Infinity;
  for(let x=0;x<n;x++){
    if(line[x]!==0)continue;
    const d=Math.abs(fc[x]-total/2);
    if(d<bd){bd=d;bx=x;}
  }
  if(bx<0)return 0;
  const first=fc[bx]*2>=total?1:2;
  for(let t=0;t<2;t++){
    const v=t===0?first:3-first;
    const g2=g.map(row=>row.slice());
    if(bk===0)g2[bi][bx]=v;else g2[bx][bi]=v;
    const res=search(g2,W,H,rc,cc);
    if(res===0){
      for(let r=0;r<H;r++)for(let x=0;x<W;x++)g[r][x]=g2[r][x];
      return 0;
    }
    if(res===-2)return -2;
  }
  return -1;
}

function solvePuzzle(W:number,H:number,rc:number[][],cc:number[][]):number[][]{
  const m=W>H?W:H;
  budget=m<=30?20000:m<=50?250000:10000;
  work=0;
  const g:number[][]=[];
  for(let r=0;r<H;r++)g.push(new Array(W).fill(0));
  search(g,W,H,rc,cc);
  return g;
}

function parseClue(s:string):number[]{
  const a=s.trim().split(/\s+/).filter(Boolean).map(Number);
  return a.length===1&&a[0]===0?[]:a;
}

function main():void{
  if(!existsSync(IN))return;
  const ids=readdirSync(IN,{withFileTypes:true})
    .filter(d=>d.isDirectory()).map(d=>d.name).sort();
  for(const id of ids){
    const txt=readFileSync(join(IN,id,'puzzle.txt'),'utf8');
    if(!txt.trim())continue;
    const lines=txt.split('\n');
    const wh=lines[0].trim().split(/\s+/).map(Number);
    const W=wh[0],H=wh[1];
    const rc:number[][]=[],cc:number[][]=[];
    for(let r=0;r<H;r++)rc.push(parseClue(lines[1+r]||'0'));
    for(let c=0;c<W;c++)cc.push(parseClue(lines[1+H+c]||'0'));
    const g=solvePuzzle(W,H,rc,cc);
    const dir=join(OUT,id);
    mkdirSync(dir,{recursive:true});
    writeFileSync(join(dir,'solution.txt'),
      g.map(row=>row.map(v=>v===1?'#':'.').join('')).join('\n')+'\n');
  }
}
main();
