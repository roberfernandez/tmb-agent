export function serviceUrl(hash){
 const OFFICIAL='https://aplicacions.tmb.cat/miralin/routes/4/stops/';
 let params=new URLSearchParams(hash.slice(1));
 if(!['manual','service'].includes(params.get('mode')))return null;
 const allowed=['mode','train','stop','via','schedule','date','margin','alerts','enabled'];
 params=new URLSearchParams([...params].filter(([key])=>allowed.includes(key)));
 const first=params.get('mode')==='manual'?params.get('stop'):(params.get('schedule')||'').split(';').map(row=>row.split(',')).find(row=>row[2]==='CON')?.[3];
 const link=OFFICIAL+(/^4(1[3-9]|2\d|3[0-4])$/.test(first||'')?first:'413')+'#tmbagent?'+params;
 return link+'&motor=0.3.0';
}
