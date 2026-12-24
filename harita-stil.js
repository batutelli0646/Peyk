// hazır stili Google Haritalar'a yakın renklere çevirir
function renklendir(hm){for(const l of hm.getStyle().layers){const id=l.id,k=l['source-layer'],boya=(o)=>{for(const[a,v]of Object.entries(o))hm.setPaintProperty(id,a,v)};
  if(l.type==='background')boya({'background-color':'#f3f3f4'});
  else if(k==='water'&&l.type==='fill')boya({'fill-color':'#90daee'});
  else if(k==='waterway'&&l.type==='line')boya({'line-color':'#90daee'});
  else if(k==='park'||/wood|grass|cemetery/.test(id)){if(l.type==='fill')boya({'fill-color':'#c3ecd2','fill-opacity':1})}
  else if(/commercial/.test(id))boya({'fill-color':'#fdf3d3','fill-opacity':1});
  else if(k==='landuse'&&l.type==='fill')boya({'fill-color':'#f1f2f4'});
  else if(k==='building'){boya({'fill-color':'#e9eaed','fill-outline-color':'#dfe1e6','fill-opacity':.8});if(id==='building-top')boya({'fill-translate':[0,0]})}
  else if(k==='transportation'&&l.type==='line'&&!/rail|path|ferry|pier|cable/.test(id))boya({'line-color':/casing/.test(id)?'#cfd6de':/motorway|trunk|primary/.test(id)?'#b9c6d3':/minor|service|link/.test(id)?'#ffffff':'#d5dde5'});
  else if(l.type==='symbol'&&['transportation_name','place','poi'].includes(k)){hm.setLayoutProperty(id,'text-font',['Noto Sans Regular']);boya({'text-color':k==='poi'?'#5f6b75':'#3c4650','text-halo-color':'#fff','text-halo-width':1.5});if(k==='poi'&&id!=='poi_transit')hm.setLayerZoomRange(id,16.5,24)}}}
