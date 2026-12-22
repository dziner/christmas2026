import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { ArrowDownWideNarrow, ArrowUpWideNarrow, Check, CheckCircle2, CheckSquare, ChevronDown, Download, ExternalLink, Grid2X2, Grid3X3, Image, Images, LoaderCircle, Play, Search, TreePine, Video, X } from 'lucide-react'
import { Button } from './components/ui/button'
import { Tip, TooltipProvider } from './components/ui/tooltip'
import { Menu, MenuContent, MenuItem, MenuTrigger } from './components/ui/menu'
import { Gallery, type Density } from './components/Gallery'
import { Viewer } from './components/Viewer'
import { BASE, DRIVE_FOLDER, dateKey, downloadOne, type Catalog, type Media } from './lib/media'
import { downloadZip, hasFilePicker } from './lib/download'
import { cn } from './lib/utils'

type Filter='all'|'photo'|'video'
const EMPTY_ITEMS:Media[]=[]
type Progress={done:number;total:number;name:string;fraction:number}

function App() {
  const [catalog,setCatalog]=useState<Catalog|null>(null)
  const [error,setError]=useState(false)
  const [filter,setFilter]=useState<Filter>('all')
  const [sort,setSort]=useState<'newest'|'oldest'>('newest')
  const [density,setDensity]=useState<Density>('normal')
  const [query,setQuery]=useState('')
  const [searchOpen,setSearchOpen]=useState(false)
  const [selected,setSelected]=useState<Set<string>>(()=>new Set())
  const [selectMode,setSelectMode]=useState(false)
  const anchor=useRef<string|null>(null)
  const [viewer,setViewer]=useState<{id:string;playing:boolean;items:Media[]}|null>(null)
  const [toast,setToast]=useState('')
  const [progress,setProgress]=useState<Progress|null>(null)
  const abort=useRef<AbortController|null>(null)
  const initialized=useRef(false)
  const notify=useCallback((message:string)=>setToast(message),[])
  useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(''),4000);return()=>window.clearTimeout(timer)},[toast])
  const load=useCallback(async()=>{try{const response=await fetch(`${BASE}media.json`,{cache:'no-cache'});if(!response.ok)throw new Error('catalog');const data=await response.json() as Catalog;if(!Array.isArray(data.items))throw new Error('catalog');setCatalog(old=>old?.updatedAt===data.updatedAt?old:data);setError(false)}catch{setError(true)}},[])
  useEffect(()=>{void load();const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void load()},120000);const visibility=()=>{if(document.visibilityState==='visible')void load()};document.addEventListener('visibilitychange',visibility);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visibility)}},[load])
  const items=catalog?.items||EMPTY_ITEMS
  const photoCount=items.filter(i=>i.kind==='photo').length
  const videoCount=items.length-photoCount
  const visible=useMemo(()=>{const q=query.trim().toLowerCase();const array=items.filter(i=>(filter==='all'||i.kind===filter)&&(!q||i.name.toLowerCase().includes(q)||dateKey(i.takenAt).includes(q)||new Date(i.takenAt).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul'}).includes(q)));return [...array].sort((a,b)=>sort==='newest'?b.takenAt.localeCompare(a.takenAt)||b.name.localeCompare(a.name):a.takenAt.localeCompare(b.takenAt)||a.name.localeCompare(b.name))},[items,filter,query,sort])
  const groups=useMemo(()=>{const merged=new Map<string,Media[]>();for(const item of visible){const key=dateKey(item.takenAt);if(!merged.has(key))merged.set(key,[]);merged.get(key)!.push(item)}return [...merged].map(([key,items])=>({key,items}))},[visible])
  const selectionActive=selectMode||selected.size>0
  const selectedItems=items.filter(i=>selected.has(i.id))
  const clearSelection=useCallback(()=>{setSelected(new Set());setSelectMode(false);anchor.current=null},[])
  const selectOne=(id:string,event:MouseEvent)=>{setSelectMode(true);setSelected(old=>{const next=new Set(old);if(event.shiftKey&&anchor.current){const a=visible.findIndex(i=>i.id===anchor.current),b=visible.findIndex(i=>i.id===id);if(a>=0&&b>=0)for(const i of visible.slice(Math.min(a,b),Math.max(a,b)+1))next.add(i.id)}else{if(next.has(id))next.delete(id);else next.add(id)}return next});anchor.current=id}
  const selectGroup=(group:Media[])=>{setSelectMode(true);setSelected(old=>{const next=new Set(old);const all=group.every(i=>next.has(i.id));for(const i of group){if(all)next.delete(i.id);else next.add(i.id)}return next})}
  const selectAll=()=>selectGroup(visible)
  useEffect(()=>{function key(e:KeyboardEvent){if(viewer||!selectionActive||e.target instanceof HTMLInputElement)return;if(e.key==='Escape'){clearSelection()}else if((e.metaKey||e.ctrlKey)&&e.key==='a'){e.preventDefault();setSelected(new Set(visible.map(i=>i.id)))}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[viewer,selectionActive,visible,clearSelection])
  const openViewer=(id:string,playing=false,source:Media[]=visible)=>{if(!source.length)return;const url=new URL(location.href);url.hash=`media=${id}`;history.pushState(null,'',url);setViewer({id,playing,items:source})}
  const closeViewer=()=>{setViewer(null);const url=new URL(location.href);url.hash='';history.replaceState(null,'',url)}
  useEffect(()=>{if(!catalog||initialized.current)return;initialized.current=true;const hash=new URLSearchParams(location.hash.slice(1));const id=hash.get('media');if(id&&catalog.items.some(i=>i.id===id))setViewer({id,playing:false,items:[...catalog.items].sort((a,b)=>b.takenAt.localeCompare(a.takenAt))})},[catalog])
  useEffect(()=>{const back=()=>{if(!location.hash)setViewer(null)};window.addEventListener('popstate',back);return()=>window.removeEventListener('popstate',back)},[])
  const slideshow=()=>{const source=selectedItems.length?selectedItems:visible;if(source.length)openViewer(source[0].id,true,source)}
  const beginDownload=async(list:Media[])=>{if(!list.length)return;if(list.length===1){downloadOne(list[0]);return}
    const total=list.reduce((sum,i)=>sum+i.bytes,0)
    if(!hasFilePicker()&&total>450*1024**2&&list.length===items.length){window.open(catalog?.folderUrl||DRIVE_FOLDER,'_blank','noopener,noreferrer');notify('Drive 폴더에서 전체 다운로드를 선택해 주세요.');return}
    const controller=new AbortController();abort.current=controller;setProgress({done:0,total:list.length,name:'',fraction:0})
    try{
      // Desktop browsers stream directly to a save file. When unavailable,
      // bound the in-memory ZIP size by downloading large selections in parts.
      const chunks:Media[][]=[];let chunk:Media[]=[],bytes=0
      if(!hasFilePicker()&&total>400*1024**2){for(const item of list){if(chunk.length&&bytes+item.bytes>300*1024**2){chunks.push(chunk);chunk=[];bytes=0}chunk.push(item);bytes+=item.bytes}if(chunk.length)chunks.push(chunk)}else chunks.push(list)
      let completed=0
      for(const part of chunks){await downloadZip(part,state=>setProgress({...state,total:list.length,done:completed+state.done}),controller.signal);completed+=part.length}
      notify(`${list.length}개 파일 다운로드를 시작했어요.`)
    }catch(e){if((e as Error)?.name!=='AbortError')notify('다운로드를 완료하지 못했어요. 다시 시도하거나 Drive에서 다운로드해 주세요.')}
    finally{setProgress(null);abort.current=null}
  }
  const filters:{key:Filter;label:string;count:number;icon:typeof Images}[]=[{key:'all',label:'전체',count:items.length,icon:Images},{key:'photo',label:'사진',count:photoCount,icon:Image},{key:'video',label:'동영상',count:videoCount,icon:Video}]
  const activeFilter=filters.find(f=>f.key===filter)!
  return <TooltipProvider delayDuration={450}>
    <header className="sticky top-0 z-30 border-b border-border/90 bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex min-h-[70px] max-w-[1600px] items-center justify-between gap-2 px-4 py-2.5 sm:gap-3 sm:px-7 lg:px-10">
        <a href={BASE} aria-label="2026 산위의마을 2-1 산타시티 · 크리스마스마켓 홈" className="flex min-w-0 items-center gap-2.5 text-inherit no-underline sm:gap-3.5"><div className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-primary text-white sm:size-11"><TreePine strokeWidth={1.8} size={25}/></div><div className="min-w-0"><h1 className="break-keep text-[14px] font-bold leading-tight tracking-[-.035em] sm:text-[19px]">2026 산위의마을 2-1 산타시티 · 크리스마스마켓</h1><p className="mt-0.5 text-[10px] font-medium tracking-[.015em] text-muted-foreground sm:text-xs">사진 · 영상 자료함</p></div></a>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <Menu><MenuTrigger asChild><Button variant="outline" className="hidden sm:inline-flex" aria-label="전체 다운로드"><Download/><span>다운로드</span><ChevronDown className="!size-3.5"/></Button></MenuTrigger><MenuContent><MenuItem onSelect={()=>void beginDownload(items)}><Download/>전체 ZIP 다운로드</MenuItem><MenuItem onSelect={()=>window.open(catalog?.folderUrl||DRIVE_FOLDER,'_blank','noopener,noreferrer')}><ExternalLink/>Google Drive에서 다운로드</MenuItem></MenuContent></Menu>
          <Button variant="outline" size="icon" className="sm:hidden" aria-label="다운로드" onClick={()=>void beginDownload(items)}><Download/></Button>
          <Button onClick={slideshow} disabled={!visible.length} className="h-10 gap-1.5 px-3 sm:px-4"><Play size={18} fill="currentColor"/><span className="hidden min-[640px]:inline">슬라이드쇼</span><span className="sr-only min-[640px]:hidden">슬라이드쇼</span></Button>
        </div>
      </div>
      <div className="border-t border-border/60"><div className="mx-auto flex min-h-[59px] max-w-[1600px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-7 lg:px-10">
        {selectionActive?<><div className="flex items-center gap-2"><Tip label="선택 취소"><Button variant="ghost" size="icon-sm" aria-label="선택 취소" onClick={clearSelection}><X/></Button></Tip><span className="text-sm font-semibold">{selected.size}개 선택</span><button className="ml-1 text-xs font-medium text-primary hover:underline" onClick={selectAll}>{visible.length>0&&visible.every(x=>selected.has(x.id))?'전체 해제':'모두 선택'}</button></div><div className="flex items-center gap-1.5"><Button variant="outline" size="sm" disabled={!selected.size} onClick={()=>void beginDownload(selectedItems)}><Download/>선택 다운로드</Button><Button variant="ghost" size="icon-sm" aria-label="선택한 자료 슬라이드쇼" disabled={!selected.size} onClick={slideshow}><Play fill="currentColor"/></Button></div></>:<><div className="flex items-center gap-1 rounded-full bg-[#eeefe8] p-1">{filters.map(f=><button key={f.key} type="button" aria-pressed={filter===f.key} onClick={()=>setFilter(f.key)} className={cn('flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition sm:px-4',filter===f.key?'bg-background text-primary shadow-[0_1px_3px_#243a2420]':'text-muted-foreground hover:bg-background/60')}><f.icon size={15}/>{f.label}<span className="hidden text-[11px] tabular-nums opacity-65 md:inline">{f.count}</span></button>)}</div><div className="flex min-w-0 items-center gap-0.5 sm:gap-1.5">
          <div className={cn('items-center gap-2 rounded-lg border border-border bg-background px-2.5',searchOpen?'flex':'hidden lg:flex')}><Search size={16} className="shrink-0 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="날짜 또는 파일명" aria-label="사진·영상 검색" className="h-9 w-[110px] border-0 bg-transparent text-xs outline-none placeholder:text-muted-foreground/80 xl:w-[155px]"/>{query&&<button aria-label="검색 지우기" onClick={()=>setQuery('')}><X size={14}/></button>}</div>
          <Tip label="검색"><Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="검색 열기" onClick={()=>setSearchOpen(v=>!v)}><Search/></Button></Tip>
          <Tip label="자료 선택"><Button variant="ghost" size="icon-sm" aria-label="자료 선택" onClick={()=>setSelectMode(true)}><CheckSquare/></Button></Tip>
          <Menu><MenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="정렬 방식"><ArrowDownWideNarrow/></Button></MenuTrigger><MenuContent><MenuItem onSelect={()=>setSort('newest')}><ArrowDownWideNarrow/>최신순{sort==='newest'&&<Check className="ml-auto"/>}</MenuItem><MenuItem onSelect={()=>setSort('oldest')}><ArrowUpWideNarrow/>오래된순{sort==='oldest'&&<Check className="ml-auto"/>}</MenuItem></MenuContent></Menu>
          <Menu><MenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="썸네일 크기">{density==='small'?<Grid3X3/>:<Grid2X2/>}</Button></MenuTrigger><MenuContent><MenuItem onSelect={()=>setDensity('small')}><Grid3X3/>작게{density==='small'&&<Check className="ml-auto"/>}</MenuItem><MenuItem onSelect={()=>setDensity('normal')}><Grid2X2/>보통{density==='normal'&&<Check className="ml-auto"/>}</MenuItem><MenuItem onSelect={()=>setDensity('large')}><Image/>크게{density==='large'&&<Check className="ml-auto"/>}</MenuItem></MenuContent></Menu>
        </div></>}
      </div></div>
    </header>
    <main className="mx-auto max-w-[1600px] px-3 pt-7 sm:px-7 lg:px-10 lg:pt-8">
      <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 px-1 sm:mb-8"><div><h2 className="text-lg font-semibold tracking-[-.025em] md:text-xl">{query?'검색 결과':activeFilter.label==='전체'?'모든 순간':activeFilter.label}</h2><p className="mt-1 text-xs text-muted-foreground md:text-sm">{filter==='all'&&!query?`사진 ${photoCount}장 · 동영상 ${videoCount}개`:`${visible.length}개 자료`}</p></div>{catalog&&<span className="text-[11px] text-muted-foreground">{new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(catalog.updatedAt))} 갱신</span>}</div>
      {!catalog&&!error?<div className="grid min-h-[45vh] place-items-center"><div className="flex items-center gap-2 text-muted-foreground"><LoaderCircle size={21} className="animate-spin"/>자료를 불러오는 중</div></div>:!catalog&&error?<div className="grid min-h-[45vh] place-items-center"><div className="text-center"><p className="mb-3 text-sm">자료를 불러오지 못했어요.</p><Button onClick={()=>void load()}>다시 시도</Button></div></div>:visible.length===0?<div className="grid min-h-[42vh] place-items-center"><div className="text-center text-muted-foreground"><Images size={40} strokeWidth={1.3} className="mx-auto mb-3"/><p>{query?'검색 결과가 없어요.':'자료가 없어요.'}</p>{query&&<Button className="mt-4" variant="outline" onClick={()=>setQuery('')}>검색 지우기</Button>}</div></div>:<Gallery groups={groups} density={density} selected={selected} selecting={selectionActive} onOpen={openViewer} onSelect={selectOne} onGroupSelect={selectGroup}/>}
      {error&&catalog&&<p className="py-4 text-center text-xs text-muted-foreground">새 자료를 확인하지 못했어요. 이전 자료는 계속 볼 수 있습니다.</p>}
    </main>
    {viewer&&<Viewer key={viewer.id+String(viewer.playing)} items={viewer.items} initialId={viewer.id} initialPlaying={viewer.playing} onClose={closeViewer} notify={notify}/>}
    {toast&&<div role="status" className="fixed bottom-5 left-1/2 z-[120] flex max-w-[calc(100%-32px)] -translate-x-1/2 items-center gap-2 rounded-xl bg-[#24372c] px-4 py-3 text-sm text-white shadow-lg"><CheckCircle2 size={18} className="shrink-0"/>{toast}</div>}
    <Dialog.Root open={!!progress}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[90] bg-black/45"/><Dialog.Content className="fixed left-1/2 top-1/2 z-[91] w-[min(420px,calc(100%-32px))] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-background p-6 shadow-2xl" onEscapeKeyDown={e=>e.preventDefault()} onPointerDownOutside={e=>e.preventDefault()}><Dialog.Title className="text-lg font-semibold">다운로드 준비 중</Dialog.Title><Dialog.Description className="mt-2 text-sm text-muted-foreground">원본 파일을 ZIP에 담고 있어요.</Dialog.Description>{progress&&<><div className="my-5 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-[width]" style={{width:`${Math.min(100,(progress.done+progress.fraction)/Math.max(1,progress.total)*100)}%`}}/></div><p className="text-sm font-medium">{progress.done} / {progress.total}개</p><p className="mt-1 truncate text-xs text-muted-foreground">{progress.name}</p></>}<Button variant="outline" className="mt-5" onClick={()=>abort.current?.abort()}>취소</Button><a href={DRIVE_FOLDER} target="_blank" rel="noreferrer" className="ml-3 text-xs text-primary">Drive에서 받기</a></Dialog.Content></Dialog.Portal></Dialog.Root>
  </TooltipProvider>
}

export default App
