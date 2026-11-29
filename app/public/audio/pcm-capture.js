/* Native audio worklet: mono PCM16LE / 16 kHz, emitted in real-time 100 ms frames. */
class TrufflePcmCapture extends AudioWorkletProcessor {
  constructor(){super();this.phase=0;this.total=0;this.count=0;this.frame=new Int16Array(1600);this.offset=0}
  process(inputs){
    const channels=inputs[0];if(!channels?.length)return true;
    const length=channels[0].length;
    for(let i=0;i<length;i++){
      let mono=0;for(const channel of channels)mono+=channel[i]||0;mono/=channels.length;
      this.total+=mono;this.count++;this.phase+=16000;
      if(this.phase>=sampleRate){
        this.phase-=sampleRate;const value=Math.max(-1,Math.min(1,this.total/this.count));this.total=0;this.count=0;
        this.frame[this.offset++]=value<0?Math.round(value*32768):Math.round(value*32767);
        if(this.offset===1600){
          const buffer=new ArrayBuffer(3200),view=new DataView(buffer);let sum=0;
          for(let n=0;n<1600;n++){view.setInt16(n*2,this.frame[n],true);sum+=(this.frame[n]/32768)**2}
          this.port.postMessage({pcm:buffer,rms:Math.sqrt(sum/1600)},[buffer]);this.offset=0;
        }
      }
    }
    return true;
  }
}
registerProcessor("truffle-pcm-capture",TrufflePcmCapture);
