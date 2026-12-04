'use client'

import { startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { format, isValid, parseISO } from 'date-fns'
import { Check, KeyRound, Loader2, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { beginPasskeyRegistrationAction, deletePasskeyAction, finishPasskeyRegistrationAction, getPasskeyStatusAction, renamePasskeyAction, setPasskeyEnabledAction } from '@/app/actions/passkey'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

type Status = Awaited<ReturnType<typeof getPasskeyStatusAction>>
type Credential = Status['credentials'][number]
type Operation = { type: 'toggle'; enabled: boolean } | { type: 'register' } | { type: 'rename' | 'delete'; credential: Credential }

function displayDate(value: string | null) {
  if (!value) return '从未使用'
  const date = parseISO(value)
  return isValid(date) ? format(date, 'yyyy-MM-dd HH:mm') : '时间未知'
}

export function PasskeySettings() {
  const [status, setStatus] = useState<Status | null>(null)
  const [loadError, setLoadError] = useState('')
  useEffect(() => {
    getPasskeyStatusAction().then(setStatus).catch(() => setLoadError('无法加载 Passkey 设置，请刷新页面重试。'))
  }, [])
  const [operation, setOperation] = useState<Operation | null>(null)
  const [accessKey, setAccessKey] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  function open(next: Operation) {
    setAccessKey('')
    setName(next.type === 'rename' ? next.credential.name : '')
    setOperation(next)
  }

  function close() {
    setOperation(null)
    setAccessKey('')
    setName('')
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!operation) return
    setBusy(true)
    try {
      if (operation.type === 'toggle') {
        await setPasskeyEnabledAction(operation.enabled, accessKey)
      } else if (operation.type === 'register') {
        if (!browserSupportsWebAuthn()) throw new Error('当前浏览器或环境不支持 Passkey，请使用支持 WebAuthn 的浏览器和安全连接')
        const optionsJSON = await beginPasskeyRegistrationAction(accessKey)
        const response = await startRegistration({ optionsJSON })
        await finishPasskeyRegistrationAction(response, name.trim())
      } else if (operation.type === 'rename') {
        await renamePasskeyAction(operation.credential.id, name.trim())
      } else {
        await deletePasskeyAction(operation.credential.id)
      }
      close()
      try {
        setStatus(await getPasskeyStatusAction())
        toast.success('Passkey 设置已更新')
      } catch {
        setStatus(null)
        setLoadError('操作已成功，但状态刷新失败，请刷新页面查看最新设置。')
      }
    } catch (error) {
      toast.error(error instanceof Error && error.name === 'NotAllowedError' ? '操作已取消或验证超时' : error instanceof Error ? error.message : '操作失败')
    } finally {
      setBusy(false)
    }
  }

  const title = operation?.type === 'toggle' ? `${operation.enabled ? '开启' : '关闭'} Passkey 登录` : operation?.type === 'register' ? '登记 Passkey' : operation?.type === 'rename' ? '重命名 Passkey' : '删除 Passkey'

  if (!status) return <Card><CardContent className="flex flex-col items-start gap-3 text-muted-foreground text-sm">{loadError || '正在加载 Passkey 设置...'}{loadError && <Button type="button" variant="outline" size="sm" onClick={async () => { setLoadError(''); try { setStatus(await getPasskeyStatusAction()) } catch { setLoadError('无法加载 Passkey 设置，请重试。') } }}><RefreshCw data-icon="inline-start" />重试</Button>}</CardContent></Card>

  return (
    <Card className="py-4 sm:py-6">
      <CardContent className="space-y-4 px-4 sm:px-6">
        <div className="flex items-start justify-between gap-4 sm:items-center">
          <div className="min-w-0"><div className="text-sm font-medium">Passkey 登录</div><p className="text-muted-foreground text-sm">使用设备或安全密钥登录，访问秘钥仍可用于登录和恢复。</p></div>
          <Switch aria-label="Passkey 登录" checked={status.enabled} disabled={busy || (!status.enabled && !status.configured)} onCheckedChange={(enabled) => open({ type: 'toggle', enabled })} />
        </div>
        {!status.configured && <p className="text-muted-foreground text-sm">Passkey 服务尚未配置，暂不能开启。</p>}
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm font-medium">已登记的凭据</span><Button type="button" variant="outline" size="sm" disabled={!status.enabled || busy} onClick={() => open({ type: 'register' })}><KeyRound data-icon="inline-start" />登记 Passkey</Button></div>
        {status.credentials.length === 0 ? <p className="text-muted-foreground text-sm">尚未登记凭据。</p> : <div className="space-y-3">{status.credentials.map((credential) => <div key={credential.id} className="flex flex-col gap-3 rounded-xl border border-border/75 bg-muted/25 p-3.5 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0 flex-1 space-y-0.5"><div className="text-sm font-medium break-words">{credential.name}</div><div className="text-muted-foreground text-xs break-all">创建于 {displayDate(credential.createdAt)} · 最近使用：{displayDate(credential.lastUsedAt)} · 标识：{credential.id}</div></div><div className="flex shrink-0 justify-end gap-2"><Button type="button" variant="outline" size="sm" aria-label={`重命名 ${credential.name}，标识 ${credential.id}`} disabled={busy} onClick={() => open({ type: 'rename', credential })}><Pencil data-icon="inline-start" />重命名</Button><Button type="button" variant="destructive" size="sm" aria-label={`删除 ${credential.name}，标识 ${credential.id}`} disabled={busy} onClick={() => open({ type: 'delete', credential })}><Trash2 data-icon="inline-start" />删除</Button></div></div>)}</div>}
      </CardContent>
      <Dialog open={operation !== null} onOpenChange={(open) => { if (!open && !busy) close() }}>
        <DialogContent disableOutsideClose>
          <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{operation?.type === 'delete' ? `确定删除“${operation.credential.name}”（标识：${operation.credential.id}）？此操作无法撤销，不会撤销现有会话。` : operation?.type === 'toggle' ? '请输入访问秘钥以确认。关闭后保留已登记凭据，不会撤销现有会话。' : operation?.type === 'register' ? '请输入访问秘钥和凭据名称，然后按设备提示完成验证。' : '为此凭据设置便于识别的名称。'}</DialogDescription></DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {(operation?.type === 'toggle' || operation?.type === 'register') && <div className="space-y-2"><Label htmlFor="passkey-access-key">访问秘钥</Label><Input id="passkey-access-key" type="password" autoComplete="off" value={accessKey} onChange={(event) => setAccessKey(event.target.value)} required disabled={busy} /></div>}
            {(operation?.type === 'register' || operation?.type === 'rename') && <div className="space-y-2"><Label htmlFor="passkey-name">凭据名称</Label><Input id="passkey-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} disabled={busy} /></div>}
            <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={close}>取消</Button><Button type="submit" variant={operation?.type === 'delete' ? 'destructive' : 'default'} disabled={busy || ((operation?.type === 'rename' || operation?.type === 'register') && !name.trim())}>{busy ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Check data-icon="inline-start" />}{busy ? '处理中...' : '确认'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
