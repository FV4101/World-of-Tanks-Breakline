// Build a portable offline page with no bundler or external dependencies.
const fs=require('node:fs')
const path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
// Default builds never access private image directories.
const args=process.argv.slice(2)
const custom=args.includes('--custom')
const outputArg=args.filter(a=>a!=='--custom')
if(outputArg.length>1||outputArg[0]?.startsWith('--'))throw Error('Usage: node build.cjs [output.html] [--custom]')
const images={}
if(custom){
  const root=path.join(__dirname,'assets/custom')
  function include(folder,name,key){
    const file=path.join(root,folder,name)
    if(!fs.existsSync(file))return
    const data=fs.readFileSync(file)
    if(data[0]!==255||data[1]!==216||data[2]!==255){
      console.warn('Skipping non-JPEG',name)
      return
    }
    images[key]=data.toString('base64')
  }
  const cards=path.join(root,'cards')
  if(fs.existsSync(cards))for(const name of fs.readdirSync(cards)){
    if(/^\d+\.jpg$/.test(name))include('cards',name,'card-'+parseInt(name,10))
  }
  include('cards','back.jpeg','back')
  for(const key of ['campaign-allied','campaign-axis','mode-campaign','mode-skirmish','pack-first-strike']){
    include('art',key+'.jpg',key)
  }
  console.log('Custom images:',Object.keys(images).length)
}
const page=read('index.html')
  .replace('<link rel="stylesheet" href="lobby.css">',()=>'<style>'+read('lobby.css')+'</style>')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('<link rel="stylesheet" href="cinema.css">',()=>'<style>'+read('cinema.css')+'</style>')
  .replace('<link rel="stylesheet" href="campaign.css">',()=>'<style>'+read('campaign.css')+'</style>')
  .replace('<link rel="stylesheet" href="packs.css">',()=>'<style>'+read('packs.css')+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
    let body=read(file)
    if(file==='src/artwork.js')body=body.replace('/* CUSTOM_ART */{}',()=>JSON.stringify(images))
    if(file==='src/online.js') body=body.replace("const onlineVersion='dev'",()=>"const onlineVersion='"+require('crypto').createHash('sha256').update(fs.readdirSync(path.join(__dirname,'src'),{recursive:true}).filter(f=>f.endsWith('.js')).sort().map(f=>fs.readFileSync(path.join(__dirname,'src',f))).join('')).digest('hex').slice(0,12)+"'")
    if(file==='src/audio.js') body=body.replace('const musicData=null',()=>'const musicData='+JSON.stringify(Object.fromEntries(
      [['menu','mainmenu'],['build','deckbuild'],['combat','combat'],['allies','allied-campaign'],['axis','axis-campaign']].map(([k,f])=>[k,fs.readFileSync(path.join(__dirname,'music',f+'.mp3')).toString('base64')]))))
    return '<script>'+body+'</script>'
  })
const output=outputArg[0]||path.resolve(__dirname,custom?'../Breakline-custom.html':'../Breakline-v13.html')
fs.writeFileSync(output,page)
