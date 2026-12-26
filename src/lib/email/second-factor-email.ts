import {layout} from "./layout";
import {sendMail} from "./send";

export const sendSecondFactorCode = (to: string, code: string) => sendMail({
  to, subject: `${code} est votre code ImmoPay`,
  ...layout({title: "Votre code de connexion", intro: "Saisissez ce code pour confirmer que c’est bien vous.", code,
    note: "Ce code est valable 10 minutes et ne sert qu’une fois. Ne le donnez à personne, même à une personne qui se présente au nom d’ImmoPay. Si vous n’avez rien demandé, changez votre mot de passe."}),
});
