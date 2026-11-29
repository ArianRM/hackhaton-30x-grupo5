import type { Graph, GraphNode } from "./graph";

type Point = GraphNode & { x:number; y:number; z:number };

/** A deterministic, topology-driven volume. No decorative nodes or invented edges. */
export function layoutGraph3D(graph:Graph):Point[] {
  const nodes=graph.nodes.map((n,i)=>{
    const y=1-2*(i+.5)/Math.max(1,graph.nodes.length),theta=i*Math.PI*(3-Math.sqrt(5));
    const r=Math.sqrt(1-y*y)*230;
    return {...n,x:Math.cos(theta)*r,y:y*230,z:Math.sin(theta)*r,vx:0,vy:0,vz:0};
  });
  const index=new Map(nodes.map(n=>[n.id,n]));
  for(let step=0;step<220;step++){
    const alpha=1-step/240;
    for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
      const a=nodes[i],b=nodes[j],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
      const d2=Math.max(1,dx*dx+dy*dy+dz*dz),f=1800*alpha/(d2*Math.sqrt(d2));
      a.vx-=dx*f;a.vy-=dy*f;a.vz-=dz*f;b.vx+=dx*f;b.vy+=dy*f;b.vz+=dz*f;
    }
    for(const edge of graph.links){
      const a=index.get(edge.source),b=index.get(edge.target);if(!a||!b)continue;
      const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz)||1;
      const rest=edge.kind==="pertenece"?150:edge.kind==="sobre"?95:110;
      const f=(d-rest)/d*.025*alpha;
      a.vx+=dx*f;a.vy+=dy*f;a.vz+=dz*f;b.vx-=dx*f;b.vy-=dy*f;b.vz-=dz*f;
    }
    for(const n of nodes){
      n.vx=(n.vx-n.x*.0015*alpha)*.78;n.vy=(n.vy-n.y*.0015*alpha)*.78;n.vz=(n.vz-n.z*.0015*alpha)*.78;
      n.x+=n.vx;n.y+=n.vy;n.z+=n.vz;
    }
  }
  const center=nodes.reduce((c,n)=>({x:c.x+n.x,y:c.y+n.y,z:c.z+n.z}),{x:0,y:0,z:0});
  const count=Math.max(1,nodes.length);center.x/=count;center.y/=count;center.z/=count;
  const radius=Math.max(1,...nodes.map(n=>Math.hypot(n.x-center.x,n.y-center.y,n.z-center.z)));
  return nodes.map(n=>({...n,x:(n.x-center.x)*255/radius,y:(n.y-center.y)*255/radius,z:(n.z-center.z)*255/radius}));
}

export function projectGraph3D(nodes:Point[],view:{rx:number;ry:number;k:number}){
  return nodes.map(n=>{
    const y=n.y*Math.cos(view.rx)-n.z*Math.sin(view.rx),z0=n.y*Math.sin(view.rx)+n.z*Math.cos(view.rx);
    const x=n.x*Math.cos(view.ry)+z0*Math.sin(view.ry),z=-n.x*Math.sin(view.ry)+z0*Math.cos(view.ry);
    const scale=900/(900-z);
    return {...n,x:x*scale*view.k,y:y*scale*view.k,z,depth:z/300,scale};
  });
}
