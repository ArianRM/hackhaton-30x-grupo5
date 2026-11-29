import type { Caso } from "./modules";

export type ChatMessage={id?:string;respondWithVoice?:boolean;role:"user"|"assistant";text:string;steps:string[];question?:string;caso?:Caso;durationMs?:number;error?:string;pending?:boolean;feedback?:"ok"|"bad"|"sent"};
export type ChatSnapshot={messages:ChatMessage[];input:string;engaged:boolean;sessionId?:string;sentInitial:string|null};
// Browser memory only: independent cases, no server or persistent conversation storage.
const conversations=new Map<string,ChatSnapshot>();
export function readChatMemory(key:string):ChatSnapshot|undefined{return conversations.get(key)}
export function saveChatMemory(key:string,snapshot:ChatSnapshot){
  let messages=snapshot.messages,input=snapshot.input;
  if(messages.at(-1)?.pending){const question=messages.at(-1)?.question??"";messages=messages.slice(0,-2);input=input||question}
  conversations.set(key,{...snapshot,messages,input});
}
export function clearChatMemory(){conversations.clear()}
