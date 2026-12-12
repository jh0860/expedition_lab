// Presentation only: hiding this dialog never changes the pending game action.
export function createHarvestDialog({dialog,reopen,hideButton,canFocus=()=>true}) {
  let pendingKey=null;
  function open() {
    if(pendingKey!==null && !dialog.open)dialog.showModal();
  }
  function hide() {
    if(dialog.open)dialog.close();
  }
  reopen.onclick=open;
  hideButton.onclick=hide;
  dialog.addEventListener("cancel",event=>{
    event.preventDefault();
    hide();
  });
  dialog.addEventListener("close",()=>{
    if(pendingKey!==null && !dialog.open && canFocus())reopen.focus({preventScroll:true});
  });
  function reset() {
    pendingKey=null;
    reopen.hidden=true;
    hide();
  }
  return {
    update(key,populate) {
      if(key===null){reset();return;}
      reopen.hidden=false;
      if(key===pendingKey)return; // Preserve a deliberate dismissal across renders.
      pendingKey=key;
      populate();
      open();
    },
    open,reset,
  };
}
