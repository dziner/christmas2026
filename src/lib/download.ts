import { original, type Media } from './media'

type Picker = (options:{suggestedName:string;types:{description:string;accept:Record<string,string[]>}[]})=>Promise<{createWritable:()=>Promise<WritableStream>}>
export const hasFilePicker = () => typeof (window as Window & {showSaveFilePicker?:Picker}).showSaveFilePicker==='function'
export async function downloadZip(items:Media[],onProgress:(state:{done:number;total:number;name:string;fraction:number})=>void,signal:AbortSignal) {
  const picker=(window as Window & {showSaveFilePicker?:Picker}).showSaveFilePicker
  let file:WritableStream|undefined
  const suggestedName=`ChristmasMarket2026-${items.length}files.zip`
  if(picker){const handle=await picker({suggestedName,types:[{description:'ZIP archive',accept:{'application/zip':['.zip']}}]});file=await handle.createWritable()}
  const {ZipWriter,BlobWriter}=await import('@zip.js/zip.js')
  const writer=new ZipWriter(file||new BlobWriter('application/zip'))
  try{
    for(let i=0;i<items.length;i++){
      if(signal.aborted)throw new DOMException('Aborted','AbortError')
      const item=items[i];onProgress({done:i,total:items.length,name:item.name,fraction:0})
      const response=await fetch(original(item.id),{signal,credentials:'omit'})
      if(!response.ok||!response.body)throw new Error(`${item.name} 다운로드 실패`)
      await writer.add(item.name.replace(/[\\/]/g,'_'),response.body,{level:0,signal,lastModDate:new Date(item.capturedAt || item.captureDate),onprogress:(progress)=>{onProgress({done:i,total:items.length,name:item.name,fraction:Math.min(1,progress/item.bytes)})}})
    }
    const result=await writer.close();onProgress({done:items.length,total:items.length,name:'',fraction:1})
    if(!file&&result instanceof Blob){const url=URL.createObjectURL(result);const a=document.createElement('a');a.href=url;a.download=suggestedName;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
  }catch(e){if(file){try{await file.abort(e)}catch{/* not writable after abort */}}throw e}
}
