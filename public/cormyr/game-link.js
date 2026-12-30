'use strict';
/* Item "Guerras Cormyrianas" do menu: aparece para todos quando o jogo está ligado no
   servidor. Quem não entrou passa antes pela tela de login; quem decide é sempre o servidor. */
(function(){
 const link=document.getElementById('game-nav-link');
 if(!link||window.CORMYR_ARCHIVE_ONLY)return;
 fetch('/api/public/game-status',{credentials:'omit',headers:{Accept:'application/json'}})
  .then(response=>response.ok?response.json():null)
  .then(state=>{link.hidden=!(state&&state.ativo===true);})
  .catch(()=>{/* Sem resposta, o item continua escondido. */});
})();
