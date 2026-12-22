export type Media = { id: string; name: string; kind: 'photo' | 'video'; capturedAt: string|null; captureDate: string; width: number; height: number; duration?: number|null; bytes: number; mime?: string; codec?: string }
export type Catalog = { version: number; updatedAt: string; folderUrl: string; items: Media[] }
export const BASE = import.meta.env.BASE_URL
export const DRIVE_FOLDER = 'https://drive.google.com/drive/folders/1RrQFLrb-0FTmhHwxrSFSx6ZfeGxOIjkd'
export const MEDIA_PROXY = import.meta.env.VITE_MEDIA_PROXY || 'https://christmas2026-media.voicemakesme.workers.dev'
export const thumb = (id:string, width=480) => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${width}`
export const fallbackThumb = (id:string, width=480) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${width}`
const sizes = [160,240,320,480,640,960]
export const thumbSet = (id:string) => sizes.map(w=>`${thumb(id,w)} ${w}w`).join(', ')
export const preview = (id:string) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`
export const driveView = (id:string) => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`
export const driveDownload = (id:string) => `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`
export const original = (id:string) => MEDIA_PROXY ? `${MEDIA_PROXY.replace(/\/$/,'')}/media/${encodeURIComponent(id)}` : `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=s0`
export const downloadUrl = (id:string) => MEDIA_PROXY ? `${original(id)}?download=1` : driveDownload(id)
export const dateKey = (d:string) => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d))
export const dateLabel = (d:string) => new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'long'}).format(new Date(d))
export const timeLabel = (d:string) => new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(d))
export function captureTimeLabel(item:Media) {
  return item.capturedAt ? timeLabel(item.capturedAt) : `${dateLabel(item.captureDate)} · 촬영 시각 미확인`
}
export function compareCapture(a:Media,b:Media,sort:'newest'|'oldest') {
  const direction=sort==='newest'?-1:1
  const dateOrder=direction*a.captureDate.localeCompare(b.captureDate)
  if(dateOrder)return dateOrder
  if(a.capturedAt&&b.capturedAt)return direction*(Date.parse(a.capturedAt)-Date.parse(b.capturedAt))||a.name.localeCompare(b.name)
  return Number(!a.capturedAt)-Number(!b.capturedAt)||a.name.localeCompare(b.name)
}
export const formatSize = (n:number) => n >= 1024**3 ? `${(n/1024**3).toFixed(2)} GB` : n>=1024**2 ? `${(n/1024**2).toFixed(1)} MB` : `${Math.ceil(n/1024)} KB`
export const formatDuration = (n?:number|null) => n == null ? '' : `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2,'0')}`
export function downloadOne(item:Media) {
  const a=document.createElement('a'); a.href=downloadUrl(item.id); a.download=item.name; a.target='_self'; document.body.appendChild(a); a.click(); a.remove()
}
