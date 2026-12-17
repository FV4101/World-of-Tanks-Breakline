// Offline artwork. A build can replace individual keys without changing any game data.
const artwork=(()=>{
  const overrides=/* CUSTOM_ART */{}
  const cache=new Map()
  const measure=document.createElement('canvas').getContext('2d')
  const font='Arial, Microsoft YaHei, sans-serif'
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const label=(x,y,size,value,color='#f4f3e8',anchor='start',weight=700)=>
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" fill="${color}">${escape(value)}</text>`
  const rect=(x,y,w,h,color)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`
  function fit(text,size,width){
    measure.font='700 '+size+'px '+font
    return Math.min(size,size*width/Math.max(1,measure.measureText(text).width))
  }
  function paragraph(text,y,height){
    for(let size=21;size>=9;size--){
      measure.font='500 '+size+'px '+font
      const lines=[]
      let line=''
      for(const token of text.match(/[a-z0-9]+|./gi)||[]){
        if(line&&measure.measureText(line+token).width>374){
          lines.push(line.trim())
          line=''
        }
        line+=token
      }
      lines.push(line.trim())
      if(lines.length*size*1.22<=height||size===9){
        return lines.map((s,i)=>label(28,y+size*(1+i*1.22),size,s,'#e4eaf0','start',500)).join('')
      }
    }
  }
  // A deterministic horizon for each print. Never consume gameplay randomness.
  function horizon(seed,accent){
    let n=seed+317
    const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
    let shapes=''
    for(const [j,tone] of ['#435367','#27384a','#142536','#0a1726'].entries()){
      let d='M0 300'
      for(let x=0;x<=800;x+=25){
        const y=95+j*43+Math.sin(x/90+seed+j)*26+rand()*36
        d+=' L'+x+' '+Math.round(y)
      }
      shapes+='<path fill="'+tone+'" d="'+d+' V300Z"/>'
    }
    return `<defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#142a42"/><stop offset=".69" stop-color="${accent}"/></linearGradient>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" opacity=".2"/></pattern>
    </defs>
    <rect width="800" height="300" fill="url(#sky)"/>
    <circle cx="${480+seed%5*39}" cy="124" r="83" fill="#ffefc2" opacity=".86"/>
    ${shapes}<rect width="800" height="300" fill="url(#grid)"/>
    <path d="M0 251L173 193L305 219L465 149L715 178L800 94" stroke="#ffd792" stroke-width="3" stroke-dasharray="9 10" fill="none"/>
    <circle cx="465" cy="149" r="9" stroke="#fff" fill="none" stroke-width="3"/>`
  }
  function svg(w,h,body){
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="${font}">${body}</svg>`
  }
  function face(c){
    const accent=({'Rare':'#6ad3fa','Legendary':'#ffc153','Uncommon':'#7fe4bf','Premium':'#c6adff'})[c.rarity]||'#c4ced8'
    const nation=nationInfo[c.nation]
    const kind=c.base?(isEN()?'BASE':'基地'):c.type
    const stats=isEN()?['POWER','COST','HP','VP']:['火力','费用','生命','胜利点']
    const effects=desc(c).split('｜')
    const rarity=isEN()?c.rarity:({'Standard Base':'标准基地',Common:'普通',Uncommon:'罕见',Rare:'稀有',Legendary:'传说',Premium:'珍藏'})[c.rarity]
    let body=rect(0,0,430,600,'#0e1c2b')+
      `<g transform="translate(0 86) scale(.54 .58)">${horizon(c.id,accent)}</g>`+
      label(24,35,19,(isEN()?nation.en:nation.name)+'   /   '+kind,accent)+
      label(405,35,18,'№ '+String(c.id).padStart(3,'0'),accent,'end')+
      label(23,76,fit(c.name,35,382),c.name)+
      label(24,235,63,kind)+rect(0,257,430,4,accent)
    if(c.base){
      body+=label(28,311,19,isEN()?'BASE EFFECT':'基地效果',accent)+paragraph(effects.join(' '),329,205)
    }else{
      const nums=[c.power,c.cost,c.hp,c.vp]
      stats.forEach((s,i)=>{
        const x=62+i*102
        body+=label(x,287,16,s,accent,'middle')+label(x,328,39,nums[i],'#fff','middle')
      })
      for(let i=0;i<2;i++){
        const y=347+i*102
        body+=rect(24,y,382,1,'#42566b')+label(28,y+22,16,isEN()?['VEHICLE','CREW'][i]:['载具','乘员'][i],accent)
        body+=paragraph(effects[i]||'—',y+27,72)
      }
    }
    return svg(430,600,body+rect(23,555,384,2,accent)+label(26,582,16,rarity||c.rarity,accent)+
      label(403,582,15,'B R E A K L I N E',accent,'end')+
      `<rect x="6" y="6" width="418" height="588" rx="12" stroke="${accent}" stroke-width="3" fill="none"/>`)
  }
  function design(key,c){
    if(c)return face(c)
    if(key==='back'||key==='pack-first-strike'){
      const pack=key!=='back'
      const accent=pack?'#ffc76d':'#76c7df'
      return svg(430,600,rect(0,0,430,600,'#102338')+
        `<g transform="translate(-184 140)">${horizon(pack?3:9,accent)}</g>
        <g stroke="${accent}" fill="none" stroke-width="4"><rect x="16" y="16" width="398" height="568"/>
        <path d="M215 151L354 290L215 429L76 290Z" fill="#102338"/>
        <path d="M143 303L215 231L287 303M143 347L215 275L287 347" stroke-width="18"/></g>`+
        label(215,101,38,'BREAKLINE',accent,'middle')+label(215,514,26,pack?'FIRST STRIKE':'///',accent,'middle'))
    }
    const i=['campaign-allied','campaign-axis','mode-campaign','mode-skirmish'].indexOf(key)
    return svg(800,450,`<g transform="scale(1 1.5)">${horizon(i+10,['#7abaca','#ef996c','#d7bc91','#bd806e'][i])}</g>`)
  }
  return (key,c)=>{
    const id=c?key+'-'+lang:key
    if(!cache.has(id)){
      const data=overrides[key]
      const blob=data?new Blob([Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))],{type:'image/jpeg'}):
        new Blob([design(key,c)],{type:'image/svg+xml'})
      cache.set(id,URL.createObjectURL(blob))
    }
    return cache.get(id)
  }
})()
const art=c=>artwork('card-'+c.id,c)
