/** Count deliveries only once, even when the letter was written in a previous week. */
type Outgoing = {
 sender_user_id?: string | null;
 deleted_at?: string | null;
 publication_state?: string | null;
 creation_week?: number | null;
 delivery_week?: number | null;
};

export function weeklyOutbox(letters: readonly Outgoing[], uid: string, week: number | null) {
 let sent=0, drafts=0;
 if(week!==null) for(const letter of letters){
  if(letter.deleted_at || letter.sender_user_id!==uid) continue;
  if(letter.publication_state==='draft'){
   if(letter.creation_week===week) drafts++;
  }else if((!letter.publication_state || letter.publication_state==='delivered') && letter.delivery_week===week){
   sent++;
  }
 }
 return {sent,drafts};
}
