"use client";
import {useEffect,useState} from "react";

// The counter (public/mesure.js) reads this key before every message.
const KEY="luciole-sans-mesure";

/** Lets a visitor stay out of the visit counts. The choice stays on the device. */
export function VisitChoice(){
  const [off,setOff]=useState(false);
  const [blocked,setBlocked]=useState(false);
  useEffect(()=>{try{setOff(localStorage.getItem(KEY)==="oui")}catch{/* storage refused */}},[]);
  const change=()=>{try{if(off)localStorage.removeItem(KEY);else localStorage.setItem(KEY,"oui");setOff(!off)}catch{setBlocked(true)}};
  return <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-line bg-brand-mist p-5">
    <p role="status" className="font-semibold">{blocked?"Votre navigateur refuse de garder ce choix.":off?"Vos visites ne sont pas comptées sur cet appareil.":"Vos visites sont comptées, sans savoir qui vous êtes."}</p>
    <button type="button" onClick={change} className="rounded-xl bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep">{off?"Me compter à nouveau":"Ne plus me compter"}</button>
  </div>;
}
