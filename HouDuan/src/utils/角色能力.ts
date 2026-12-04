export type 管理角色 = 'chao_guan' | 'yun_ying' | 'shen_he_yuan'

export type 管理能力 = 'cha_kan' | 'feng_jin' | 'feng_jin_shen_he' | 'tong_ji_xie' | 'gao_we'

export const 管理角色清单: readonly 管理角色[] = ['chao_guan', 'yun_ying', 'shen_he_yuan']

export const 管理能力清单: readonly 管理能力[] = ['cha_kan', 'feng_jin', 'feng_jin_shen_he', 'tong_ji_xie', 'gao_we']

export const 角色能力矩阵: Record<管理角色, readonly 管理能力[]> = {
  chao_guan: ['cha_kan', 'feng_jin', 'feng_jin_shen_he', 'tong_ji_xie', 'gao_we'],
  yun_ying: ['cha_kan', 'feng_jin', 'tong_ji_xie'],
  shen_he_yuan: ['cha_kan', 'feng_jin_shen_he'],
}

/** 恋爱吧在统一号池里的产品标识：管理身份只认 账号权限 表里 产品=恋爱吧 的那一行 */
export const 管理产品 = '恋爱吧'

/** 角色取值只认号池 账号权限.角色，未知值一律视为无角色 */
export function 取管理角色(行: Record<string, unknown>): 管理角色 | null {
  const 值 = 行['角色']
  return typeof 值 === 'string' && (管理角色清单 as readonly string[]).includes(值) ? (值 as 管理角色) : null
}

export function 取角色能力(角色: 管理角色 | null): readonly 管理能力[] {
  if (角色 === null) return []
  return 角色能力矩阵[角色]
}

export function 角色具备能力(角色: 管理角色 | null, 能力: 管理能力): boolean {
  return 取角色能力(角色).includes(能力)
}
