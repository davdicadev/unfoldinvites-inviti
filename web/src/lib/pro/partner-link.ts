import { SITE_URL } from "@/lib/site/urls";

/** Link da dare alle coppie: la landing legge ?ref= e lo salva con l'iscrizione. */
export const partnerLink = (code: string) => `${SITE_URL}/?ref=${code.toLowerCase()}`;
