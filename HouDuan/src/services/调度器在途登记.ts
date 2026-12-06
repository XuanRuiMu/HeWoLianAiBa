export interface KeZuoFeiHuiHe {
  重置(): void
}

const 登记表 = new Map<string, Set<WeakRef<KeZuoFeiHuiHe>>>()

function 生成键(用户ID: string, 角色ID: string): string {
  return `${用户ID}:${角色ID}`
}

export function 登记会话调度器(
  调度器: KeZuoFeiHuiHe,
  用户ID: string,
  角色ID: string,
): void {
  if (!用户ID || !角色ID) return
  const 键 = 生成键(用户ID, 角色ID)
  const 集合 = 登记表.get(键) ?? new Set<WeakRef<KeZuoFeiHuiHe>>()
  for (const 引用 of 集合) if (引用.deref() === 调度器) return
  集合.add(new WeakRef(调度器))
  登记表.set(键, 集合)
}

export function 注销会话调度器(
  调度器: KeZuoFeiHuiHe,
  用户ID: string,
  角色ID: string,
): void {
  const 键 = 生成键(用户ID, 角色ID)
  const 集合 = 登记表.get(键)
  if (!集合) return
  for (const 引用 of [...集合]) {
    const 目标 = 引用.deref()
    if (!目标 || 目标 === 调度器) 集合.delete(引用)
  }
  if (集合.size === 0) 登记表.delete(键)
}

export function 作废会话在途回合(用户ID: string, 角色ID: string): number {
  const 键 = 生成键(用户ID, 角色ID)
  const 集合 = 登记表.get(键)
  if (!集合) return 0
  let 作废数 = 0
  for (const 引用 of [...集合]) {
    const 目标 = 引用.deref()
    if (!目标) {
      集合.delete(引用)
      continue
    }
    目标.重置()
    作废数 += 1
  }
  if (集合.size === 0) 登记表.delete(键)
  return 作废数
}

export function 清空调度器在途登记(): void {
  登记表.clear()
}
