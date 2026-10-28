export type NodeKind =
  | 'password'
  | 'file'
  | 'control'
  | 'ice'
  | 'demon'
  | 'branch'

export type NetNode = {
  id: string
  kind: NodeKind
  name: string
  subtitle: string
  level: number
  x: number
  y: number
  hidden: boolean
  difficulty: string
  notes: string
  passwordProtected?: boolean
  passwordDV?: number
  passwordUnlocked?: boolean
  iceProfileId?: string
  targetProjectId?: string
  targetNodeId?: string
}

export type Project = {
  id: string
  name: string
  architecture: NetNode[]
  links: [string, string][]
  linkDetails?: Record<string, { label: string; notes: string }>
  workspace?: 'gm' | 'player'
  parentProjectId?: string
  parentNodeId?: string
}

export type ProjectStore = {
  activeId: string
  projects: Project[]
}

export type Combatant = {
  id: string
  name: string
  kind: 'runner' | 'ice' | 'demon' | 'netrunner'
  initiativeBonus: number
  initiative: number | null
  hp: number
  maxHp: number
  attackBonus: number
  defenseDV: number
  defeated?: boolean
  profileId?: string
  effect?: string
}

export type CombatState = {
  active: boolean
  round: number
  participants: Combatant[]
  turnIndex: number
  log: string[]
  nodeId: string | null
}

export type CatalogEntry = {
  id: string
  kind: 'ice' | 'demon'
  name: string
  stats: string
  effect: string
  source: string
  verified: boolean
}

export type CyberdeckProgram = {
  id: string
  name: string
  role: 'Усилитель' | 'Защита'
  cost: number
  rez: number
  effect: string
  source: string
}

export type InstalledProgram = {
  id: string
  active: boolean
  activatedThisRound: boolean
}
