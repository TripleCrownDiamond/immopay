import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import {ToastHost} from "@/components/feedback/toast-host";
import "./globals.css";
const sans=Plus_Jakarta_Sans({subsets:["latin"],variable:"--font-sans",display:"swap"});
export const metadata: Metadata={title:"ImmoPay",description:"Vos loyers. Automatiquement.",manifest:"/manifest.webmanifest"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="fr" className={sans.variable}><body className="font-sans">{children}<ToastHost/><script src="/mesure.js" defer data-site="https://immopay.me" data-vers="https://solutionsluciole.bj/visite.php" data-pages="/ /signup /signup/agence /login /espace-locataire/connexion /cookies"/></body></html>}
