// Lossless prefilter for the estate mesh. Only restore() ships to the browser.
// RGV1 | original 16-byte header | unique XYZ count | six delta planes |
// padding | colour references | colour residuals | XYZ references | indices.
const signature=0x31564752

export function pack(bytes){
  const n=bytes.readUInt32LE(0), k=bytes.readUInt32LE(4)
  if(bytes.length!==16+16*n+4*k)throw Error('Invalid mesh size')
  const seen=new Map(), codes=Buffer.allocUnsafe(5*(n+k))
  let end=0
  function encode(v){
    while(v>127){codes[end++]=(v&127)|128;v>>>=7}
    codes[end++]=v
  }
  // Flat shading splits vertices at shared positions. Refer to the latest
  // occurrence of each exact signed 16-bit XYZ tuple, independent of tint.
  const xyz=new Uint16Array(n*3)
  let count=0
  for(let i=0,b=16;i<n;i++,b+=16){
    const key=bytes.readUIntLE(b,6), prior=seen.get(key)
    seen.set(key,i)
    if(prior!==undefined){encode(i-prior);continue}
    encode(0)
    for(let d=0;d<3;d++)xyz[count*3+d]=bytes.readUInt16LE(b+2*d)
    count++
  }
  // The baker numbers new vertices on first use. Thus most tokens are zero.
  let next=0
  for(let i=0,b=16+16*n;i<k;i++,b+=4){
    const id=bytes.readUInt32LE(b)
    if(id>next||id>=n)return bytes
    encode(next-id)
    if(id===next)next++
  }
  const out=Buffer.allocUnsafe(24+count*6+n*11+end)
  out.writeUInt32LE(signature,0);bytes.copy(out,4,0,16);out.writeUInt32LE(count,20)
  for(let i=0;i<count;i++)for(let d=0;d<3;d++){
    const j=i*3+d,delta=xyz[j]-(i?xyz[j-3]:0)
    out[24+d*count+i]=delta
    out[24+(d+3)*count+i]=delta>>8
  }
  // Select a nearby surface sample by the total coding cost of its nine
  // lighting channels. Only the winning distance is decoded at runtime.
  const cost=Float64Array.from({length:256},(_,i)=>Math.log2(1+i*2.5))
  const pad=24+count*6,refs=pad+n,colors=refs+n
  for(let i=0,b=22;i<n;i++,b+=16){
    let best=Infinity,dist=0
    for(let d=1;d<=96&&d<=i;d++){
      let loss=cost[d]
      for(let j=0;j<9;j++){
        loss+=cost[Math.abs(bytes[b+j]-bytes[b+j-d*16])]
        if(loss>=best)break
      }
      if(loss<best){best=loss;dist=d}
      if(best<=cost[d])break
    }
    out[pad+i]=bytes[b+9]
    out[refs+i]=dist
    for(let j=0;j<9;j++)out[colors+i*9+j]=bytes[b+j]-(dist?bytes[b+j-dist*16]:0)
  }
  codes.copy(out,colors+n*9,0,end)
  return out
}

export function restore(bytes){
  const header=new DataView(bytes)
  if(bytes.byteLength<4||header.getUint32(0,true)!==signature)return bytes
  const n=header.getUint32(4,true), k=header.getUint32(8,true),count=header.getUint32(20,true)
  const src=new Uint8Array(bytes),pad=24+count*6,refs=pad+n,colors=refs+n
  let cursor=colors+n*9
  if(count>n||cursor+n+k>src.length)throw Error('Invalid packed mesh')
  function read(){
    let v=0
    for(let shift=0;shift<35&&cursor<src.length;shift+=7){
      const x=src[cursor++]
      v|=(x&127)<<shift
      if(x<128)return v>>>0
    }
    throw Error('Invalid mesh reference')
  }
  const result=new ArrayBuffer(16+16*n+4*k)
  const out=new Uint8Array(result),words=new Uint16Array(result),ids=new Uint32Array(result,16+n*16)
  out.set(src.subarray(4,20))
  const last=new Uint16Array(3)
  let u=0
  for(let i=0,b=16;i<n;i++,b+=16){
    const back=read(),d=src[refs+i],w=b>>1
    if(back>i||d>i)throw Error('Invalid mesh history')
    if(back){
      const at=w-back*8
      words[w]=words[at];words[w+1]=words[at+1];words[w+2]=words[at+2]
    }else{
      for(let j=0;j<3;j++){
        const at=24+j*count+u
        last[j]+=src[at]|(src[at+3*count]<<8)
        words[w+j]=last[j]
      }
      u++
    }
    out[b+15]=src[pad+i]
    for(let j=0;j<9;j++)out[b+6+j]=src[colors+i*9+j]+(d?out[b+6+j-d*16]:0)
  }
  let next=0
  for(let i=0;i<k;i++){
    const x=read()
    if(x>next||(!x&&next>=n))throw Error('Invalid mesh index')
    ids[i]=x?next-x:next++
  }
  if(cursor!==src.length||u!==count)throw Error('Incomplete packed mesh')
  return result
}
