import fs from 'node:fs';import zlib from 'node:zlib';import {MeshoptEncoder as E} from 'meshoptimizer';await E.ready;
const W=process.argv[2];
const m=JSON.parse(fs.readFileSync(W+'/nodes.json')),out=[];let at=0;const put=b=>{const p=[at,b.length];out.push(Buffer.from(b));at+=b.length;return p};
for(const [k,o] of Object.entries(m.nodes)){const v=new Uint8Array(fs.readFileSync(`${W}/v_${k}.bin`)),i=new Uint32Array(new Uint8Array(fs.readFileSync(`${W}/i_${k}.bin`)).buffer);
 const [r,u]=E.reorderMesh(i,true,true),w=new Uint8Array(u*20);for(let q=0;q<o.n;q++)if(r[q]!==0xffffffff)w.set(v.subarray(q*20,q*20+20),r[q]*20);o.n=u;
 o.v=put(E.encodeVertexBuffer(w,u,20));o.i=put(E.encodeIndexBuffer(new Uint8Array(i.buffer),i.length,4))}
const h=Buffer.from(JSON.stringify(m)),all=Buffer.concat([Buffer.from(new Uint32Array([h.length]).buffer),h,...out]);fs.writeFileSync(process.argv[3],zlib.gzipSync(all,{level:9}));console.log('bytes',all.length,'gzip',zlib.gzipSync(all,{level:9}).length,'brotli',zlib.brotliCompressSync(all).length,Object.fromEntries(Object.entries(m.nodes).map(([k,o])=>[k,o.v[1]+o.i[1]])));
