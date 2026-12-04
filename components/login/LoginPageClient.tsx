'use client'

import { useEffect, useRef, useState, useTransition, type ComponentProps, type PointerEvent } from 'react'
import { ArrowRight, Eye, EyeOff, Fingerprint, KeyRound, Loader2 } from 'lucide-react'
import { browserSupportsWebAuthn, startAuthentication } from '@simplewebauthn/browser'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { loginWithAccessKeyAction } from '@/app/actions/auth'
import { beginPasskeyLoginAction, finishPasskeyLoginAction } from '@/app/actions/passkey'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { useSettingsStore } from '@/lib/stores/settings'

const LOGIN_SECRET_STORAGE_KEY = 'login-remembered-secret'
const LOGIN_ACTION_BUTTON_CLASS = 'group h-11 w-full rounded-xl font-medium'
const LOGIN_GRID_SIZE = 36
const LOGIN_GRID_TRAIL_DURATION_MS = 900
const LOGIN_GRID_TRAIL_MAX = 12

type GridTrailCell = {
  id: number
  col: number
  row: number
}

function readRememberedSecret() {
  try {
    const storedSecret = window.localStorage.getItem(LOGIN_SECRET_STORAGE_KEY)
    if (!storedSecret) return null

    return storedSecret.trim() || null
  } catch {
    return null
  }
}

function writeRememberedSecret(secret: string) {
  try {
    window.localStorage.setItem(LOGIN_SECRET_STORAGE_KEY, secret)
  } catch {
    return
  }
}

function clearRememberedSecret() {
  try {
    window.localStorage.removeItem(LOGIN_SECRET_STORAGE_KEY)
  } catch {
    return
  }
}

export function LoginPageClient({ passkeyAvailable = false }: { passkeyAvailable?: boolean }) {
  const projectTitles = useSettingsStore((s) => s.projectTitles)
  const router = useRouter()
  const [secret, setSecret] = useState('')
  const [rememberSecret, setRememberSecret] = useState(false)
  const [visible, setVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [navigating, startNavigation] = useTransition()
  const [error, setError] = useState('')
  const [passkeyError, setPasskeyError] = useState('')
  const [passkeySubmitting, setPasskeySubmitting] = useState(false)
  const [trailCells, setTrailCells] = useState<GridTrailCell[]>([])
  const containerRef = useRef<HTMLDivElement>(null)
  const lastCellRef = useRef<string | null>(null)
  const trailIdRef = useRef(0)
  const trailTimersRef = useRef<Set<number>>(new Set())

  useEffect(() => {
    const timers = trailTimersRef.current
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId))
      timers.clear()
    }
  }, [])

  useEffect(() => {
    const value = readRememberedSecret()
    if (!value) {
      clearRememberedSecret()
      return
    }

    setSecret(value)
    setRememberSecret(true)
  }, [])

  const handleSubmit = async (event: ComponentProps<'form'>['onSubmit'] extends ((event: infer T) => void) | undefined ? T : never) => {
    event.preventDefault()

    const value = secret.trim()

    if (!value) {
      setError('请输入访问秘钥')
      return
    }

    setError('')
    setSubmitting(true)

    try {
      await loginWithAccessKeyAction(value)

      if (rememberSecret) {
        writeRememberedSecret(value)
      } else {
        clearRememberedSecret()
      }

      toast.success('欢迎回来，正在进入管理后台')
      startNavigation(() => router.replace('/dashboard'))
    } catch (error) {
      const message = error instanceof Error ? error.message : '登录失败'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  const handlePasskeyLogin = async () => {
    setPasskeyError('')
    setPasskeySubmitting(true)
    try {
      if (!browserSupportsWebAuthn()) throw new Error('当前浏览器或环境不支持 Passkey，请使用访问秘钥登录')
      const optionsJSON = await beginPasskeyLoginAction()
      const response = await startAuthentication({ optionsJSON })
      await finishPasskeyLoginAction(response)
      toast.success('欢迎回来，正在进入管理后台')
      startNavigation(() => router.replace('/dashboard'))
    } catch (error) {
      setPasskeyError(error instanceof Error && error.name === 'NotAllowedError' ? '操作已取消或验证超时' : error instanceof Error ? error.message : 'Passkey 登录失败')
    } finally {
      setPasskeySubmitting(false)
    }
  }

  const busy = submitting || passkeySubmitting || navigating

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    const container = containerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top

    container.style.setProperty('--pointer-x', `${x}px`)
    container.style.setProperty('--pointer-y', `${y}px`)
    container.style.setProperty('--pointer-active', '1')

    const col = Math.floor(x / LOGIN_GRID_SIZE)
    const row = Math.floor(y / LOGIN_GRID_SIZE)
    const cellKey = `${col}:${row}`

    if (lastCellRef.current === cellKey) return
    lastCellRef.current = cellKey

    const id = ++trailIdRef.current
    setTrailCells((prev) => [...prev.slice(-(LOGIN_GRID_TRAIL_MAX - 1)), { id, col, row }])

    const timerId = window.setTimeout(() => {
      trailTimersRef.current.delete(timerId)
      setTrailCells((prev) => prev.filter((cell) => cell.id !== id))
    }, LOGIN_GRID_TRAIL_DURATION_MS)
    trailTimersRef.current.add(timerId)
  }

  const handlePointerLeave = () => {
    lastCellRef.current = null
    containerRef.current?.style.setProperty('--pointer-active', '0')
  }

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-linear-to-b from-muted/75 via-background to-muted/55 px-4 py-12"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:36px_36px] opacity-45 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_44%,#000_20%,transparent_100%)]"
        />
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{ opacity: 'var(--pointer-active, 0)' }}
        >
          <div
            className="absolute inset-0 bg-[linear-gradient(to_right,var(--foreground)_1px,transparent_1px),linear-gradient(to_bottom,var(--foreground)_1px,transparent_1px)] bg-[size:36px_36px] opacity-[0.14] dark:opacity-[0.2]"
            style={{
              maskImage:
                'radial-gradient(240px circle at var(--pointer-x, 50%) var(--pointer-y, 44%), #000 0%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(240px circle at var(--pointer-x, 50%) var(--pointer-y, 44%), #000 0%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(380px circle at var(--pointer-x, 50%) var(--pointer-y, 44%), color-mix(in oklab, var(--primary) 8%, transparent), transparent 70%)',
            }}
          />
        </div>
        {trailCells.map((cell) => (
          <div
            key={cell.id}
            className="login-grid-cell-fade absolute bg-primary/[0.07] ring-1 ring-inset ring-primary/15 dark:bg-primary/[0.11] dark:ring-primary/20"
            style={{
              left: cell.col * LOGIN_GRID_SIZE,
              top: cell.row * LOGIN_GRID_SIZE,
              width: LOGIN_GRID_SIZE,
              height: LOGIN_GRID_SIZE,
            }}
          />
        ))}
        <div className="absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/[0.06] blur-3xl dark:bg-primary/[0.08]" />
        <div className="absolute top-1/2 left-1/2 h-[340px] w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground/[0.03] blur-3xl" />
      </div>

      <div className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 sm:right-8 sm:top-8">
        <ThemeToggle size="icon" />
      </div>

      <div className="relative z-10 flex w-full max-w-[380px] flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-border/80 bg-card/90 shadow-sm ring-4 ring-foreground/[0.03] backdrop-blur-md">
            <Image
              src={projectTitles.icon}
              alt={projectTitles.subtitle}
              width={26}
              height={26}
              priority
            />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-semibold tracking-tight">{projectTitles.subtitle}</h1>
            <p className="text-sm text-muted-foreground">
              {passkeyAvailable ? '请输入访问秘钥或使用 Passkey 登录' : '请输入访问秘钥以继续'}
            </p>
          </div>
        </div>

        <Card className="rounded-2xl border-border/75 bg-card/85 shadow-lg shadow-black/[0.04] backdrop-blur-xl dark:bg-card/80 dark:shadow-black/30">
          <CardContent className="flex flex-col gap-3">
            <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
              <FieldGroup className="gap-4">
                <Field data-invalid={Boolean(error) || undefined}>
                  <FieldLabel htmlFor="login-secret">访问秘钥</FieldLabel>
                  <div className="relative">
                    <Input
                      id="login-secret"
                      type={visible ? 'text' : 'password'}
                      value={secret}
                      onChange={(event) => {
                        setSecret(event.target.value)
                        if (error) setError('')
                      }}
                      placeholder="请输入访问秘钥"
                      autoComplete="off"
                      aria-invalid={Boolean(error) || undefined}
                      disabled={busy}
                      className="h-11 rounded-xl bg-muted/40 pr-10 focus-visible:bg-background dark:bg-background/50 dark:focus-visible:bg-background"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={visible ? '隐藏访问秘钥' : '显示访问秘钥'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:bg-transparent hover:text-foreground"
                      onClick={() => setVisible((current) => !current)}
                      disabled={busy}
                    >
                      {visible ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  <FieldError>{error}</FieldError>
                </Field>

                <Field orientation="horizontal" data-disabled={busy || undefined}>
                  <Checkbox
                    id="remember-secret"
                    checked={rememberSecret}
                    onCheckedChange={(checked) => setRememberSecret(checked === true)}
                    disabled={busy}
                  />
                  <FieldLabel htmlFor="remember-secret" className="font-normal text-muted-foreground">
                    记住访问秘钥
                  </FieldLabel>
                </Field>
              </FieldGroup>

              <Button
                type="submit"
                className={LOGIN_ACTION_BUTTON_CLASS}
                disabled={busy}
              >
                {(submitting || navigating) && !passkeySubmitting ? (
                  <>
                    <Loader2 className="animate-spin" data-icon="inline-start" />
                    <span>{navigating ? '正在进入...' : '身份验证中...'}</span>
                  </>
                ) : (
                  <>
                    <KeyRound data-icon="inline-start" />
                    <span>进入管理后台</span>
                    <ArrowRight
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                      data-icon="inline-end"
                    />
                  </>
                )}
              </Button>
            </form>

            {passkeyAvailable && (
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className={LOGIN_ACTION_BUTTON_CLASS}
                  disabled={busy}
                  onClick={handlePasskeyLogin}
                >
                  {passkeySubmitting ? (
                    <>
                      <Loader2 className="animate-spin" data-icon="inline-start" />
                      <span>正在验证...</span>
                    </>
                  ) : (
                    <>
                      <Fingerprint data-icon="inline-start" />
                      <span>使用 Passkey 登录</span>
                    </>
                  )}
                </Button>
                {passkeyError && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {passkeyError}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground/60">
          &copy; {new Date().getFullYear()} {projectTitles.subtitle}
        </p>
      </div>
    </div>
  )
}
