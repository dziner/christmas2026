import { useState, useEffect, useMemo, useRef, useCallback, type MouseEvent } from 'react'
import { RowsPhotoAlbum, type Photo } from 'react-photo-album'
import { Check, Image as ImageIcon, Play, Video } from 'lucide-react'
import { thumb, fallbackThumb, formatDuration, dateLabel, type Media } from '../lib/media'
import { cn } from '../lib/utils'

export type Density = 'small'|'normal'|'large'
interface NetworkConnection extends EventTarget { saveData?: boolean; effectiveType?: string }
function useDataSaver() {
  const connection=(navigator as Navigator & { connection?:NetworkConnection }).connection
  const read=useCallback(()=>!!connection?.saveData||['slow-2g','2g','3g'].includes(connection?.effectiveType||''),[connection])
  const [slow,setSlow]=useState(read)
  useEffect(()=>{const update=()=>setSlow(read());connection?.addEventListener('change',update);return()=>connection?.removeEventListener('change',update)},[connection,read])
  return slow
}
export function Thumbnail({item,width,height,slow=false, className,eager=false}:{item:Media;width?:number;height?:number;slow?:boolean;className?:string;eager?:boolean}) {
  const container=useRef<HTMLDivElement>(null)
  const [near,setNear]=useState(eager)
  const [lowReady,setLowReady]=useState(false)
  const [highReady,setHighReady]=useState(false)
  const [fallback,setFallback]=useState(0)
  useEffect(()=>{if(near||!container.current)return;const node=container.current;const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setNear(true);observer.disconnect()}},{rootMargin:'320px 0px'});observer.observe(node);return()=>observer.disconnect()},[near])
  const lowWidth=slow?160:240
  const widths=slow?[160,240,320,480]:[240,320,480,640,960]
  const upgrade=lowReady&&(width||320)*Math.min(devicePixelRatio,slow?1.2:2)>lowWidth*1.1
  return <div ref={container} className={cn('relative size-full overflow-hidden bg-[#e6e8e0]',className)}>
    {near&&fallback<2&&<img alt="" draggable={false} className="absolute inset-0 block size-full object-cover" src={fallback===0?thumb(item.id,lowWidth):fallbackThumb(item.id,lowWidth)} width={width} height={height} loading="eager" decoding="async" fetchPriority={eager?'high':'auto'} onLoad={()=>setLowReady(true)} onError={()=>setFallback(x=>x+1)}/>}
    {near&&fallback>=2&&<span className="absolute inset-0 grid place-items-center text-[#87938a]">{item.kind==='video'?<Video size={24}/>:<ImageIcon size={24}/>}</span>}
    {near&&upgrade&&fallback<2&&<img alt="" aria-hidden="true" draggable={false} className={cn('absolute inset-0 block size-full object-cover',highReady?'opacity-100':'opacity-0')} src={thumb(item.id,320)} srcSet={widths.map(w=>`${thumb(item.id,w)} ${w}w`).join(', ')} sizes={`${Math.ceil(width||320)}px`} width={width} height={height} loading="eager" decoding="async" fetchPriority="low" onLoad={()=>setHighReady(true)}/>}
  </div>
}

type AlbumPhoto = Photo & { item:Media }
interface GalleryProps { groups:{key:string;items:Media[]}[];density:Density;selected:Set<string>;selecting:boolean;onOpen:(id:string)=>void;onSelect:(id:string,event:MouseEvent)=>void;onGroupSelect:(items:Media[])=>void }
export function Gallery({groups,density,selected,selecting,onOpen,onSelect,onGroupSelect}:GalleryProps) {
  const slow=useDataSaver()
  const rowHeight=(w:number)=>{const base=density==='small'?140:density==='large'?285:210;return w<550?Math.round(base*.62):w<850?Math.round(base*.8):base}
  return <div className="space-y-9 pb-20 md:space-y-11">
    {groups.map((group,gidx)=><GalleryGroup key={group.key} group={group} first={gidx===0} slow={slow} rowHeight={rowHeight} selected={selected} selecting={selecting} onOpen={onOpen} onSelect={onSelect} onGroupSelect={onGroupSelect}/>)}
  </div>
}
function GalleryGroup({group,first,slow,rowHeight,selected,selecting,onOpen,onSelect,onGroupSelect}:{group:{key:string;items:Media[]};first:boolean;slow:boolean;rowHeight:(w:number)=>number;selected:Set<string>;selecting:boolean;onOpen:(id:string)=>void;onSelect:(id:string,event:MouseEvent)=>void;onGroupSelect:(items:Media[])=>void}) {
  const photos=useMemo<AlbumPhoto[]>(()=>group.items.map(item=>({key:item.id,src:thumb(item.id,320),width:Math.max(1,item.width),height:Math.max(1,item.height),item})),[group.items])
  const all=group.items.every(i=>selected.has(i.id))
  const some=group.items.some(i=>selected.has(i.id))
  return <section aria-label={dateLabel(group.items[0].takenAt)}>
    <div className="group mb-3 flex min-h-8 items-center gap-2.5">
      <button aria-label={`${dateLabel(group.items[0].takenAt)} 자료 ${all?'선택 해제':'모두 선택'}`} aria-pressed={all} onClick={()=>onGroupSelect(group.items)} className={cn('grid size-[21px] shrink-0 place-items-center rounded-full border transition-all',all?'border-primary bg-primary text-white':some?'border-primary bg-secondary text-primary':'border-[#a3ada2] text-transparent hover:border-primary hover:text-primary',!selecting&&!some?'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-md:opacity-100':'opacity-100')}><Check size={14} strokeWidth={2.5}/></button>
      <h2 className="text-[18px] font-semibold tracking-[-.035em] md:text-[19px]">{dateLabel(group.items[0].takenAt)}</h2>
      <span className="text-xs tabular-nums text-muted-foreground">{group.items.length}개</span>
    </div>
    <RowsPhotoAlbum photos={photos} spacing={5} targetRowHeight={rowHeight} rowConstraints={{singleRowMaxHeight:340,maxPhotos:8}} render={{photo:(_,{photo,width,height,index})=>{
      const item=photo.item,checked=selected.has(item.id)
      return <div className="gallery-photo relative flex-none overflow-hidden rounded-[7px] bg-[#e6e8e0]" data-selected={checked} data-selecting={selecting} style={{width:Math.round(width*100)/100,height:Math.round(height*100)/100}}>
        <button type="button" aria-label={`${item.kind==='video'?'동영상 재생':'사진 보기'} · ${item.name}`} aria-pressed={selecting?checked:undefined} onClick={e=>selecting?onSelect(item.id,e):onOpen(item.id)} className="photo-image block size-full overflow-hidden outline-offset-[-3px]">
          <Thumbnail item={item} width={width} height={height} slow={slow} eager={first&&index<5}/>
          {item.kind==='video'&&<span className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-black/65 px-1.5 py-1 text-[11px] font-semibold text-white shadow-sm"><Play fill="currentColor" size={11}/>{formatDuration(item.duration)||'영상'}</span>}
        </button>
        <button title={checked?'선택 해제':'선택'} aria-label={`${item.name} ${checked?'선택 해제':'선택'}`} aria-pressed={checked} onClick={e=>onSelect(item.id,e)} className={cn('check-button absolute left-2 top-2 z-10 grid size-[26px] place-items-center rounded-full border-2 border-white shadow-sm',checked?'bg-primary text-white':'bg-black/15 text-transparent hover:bg-white/90 hover:text-primary')}><Check size={16} strokeWidth={2.6}/></button>
      </div>
    }}}/>
  </section>
}
