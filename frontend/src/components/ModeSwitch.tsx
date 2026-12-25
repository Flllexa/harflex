import { useT } from '../i18n'
import type { AppMode } from '../state/appMode'

/** Casual keeps to the conversation; Professional shows the stages, the evidence and every space. */
export function ModeSwitch({ mode, loading = false, disabled = false, onChange }: { mode: AppMode; /** A conversation is loading: the switch waits for it and says so. */ loading?: boolean; disabled?: boolean; onChange: (mode: AppMode) => void }) {
  const t = useT()
  const wait = loading ? t('Aguarde o carregamento da conversa') : undefined
  return <div className="top-mode-switch" role="group" aria-label={t('Modo de uso')} data-mode={mode}>
    <button type="button" className="top-mode-option" aria-pressed={mode === 'casual'} disabled={loading || disabled} title={wait ?? t('Conversa livre, com o histórico de chats')} onClick={() => onChange('casual')}>Casual</button>
    <button type="button" className="top-mode-option" aria-pressed={mode === 'professional'} disabled={loading || disabled} title={wait ?? t('SDD, evidências e operação completa')} onClick={() => onChange('professional')}>Professional</button>
  </div>
}
