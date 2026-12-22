// Original, gentle instrumental arrangements of traditional public-domain carols.
import Foundation
import AVFoundation

struct Note { let beat: Double; let duration: Double; let pitch: UInt8; let velocity: UInt8; let instrument: Int }
struct Track { let key: String; let bpm: Double; let melody: [(UInt8,Double)]; let chords: [[UInt8]]; let meter: Double }
let silent: [(UInt8,Double)] = [(67,1.5),(69,0.5),(67,1),(64,3),(67,1.5),(69,0.5),(67,1),(64,3),(74,2),(74,1),(71,3),(72,2),(72,1),(67,3),(69,2),(69,1),(72,1.5),(71,0.5),(69,1),(67,1.5),(69,0.5),(67,1),(64,3),(69,2),(69,1),(72,1.5),(71,0.5),(69,1),(67,1.5),(69,0.5),(67,1),(64,3),(74,2),(74,1),(77,1.5),(74,0.5),(71,1),(72,3),(76,3),(72,1),(67,1),(64,1),(67,1.5),(65,0.5),(62,1),(60,4)]
let wish: [(UInt8,Double)] = [(67,1),(72,1),(72,1),(74,1),(72,1),(71,1),(69,2),(69,1),(69,1),(74,1),(74,1),(76,1),(74,1),(72,1),(71,2),(67,1),(67,1),(76,1),(76,1),(77,1),(76,1),(74,1),(72,2),(69,1),(67,1),(67,1),(69,1),(74,2),(71,2),(72,4),(67,1),(72,1),(72,1),(72,1),(71,2),(71,1),(72,1),(71,1),(69,1),(67,2),(74,1),(76,1),(74,1),(72,1),(67,2),(67,1),(67,1),(69,1),(74,2),(71,2),(72,4)]
let winter: [(UInt8,Double)] = [(72,2),(76,1),(79,1),(81,2),(79,2),(76,2),(74,1),(72,1),(69,4),(71,2),(74,2),(76,2),(74,2),(72,2),(67,2),(69,4),(72,2),(74,1),(76,1),(79,2),(77,2),(76,2),(72,2),(74,4),(71,2),(74,2),(79,2),(76,2),(72,2),(74,2),(72,4)]
let C:[UInt8]=[48,55,60,64], F:[UInt8]=[41,53,57,60], G:[UInt8]=[43,55,59,62], Am:[UInt8]=[45,52,57,60], Dm:[UInt8]=[50,57,62,65], Em:[UInt8]=[40,52,55,59]
let tracks = [Track(key:"silent-night",bpm:77,melody:silent,chords:[C,C,C,C,G,G,C,C,F,F,C,C,F,F,C,C,G,G,C,C,C,G,C],meter:3),Track(key:"merry-christmas",bpm:87,melody:wish,chords:[C,C,F,F,G,G,Am,Am,F,C,G,C,C,G,F,C,G,C],meter:3),Track(key:"winter-evening",bpm:68,melody:winter,chords:[C,Am,F,G,Em,Am,Dm,G,C,Am,F,G,Em,F,G,C],meter:4)]
let fs = 44100.0
let soundbank=URL(fileURLWithPath:"/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls")
let output=URL(fileURLWithPath:CommandLine.arguments[1])
for (trackIndex,track) in tracks.enumerated() {
  let engine=AVAudioEngine()
  let keys=AVAudioUnitSampler(), bells=AVAudioUnitSampler(), strings=AVAudioUnitSampler()
  let mixer=AVAudioMixerNode(), reverb=AVAudioUnitReverb()
  for node in [keys,bells,strings] {engine.attach(node)}
  engine.attach(mixer);engine.attach(reverb)
  for node in [keys,bells,strings] {engine.connect(node,to:mixer,format:nil)}
  engine.connect(mixer,to:reverb,format:nil);engine.connect(reverb,to:engine.mainMixerNode,format:nil)
  try keys.loadSoundBankInstrument(at:soundbank,program:0,bankMSB:0x79,bankLSB:0)
  try bells.loadSoundBankInstrument(at:soundbank,program:8,bankMSB:0x79,bankLSB:0)
  try strings.loadSoundBankInstrument(at:soundbank,program:48,bankMSB:0x79,bankLSB:0)
  keys.masterGain = -5; bells.masterGain = -17; strings.masterGain = -23
  reverb.loadFactoryPreset(.mediumHall);reverb.wetDryMix=19
  engine.mainMixerNode.outputVolume=0.8
  var notes:[Note]=[];var beat=0.0
  // An understated right-hand melody over a broken-chord left hand.
  for (index,entry) in track.melody.enumerated() {
    notes.append(Note(beat:beat,duration:entry.1*0.92,pitch:entry.0,velocity:UInt8(54+(index%5)*3),instrument:0))
    if index%4==0 {notes.append(Note(beat:beat,duration:entry.1*0.7,pitch:entry.0+12,velocity:38,instrument:1))}
    beat += entry.1
  }
  let end=beat
  for bar in 0..<Int(ceil(end/track.meter)) {
    let start=Double(bar)*track.meter;let chord=track.chords[bar%track.chords.count]
    notes.append(Note(beat:start,duration:track.meter*0.86,pitch:chord[0],velocity:41,instrument:0))
    for j in 0..<Int(track.meter*2) {
      let time=start+Double(j)*0.5
      if time<end {notes.append(Note(beat:time,duration:0.72,pitch:chord[1+(j%3)],velocity:UInt8(31+(j%3)*5),instrument:0))}
    }
    if bar%2==0 {for pitch in chord.suffix(2){notes.append(Note(beat:start,duration:track.meter*1.85,pitch:pitch,velocity:35,instrument:2))}}
  }
  struct Event { let frame: AVAudioFramePosition; let note: Note; let on: Bool }
  let framesPerBeat=fs*60/track.bpm
  var events:[Event]=[]
  for note in notes {events.append(Event(frame:Int64(note.beat*framesPerBeat),note:note,on:true));events.append(Event(frame:Int64((note.beat+note.duration)*framesPerBeat),note:note,on:false))}
  events.sort{a,b in a.frame==b.frame ? (!a.on && b.on) : a.frame<b.frame}
  let format=AVAudioFormat(standardFormatWithSampleRate:fs,channels:2)!
  try engine.enableManualRenderingMode(.offline,format:format,maximumFrameCount:4096)
  try engine.start()
  let buffer=AVAudioPCMBuffer(pcmFormat:engine.manualRenderingFormat,frameCapacity:4096)!
  let file=try AVAudioFile(forWriting:output.appendingPathComponent(track.key+".wav"),settings:format.settings)
  let total=Int64(end*framesPerBeat+fs*3.2)
  let instruments=[keys,bells,strings];var current:Int64=0
  func render(to:Int64) throws {
    while current<to {
      let count=AVAudioFrameCount(min(Int64(4096),to-current));let status=try engine.renderOffline(count,to:buffer)
      if status == .success {try file.write(from:buffer);current += Int64(buffer.frameLength)}
      else if status == .error {throw NSError(domain:"Render",code:1)}
    }
  }
  for event in events {
    try render(to:event.frame)
    let sampler=instruments[event.note.instrument]
    if event.on {sampler.startNote(event.note.pitch,withVelocity:event.note.velocity,onChannel:0)} else {sampler.stopNote(event.note.pitch,onChannel:0)}
  }
  try render(to:max(total,current+Int64(fs*2)));engine.stop()
  print("Rendered \(trackIndex+1): \(track.key)")
}
