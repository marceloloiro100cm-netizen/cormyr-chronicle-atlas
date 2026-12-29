import {Component,type ReactNode} from 'react';
import {Button} from '@/components/ui/button';
import {useTranslation} from '@/lib/i18n/context';

function TabFailure(){
  const {t}=useTranslation();
  return <section role="alert" className="campaign-form">
    <p>{t('workspace.player.tabError')}</p>
    <Button type="button" variant="outline" onClick={()=>window.location.reload()}>{t('workspace.player.reload')}</Button>
  </section>;
}

// A failed lazy import stays rejected until reload. Keep the other tabs reachable.
export class CouncilTabBoundary extends Component<{children:ReactNode}> {
  override state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  override render(){return this.state.failed?<TabFailure/>:this.props.children;}
}
