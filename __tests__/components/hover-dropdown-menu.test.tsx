import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'

import { HoverDropdownMenu, HoverDropdownMenuContent, HoverDropdownMenuTrigger } from '@/components/common/HoverDropdownMenu'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'

function hoverMenu() {
  return (
    <div>
      <input aria-label="搜索框" />
      <HoverDropdownMenu>
        <HoverDropdownMenuTrigger asChild>
          <button type="button" aria-label="更多操作">⋯</button>
        </HoverDropdownMenuTrigger>
        <HoverDropdownMenuContent align="end">
          <DropdownMenuItem>查看详情</DropdownMenuItem>
          <DropdownMenuItem>复制域名</DropdownMenuItem>
        </HoverDropdownMenuContent>
      </HoverDropdownMenu>
    </div>
  )
}

// 真实等待若干毫秒，确认延迟关闭定时器到点之后菜单的状态
async function waitForRealtime(ms: number) {
  await act(async () => {
    await new Promise<void>((resolve) => setTimeout(resolve, ms))
  })
}

afterEach(cleanup)

describe('HoverDropdownMenu', () => {
  it('悬停触发按钮展开菜单，移开后关闭', async () => {
    const user = userEvent.setup()
    render(hoverMenu())
    const trigger = screen.getByRole('button', { name: '更多操作' })

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    await user.hover(trigger)
    expect(await screen.findByRole('menu')).toBeInTheDocument()

    await user.unhover(trigger)
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  })

  it('从触发按钮移到菜单项上菜单保持展开', async () => {
    const user = userEvent.setup()
    render(hoverMenu())
    const trigger = screen.getByRole('button', { name: '更多操作' })

    await user.hover(trigger)
    await screen.findByRole('menu')

    await user.hover(screen.getByRole('menuitem', { name: '查看详情' }))
    // 等待超过 CLOSE_DELAY，确认延迟关闭被取消
    await waitForRealtime(200)
    expect(screen.getByRole('menu')).toBeInTheDocument()
  })

  it('悬停展开后点击触发按钮固定菜单，再点一次才关闭', async () => {
    const user = userEvent.setup()
    render(hoverMenu())
    const trigger = screen.getByRole('button', { name: '更多操作' })

    await user.hover(trigger)
    await screen.findByRole('menu')

    // 悬停已展开时点击不关闭，改为固定
    await user.click(trigger)
    expect(screen.getByRole('menu')).toBeInTheDocument()

    // 固定后移开鼠标也不关闭
    await user.unhover(trigger)
    await waitForRealtime(200)
    expect(screen.getByRole('menu')).toBeInTheDocument()

    // 再点一次触发按钮才关闭
    await user.click(trigger)
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
  })

  it('直接点击立即展开，Escape 关闭后焦点回到触发按钮', async () => {
    const user = userEvent.setup()
    render(hoverMenu())
    const trigger = screen.getByRole('button', { name: '更多操作' })

    await user.click(trigger)
    expect(await screen.findByRole('menu')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
      expect(trigger).toHaveFocus()
    })
  })

  it('悬停展开和关闭都不改变页面焦点', async () => {
    const user = userEvent.setup()
    render(hoverMenu())
    const trigger = screen.getByRole('button', { name: '更多操作' })
    const input = screen.getByLabelText('搜索框')

    await user.click(input)
    expect(input).toHaveFocus()

    await user.hover(trigger)
    await screen.findByRole('menu')
    // 打开时焦点仍留在搜索框，没有被移进菜单
    expect(input).toHaveFocus()

    await user.unhover(trigger)
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    // 关闭时焦点也没有跳回触发按钮
    expect(input).toHaveFocus()
  })
})
