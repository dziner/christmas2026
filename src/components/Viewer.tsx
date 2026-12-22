import { useState, useEffect, useCallback, useRef } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowLeft, ChevronLeft, ChevronRight, Check, Copy, Download, ExternalLink, Info, Maximize2, Minimize2, Minus, Music2, Pause, Play, Plus, Repeat, Settings2, Volume2, VolumeX, X } from 'lucide-react'
import { Button } from './ui/button'
import { Tip } from './ui/tooltip'
import { Menu, MenuTrigger, MenuContent, MenuItem, MenuSeparator } from './ui/menu'
import { Thumbnail } from './Gallery'
import { BASE, MEDIA_PROXY, thumb, fallbackThumb, original, preview, driveView, downloadOne, captureTimeLabel, formatDuration, formatSize, type Media } from '../lib/media'
import { cn } from '../lib/utils'

const TRACKS=[{id:'none',label:'음악 없음'},{id:'silent-night',label:'고요한 밤 · 피아노'},{id:'merry-christmas',label:'We Wish You a Merry Christmas'},{id:'winter-evening',label:'겨울 저녁 · 잔잔한 연주'}] as const
const INTERVALS=[3,5,8,12]
interface Props {items:Media[]; initialId:string; initialPlaying:boolean; onClose:()=>void; notify:(msg:string)=>void}

function shuffleMedia(items:Media[],first?:Media) {
  const shuffled=items.filter(item=>item.id!==first?.id)
  for(let i=shuffled.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    const item=shuffled[i]
    shuffled[i]=shuffled[j]
    shuffled[j]=item
  }
  return first?[first,...shuffled]:shuffled
}

function PhotoSurface({item,zoom,playing,setZoom}:{item:Media;zoom:number;playing:boolean;setZoom:(n:number)=>void}) {
  const ref=useRef<HTMLDivElement>(null)
  const [box,setBox]=useState({width:0,height:0})
  const [originalLoaded,setOriginalLoaded]=useState(false)
  const [originalFailed,setOriginalFailed]=useState(false)
  const [previewFailed,setPreviewFailed]=useState(false)
  useEffect(()=>{const el=ref.current;if(!el)return;const ro=new ResizeObserver(([e])=>setBox({width:e.contentRect.width,height:e.contentRect.height}));ro.observe(el);return()=>ro.disconnect()},[])
  const width=item.width||1280,height=item.height||960
  const scale=box.width&&box.height?Math.min(box.width/width,box.height/height):1
  const displayWidth=Math.max(1,Math.round(width*scale*zoom)),displayHeight=Math.max(1,Math.round(height*scale*zoom))
  const needed=displayWidth*window.devicePixelRatio
  const high=[960,1280,1600,2048].find(w=>w>=needed)||2048
  const loadOriginal=!playing||zoom>1
  return <div ref={ref} className="size-full overflow-auto" onDoubleClick={()=>setZoom(zoom===1?2:1)}>
    <div className="grid min-h-full min-w-full place-items-center" style={{width:Math.max(box.width,displayWidth),height:Math.max(box.height,displayHeight)}}>
      <div className="relative flex-none select-none" style={{width:displayWidth,height:displayHeight}}>
        <img draggable={false} alt={`사진 ${item.name}`} src={previewFailed?fallbackThumb(item.id,high):thumb(item.id,high)} onError={()=>setPreviewFailed(true)} className="absolute inset-0 size-full object-contain"/>
        {loadOriginal&&!originalFailed&&<img draggable={false} alt="" aria-hidden="true" src={original(item.id)} onLoad={()=>setOriginalLoaded(true)} onError={()=>setOriginalFailed(true)} className={cn('absolute inset-0 size-full object-contain transition-opacity duration-300',originalLoaded?'opacity-100':'opacity-0')} />}
        {loadOriginal&&!originalLoaded&&!originalFailed&&<span className="absolute bottom-2 right-2 rounded bg-black/50 px-2 py-1 text-[11px] text-white/75">원본 불러오는 중</span>}
      </div>
    </div>
  </div>
}

function VideoSurface({item,playing,onEnded,onFallback}:{item:Media;playing:boolean;onEnded:()=>void;onFallback:()=>void}) {
  const [embedded,setEmbedded]=useState(!MEDIA_PROXY)
  const ref=useRef<HTMLVideoElement>(null)
  useEffect(()=>{if(!ref.current)return;if(playing){ref.current.muted=true;void ref.current.play().catch(()=>{})}},[playing])
  const fallback=()=>{setEmbedded(true);onFallback()}
  if(embedded)return <div className="flex size-full flex-col items-center justify-center gap-2"><iframe title={`${item.name} 동영상 재생`} src={preview(item.id)} allow="autoplay; fullscreen" allowFullScreen className="min-h-0 w-full flex-1 max-w-6xl border-0"/><a href={driveView(item.id)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-white/60 hover:text-white">Drive에서 영상 열기 <ExternalLink size={12}/></a></div>
  return <video ref={ref} src={original(item.id)} poster={thumb(item.id,1280)} playsInline controls autoPlay muted={playing} preload="metadata" crossOrigin="anonymous" onEnded={onEnded} onError={fallback} className="max-h-full max-w-full object-contain" />
}

export function Viewer({items:sourceItems,initialId,initialPlaying,onClose,notify}:Props) {
  const [random,setRandom]=useState(true)
  const [playbackOrder,setPlaybackOrder]=useState<Media[]|null>(()=>initialPlaying?shuffleMedia(sourceItems):null)
  const items=playbackOrder??sourceItems
  const [index,setIndex]=useState(()=>initialPlaying?0:Math.max(0,sourceItems.findIndex(i=>i.id===initialId)))
  const [playing,setPlaying]=useState(initialPlaying)
  const [delay,setDelay]=useState(5)
  const [loop,setLoop]=useState(true)
  const [zoom,setZoom]=useState(1)
  const [info,setInfo]=useState(false)
  const [embedded,setEmbedded]=useState(false)
  const [fullScreen,setFullScreen]=useState(false)
  const [track,setTrack]=useState(()=>{try{return localStorage.getItem('christmas-bgm')||'none'}catch{return 'none'}})
  const [volume,setVolume]=useState(.35)
  const audioRef=useRef<HTMLAudioElement>(null)
  const effectivePlaying=playing&&items.length>1
  const item=items[index]
  const videoTimer=useRef<number|null>(null)
  const touch=useRef<{x:number;y:number}|null>(null)
  const viewerRef=useRef<HTMLDivElement>(null)
  const change=useCallback((next:number)=>{setZoom(1);setEmbedded(false);setIndex(Math.min(items.length-1,Math.max(0,next)))},[items.length])
  const step=useCallback((direction:number,auto=false)=>{
    if(auto&&index===items.length-1&&!loop){setPlaying(false);return}
    const next=index+direction
    if(next<0||next>=items.length){if(loop)change((next+items.length)%items.length);return}
    change(next)
  },[index,items.length,loop,change])
  const togglePlaying=useCallback(()=>{
    if(items.length<2)return
    if(playing){setPlaying(false);audioRef.current?.pause()}
    else {
      if(!playbackOrder){
        setPlaybackOrder(random?shuffleMedia(sourceItems,item):sourceItems)
        if(random)setIndex(0)
      }
      setPlaying(true);setZoom(1)
      if(track!=='none')void audioRef.current?.play().catch(()=>notify('음악 재생을 시작하려면 음악을 다시 선택해 주세요.'))
    }
  },[items.length,playing,playbackOrder,random,sourceItems,item,track,notify])
  const chooseOrder=(useRandom:boolean)=>{
    if(random===useRandom)return
    setRandom(useRandom)
    if(playbackOrder){
      const order=useRandom?shuffleMedia(sourceItems,item):sourceItems
      setPlaybackOrder(order)
      setIndex(order.findIndex(entry=>entry.id===item.id))
    }
  }
  const chooseTrack=(id:string)=>{
    setTrack(id);try{localStorage.setItem('christmas-bgm',id)}catch{/* private browsing */}
    const audio=audioRef.current;if(!audio)return;audio.pause()
    if(id==='none'){audio.removeAttribute('src');return}
    audio.src=`${BASE}music/${id}.mp3`;audio.volume=volume;audio.loop=true
    void audio.play().catch(()=>notify('음악 파일을 재생하지 못했어요. 다시 선택해 주세요.'))
  }
  useEffect(()=>{
    const audio=audioRef.current;if(!audio)return
    audio.volume=volume
  },[volume])
  useEffect(()=>{
    const audio=audioRef.current;if(!audio)return
    if(track==='none'){audio.pause();return}
    const source=`${BASE}music/${track}.mp3`
    if(!audio.getAttribute('src')?.endsWith(source))audio.src=source
    if(effectivePlaying)void audio.play().catch(()=>{});else audio.pause()
  },[effectivePlaying,track])
  useEffect(()=>()=>{audioRef.current?.pause()},[])
  useEffect(()=>{
    if(!effectivePlaying||!item)return
    // Photos advance at the selected interval. Native videos advance on ended,
    // with a generous fallback if a network or embedded player stalls.
    const seconds=item.kind==='photo'?delay:embedded?Math.max(delay,(item.duration||delay)+3):Math.max(25,(item.duration||delay)*2+12)
    const timer=window.setTimeout(()=>step(1,true),seconds*1000)
    videoTimer.current=timer
    return()=>{window.clearTimeout(timer);videoTimer.current=null}
  },[effectivePlaying,item,delay,embedded,step])
  useEffect(()=>{
    function key(e:KeyboardEvent){if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement)return;if(e.key==='ArrowRight'){e.preventDefault();step(1)}else if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}else if(e.key===' '&&item?.kind==='photo'){e.preventDefault();togglePlaying()}else if(e.key==='+'||e.key==='='){setZoom(z=>Math.min(4,z+.5))}else if(e.key==='-'){setZoom(z=>Math.max(1,z-.5))}}
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)
  },[step,item?.kind,togglePlaying])
  useEffect(()=>{const handler=()=>setFullScreen(!!document.fullscreenElement);document.addEventListener('fullscreenchange',handler);return()=>document.removeEventListener('fullscreenchange',handler)},[])
  useEffect(()=>{const url=new URL(location.href);url.hash=`media=${item.id}`;history.replaceState(null,'',url)},[item.id])
  const close=()=>{audioRef.current?.pause();if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});onClose()}
  const copy=async()=>{try{await navigator.clipboard.writeText(location.href);notify('사진·영상 링크를 복사했어요.')}catch{notify('주소창의 링크를 복사해 주세요.')}}
  const toggleFull=()=>{if(document.fullscreenElement){void document.exitFullscreen().catch(()=>{})}else{void document.documentElement.requestFullscreen?.().catch(()=>notify('이 브라우저에서는 전체 화면을 사용할 수 없어요.'))}}
  const neighbors=items.slice(Math.max(0,index-4),Math.min(items.length,index+5))
  return <Dialog.Root open onOpenChange={open=>{if(!open)close()}}>
    <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black"/><Dialog.Content ref={viewerRef} className="photo-viewer fixed inset-0 z-50 flex h-[100dvh] w-full flex-col outline-none" onOpenAutoFocus={e=>e.preventDefault()}>
      <Dialog.Title className="sr-only">사진·영상 뷰어</Dialog.Title><Dialog.Description className="sr-only">이전 및 다음 사진, 영상 재생, 다운로드, 슬라이드쇼</Dialog.Description>
      <audio ref={audioRef} preload="none" loop aria-hidden="true"/>
      <header className="relative z-20 flex min-h-16 shrink-0 items-center justify-between gap-1 border-b border-white/10 bg-[#151915] px-2 sm:px-4" style={{paddingTop:'env(safe-area-inset-top)'}}>
        <div className="flex min-w-0 items-center gap-1 sm:gap-3"><Tip label="목록으로"><Button variant="inverse" size="icon" aria-label="목록으로" onClick={close}><ArrowLeft/></Button></Tip><div className="min-w-0"><p className="truncate text-sm font-semibold text-white/90">{index+1} / {items.length}</p><p className="hidden truncate text-xs text-white/50 sm:block">{captureTimeLabel(item)}</p></div></div>
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Tip label={playing?'슬라이드쇼 일시정지':'슬라이드쇼 시작'}><Button variant="inverse" size="icon" aria-label={playing?'슬라이드쇼 일시정지':'슬라이드쇼 시작'} onClick={togglePlaying} disabled={items.length<2}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</Button></Tip>
          <Menu><MenuTrigger asChild><Button variant="inverse" size="icon" aria-label="배경음악 선택" className={track!=='none'?'text-[#a9d4b5]':''}>{track==='none'?<Music2/>:<Volume2/>}</Button></MenuTrigger><MenuContent className="min-w-[245px]"><div className="px-3 py-2 text-xs font-semibold text-muted-foreground">배경음악</div>{TRACKS.map(t=><MenuItem key={t.id} onSelect={()=>chooseTrack(t.id)}><span className="w-4">{track===t.id?<Check size={16}/>:null}</span>{t.label}</MenuItem>)}<MenuSeparator/><div className="flex items-center gap-3 px-3 py-2"><VolumeX size={16}/><input aria-label="배경음악 음량" type="range" min="0" max="1" step="0.05" value={volume} onChange={e=>setVolume(Number(e.target.value))} onPointerDown={e=>e.stopPropagation()} className="min-w-0 flex-1 accent-primary"/><Volume2 size={17}/></div></MenuContent></Menu>
          <Menu><MenuTrigger asChild><Button variant="inverse" size="icon" aria-label="슬라이드쇼 설정"><Settings2/></Button></MenuTrigger><MenuContent><div className="px-3 py-2 text-xs font-semibold text-muted-foreground">재생 순서</div><MenuItem role="menuitemradio" aria-checked={random} onSelect={()=>chooseOrder(true)}><span className="w-4">{random?<Check size={16}/>:null}</span>랜덤 재생</MenuItem><MenuItem role="menuitemradio" aria-checked={!random} onSelect={()=>chooseOrder(false)}><span className="w-4">{!random?<Check size={16}/>:null}</span>순서대로 재생</MenuItem><MenuSeparator/><div className="px-3 py-2 text-xs font-semibold text-muted-foreground">사진 전환 시간</div>{INTERVALS.map(n=><MenuItem key={n} onSelect={()=>setDelay(n)}><span className="w-4">{delay===n?<Check size={16}/>:null}</span>{n}초</MenuItem>)}<MenuSeparator/><MenuItem onSelect={()=>setLoop(x=>!x)}><Repeat/>반복 재생 {loop?<Check className="ml-auto"/>:null}</MenuItem></MenuContent></Menu>
          <div className="mx-1 hidden h-6 w-px bg-white/10 md:block"/>
          <Tip label="원본 다운로드"><Button variant="inverse" size="icon" aria-label="원본 다운로드" onClick={()=>downloadOne(item)}><Download/></Button></Tip>
          <Tip label="링크 복사"><Button variant="inverse" size="icon" aria-label="링크 복사" className="hidden md:inline-flex" onClick={copy}><Copy/></Button></Tip>
          <Tip label="파일 정보"><Button variant="inverse" size="icon" aria-label="파일 정보" aria-pressed={info} onClick={()=>setInfo(v=>!v)} className={info?'bg-white/10':''}><Info/></Button></Tip>
          <Tip label={fullScreen?'전체 화면 종료':'전체 화면'}><Button variant="inverse" size="icon" aria-label={fullScreen?'전체 화면 종료':'전체 화면'} onClick={toggleFull} className="hidden sm:inline-flex">{fullScreen?<Minimize2/>:<Maximize2/>}</Button></Tip>
        </div>
      </header>
      <div className="relative flex min-h-0 flex-1">
        <div className="relative flex min-w-0 flex-1 items-center justify-center overflow-hidden px-1 py-2 sm:px-14" onTouchStart={e=>{if(zoom===1&&item.kind==='photo')touch.current={x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY}}} onTouchEnd={e=>{const t=touch.current;touch.current=null;if(t&&zoom===1){const dx=e.changedTouches[0].clientX-t.x,dy=e.changedTouches[0].clientY-t.y;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx>0?-1:1)}}}>
          <div key={item.id} className="viewer-fade flex h-full w-full items-center justify-center">{item.kind==='photo'?<PhotoSurface item={item} zoom={zoom} playing={playing} setZoom={setZoom}/>:<VideoSurface item={item} playing={playing} onEnded={()=>{if(effectivePlaying)step(1,true)}} onFallback={()=>setEmbedded(true)}/>}</div>
          {items.length>1&&<><button aria-label="이전 사진·영상" onClick={()=>step(-1)} disabled={!loop&&index===0} className="absolute left-1 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white/90 transition hover:bg-black/65 disabled:opacity-25 sm:left-4 sm:size-12"><ChevronLeft size={27}/></button><button aria-label="다음 사진·영상" onClick={()=>step(1)} disabled={!loop&&index===items.length-1} className="absolute right-1 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white/90 transition hover:bg-black/65 disabled:opacity-25 sm:right-4 sm:size-12"><ChevronRight size={27}/></button></>}
          {item.kind==='photo'&&<div className="absolute bottom-2 right-3 z-10 flex items-center gap-1 rounded-full bg-black/45 p-1 backdrop-blur-sm"><Tip label="축소"><Button variant="inverse" size="icon-sm" aria-label="축소" disabled={zoom<=1} onClick={()=>setZoom(z=>Math.max(1,z-.5))}><Minus/></Button></Tip><button aria-label="원래 크기로" onClick={()=>setZoom(1)} className="min-w-12 text-xs tabular-nums text-white/85">{Math.round(zoom*100)}%</button><Tip label="확대"><Button variant="inverse" size="icon-sm" aria-label="확대" disabled={zoom>=4} onClick={()=>setZoom(z=>Math.min(4,z+.5))}><Plus/></Button></Tip></div>}
        </div>
        {info&&<aside className="absolute inset-y-0 right-0 z-30 w-[min(320px,90vw)] overflow-y-auto bg-[#f7f8f4] p-5 text-foreground shadow-2xl md:static md:shrink-0"><div className="mb-6 flex items-center justify-between"><h2 className="font-semibold">파일 정보</h2><Button variant="ghost" size="icon-sm" aria-label="정보 닫기" onClick={()=>setInfo(false)}><X/></Button></div><p className="break-all text-sm font-medium">{item.name}</p><dl className="mt-5 space-y-5 text-sm"><div><dt className="mb-1 text-xs text-muted-foreground">촬영 시각</dt><dd>{captureTimeLabel(item)}</dd></div><div><dt className="mb-1 text-xs text-muted-foreground">파일 크기</dt><dd>{formatSize(item.bytes)}</dd></div><div><dt className="mb-1 text-xs text-muted-foreground">해상도</dt><dd>{item.width} × {item.height}</dd></div>{item.kind==='video'&&<div><dt className="mb-1 text-xs text-muted-foreground">재생 시간</dt><dd>{formatDuration(item.duration)}</dd></div>}</dl><a href={driveView(item.id)} target="_blank" rel="noreferrer" className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-primary">Drive에서 열기 <ExternalLink size={15}/></a></aside>}
      </div>
      <footer className="relative z-10 shrink-0 border-t border-white/10 bg-[#151915] px-3 pb-2 pt-2 sm:px-6" style={{paddingBottom:'max(8px, env(safe-area-inset-bottom))'}}>
        {playing&&<div className="absolute left-0 right-0 top-0 h-[2px] bg-white/10"><div className="h-full bg-[#9fc6a9]" style={{width:`${(index+1)/items.length*100}%`}}/></div>}
        <div className="flex items-center justify-center gap-1.5 overflow-hidden sm:gap-2">{neighbors.map(entry=><button key={entry.id} onClick={()=>change(items.findIndex(x=>x.id===entry.id))} aria-label={`${entry.name} 보기`} aria-current={entry.id===item.id?'true':undefined} className={cn('relative h-12 w-12 shrink-0 overflow-hidden rounded-[5px] ring-offset-2 ring-offset-[#151915] sm:h-14 sm:w-[72px]',entry.id===item.id?'ring-2 ring-[#9fc6a9]':'opacity-60 hover:opacity-100')}><Thumbnail item={entry} width={72} height={56} slow/>{entry.kind==='video'&&<Play size={11} fill="white" className="absolute bottom-1 right-1"/>}</button>)}</div>
      </footer>
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>
}
