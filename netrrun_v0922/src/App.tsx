import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, Archive, ArrowDown, ArrowUp, Bot, Cable, ChevronDown, ChevronRight,
  CircleHelp, Copy, Eye, EyeOff, FilePlus2, Fingerprint, FolderOpen,
  GitBranch, HardDrive, Layers3, LockKeyhole, MousePointer2, Network, Plus,
  Save, ScanEye, Search, Settings2, ShieldAlert, ShieldCheck, SlidersHorizontal,
  Undo2, Redo2, Maximize2,
  Trash2, X, ZoomIn, ZoomOut, BookOpen, Database, PlusCircle, Dices, WandSparkles, Footprints, RotateCcw
} from 'lucide-react'

type NodeKind = 'password' | 'file' | 'control' | 'ice' | 'demon' | 'branch'
type NetNode = {
  id: string; kind: NodeKind; name: string; subtitle: string; level: number
  x: number; y: number; hidden: boolean; difficulty: string; notes: string
  passwordProtected?: boolean; passwordDV?: number; passwordUnlocked?: boolean; iceProfileId?: string; targetProjectId?: string; targetNodeId?: string
}
type Project = { id: string; name: string; architecture: NetNode[]; links: [string, string][]; linkDetails?: Record<string,{label:string;notes:string}>; workspace?: 'gm'|'player'; parentProjectId?: string; parentNodeId?: string }
type ProjectStore = { activeId: string; projects: Project[] }
type Combatant = { id:string; name:string; kind:'runner'|'ice'|'demon'|'netrunner'; initiativeBonus:number; initiative:number|null; hp:number; maxHp:number; attackBonus:number; defenseDV:number; defeated?:boolean; profileId?:string; effect?:string }
type CombatState = { active:boolean; round:number; participants:Combatant[]; turnIndex:number; log:string[]; nodeId:string|null }
type CatalogEntry = { id:string; kind:'ice'|'demon'; name:string; stats:string; effect:string; source:string; verified:boolean }


const catalogEntries: CatalogEntry[] = [
  {id:'ice-asp',kind:'ice',name:'Аспид',stats:'ВСП 4 · СКО 6 · АТК 2 · ЗАЩ 2 · РЕЗ 15',effect:'Уничтожает одну случайную программу из кибердеки нетраннера.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-giant',kind:'ice',name:'Великан',stats:'ВСП 2 · СКО 2 · АТК 4 · ЗАЩ 8 · РЕЗ 25',effect:'Наносит 3d6 урона мозгу и выбрасывает нетраннера из текущего забега; остальные активированные эффекты Чёрного ЛЬДА применяются по описанию источника.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-hellhound',kind:'ice',name:'Адская гончая',stats:'ВСП 6 · СКО 6 · АТК 6 · ЗАЩ 2 · РЕЗ 20',effect:'Наносит 2d6 урона мозгу; дополнительный эффект перегрева кибердеки указан в источнике.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-kraken',kind:'ice',name:'Кракен',stats:'ВСП 6 · СКО 2 · АТК 8 · ЗАЩ 4 · РЕЗ 30',effect:'Наносит 3d6 урона мозгу; на два хода ограничивает продвижение вглубь архитектуры и безопасное отключение.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-lich',kind:'ice',name:'Лич',stats:'ВСП 8 · СКО 2 · АТК 6 · ЗАЩ 2 · РЕЗ 25',effect:'Снижает ИНТ, РЕА и ЛВК вражеского нетраннера на 1d6 на час (минимум 1); источник описывает эффект как психосоматический.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-raven',kind:'ice',name:'Ворон',stats:'ВСП 6 · СКО 4 · АТК 4 · ЗАЩ 2 · РЕЗ 15',effect:'Отключает одну случайную активированную защитную программу, затем наносит 1d6 урона мозгу.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-scorpion',kind:'ice',name:'Скорпион',stats:'ВСП 2 · СКО 6 · АТК 2 · ЗАЩ 2 · РЕЗ 15',effect:'Снижает СКО вражеского нетраннера на 1d6 на час (минимум 1); источник описывает эффект как психосоматический.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-skunk',kind:'ice',name:'Скунс',stats:'ВСП 2 · СКО 4 · АТК 4 · ЗАЩ 2 · РЕЗ 10',effect:'Поражённый нетраннер получает −2 к проверкам «Ускользнуть», пока программа активна; ограничения цели указаны в источнике.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-wisp',kind:'ice',name:'Висп',stats:'ВСП 4 · СКО 4 · АТК 4 · ЗАЩ 2 · РЕЗ 15',effect:'Наносит 1d6 урона мозгу и уменьшает количество сетевых действий в следующий ход на 1 (минимум 2).',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-dragon',kind:'ice',name:'Дракон',stats:'ВСП 6 · СКО 4 · АТК 6 · ЗАЩ 6 · РЕЗ 30',effect:'Наносит 6d6 урона программе; если этого достаточно для деактивации, программа уничтожается.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-assassin',kind:'ice',name:'Убийца',stats:'ВСП 4 · СКО 8 · АТК 6 · ЗАЩ 2 · РЕЗ 20',effect:'Наносит 4d6 урона программе; если этого достаточно для деактивации, программа уничтожается.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'ice-sabretooth',kind:'ice',name:'Саблезубый',stats:'ВСП 8 · СКО 6 · АТК 6 · ЗАЩ 2 · РЕЗ 25',effect:'Наносит 6d6 урона программе; если этого достаточно для деактивации, программа уничтожается.',source:'Книга правил Cyberpunk RED 1.25e, стр. 206–207; сверено с Data Pool · «Нетран. Оборудование. Софт»',verified:true},
  {id:'demon-corebook',kind:'demon',name:'Демон (шаблон из книги правил)',stats:'Параметры не заполнены',effect:'Шаблон для внесения характеристик и поведения демона строго по карточке/описанию в книге. Автоматические значения не подставляются.',source:'Книга правил Cyberpunk RED 1.25e · требуется сверка конкретного профиля',verified:false},
  {id:'demon-custom',kind:'demon',name:'Демон (пользовательский)',stats:'Настроить вручную',effect:'Пользовательский профиль демона. Внеси параметры, поведение и управляемые системы в заметки ведущего.',source:'Пользовательский профиль · не официальное правило',verified:false},
]

type CyberdeckProgram = { id:string; name:string; role:'Усилитель'|'Защита'; cost:number; rez:number; effect:string; source:string }
type InstalledProgram = { id:string; active:boolean; activatedThisRound:boolean }
const cyberdeckPrograms: CyberdeckProgram[] = [
  {id:'eraser',name:'Стиратель',role:'Усилитель',cost:20,rez:7,effect:'+2 к проверке «Плащ», пока активна.',source:'Data Pool · «Нетран. Оборудование. Софт»; Книга правил, стр. 201–202'},
  {id:'see-ya',name:'Найдёмся!',role:'Усилитель',cost:20,rez:7,effect:'+2 к проверке «Первопроходец», пока активна.',source:'Data Pool · «Нетран. Оборудование. Софт»; Книга правил, стр. 201–202'},
  {id:'speedy-gonzalvez',name:'Быстрый Гонзалес',role:'Усилитель',cost:100,rez:7,effect:'+2 к Скорости, пока активна.',source:'Data Pool · «Нетран. Оборудование. Софт»; Книга правил, стр. 201–202'},
  {id:'worm',name:'Червь',role:'Усилитель',cost:50,rez:7,effect:'+2 к проверке «Бэкдор», пока активна.',source:'Data Pool · «Нетран. Оборудование. Софт»; Книга правил, стр. 201–202'},
  {id:'armor',name:'Доспех',role:'Защита',cost:50,rez:7,effect:'Снижает получаемый урон мозгу на 4, пока активна. Одновременно активна только одна копия; каждая копия используется один раз за подключение.',source:'Data Pool · «Нетран. Оборудование. Софт»; Книга правил, стр. 201–202'},
  {id:'flak',name:'Зенитка',role:'Защита',cost:50,rez:7,effect:'Пока активна, обнуляет АТК обычных программ против пользователя; не действует на Чёрный ЛЁД. Одна копия одновременно; каждая копия — один раз за подключение.',source:'Data Pool · «Нетран. Оборудование. Софт»; Книга правил, стр. 201–202'},
  {id:'shield',name:'Щит',role:'Защита',cost:20,rez:7,effect:'Отменяет первый успешный наносящий урон эффект обычной программы, затем деактивируется. Один раз за подключение на копию.',source:'Data Pool · «Нетран. Оборудование. Софт»; Книга правил, стр. 201–202'},
]

const starterNodes: NetNode[] = [
  { id:'n1', kind:'password', name:'Password', subtitle:'Уровень 1 · Защита', level:1, x:385, y:82, hidden:false, difficulty:'DV 6', notes:'Проверить описание защиты по книге перед автоматизацией.' },
  { id:'n2', kind:'ice', name:'Защитный ICE', subtitle:'Уровень 2 · Противник', level:2, x:385, y:205, hidden:false, difficulty:'См. карточку ICE', notes:'Профиль ICE задаётся отдельно. Выберите конкретный тип в свойствах узла.', iceProfileId:'ice-hellhound' },
  { id:'n3', kind:'file', name:'Архив: NIGHT CITY', subtitle:'Уровень 3 · Файл', level:3, x:220, y:330, hidden:true, difficulty:'', notes:'Содержимое файла для ведущего.' },
  { id:'n4', kind:'control', name:'Управление дверями', subtitle:'Уровень 3 · Узел управления', level:3, x:550, y:330, hidden:true, difficulty:'', notes:'Контролируемая система. Настроить эффект вручную.' },
  { id:'n5', kind:'demon', name:'Демон-охранник', subtitle:'Уровень 4 · Противник', level:4, x:385, y:455, hidden:true, difficulty:'См. карточку демона', notes:'Поведение демона не автоматизируется без точной проверки правил.' },
  { id:'n6', kind:'file', name:'Финансовые данные', subtitle:'Уровень 5 · Файл', level:5, x:385, y:580, hidden:true, difficulty:'', notes:'Секретные данные корпорации.' },
]
const starterLinks: [string, string][] = [['n1','n2'],['n2','n3'],['n2','n4'],['n3','n5'],['n4','n5'],['n5','n6']]
const kinds: {kind:NodeKind; label:string; icon:any; color:string}[] = [
  {kind:'password', label:'Пароль', icon:LockKeyhole, color:'red'},
  {kind:'file', label:'Файл', icon:Archive, color:'blue'},
  {kind:'control', label:'Узел управления', icon:SlidersHorizontal, color:'orange'},
  {kind:'ice', label:'ICE', icon:ShieldAlert, color:'red'},
  {kind:'demon', label:'Демон', icon:Bot, color:'purple'},
  {kind:'branch', label:'Переход / ветка', icon:GitBranch, color:'gray'},
]
const newId = () => `node-${Math.random().toString(36).slice(2,8)}`
const STORAGE_KEY = 'net-rrun-projects-v2'
const LEGACY_STORAGE_KEY = 'net-rrun-project-v1'
const makeProject = (name:string, architecture:NetNode[]=[], links:[string,string][]=[]):Project => ({id:newId(),name,architecture,links,linkDetails:{}})
const linkKey = (link:[string,string]) => [...link].sort().join('::')

export default function App() {
  const [projectStore, setProjectStore] = useState<ProjectStore>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) { const parsed = JSON.parse(saved) as ProjectStore; if (Array.isArray(parsed.projects) && parsed.projects.length) return parsed }
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
      if (legacy) { const old = JSON.parse(legacy) as Omit<Project,'id'>; if (Array.isArray(old.architecture) && Array.isArray(old.links)) { const migrated = {...old,id:'project-main'}; return {activeId:migrated.id,projects:[migrated]} } }
    } catch {}
    const initial = {...makeProject('ARASAKA-01 // СЕРВЕР КОРПОРАЦИИ',starterNodes,starterLinks),id:'project-main'}
    return {activeId:initial.id,projects:[initial]}
  })
  const project = projectStore.projects.find(p=>p.id===projectStore.activeId) || projectStore.projects[0]
  const setProject = (update:Project | ((current:Project)=>Project)) => setProjectStore(store=>({...store,projects:store.projects.map(p=>p.id===store.activeId ? (typeof update==='function' ? update(p) : update) : p)}))
  const [selectedId, setSelectedId] = useState('n2')
  const [mode, setMode] = useState<'gm'|'player'>(() => { const active = projectStore.projects.find(p=>p.id===projectStore.activeId); return active?.workspace==='player' || /— Погружение$/.test(active?.name || '') ? 'player' : 'gm' })
  const [netrunStartedProjectId, setNetrunStartedProjectId] = useState<string | null>(null)
  const [returnToGmProjectId, setReturnToGmProjectId] = useState<string | null>(null)
  const [tab, setTab] = useState<'properties'|'visibility'>('properties')
  const [zoom, setZoom] = useState(100)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ВСЕ ИЗМЕНЕНИЯ СОХРАНЕНЫ')
  const [netrunnerLevel, setNetrunnerLevel] = useState(1)
  const [showHelp, setShowHelp] = useState(false)
  const [showCatalog, setShowCatalog] = useState(false)
  const [showDeckManager, setShowDeckManager] = useState(false)
  const [showGenerator, setShowGenerator] = useState(false)
  const [generatorPurpose, setGeneratorPurpose] = useState<'architecture'|'subnet'>('architecture')
  const [genNodeCount, setGenNodeCount] = useState(12)
  const [genDepth, setGenDepth] = useState(5)
  const [genTransitions, setGenTransitions] = useState(14)
  const [genBranchCount, setGenBranchCount] = useState(2)
  const [genDifficulty, setGenDifficulty] = useState<'easy'|'normal'|'hard'|'deadly'>('normal')
  const [currentNodeId, setCurrentNodeId] = useState('')
  const [freeView, setFreeView] = useState(false)
  const [discoveredNodeIds, setDiscoveredNodeIds] = useState<string[]>([])
  const [discoveredNodesByProject, setDiscoveredNodesByProject] = useState<Record<string,string[]>>({})
  // Synchronous mirror prevents project switches from restoring stale discovery state.
  const discoveredNodesByProjectRef = useRef<Record<string,string[]>>({})
  const [visitedProjectIds, setVisitedProjectIds] = useState<string[]>([])
  const [pendingMoveNodeId, setPendingMoveNodeId] = useState<string | null>(null)
  const [netActions, setNetActions] = useState(3)
  const [interfaceBonus, setInterfaceBonus] = useState(4)
  const [interfaceAbility, setInterfaceAbility] = useState<'general'|'cloak'|'pathfinder'|'backdoor'|'control'|'eyedee'|'virus'>('general')
  const [interfacePenalty, setInterfacePenalty] = useState(0)
  const [cloakDV, setCloakDV] = useState<number | null>(null)
  const [controlledNodeIds, setControlledNodeIds] = useState<string[]>([])
  const [controlDeviceName, setControlDeviceName] = useState('Устройство узла')
  const [controlledDevices, setControlledDevices] = useState<string[]>([])
  const [copiedFileIds, setCopiedFileIds] = useState<string[]>([])
  const [identifiedFileIds, setIdentifiedFileIds] = useState<string[]>([])
  const [virusPower, setVirusPower] = useState(1)
  const [virusNote, setVirusNote] = useState('Изменение архитектуры по указанию ведущего')
  const [scannerResult, setScannerResult] = useState('')
  const [rollDV, setRollDV] = useState(8)
  const [diceSides, setDiceSides] = useState(10)
  const [rollLog, setRollLog] = useState<string[]>([])
  const [runnerReflex, setRunnerReflex] = useState(4)
  const [runnerName, setRunnerName] = useState('Нетраннер')
  const [runnerHp, setRunnerHp] = useState(20)
  const [runnerMaxHp, setRunnerMaxHp] = useState(20)
  const [showForcedDisconnect, setShowForcedDisconnect] = useState(false)
  const [showSuccessfulDisconnect, setShowSuccessfulDisconnect] = useState(false)
  const [runDisconnected, setRunDisconnected] = useState(false)
  const isIsolatedPlayerProject = mode === 'player' && (project.workspace === 'player' || /— Погружение$/.test(project.name) || !!project.parentProjectId || netrunStartedProjectId !== null || runDisconnected || showSuccessfulDisconnect)
  const [combat, setCombat] = useState<CombatState>({active:false,round:1,participants:[],turnIndex:0,log:[],nodeId:null})
  const [defeatedHostiles, setDefeatedHostiles] = useState<string[]>([])
  const [enemyName, setEnemyName] = useState('Вражеский нетраннер')
  const [enemyInit, setEnemyInit] = useState(4)
  const [enemyHp, setEnemyHp] = useState(20)
  const [manualCombatDamage, setManualCombatDamage] = useState(3)
  const [cyberdeckType, setCyberdeckType] = useState<'poor'|'standard'|'excellent'>('standard')
  const [installedPrograms, setInstalledPrograms] = useState<InstalledProgram[]>([{id:'eraser',active:false,activatedThisRound:false},{id:'see-ya',active:false,activatedThisRound:false},{id:'armor',active:false,activatedThisRound:false}])
  const [programSearch, setProgramSearch] = useState('')
  const maxNetActions = interfaceBonus >= 10 ? 5 : interfaceBonus >= 7 ? 4 : interfaceBonus >= 4 ? 3 : 2
  const deckSlots = cyberdeckType==='poor'?5:cyberdeckType==='excellent'?9:7
  const activeProgramIds = installedPrograms.filter(p=>p.active).map(p=>p.id)
  const installedSlotCount = installedPrograms.length
  const [combatTargetDV, setCombatTargetDV] = useState(8)
  const [catalogFilter, setCatalogFilter] = useState<'all'|'ice'|'demon'>('all')
  const [catalogSearch, setCatalogSearch] = useState('')
  const [linkMode, setLinkMode] = useState(false)
  const [linkStartId, setLinkStartId] = useState<string | null>(null)
  const [selectedLinkIndex, setSelectedLinkIndex] = useState<number | null>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const canvasScrollRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{id:string; dx:number; dy:number} | null>(null)
  const panRef = useRef<{x:number; y:number; left:number; top:number} | null>(null)
  const dragOriginRef = useRef<{left:number;top:number;scale:number} | null>(null)
  const historyRef = useRef<ProjectStore[]>([])
  const futureRef = useRef<ProjectStore[]>([])
  const lastStoreRef = useRef<ProjectStore>(projectStore)
  const skipHistoryRef = useRef(false)
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(projectStore)); setStatus('АВТОСОХРАНЕНИЕ ВКЛЮЧЕНО') } catch { setStatus('НЕ УДАЛОСЬ СОХРАНИТЬ ЛОКАЛЬНО') }
  }, [projectStore])
  useEffect(() => {
    if (skipHistoryRef.current) { skipHistoryRef.current = false; lastStoreRef.current = projectStore; return }
    if (lastStoreRef.current !== projectStore) {
      historyRef.current.push(lastStoreRef.current)
      if (historyRef.current.length > 100) historyRef.current.shift()
      futureRef.current = []
      lastStoreRef.current = projectStore
    }
  }, [projectStore])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveProject() }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); document.querySelector<HTMLInputElement>('.search-wrap input')?.focus() }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undoProject() }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) { e.preventDefault(); redoProject() }
      if ((e.key === 'Delete' || e.key === 'Backspace') && mode === 'gm' && !['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName)) { e.preventDefault(); if(selectedLinkIndex!==null){ if(window.confirm('Удалить выбранную связь?')) {setProject(p=>({...p,links:p.links.filter((_,i)=>i!==selectedLinkIndex)}));setSelectedLinkIndex(null);setStatus('СВЯЗЬ УДАЛЕНА')} } else if(selectedId){ if(window.confirm('Удалить выбранный узел и все его связи?')) {setProject(p => ({...p, architecture:p.architecture.filter(n=>n.id!==selectedId), links:p.links.filter(l=>!l.includes(selectedId))}));setSelectedId('');setStatus('УЗЕЛ УДАЛЁН')} } }
    }
    window.addEventListener('keydown', onKeyDown); return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId, selectedLinkIndex, mode, project])

  const selected = project.architecture.find(n => n.id === selectedId && (mode === 'gm' || !n.hidden || discoveredNodeIds.includes(n.id))) || null
  const selectedLink = selectedLinkIndex !== null ? project.links[selectedLinkIndex] : undefined
  const selectedLinkKey = selectedLink ? linkKey(selectedLink) : ''
  const selectedLinkDetails = selectedLink ? (project.linkDetails?.[selectedLinkKey] || {label:'',notes:''}) : null
  const visibleNodes = useMemo(() => project.architecture.filter(n => (mode === 'gm' || !n.hidden) && `${n.name} ${n.subtitle}`.toLowerCase().includes(search.toLowerCase())), [project.architecture, mode, search])

  const undoProject = () => {
    const previous = historyRef.current.pop()
    if (!previous) { setStatus('НЕТ ДЕЙСТВИЙ ДЛЯ ОТМЕНЫ'); return }
    futureRef.current.push(projectStore); skipHistoryRef.current = true; setProjectStore(previous); setStatus('ДЕЙСТВИЕ ОТМЕНЕНО')
    const restored = previous.projects.find(p=>p.id===previous.activeId)
    setSelectedId(restored?.architecture[0]?.id || '')
  }
  const redoProject = () => {
    const next = futureRef.current.pop()
    if (!next) { setStatus('НЕТ ДЕЙСТВИЙ ДЛЯ ПОВТОРА'); return }
    historyRef.current.push(projectStore); skipHistoryRef.current = true; setProjectStore(next); setStatus('ДЕЙСТВИЕ ПОВТОРЕНО')
    const restored = next.projects.find(p=>p.id===next.activeId)
    setSelectedId(restored?.architecture[0]?.id || '')
  }
  const updateNode = (id:string, patch:Partial<NetNode>) => {
    setProject(p => ({...p, architecture:p.architecture.map(n => {
      if (n.id !== id) return n
      const next = {...n,...patch}
      if (patch.level !== undefined && patch.level !== n.level) next.y = Math.max(12, n.y + (patch.level - n.level) * 125)
      return next
    })}))
    setStatus('ЕСТЬ НЕСОХРАНЁННЫЕ ИЗМЕНЕНИЯ')
  }
  const duplicateSelected = () => {
    if (!selected || mode !== 'gm') return
    const copy:NetNode = {...selected,id:newId(),name:`${selected.name} — копия`,x:selected.x+42,y:selected.y+42,subtitle:`Уровень ${selected.level} · Копия`}
    setProject(p=>({...p,architecture:[...p.architecture,copy]})); setSelectedId(copy.id); setSelectedLinkIndex(null); setStatus('УЗЕЛ ДУБЛИРОВАН')
  }
  const changeSelectedLevel = (delta:number) => {
    if (!selected || mode !== 'gm') { setNetrunnerLevel(l=>Math.max(1,l+delta)); return }
    const level=Math.max(1,selected.level+delta)
    updateNode(selected.id,{level,subtitle:`Уровень ${level} · ${labelFor(selected.kind)}`}); setNetrunnerLevel(level)
  }
  const fitArchitecture = () => {
    const viewport=canvasScrollRef.current
    if (!viewport || !project.architecture.length) { changeZoom(100); if(viewport){viewport.scrollLeft=0;viewport.scrollTop=0}; return }
    const maxX=Math.max(760,...project.architecture.map(n=>n.x+190)), maxY=Math.max(760,...project.architecture.map(n=>n.y+130))
    const next=Math.max(60,Math.min(100,Math.floor(Math.min((viewport.clientWidth-24)/maxX,(viewport.clientHeight-24)/maxY)*100)))
    setZoom(next); requestAnimationFrame(()=>{if(canvasScrollRef.current){canvasScrollRef.current.scrollLeft=0;canvasScrollRef.current.scrollTop=0}})
  }
  const addNode = (kind:NodeKind) => {
    const level = Math.max(1, ...project.architecture.map(n => n.level)) + 1
    const id = newId()
    const meta = kinds.find(k => k.kind === kind)!
    const viewport = canvasScrollRef.current
    const scale = zoom / 100
    const x = viewport ? Math.max(55, (viewport.scrollLeft + viewport.clientWidth / 2) / scale - 75) : 120
    const y = viewport ? Math.max(45, (viewport.scrollTop + viewport.clientHeight / 2) / scale - 44) : 100
    const node:NetNode = {id,kind,name:meta.label,subtitle:`Уровень ${level} · Новый элемент`,level,x,y,hidden:false,difficulty:'',notes:'',...(kind==='ice'?{iceProfileId:'ice-asp'}:{})}
    setProject(p => ({...p,architecture:[...p.architecture,node]}))
    setSelectedId(id); setTab('properties'); setStatus('ЕСТЬ НЕСОХРАНЁННЫЕ ИЗМЕНЕНИЯ')
  }
  const addCatalogEntry = (entry:CatalogEntry) => {
    if (mode !== 'gm') return
    const level = Math.max(1, ...project.architecture.map(n => n.level)) + 1
    const id = newId()
    const viewport = canvasScrollRef.current
    const scale = zoom / 100
    const x = viewport ? Math.max(55, (viewport.scrollLeft + viewport.clientWidth / 2) / scale - 75) : 120
    const y = viewport ? Math.max(45, (viewport.scrollTop + viewport.clientHeight / 2) / scale - 44) : 100
    const node:NetNode = {id,kind:entry.kind,name:entry.name,iceProfileId:entry.kind==='ice'?entry.id:undefined,subtitle:`Уровень ${level} · ${entry.verified?'Каталог Data Pool':'Шаблон / требует сверки'}`,level,x,y,hidden:false,difficulty:entry.stats,notes:`ЭФФЕКТ: ${entry.effect}\n\nИСТОЧНИК: ${entry.source}\n\n${entry.verified?'Сверяй формулировки с актуальной книгой правил перед автоматизацией.':'Параметры не заполнены автоматически, чтобы не выдавать неподтверждённые значения за официальные.'}`}
    setProject(p => ({...p,architecture:[...p.architecture,node]}))
    setSelectedId(id); setTab('properties'); setShowCatalog(false); setStatus(`ДОБАВЛЕН ЭЛЕМЕНТ: ${entry.name}`)
  }
  const filteredCatalog = catalogEntries.filter(e=>(catalogFilter==='all'||e.kind===catalogFilter)&&`${e.name} ${e.effect} ${e.source}`.toLowerCase().includes(catalogSearch.toLowerCase()))
  const removeSelected = () => {
    if (!selected || !window.confirm(`Удалить узел «${selected.name}» и все его связи?`)) return
    setProject(p => ({...p,architecture:p.architecture.filter(n=>n.id!==selected.id),links:p.links.filter(l=>!l.includes(selected.id))}))
    setSelectedId('')
    setStatus('ЕСТЬ НЕСОХРАНЁННЫЕ ИЗМЕНЕНИЯ')
  }
  const downloadJson = (data:unknown, filename:string) => {
    const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'})
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url)
  }
  const saveProject = () => {
    const blob = new Blob([JSON.stringify(project,null,2)],{type:'application/json'})
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href=url; a.download='net-rrun-project.json'; a.click(); URL.revokeObjectURL(url)
    setStatus('ПРОЕКТ ЭКСПОРТИРОВАН')
  }
  const loadProject = (file?:File, targetMode:'gm'|'player'='gm') => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as Project
        if (!Array.isArray(data.architecture) || !Array.isArray(data.links)) throw new Error()
        const importedStart=[...data.architecture].sort((a,b)=>a.level-b.level)[0]
        // Every import is a new project/session. Never overwrite an existing project by matching an ID from JSON.
        const importedId=`project-${Math.random().toString(36).slice(2,10)}`
        const baseName=(data.name||file.name.replace(/\.json$/i,'')).replace(/\s+—\s+PLAYER VIEW$/i,'')
        const importedName=targetMode==='player' ? `${baseName} — Погружение` : `${baseName} — Импорт`
        const imported:Project = {...data,id:importedId,name:importedName,workspace:targetMode,architecture:data.architecture.map(n=>({...n,hidden:targetMode==='player' ? n.id!==importedStart?.id : Boolean(n.hidden),notes:targetMode==='player'?'':(n.notes||'')})),links:data.links,linkDetails:data.linkDetails||{}}
        if(targetMode==='player') setReturnToGmProjectId(projectStore.projects.find(p=>p.workspace!=='player' && !/— Погружение$/.test(p.name))?.id || null)
        setProjectStore(store=>({...store,activeId:imported.id,projects:[...store.projects,imported]}))
        setSelectedId(imported.architecture[0]?.id || ''); setMode(targetMode); setNetrunStartedProjectId(targetMode==='player'?imported.id:null)
        if(targetMode==='player'){const start=[...imported.architecture].sort((a,b)=>a.level-b.level)[0];setCurrentNodeId('');setDiscoveredNodeIds(start?[start.id]:[]);setNetrunnerLevel(start?.level||1);setNetActions(maxNetActions);setRollLog([]);setCombat({active:false,round:1,participants:[],turnIndex:0,log:[],nodeId:null});setDefeatedHostiles([]);setRunnerHp(20);setRunDisconnected(false)}
        setStatus(targetMode==='player'?'PLAYER VIEW ЗАГРУЖЕН В РЕЖИМ НЕТРАННЕРА':'JSON ЗАГРУЖЕН В РЕЖИМ ВЕДУЩЕГО')
      } catch { setStatus('ОШИБКА ФАЙЛА ПРОЕКТА') }
    }
    reader.readAsText(file)
  }
  const exportPlayerView = () => {
    // Keep the complete graph so the netrunner can continue traversing it. All nodes except the entry are masked on import.
    // Notes are always removed; this is UI-level concealment, not cryptographic protection of hidden node data.
    const entry = [...project.architecture].sort((a,b)=>a.level-b.level)[0]
    const playerProject = {
      id: `player-${Math.random().toString(36).slice(2,10)}`, name: `${project.name} — PLAYER VIEW`,
      architecture: project.architecture.map(({notes, ...node})=>({...node, hidden:node.id!==entry?.id, notes:''})),
      links: [...project.links], linkDetails: {},
    }
    downloadJson(playerProject, `${project.name.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'') || 'net-rrun'}-player.json`)
    setStatus(`PLAYER VIEW ЭКСПОРТИРОВАН: ${playerProject.architecture.length} УЗЛОВ / ${playerProject.links.length} ПЕРЕХОДОВ`)
  }
  const revealNextLevel = () => {
    if (mode !== 'gm') return
    const hiddenLevels = project.architecture.filter(n=>n.hidden).map(n=>n.level)
    if (!hiddenLevels.length) { setStatus('НЕТ СКРЫТЫХ УЗЛОВ'); return }
    const nextLevel = Math.min(...hiddenLevels)
    const count = project.architecture.filter(n=>n.hidden && n.level===nextLevel).length
    if (!window.confirm(`Открыть игроку ${count} скрытых узлов уровня ${nextLevel}?`)) return
    setProject(p=>({...p,architecture:p.architecture.map(n=>n.hidden && n.level===nextLevel ? {...n,hidden:false} : n)}))
    setStatus(`ОТКРЫТ УРОВЕНЬ ${nextLevel}`)
  }
  const generateArchitecture = () => {
    if (!window.confirm('Сгенерировать новую сеть? Текущие узлы и связи активного проекта будут заменены.')) return
    const count = Math.max(2, Math.min(60, Math.round(genNodeCount)))
    const depth = Math.max(2, Math.min(count, Math.round(genDepth)))
    const maxEdges = count * (count - 1) / 2
    const transitions = Math.max(count - 1, Math.min(maxEdges, Math.round(genTransitions)))
    const branchCount = Math.max(0, Math.min(count - 1, Math.round(genBranchCount)))
    const names:Record<NodeKind,string[]> = {
      password:['Пароль доступа','Ключ шифрования','Аутентификация','Защитный шлюз'],
      file:['Архив данных','Финансовый пакет','Кадровое досье','Чёрный архив','Проектный файл'],
      control:['Контроль камер','Управление дверями','Система тревоги','Контроль лифта','Управление турелями'],
      ice:['Чёрный ЛЁД: патруль','Чёрный ЛЁД: охотник','Защитный ICE','ICE-перехватчик'],
      demon:['Демон-смотритель','Демон-системщик','Демон безопасности'],
      branch:['Переходный узел','Маршрут доступа','Разветвление сети']
    }
    const difficulty:Record<string,{dv:number;ice:number;demon:number;hidden:number}> = {
      easy:{dv:6,ice:.08,demon:.02,hidden:.25}, normal:{dv:8,ice:.18,demon:.06,hidden:.45}, hard:{dv:10,ice:.27,demon:.10,hidden:.60}, deadly:{dv:13,ice:.35,demon:.15,hidden:.72}
    }
    const cfg=difficulty[genDifficulty]
    const nodes:NetNode[]=[]
    const links:[string,string][]=[]
    const ids:string[]=[]
    for(let i=0;i<count;i++) ids.push(newId())
    const levels:number[] = Array(count).fill(2)
    // Level 1 is reserved for exactly one entry password. Level 2 may contain at most two nodes.
    // Guarantee one node per requested level, then distribute remaining nodes randomly without exceeding the level-2 cap.
    levels[0]=1
    if(count>1) levels[1]=2
    for(let level=3;level<=depth;level++) levels[level-1]=level
    for(let i=depth;i<count;i++) {
      const eligibleLevels=Array.from({length:depth-1},(_,j)=>j+2).filter(lv=>lv!==2 || levels.filter(v=>v===2).length<2)
      levels[i]=eligibleLevels[Math.floor(Math.random()*eligibleLevels.length)]
    }
    const byLevel=new Map<number,number[]>()
    levels.forEach((lv,i)=>byLevel.set(lv,[...(byLevel.get(lv)||[]),i]))
    // Select transition nodes randomly, preferring level 3+; fall back to lower levels only when needed.
    const branchCandidates=Array.from({length:count-1},(_,j)=>j+1).sort((a,b)=>{const aPreferred=levels[a]>=3?0:1,bPreferred=levels[b]>=3?0:1;return aPreferred-bPreferred||Math.random()-.5})
    const branchIndexes=new Set(branchCandidates.slice(0,branchCount))
    for(let i=0;i<count;i++) {
      const lv=levels[i]
      const r=Math.random()
      let kind:NodeKind = lv===1 ? 'password' : r<cfg.ice ? 'ice' : r<cfg.ice+cfg.demon ? 'demon' : r<.55 ? 'file' : r<.76 ? 'control' : 'file'
      if (i===0) kind='password'
      else if (branchIndexes.has(i)) kind='branch'
      const passwordProtected = kind==='file' && Math.random()<({easy:.2,normal:.35,hard:.5,deadly:.65} as Record<string,number>)[genDifficulty]
      const passwordDV = passwordProtected ? cfg.dv + Math.floor(Math.random()*4) : undefined
      const list=names[kind]
      const sameLevel=(byLevel.get(lv)||[]).filter(j=>j<i)
      const rowIndex=sameLevel.length
      nodes.push({id:ids[i],kind,name:i===0?'Вход в архитектуру':list[Math.floor(Math.random()*list.length)],subtitle:`Уровень ${lv} · ${kind==='ice'?'Угроза':kind==='demon'?'Демон':labelFor(kind)}`,level:lv,x:100+rowIndex*205,y:55+(lv-1)*145,hidden:i!==0,difficulty:kind==='password'?`DV ${cfg.dv}`:kind==='ice'||kind==='demon'?`DV ${cfg.dv+Math.floor(Math.random()*5)}`:'',notes:`Сгенерировано NET-RRUN. Профиль сложности: ${genDifficulty}. Проверьте соответствие официальным правилам перед игрой.`,...(passwordProtected?{passwordProtected:true,passwordDV,difficulty:`DV ${passwordDV}`} : {}),...(kind==='ice'?{iceProfileId:catalogEntries.filter(e=>e.kind==='ice')[Math.floor(Math.random()*catalogEntries.filter(e=>e.kind==='ice').length)].id}:{})})
    }
    const addEdge=(a:number,b:number)=>{if(a===b)return false;const exists=links.some(([x,y])=>(x===ids[a]&&y===ids[b])||(x===ids[b]&&y===ids[a]));if(exists)return false;links.push([ids[a],ids[b]]);return true}
    // Build a connected spanning structure by connecting each node to a node on the preceding or nearest earlier level.
    for(let level=2;level<=depth;level++) {
      const current=(byLevel.get(level)||[])
      const previous=(byLevel.get(level-1)||[])
      current.forEach(i=>addEdge(i,previous[Math.floor(Math.random()*previous.length)]))
    }
    // Connect any additional nodes that landed on levels with no previous-level edge.
    for(let i=1;i<count;i++) if(!links.some(l=>l.includes(ids[i]))) {
      const candidates=nodes.map((n,j)=>j).filter(j=>j!==i&&Math.abs(levels[j]-levels[i])<=1)
      addEdge(i,candidates.length?candidates[Math.floor(Math.random()*candidates.length)]:0)
    }
    // Add links until the requested transition count is reached (without duplicates).
    let guard=0
    while(links.length<transitions&&guard++<maxEdges*3) {
      const a=Math.floor(Math.random()*count), b=Math.floor(Math.random()*count)
      if(Math.abs(levels[a]-levels[b])<=2) addEdge(a,b)
    }
    // If level-distance restriction prevented enough links, fill from remaining pairs.
    if(links.length<transitions) for(let a=0;a<count&&links.length<transitions;a++) for(let b=a+1;b<count&&links.length<transitions;b++) addEdge(a,b)
    const nextProject={...project,architecture:nodes,links,linkDetails:{}}
    setProject(nextProject);setSelectedId(ids[0]);setSelectedLinkIndex(null);setLinkMode(false);setLinkStartId(null);setCurrentNodeId(ids[0]);setDiscoveredNodeIds([ids[0]]);setNetActions(maxNetActions);setShowGenerator(false);setStatus(`СЕТЬ СГЕНЕРИРОВАНА: ${count} УЗЛОВ / ${links.length} СВЯЗЕЙ / ${branchCount} ПЕРЕХОДНЫХ УЗЛА / ГЛУБИНА ${depth}`)
    setZoom(100);requestAnimationFrame(()=>{if(canvasScrollRef.current){canvasScrollRef.current.scrollLeft=0;canvasScrollRef.current.scrollTop=0}})
  }
  const generateSubnet = () => {
    if (!project.architecture.length) { setStatus('СНАЧАЛА СОЗДАЙТЕ ОСНОВНУЮ СЕТЬ'); return }
    const name = window.prompt('Название подсети / новой вкладки', `${project.name} / SUBNET-${projectStore.projects.filter(p=>p.parentProjectId===project.id).length+1}`)
    if (!name?.trim()) return
    const count = Math.max(3, Math.min(60, Math.round(genNodeCount)))
    const depth = Math.max(2, Math.min(count, Math.round(genDepth)))
    const maxEdges = count * (count - 1) / 2
    const requestedEdges = Math.max(count - 1, Math.min(maxEdges, Math.round(genTransitions)))
    const subId = newId(), entryId = newId(), returnId = newId()
    const selectedBranch = project.architecture.find(n=>n.id===selectedId && n.kind==='branch' && !n.targetProjectId)
    const parentAnchor = selectedBranch || project.architecture.find(n=>n.id===selectedId) || [...project.architecture].sort((a,b)=>a.level-b.level)[0]
    const branchId = selectedBranch?.id || newId()
    const branchNode:NetNode = selectedBranch
      ? {...selectedBranch, name:selectedBranch.name || `Переход в подсеть: ${name.trim()}`, subtitle:`Уровень ${selectedBranch.level} · Внешняя подсеть`, hidden:true, targetProjectId:subId, targetNodeId:entryId, notes:`Переход во вкладку «${name.trim()}».`}
      : {id:branchId,kind:'branch',name:`Переход в подсеть: ${name.trim()}`,subtitle:`Уровень ${parentAnchor.level+1} · Внешняя подсеть`,level:parentAnchor.level+1,x:parentAnchor.x+220,y:parentAnchor.y+80,hidden:true,difficulty:'',notes:'Переход в отдельную подсеть. Целевая архитектура хранится в отдельной вкладке.',targetProjectId:subId,targetNodeId:entryId}
    const subNodes:NetNode[] = [{id:entryId,kind:'branch',name:'Возврат в родительскую сеть',subtitle:'Уровень 1 · Переход обратно',level:1,x:100,y:55,hidden:false,difficulty:'',notes:'Первый узел подсети. Используйте его, чтобы вернуться в родительскую сеть.',targetProjectId:project.id,targetNodeId:branchId}]
    const labels:Record<NodeKind,string[]>={password:['Пароль доступа'],file:['Архив подсети','Файл данных','Секретное досье'],control:['Контроль подсети','Управление системой'],ice:['Защитный ICE','ICE-перехватчик'],demon:['Демон подсети'],branch:['Переходный узел']}
    for(let i=1;i<count;i++) {
      const level=Math.min(depth,2+Math.floor((i-1)*(depth-1)/Math.max(1,count-2)))
      const r=Math.random(); let kind:NodeKind=r<.16?'ice':r<.21?'demon':r<.43?'file':r<.58?'control':'branch'
      if(i<=Math.max(0,Math.min(count-2,genBranchCount-1))) kind='branch'; else if(kind==='branch') kind='file'
      const fileLocked=kind==='file'&&Math.random()<({easy:.2,normal:.35,hard:.5,deadly:.65} as Record<string,number>)[genDifficulty];const fileDV=({easy:6,normal:8,hard:10,deadly:13} as Record<string,number>)[genDifficulty]+Math.floor(Math.random()*4);subNodes.push({id:newId(),kind,name:labels[kind][Math.floor(Math.random()*labels[kind].length)],subtitle:`Уровень ${level} · ${labelFor(kind)}`,level,x:100+((i-1)%4)*205,y:55+(level-1)*145,hidden:true,difficulty:fileLocked?`DV ${fileDV}`:kind==='ice'||kind==='demon'?`DV ${({easy:6,normal:8,hard:10,deadly:13} as Record<string,number>)[genDifficulty]}`:'',notes:`Сгенерированная подсеть «${name.trim()}».`,...(fileLocked?{passwordProtected:true,passwordDV:fileDV}:{}),...(kind==='ice'?{iceProfileId:catalogEntries.filter(e=>e.kind==='ice')[Math.floor(Math.random()*catalogEntries.filter(e=>e.kind==='ice').length)].id}:{})})
    }
    const subLinks:[string,string][]=[]
    const addSubLink=(a:string,b:string)=>{if(a!==b&&!subLinks.some(l=>(l[0]===a&&l[1]===b)||(l[0]===b&&l[1]===a)))subLinks.push([a,b])}
    for(let i=1;i<subNodes.length;i++) addSubLink(subNodes[i-1].id,subNodes[i].id)
    let guard=0
    while(subLinks.length<requestedEdges&&guard++<maxEdges*4){const a=Math.floor(Math.random()*subNodes.length),b=Math.floor(Math.random()*subNodes.length);addSubLink(subNodes[a].id,subNodes[b].id)}
    if(selectedBranch) {
      setProject(p=>({...p,architecture:p.architecture.map(n=>n.id===branchId?branchNode:n),links:p.links.some(l=>l.includes(branchId))?p.links:[...p.links,[parentAnchor.id,branchId]],linkDetails:{...(p.linkDetails||{})}}))
    } else {
      setProject(p=>({...p,architecture:[...p.architecture,branchNode],links:[...p.links,[parentAnchor.id,branchId]],linkDetails:{...(p.linkDetails||{})}}))
    }
    const subnet:Project={id:subId,name:name.trim(),architecture:subNodes,links:subLinks,linkDetails:{},workspace:'gm',parentProjectId:project.id,parentNodeId:branchId}
    setProjectStore(store=>({...store,projects:[...store.projects,subnet]}))
    setShowGenerator(false);setSelectedId(branchId)
    setStatus(`НОВАЯ ВКЛАДКА-ПОДСЕТЬ СОЗДАНА: ${name.trim()} · ПЕРЕХОД ${branchNode.name}`)
  }

  const startNetrun = () => {
    // A run spans the root architecture and every subnet. Never initialise a fresh
    // discovery map merely because the active tab changed to a child/parent project.
    const isSameRun = netrunStartedProjectId !== null && (
      project.id === netrunStartedProjectId ||
      !!project.parentProjectId ||
      visitedProjectIds.includes(project.id) ||
      Object.prototype.hasOwnProperty.call(discoveredNodesByProjectRef.current, project.id)
    )
    if(isSameRun){
      const known = discoveredNodesByProjectRef.current[project.id] || discoveredNodesByProject[project.id] || []
      setMode('player'); setDiscoveredNodeIds(known); setDiscoveredNodesByProject(discoveredNodesByProjectRef.current)
      setStatus('ВОЗВРАТ К ТЕКУЩЕМУ ПОГРУЖЕНИЮ — ПРОГРЕСС ВСЕХ СЕТЕЙ СОХРАНЁН'); return
    }
    const start=[...project.architecture].sort((a,b)=>a.level-b.level)[0]
    if(!start){setStatus('СНАЧАЛА СОЗДАЙТЕ ИЛИ ЗАГРУЗИТЕ СЕТЬ');return}
    const initialMap:Record<string,string[]> = {[project.id]:[start.id]}
    discoveredNodesByProjectRef.current=initialMap;setMode('player');setNetrunStartedProjectId(project.id);setCurrentNodeId('');setNetrunnerLevel(start.level);setDiscoveredNodeIds([start.id]);setDiscoveredNodesByProject(initialMap);setVisitedProjectIds([project.id]);setPendingMoveNodeId(null);setNetActions(maxNetActions);setSelectedId(start.id);setRollLog([]);setCombat({active:false,round:1,participants:[],turnIndex:0,log:[],nodeId:null});setRunnerHp(runnerMaxHp);setShowForcedDisconnect(false);setShowSuccessfulDisconnect(false);setRunDisconnected(false);setDefeatedHostiles([]);setInterfacePenalty(0);setStatus(`ЗАБЕГ НАЧАТ: ПРОЙДИТЕ ВХОД «${start.name}»`)
  }
  const finishNetrun = () => {
    if(mode!=='player') { setStatus('ЗАВЕРШИТЬ ПОГРУЖЕНИЕ МОЖНО ТОЛЬКО В РЕЖИМЕ НЕТРАННЕРА'); return }
    setShowForcedDisconnect(false)
    setShowSuccessfulDisconnect(true)
    setRunDisconnected(true)
    setNetrunStartedProjectId(null)
    setCurrentNodeId('')
    setPendingMoveNodeId(null)
    setDiscoveredNodeIds([])
    const clearedMap={...discoveredNodesByProjectRef.current,[project.id]:[]}
    discoveredNodesByProjectRef.current=clearedMap
    setDiscoveredNodesByProject(clearedMap)
    setNetActions(0)
    setCombat(c=>({...c,active:false,log:['Погружение завершено успешно: нетраннер отключился штатно.',...c.log].slice(0,12)}))
    setStatus('ПОГРУЖЕНИЕ УСПЕШНО ЗАВЕРШЕНО — СЕССИЯ ЗАКРЫТА')
  }

  const startCombat = (hostile:NetNode | null = null, addEnemyRunner = false) => {
    if (combat.active) { setStatus('БОЙ УЖЕ ИДЁТ'); return }
    const participants:Combatant[] = [{id:'runner',name:runnerName.trim()||'Нетраннер',kind:'runner',initiativeBonus:runnerReflex,initiative:null,hp:runnerHp,maxHp:runnerMaxHp,attackBonus:interfaceBonus,defenseDV:8}]
    let nodeId:string|null=null
    if(hostile && (hostile.kind==='ice'||hostile.kind==='demon')) {
      nodeId=hostile.id
      const source=catalogEntries.find(entry=>entry.id===hostile.iceProfileId)||catalogEntries.find(entry=>entry.name.toLowerCase()===hostile.name.toLowerCase())
      const attack=Number(source?.stats.match(/АТК\s*(\d+)/i)?.[1])||4
      const rez=Number(source?.stats.match(/РЕЗ\s*(\d+)/i)?.[1])||15
      participants.push({id:hostile.id,name:source?.name||hostile.name,kind:hostile.kind,initiativeBonus:4,initiative:null,hp:rez,maxHp:rez,attackBonus:attack,defenseDV:8,profileId:source?.id,effect:source?.effect})
    }
    if(addEnemyRunner) participants.push({id:newId(),name:enemyName.trim()||'Вражеский нетраннер',kind:'netrunner',initiativeBonus:enemyInit,initiative:null,hp:enemyHp,maxHp:enemyHp,attackBonus:0,defenseDV:0})
    if(participants.length<2){setStatus('НЕТ ПРОТИВНИКА ДЛЯ БОЯ');return}
    setCombat({active:true,round:1,participants,turnIndex:0,log:['БОЙ НАЧАТ. Сначала бросьте инициативу каждому участнику.'],nodeId})
    setStatus('БОЙ НАЧАТ — БРОСЬТЕ ИНИЦИАТИВУ')
  }
  const rollInitiative = () => {
    if(!combat.active)return
    const rolled=combat.participants.map(p=>({...p,initiative:Math.floor(Math.random()*10)+1+p.initiativeBonus}))
      .sort((a,b)=>(b.initiative||0)-(a.initiative||0))
    setCombat(c=>({...c,participants:rolled,turnIndex:0,log:[`ИНИЦИАТИВА: ${rolled.map(p=>`${p.name} ${p.initiative}`).join(' · ')}`,...c.log].slice(0,12)}))
    setStatus(`ИНИЦИАТИВА РАССЧИТАНА — ПЕРВЫЙ ХОД: ${rolled[0]?.name || '—'}`)
  }
  const currentCombatant = combat.participants[combat.turnIndex]
  const advanceCombatTurn = () => {
    if(!combat.active||!combat.participants.length)return
    if(combat.participants.some(p=>p.initiative===null)){setStatus('СНАЧАЛА РАССЧИТАЙТЕ ИНИЦИАТИВУ');return}
    const next=(combat.turnIndex+1)%combat.participants.length
    const round=combat.round+(next===0?1:0)
    setCombat(c=>({...c,turnIndex:next,round,log:[`Раунд ${round}: ходит ${c.participants[next]?.name||'участник'}`,...c.log].slice(0,12)})); if(combat.participants[next]?.id==='runner'){setNetActions(maxNetActions);setInstalledPrograms(items=>items.map(p=>({...p,activatedThisRound:false})))}
  }
  const attackInCombat = () => {
    if(!combat.active||!currentCombatant||currentCombatant.id!=='runner'){setStatus('СЕЙЧАС НЕ ХОД НЕТРАННЕРА');return}
    if(combat.participants.some(p=>p.initiative===null)){setStatus('СНАЧАЛА РАССЧИТАЙТЕ ИНИЦИАТИВУ');return}
    if(netActions<1){setStatus('НЕТ NET-ДЕЙСТВИЙ');return}
    const target=combat.participants.find(p=>p.id!=='runner'&&!p.defeated&&p.hp>0)
    if(!target){setCombat(c=>({...c,active:false}));return}
    if(target.kind==='netrunner'){
      const damage=Math.max(0,Math.floor(manualCombatDamage)); const hp=Math.max(0,target.hp-damage); const defeated=hp===0
      setCombat(c=>{const participants=c.participants.map(p=>p.id===target.id?{...p,hp,defeated}:p);return {...c,participants,log:[`АТАКА ПО ВРАЖЕСКОМУ НЕТРАННЕРУ: вручную заданный урон ${damage}. ${target.name}: ${hp}/${target.maxHp} HP${defeated?' — ПОБЕЖДЁН':''}`,...c.log].slice(0,12),active:participants.some(p=>p.id!=='runner'&&p.hp>0)}})
      setNetActions(n=>Math.max(0,n-1)); if(defeated)setStatus(`${target.name} побеждён`); return
    }
    const die=Math.floor(Math.random()*10)+1,total=die+interfaceBonus
    if(total>=target.defenseDV){const damage=Math.max(0,Math.floor(manualCombatDamage));const hp=Math.max(0,target.hp-damage);const defeated=hp===0
      setCombat(c=>{const participants=c.participants.map(p=>p.id===target.id?{...p,hp,defeated}:p);const advance=netActions<=1;const next=advance?(c.turnIndex+1)%participants.length:c.turnIndex;return {...c,participants,turnIndex:next,round:c.round+(advance&&next===0?1:0),log:[`Атака нетраннера: 1d10 (${die}) + Интерфейс ${interfaceBonus} = ${total} против DV ${target.defenseDV}; заданный урон ${damage}. ${target.name}: ${hp}/${target.maxHp} HP${defeated?' — ПОБЕЖДЁН':''}`,...c.log].slice(0,12),active:participants.some(p=>p.id!=='runner'&&p.hp>0)}})
      if(defeated&&combat.nodeId){setDefeatedHostiles(ids=>ids.includes(combat.nodeId!)?ids:[...ids,combat.nodeId!]);setStatus(`${target.name} побеждён`)}
    } else setCombat(c=>{const advance=netActions<=1;const next=advance?(c.turnIndex+1)%c.participants.length:c.turnIndex;return {...c,turnIndex:next,round:c.round+(advance&&next===0?1:0),log:[`Атака нетраннера: 1d10 (${die}) + Интерфейс ${interfaceBonus} = ${total}; промах по DV ${target.defenseDV}. Урон не нанесён.`,...c.log].slice(0,12)}})
    setNetActions(n=>Math.max(0,n-1)); setRunnerHp(combat.participants.find(p=>p.id==='runner')?.hp ?? runnerHp)
  }
  const hostileAction = () => {
    if(!combat.active||!currentCombatant||currentCombatant.id==='runner'){setStatus('СЕЙЧАС НЕ ХОД ПРОТИВНИКА');return}
    if(combat.participants.some(p=>p.initiative===null)){setStatus('СНАЧАЛА РАССЧИТАЙТЕ ИНИЦИАТИВУ');return}
    const runner=combat.participants.find(p=>p.id==='runner')
    if(currentCombatant.kind==='netrunner'){
      const damage=Math.max(0,Math.floor(manualCombatDamage)); const hp=Math.max(0,(runner?.hp||0)-damage); const next=(combat.turnIndex+1)%combat.participants.length
      setRunnerHp(hp); setCombat(c=>({...c,participants:c.participants.map(p=>p.id==='runner'?{...p,hp}:p),turnIndex:next,round:c.round+(next===0?1:0),log:[`${currentCombatant.name}: вручную заданный урон нетраннеру ${damage}. HP ${hp}/${runner?.maxHp||0}.`,...c.log].slice(0,12),active:hp>0}))
      if(hp===0){setStatus('HP ДОСТИГЛО НУЛЯ — ПРИНУДИТЕЛЬНОЕ ОТКЛЮЧЕНИЕ');setShowForcedDisconnect(true);setRunDisconnected(true);setCombat(c=>({...c,active:false}));setCurrentNodeId('');setNetActions(0);setNetrunStartedProjectId(null)} if(hp>0&&combat.participants[next]?.id==='runner')setNetActions(maxNetActions); return
    }
    if(currentCombatant.kind==='ice'){
      const profile=currentCombatant.profileId||''
      const rollDice=(count:number,sides:number)=>Array.from({length:count},()=>Math.floor(Math.random()*sides)+1).reduce((a,b)=>a+b,0)
      let damage=0; let note=''; let eject=false
      switch(profile){
        case 'ice-asp': note='Аспид атакует программы: отметьте уничтожение одной случайной программы вручную, поскольку инвентарь программ пока не ведётся.'; break
        case 'ice-giant': damage=rollDice(3,6); eject=true; note=`Великан наносит ${damage} урона мозгу и выбрасывает нетраннера из текущего забега.`; break
        case 'ice-hellhound': damage=rollDice(2,6); note=`Адская гончая наносит ${damage} урона мозгу.`; break
        case 'ice-kraken': damage=rollDice(3,6); note=`Кракен наносит ${damage} урона мозгу. Ограничение продвижения и безопасного отключения действует 2 хода; длительность пока отмечается в журнале.`; break
        case 'ice-lich': {const penalty=Math.floor(Math.random()*6)+1;setInterfacePenalty(v=>v+penalty);note=`Лич применяет психосоматический эффект: эффективный Интерфейс снижен на ${penalty} в текущем погружении. Длительность по карточке каталога — 1 час; таймер нужно отслеживать ведущему.`;break}
        case 'ice-raven': damage=rollDice(1,6); note=`Ворон отключает одну случайную активированную защитную программу и наносит ${damage} урона мозгу. Выбор программы отметьте вручную.`; break
        case 'ice-scorpion': {const penalty=Math.floor(Math.random()*6)+1;setInterfacePenalty(v=>v+penalty);note=`Скорпион применяет психосоматический эффект: эффективный Интерфейс снижен на ${penalty} в текущем погружении. Длительность по карточке каталога — 1 час; таймер нужно отслеживать ведущему.`;break}
        case 'ice-skunk': note='Скунс накладывает эффект на «Ускользнуть» (−2 по описанию каталога), пока эффект активен. Следующая попытка побега получит +2 к DV.';break
        case 'ice-wisp': damage=rollDice(1,6);setNetActions(v=>Math.max(2,v-1));note=`Висп наносит ${damage} урона мозгу и сокращает текущий запас NET-действий на 1 (минимум 2).`;break
        case 'ice-dragon': {const d=rollDice(6,6);note=`Дракон наносит ${d} урона программе. Выберите вручную программу с таким запасом прочности; если она деактивирована, отметьте её.`;break}
        case 'ice-assassin': {const d=rollDice(4,6);note=`Убийца наносит ${d} урона программе. Выберите вручную программу с таким запасом прочности; если она деактивирована, отметьте её.`;break}
        case 'ice-sabretooth': {const d=rollDice(6,6);note=`Саблезубый наносит ${d} урона программе. Выберите вручную программу с таким запасом прочности; если она деактивирована, отметьте её.`;break}
        default: damage=rollDice(1,6); note=`${currentCombatant.name} применяет базовую атаку: ${damage} урона.`
      }
      const rawDamage=damage; if(damage>0&&activeProgramIds.includes('armor'))damage=Math.max(0,damage-4); if(damage<rawDamage)note+=` «Доспех» уменьшает урон на 4 (${rawDamage} → ${damage}).`;
      const hp=Math.max(0,(runner?.hp||0)-damage);const next=(combat.turnIndex+1)%combat.participants.length
      setRunnerHp(hp);setCombat(c=>({...c,participants:c.participants.map(p=>p.id==='runner'?{...p,hp}:p),turnIndex:next,round:c.round+(next===0?1:0),log:[`${currentCombatant.name}: ${note}${damage?` HP нетраннера ${hp}/${runner?.maxHp||0}.`:''}`,...c.log].slice(0,12),active:hp>0&&!eject}))
      if(hp===0){setStatus('HP ДОСТИГЛО НУЛЯ — ПРИНУДИТЕЛЬНОЕ ОТКЛЮЧЕНИЕ');setShowForcedDisconnect(true);setRunDisconnected(true);setCombat(c=>({...c,active:false}));setCurrentNodeId('');setNetActions(0);setNetrunStartedProjectId(null)}
      else if(eject){setCurrentNodeId('');setRunDisconnected(true);setCombat(c=>({...c,active:false}));setNetActions(0);setNetrunStartedProjectId(null);setStatus('ВЕЛИКАН ВЫБРОСИЛ НЕТРАННЕРА ИЗ ЗАБЕГА')}
      if(hp>0&&!eject&&combat.participants[next]?.id==='runner')setNetActions(maxNetActions);return
    }
    const die=Math.floor(Math.random()*10)+1,total=die+currentCombatant.attackBonus
    if(total>=runner!.defenseDV){const damage=Math.floor(Math.random()*6)+1;const hp=Math.max(0,runner!.hp-damage)
      setRunnerHp(hp);setCombat(c=>{const participants=c.participants.map(p=>p.id==='runner'?{...p,hp}:p);const next=(c.turnIndex+1)%participants.length;return {...c,participants,turnIndex:next,round:c.round+(next===0?1:0),log:[`${currentCombatant.name} атакует: 1d10 (${die}) + ${currentCombatant.attackBonus} = ${total}; урон нетраннеру ${damage}. HP ${hp}/${runner!.maxHp}.`,...c.log].slice(0,12),active:hp>0}})
      if(hp===0){setStatus('HP ДОСТИГЛО НУЛЯ — ПРИНУДИТЕЛЬНОЕ ОТКЛЮЧЕНИЕ');setShowForcedDisconnect(true);setRunDisconnected(true);setCombat(c=>({...c,active:false}));setCurrentNodeId('');setNetActions(0);setNetrunStartedProjectId(null)} if(hp>0&&combat.participants[(combat.turnIndex+1)%combat.participants.length]?.id==='runner')setNetActions(maxNetActions)
    } else setCombat(c=>{const next=(c.turnIndex+1)%c.participants.length;return {...c,turnIndex:next,round:c.round+(next===0?1:0),log:[`${currentCombatant.name} атакует: 1d10 (${die}) + ${currentCombatant.attackBonus} = ${total}; промах по DV ${runner!.defenseDV}.`,...c.log].slice(0,12)}})
  }
  const fleeCombat = () => {
    if(!combat.active||netActions<1)return
    const die=Math.floor(Math.random()*10)+1,skunkPenalty=combat.participants.some(p=>p.kind==='ice'&&p.profileId==='ice-skunk')?2:0,effectiveInterface=Math.max(0,interfaceBonus-interfacePenalty),speedBonus=activeProgramIds.includes('speedy-gonzalvez')?2:0,total=die+effectiveInterface+speedBonus,success=total>=combatTargetDV+skunkPenalty
    setNetActions(n=>n-1);setCombat(c=>({...c,active:!success,log:[`Попытка отступления: 1d10 (${die}) + Интерфейс ${effectiveInterface}${speedBonus?` + «Быстрый Гонзалес» ${speedBonus}`:''} = ${total} против DV ${combatTargetDV+skunkPenalty} — ${success?'УСПЕХ':'ПРОВАЛ'}`,...c.log].slice(0,12)}))
    setStatus(success?'НЕТРАННЕР ОТОРВАЛСЯ ОТ ПРОТИВНИКА':'ОТСТУПЛЕНИЕ НЕ УДАЛОСЬ')
  }
  const moveNetrunner = (node:NetNode) => {
    if(mode!=='player') return
    if(freeView){setSelectedId(node.id);setStatus(`СВОБОДНЫЙ ПРОСМОТР: ${node.name} · ТЕКУЩАЯ ПОЗИЦИЯ НЕ ИЗМЕНЕНА`);return}
    if(runDisconnected){setStatus('ПОГРУЖЕНИЕ ЗАВЕРШЕНО: НЕТРАННЕР ОТКЛЮЧЁН');return}
    if(combat.active){setStatus('СНАЧАЛА ЗАВЕРШИТЕ БОЙ ИЛИ ОТОРВИТЕСЬ ОТ ПРОТИВНИКА');return}
    setPendingMoveNodeId(null)
    const nodeIsLocked=(n:NetNode)=>!n.passwordUnlocked&&(n.kind==='password'||(n.kind==='file'&&n.passwordProtected===true))
    const attemptNodeHack=(n:NetNode)=>{
      const dv=n.passwordDV||Number(n.difficulty.match(/DV\s*(\d+)/i)?.[1])||rollDV
      const die=Math.floor(Math.random()*10)+1
      const effectiveInterface=Math.max(0,interfaceBonus-interfacePenalty)
      const programBonus=activeProgramIds.includes('worm')?2:0
      const total=die+effectiveInterface+programBonus
      const success=total>=dv
      const message=`${n.kind==='password'?'Взлом пароля':'Взлом защищённого файла'} «${n.name}»: 1d10 (${die}) + Интерфейс ${effectiveInterface}${programBonus?` + «Червь» ${programBonus}`:''} = ${total} против DV ${dv} — ${success?'УСПЕХ':'ПРОВАЛ'}`
      setRollLog(log=>[message,...log].slice(0,8));setNetActions(n=>Math.max(0,n-1))
      if(success){setProject(p=>({...p,architecture:p.architecture.map(item=>item.id===n.id?{...item,passwordUnlocked:true}:item)}));setStatus(`ДОСТУП ОТКРЫТ: ${n.name}`)}
      else setStatus('ДОСТУП ЗАПРЕЩЁН: ПРОВЕРКА НЕ ПРОЙДЕНА')
      return success
    }
    if(!currentNodeId){
      const nextDiscovered=Array.from(new Set([...(discoveredNodesByProjectRef.current[project.id]||discoveredNodesByProject[project.id]||[]),...discoveredNodeIds,node.id]))
      discoveredNodesByProjectRef.current={...discoveredNodesByProjectRef.current,[project.id]:nextDiscovered}
      setCurrentNodeId(node.id);setDiscoveredNodeIds(nextDiscovered);setDiscoveredNodesByProject(discoveredNodesByProjectRef.current);setSelectedId(node.id)
      if(nodeIsLocked(node)){setStatus(`ВЫ ВОШЛИ В УЗЕЛ «${node.name}». Нажмите на него ещё раз или выберите «Бэкдор», чтобы потратить NET-действие на взлом.`)}
      else {setStatus(`ТЕКУЩИЙ УЗЕЛ: ${node.name}`);if((node.kind==='ice'||node.kind==='demon')&&!defeatedHostiles.includes(node.id))startCombat(node)}
      return
    }
    if(node.id===currentNodeId&&!node.targetProjectId){if(nodeIsLocked(node)){if(netActions<1){setStatus('НЕТ СЕТЕВЫХ ДЕЙСТВИЙ — НАЧНИТЕ СЛЕДУЮЩИЙ ХОД');return}attemptNodeHack(node)}else setStatus('ВЫ УЖЕ НАХОДИТЕСЬ В ЭТОМ УЗЛЕ');return}
    const currentNode=project.architecture.find(n=>n.id===currentNodeId)
    if(currentNode&&nodeIsLocked(currentNode)){setStatus(`СНАЧАЛА ВЗЛОМАЙТЕ ЗАЩИТУ УЗЛА «${currentNode.name}» — НАЖМИТЕ НА НЕГО ПОВТОРНО`);return}
    const connected=project.links.some(([a,b])=>(a===currentNodeId&&b===node.id)||(b===currentNodeId&&a===node.id))
    if(node.id!==currentNodeId&&!connected&&!node.targetProjectId){setStatus('ПЕРЕХОД НЕВОЗМОЖЕН: УЗЛЫ НЕ СОЕДИНЕНЫ');return}
    if(netActions<1){setStatus('НЕТ СЕТЕВЫХ ДЕЙСТВИЙ — НАЧНИТЕ СЛЕДУЮЩИЙ ХОД');return}

    // A subnet transition is first explored as an ordinary node. Only a second
    // activation while already standing on it actually changes networks.
    if(node.targetProjectId && currentNodeId && node.id!==currentNodeId){
      const nextDiscovered=Array.from(new Set([...(discoveredNodesByProjectRef.current[project.id]||[]),...discoveredNodeIds,node.id]))
      discoveredNodesByProjectRef.current={...discoveredNodesByProjectRef.current,[project.id]:nextDiscovered}
      setDiscoveredNodesByProject(discoveredNodesByProjectRef.current)
      setDiscoveredNodeIds(nextDiscovered);setCurrentNodeId(node.id);setNetrunnerLevel(node.level);setSelectedId(node.id);setNetActions(n=>Math.max(0,n-1))
      setStatus(`УЗЕЛ ПЕРЕХОДА ОБНАРУЖЕН: ${node.name}. Вы находитесь у перехода — нажмите на этот узел ещё раз, чтобы войти в подсеть.`)
      return
    }
    if(node.targetProjectId){
      const destination=projectStore.projects.find(p=>p.id===node.targetProjectId)
      const destinationNode=destination?.architecture.find(n=>n.id===node.targetNodeId)
      if(!destination||!destinationNode){setStatus('ПЕРЕХОД В ПОДСЕТЬ НЕВОЗМОЖЕН: ЦЕЛЕВАЯ СЕТЬ НЕ НАЙДЕНА');return}
      const isReturn=destination.parentProjectId!==project.id
      const transitionQuestion=isReturn?`Вернуться в сеть «${destination.name}»? Текущее положение в подсети будет сохранено.`:`Перейти в сеть «${destination.name}»? Текущее положение в исходной сети будет сохранено.`
      if(!window.confirm(transitionQuestion)){setStatus('ПЕРЕХОД ОТМЕНЁН — ТЕКУЩЕЕ ПОЛОЖЕНИЕ СОХРАНЕНО');return}
      const sourceDiscovered=Array.from(new Set([...(discoveredNodesByProjectRef.current[project.id]||[]),...discoveredNodeIds,node.id]))
      const destinationDiscovered=Array.from(new Set([...(discoveredNodesByProjectRef.current[destination.id]||discoveredNodesByProject[destination.id]||[]),destinationNode.id]))
      discoveredNodesByProjectRef.current={...discoveredNodesByProjectRef.current,[project.id]:sourceDiscovered,[destination.id]:destinationDiscovered}
      setDiscoveredNodesByProject(discoveredNodesByProjectRef.current);setDiscoveredNodeIds(destinationDiscovered);setVisitedProjectIds(ids=>ids.includes(destination.id)?ids:[...ids,destination.id]);setProjectStore(store=>({...store,activeId:destination.id}));setSelectedId(destinationNode.id);setSelectedLinkIndex(null);setLinkMode(false);setLinkStartId(null);setNetrunnerLevel(destinationNode.level);setDefeatedHostiles([]);setCombat({active:false,round:1,participants:[],turnIndex:0,log:[],nodeId:null});setPendingMoveNodeId(null)
      if(destination.parentProjectId===project.id){setCurrentNodeId(destinationNode.id);setNetrunnerLevel(destinationNode.level);setStatus(`ПЕРЕХОД В ПОДСЕТЬ: ${destination.name} · ПРОГРЕСС СОХРАНЁН · 1 NET-ДЕЙСТВИЕ ИЗРАСХОДОВАНО`)}
      else {setCurrentNodeId(destinationNode.id);setStatus(`ВОЗВРАТ В СЕТЬ: ${destination.name} · ПРОГРЕСС ВОССТАНОВЛЕН · 1 NET-ДЕЙСТВИЕ ИЗРАСХОДОВАНО`)}
      return
    }
    const isLocked = nodeIsLocked(node)
    if(isLocked){
      const nextDiscovered=Array.from(new Set([...(discoveredNodesByProjectRef.current[project.id]||[]),...discoveredNodeIds,node.id]))
      discoveredNodesByProjectRef.current={...discoveredNodesByProjectRef.current,[project.id]:nextDiscovered}
      setDiscoveredNodeIds(nextDiscovered);setDiscoveredNodesByProject(discoveredNodesByProjectRef.current);setCurrentNodeId(node.id);setNetrunnerLevel(node.level);setSelectedId(node.id)
      setStatus(`ВЫ ВОШЛИ В ЗАЩИЩЁННЫЙ УЗЕЛ «${node.name}». Нажмите на него ещё раз, чтобы взломать защиту.`)
      return
    }
    const nextDiscovered=Array.from(new Set([...(discoveredNodesByProjectRef.current[project.id]||discoveredNodesByProject[project.id]||[]),...discoveredNodeIds,node.id]))
    discoveredNodesByProjectRef.current={...discoveredNodesByProjectRef.current,[project.id]:nextDiscovered}
    setCurrentNodeId(node.id);setNetrunnerLevel(node.level);setSelectedId(node.id);setDiscoveredNodeIds(nextDiscovered);setDiscoveredNodesByProject(discoveredNodesByProjectRef.current);setStatus(`ПЕРЕХОД ВЫПОЛНЕН: ${node.hidden?'НЕИЗВЕСТНЫЙ УЗЕЛ РАСКРЫТ':node.name}`)
    if((node.kind==='ice'||node.kind==='demon')&&!defeatedHostiles.includes(node.id)) startCombat(node)
  }
  const rollInterface = () => {
    if(mode!=='player') { setStatus('СЕТЕВЫЕ ДЕЙСТВИЯ ДОСТУПНЫ В РЕЖИМЕ НЕТРАННЕРА'); return }
    if(runDisconnected) { setStatus('ПОГРУЖЕНИЕ ЗАВЕРШЕНО: ПОДКЛЮЧИТЕСЬ ЗАНОВО'); return }
    if(interfaceAbility==='backdoor') {
      const target=project.architecture.find(n=>n.id===currentNodeId)
      if(!target || !(target.kind==='password'||(target.kind==='file'&&target.passwordProtected)) || target.passwordUnlocked) { setStatus('БЭКДОР: ВСТАНЬТЕ НА ЗАПАРОЛЕННЫЙ УЗЕЛ, КОТОРЫЙ ЕЩЁ НЕ ОТКРЫТ'); return }
      moveNetrunner(target); return
    }
    if(netActions<1) { setStatus('НЕТ NET-ДЕЙСТВИЙ — НАЧНИТЕ СЛЕДУЮЩИЙ ХОД'); return }
    const die=Math.floor(Math.random()*10)+1
    const bonus=(interfaceAbility==='cloak'&&activeProgramIds.includes('eraser')?2:0)+(interfaceAbility==='pathfinder'&&activeProgramIds.includes('see-ya')?2:0)+(interfaceAbility==='backdoor'&&activeProgramIds.includes('worm')?2:0)
    const effectiveInterface=Math.max(0,interfaceBonus-interfacePenalty)
    const total=die+effectiveInterface+bonus
    const targetNode=project.architecture.find(n=>n.id===currentNodeId)
    const dv=interfaceAbility==='control' ? (targetNode?.passwordDV||Number(targetNode?.difficulty.match(/DV\s*(\d+)/i)?.[1])||rollDV) : rollDV
    const success=total>=dv
    const labels:Record<string,string>={general:'общая проверка',cloak:'Плащ',pathfinder:'Первопроходец',control:'Контроль',eyedee:'Идентификация',virus:'Вирус'}
    const message=`Проверка «${labels[interfaceAbility]||'Интерфейс'}»: 1d10 (${die}) + Интерфейс ${effectiveInterface}${bonus?` + бонус активной программы ${bonus}`:''} = ${total}${['cloak','pathfinder','control','eyedee','virus'].includes(interfaceAbility)?` против DV ${dv}`:''} — ${success?'УСПЕХ':'ПРОВАЛ'}`
    setNetActions(n=>Math.max(0,n-1));setRollLog(log=>[message,...log].slice(0,8));setStatus(message)
    if(!success) return
    if(interfaceAbility==='cloak') { setCloakDV(total); setStatus(`${message}. DV обнаружения ваших следов теперь ${total}.`) }
    if(interfaceAbility==='control') {
      if(targetNode?.kind!=='control') { setStatus(`${message}. Для «Контроля» нужно находиться в узле управления.`); return }
      setControlledNodeIds(ids=>ids.includes(targetNode.id)?ids:[...ids,targetNode.id]);setStatus(`${message}. Узел управления «${targetNode.name}» захвачен; каждое управляемое устройство требует отдельного NET-действия.`)
    }
    if(interfaceAbility==='eyedee') {
      if(targetNode?.kind!=='file') { setStatus(`${message}. «Идентификация» применяется к найденному файлу.`); return }
      setIdentifiedFileIds(ids=>ids.includes(targetNode.id)?ids:[...ids,targetNode.id]);setStatus(`${message}. Файл «${targetNode.name}» идентифицирован. Описание ведущего: ${targetNode.notes||'описание не задано'}`)
    }
    if(interfaceAbility==='pathfinder') {
      const ordered=[...project.architecture].sort((a,b)=>a.level-b.level)
      // Pathfinder reveals the architecture only as far as the first unopened Password.
      // A high roll does not make the Password disappear or expose the whole network.
      const blockers=ordered.filter(n=>(n.kind==='password'||(n.kind==='file'&&n.passwordProtected===true))&&!n.passwordUnlocked)
      const limitLevel=blockers.length?Math.min(...blockers.map(n=>n.level)):Math.min(...ordered.map(n=>n.level),netrunnerLevel+1)
      const revealed=ordered.filter(n=>n.level<=limitLevel).map(n=>n.id)
      const next=Array.from(new Set([...(discoveredNodesByProjectRef.current[project.id]||discoveredNodeIds),...revealed]))
      discoveredNodesByProjectRef.current={...discoveredNodesByProjectRef.current,[project.id]:next};setDiscoveredNodeIds(next);setDiscoveredNodesByProject(discoveredNodesByProjectRef.current)
      setStatus(`${message}. Раскрыто узлов до первой непройденной преграды: ${revealed.length}. DV узлов не раскрывается.`)
    }
    if(interfaceAbility==='virus') {
      const lowest=Math.max(...project.architecture.map(n=>n.level),1)
      if(!targetNode || targetNode.level!==lowest) { setStatus(`${message}. Вирус можно установить только на нижнем уровне архитектуры.`); return }
      const note=`ВИРУС (${virusPower} NET-действия): ${virusNote} · установлен ${new Date().toLocaleString()}`
      setProject(p=>({...p,architecture:p.architecture.map(n=>n.id===targetNode.id?{...n,notes:`${n.notes}\n${note}`}:n)}));setStatus(`${message}. Вирус оставлен на нижнем уровне; заметка сохранена в узле.`)
    }
  }

  const controlDeviceAction = () => {
    if(mode!=='player'||!currentNodeId||!controlledNodeIds.includes(currentNodeId)){setStatus('СНАЧАЛА УСПЕШНО ПРИМЕНИТЕ «КОНТРОЛЬ» В УЗЛЕ УПРАВЛЕНИЯ');return}
    if(netActions<1){setStatus('НЕТ NET-ДЕЙСТВИЙ ДЛЯ УПРАВЛЕНИЯ УСТРОЙСТВОМ');return}
    const device=controlDeviceName.trim()||'Устройство узла'
    setNetActions(n=>Math.max(0,n-1));setControlledDevices(items=>[`${project.architecture.find(n=>n.id===currentNodeId)?.name||'Узел'} → ${device}`,...items].slice(0,12))
    const message=`КОНТРОЛЬ УСТРОЙСТВА: «${device}» в узле «${project.architecture.find(n=>n.id===currentNodeId)?.name||'узел'}» активирован/изменён вручную по решению ведущего · потрачено 1 NET-действие.`
    setRollLog(log=>[message,...log].slice(0,8));setStatus(message)
  }
  const copyCurrentFile = () => {
    const file=project.architecture.find(n=>n.id===currentNodeId)
    if(!file||file.kind!=='file'){setStatus('КОПИРОВАТЬ МОЖНО ТОЛЬКО ФАЙЛ В ТЕКУЩЕМ УЗЛЕ');return}
    if(file.passwordProtected&&!file.passwordUnlocked){setStatus('ФАЙЛ ЗАЩИЩЁН: СНАЧАЛА ВЗЛОМАЙТЕ ЕГО ЧЕРЕЗ «БЭКДОР»');return}
    setCopiedFileIds(ids=>ids.includes(file.id)?ids:[...ids,file.id]);setStatus(`КОПИЯ ФАЙЛА «${file.name}» СОХРАНЕНА В КИБЕРДЕКУ · NET-ДЕЙСТВИЕ НЕ ТРЕБУЕТСЯ`)
    setRollLog(log=>[`КОПИЯ ФАЙЛА «${file.name}» СОХРАНЕНА (бесплатное действие).`,...log].slice(0,8))
  }

  const scanAccessPoints = () => {
    if(mode==='player' && netrunStartedProjectId!==null && !runDisconnected) { setStatus('СКАНЕР — МЯСНОЕ ДЕЙСТВИЕ В РЕАЛЬНОМ МИРЕ: СНАЧАЛА ЗАВЕРШИТЕ ИЛИ ПРИОСТАНОВИТЕ NET-ЗАБЕГ'); return }
    const die=Math.floor(Math.random()*10)+1, total=die+interfaceBonus
    const count=total>=20?4:total>=15?3:total>=10?2:1
    const message=`СКАНЕР (МЯСНОЕ ДЕЙСТВИЕ): 1d10 (${die}) + бонус сканирования ${interfaceBonus} = ${total}. Найдено точек доступа: ${count} (примерная оценка прототипа; DV задаёт ведущий).`
    setScannerResult(message);setRollLog(log=>[message,...log].slice(0,8));setStatus(message)
  }

  const zapAction = () => {
    if(mode!=='player'||!combat.active||currentCombatant?.id!=='runner'){setStatus('«РАЗРЯД» доступен в свой ход во время NET-боя');return}
    if(netActions<1){setStatus('НЕТ NET-ДЕЙСТВИЙ ДЛЯ «РАЗРЯДА»');return}
    const target=combat.participants.find(p=>p.id!== 'runner' && !p.defeated && p.hp>0)
    if(!target){setStatus('НЕТ ЦЕЛИ ДЛЯ «РАЗРЯДА»');return}
    const die=Math.floor(Math.random()*10)+1, total=die+interfaceBonus-interfacePenalty, success=total>=target.defenseDV
    const damage=success?Math.floor(Math.random()*6)+1:0
    setNetActions(n=>Math.max(0,n-1))
    setCombat(c=>{const participants=c.participants.map(p=>p.id===target.id?{...p,hp:Math.max(0,p.hp-damage),defeated:p.hp-damage<=0}:p);return {...c,participants,active:participants.some(p=>p.id!=='runner'&&p.hp>0),log:[`«РАЗРЯД» против ${target.name}: 1d10 (${die}) + Интерфейс ${interfaceBonus-interfacePenalty} = ${total} против DV ${target.defenseDV}; ${success?`успех, ${damage} урона REZ/HP`:'промах'}.`,...c.log].slice(0,12)}})
    setStatus(success?`«РАЗРЯД»: ${target.name} получает ${damage} урона REZ/HP.`:`«РАЗРЯД»: промах по ${target.name}.`)
  }

  const slideAction = () => {
    if(mode!=='player'||!combat.active||!combat.participants.some(p=>p.kind==='ice'&&!p.defeated)){setStatus('«УСКОЛЬЗНУТЬ» можно применить в бою с Чёрным ЛЬДОМ');return}
    if(netActions<1){setStatus('НЕТ NET-ДЕЙСТВИЙ ДЛЯ «УСКОЛЬЗНУТЬ»');return}
    const ice=combat.participants.find(p=>p.kind==='ice'&&!p.defeated&&p.hp>0)
    const source=catalogEntries.find(e=>e.id===ice?.profileId)
    const perception=Number(source?.stats.match(/ВСП\s*(\d+)/i)?.[1])||4
    const die=Math.floor(Math.random()*10)+1, total=die+interfaceBonus-interfacePenalty, iceRoll=Math.floor(Math.random()*10)+1+perception, success=total>iceRoll
    if(!success){setNetActions(n=>Math.max(0,n-1));setStatus(`«УСКОЛЬЗНУТЬ»: ${total} не превысило ВСП Чёрного ЛЬДА + 1d10 (${iceRoll}); действие потрачено.`);setRollLog(log=>[`«УСКОЛЬЗНУТЬ»: ${total} против ${iceRoll} — провал`,...log].slice(0,8));return}
    const current=project.architecture.find(n=>n.id===currentNodeId), neighbors=project.links.filter(l=>l.includes(currentNodeId)).map(l=>project.architecture.find(n=>n.id===(l[0]===currentNodeId?l[1]:l[0]))).filter((n):n is NetNode=>!!n&&!((n.kind==='password'||(n.kind==='file'&&n.passwordProtected))&&!n.passwordUnlocked))
    if(!neighbors.length){setNetActions(n=>Math.max(0,n-1));setStatus('«УСКОЛЬЗНУТЬ» удалось, но соседний уровень заблокирован паролем/преградой.');return}
    const dest=neighbors[0];setCurrentNodeId(dest.id);setSelectedId(dest.id);setNetrunnerLevel(dest.level);setNetActions(n=>Math.max(0,n-1));setCombat(c=>({...c,active:false,log:[`«УСКОЛЬЗНУТЬ»: ${total} против ВСП Чёрного ЛЬДА + 1d10 (${iceRoll}) — успех; переход на уровень ${dest.level}.`,...c.log].slice(0,12)}));setStatus(`«УСКОЛЬЗНУТЬ»: успешно перешли на уровень ${dest.level}.`)
  }
  const rollFreeDice = () => {
    const die=Math.floor(Math.random()*diceSides)+1
    const message=`Свободный бросок: 1d${diceSides} = ${die}`
    setRollLog(log=>[message,...log].slice(0,8));setStatus(message)
  }
  const installCyberdeckProgram = (programId:string) => {
    if(installedPrograms.some(p=>p.id===programId)){setStatus('ПРОГРАММА УЖЕ УСТАНОВЛЕНА');return}
    if(installedSlotCount>=deckSlots){setStatus(`НЕТ СВОБОДНЫХ СЛОТОВ: ${installedSlotCount}/${deckSlots}`);return}
    const program=cyberdeckPrograms.find(p=>p.id===programId);if(!program)return
    setInstalledPrograms(items=>[...items,{id:programId,active:false,activatedThisRound:false}]);setStatus(`УСТАНОВЛЕНА ПРОГРАММА «${program.name}» · 1 СЛОТ · 1 ЧАС ИГРОВОГО ВРЕМЕНИ (изменение деки в активном забеге учитывайте как паузу ведущего)`)
  }
  const uninstallCyberdeckProgram = (programId:string) => {
    const program=cyberdeckPrograms.find(p=>p.id===programId);if(!program)return
    setInstalledPrograms(items=>items.filter(p=>p.id!==programId));setStatus(`ПРОГРАММА «${program.name}» СНЯТА · 1 ЧАС ИГРОВОГО ВРЕМЕНИ (изменение деки в активном забеге учитывайте как паузу ведущего)`)
  }
  const toggleCyberdeckProgram = (programId:string) => {
    const item=installedPrograms.find(p=>p.id===programId);const program=cyberdeckPrograms.find(p=>p.id===programId);if(!item||!program)return
    if(mode!=='player'){setStatus('АКТИВАЦИЯ ПРОГРАММ ДОСТУПНА В РЕЖИМЕ НЕТРАННЕРА');return}
    if(netActions<1){setStatus('НЕТ NET-ДЕЙСТВИЙ ДЛЯ АКТИВАЦИИ / ДЕАКТИВАЦИИ');return}
    if(!item.active && item.activatedThisRound){setStatus(`«${program.name}» УЖЕ АКТИВИРОВАЛАСЬ В ЭТОМ РАУНДЕ`);return}
    if(!item.active && ['armor','flak','shield'].includes(programId) && item.activatedThisRound){setStatus(`«${program.name}» уже использована в этом подключении`);return}
    setInstalledPrograms(items=>items.map(p=>p.id===programId?{...p,active:!p.active,activatedThisRound:!p.active?true:p.activatedThisRound}:p))
    setNetActions(n=>Math.max(0,n-1));setRollLog(log=>[`${item.active?'ДЕАКТИВАЦИЯ':'АКТИВАЦИЯ'} ПРОГРАММЫ «${program.name}» · потрачено 1 NET-действие`,...log].slice(0,8));setStatus(`${item.active?'ДЕАКТИВИРОВАНА':'АКТИВИРОВАНА'} ПРОГРАММА «${program.name}»`)
  }

  const nextNetTurn = () => {if(combat.active){setStatus('В БОЮ ДЕЙСТВИЯ ВОССТАНАВЛИВАЮТСЯ В НАЧАЛЕ ХОДА НЕТРАННЕРА');return}setNetActions(maxNetActions);setInstalledPrograms(items=>items.map(p=>({...p,activatedThisRound:false})));setRollLog(log=>[`--- НАЧАЛО НОВОГО ХОДА: ${maxNetActions} СЕТЕВЫХ ДЕЙСТВИЯ ---`,...log].slice(0,8));setStatus('НАЧАЛСЯ НОВЫЙ ХОД НЕТРАННЕРА')}

  const resetProject = () => {
    const name = window.prompt('Название новой сети / проекта', `NET-RRUN-${String(projectStore.projects.length+1).padStart(2,'0')}`)
    if (!name?.trim()) return
    const next = makeProject(name.trim())
    setProjectStore(store=>({activeId:next.id,projects:[...store.projects,next]}))
    setSelectedId(''); setSelectedLinkIndex(null); setLinkMode(false); setLinkStartId(null); setStatus('СОЗДАН ОТДЕЛЬНЫЙ ПРОЕКТ')
  }
  const switchProject = (id:string) => {
    const next = projectStore.projects.find(p=>p.id===id)
    if (!next || next.workspace==='player' || /— Погружение$/.test(next.name)) return
    setProjectStore(store=>({...store,activeId:id})); setSelectedId(next.architecture[0]?.id || ''); setCombat({active:false,round:1,participants:[],turnIndex:0,log:[],nodeId:null}); setCurrentNodeId(''); setDefeatedHostiles([]); setSelectedLinkIndex(null); setLinkMode(false); setLinkStartId(null); setStatus(`ОТКРЫТ ПРОЕКТ: ${next.name}`)
  }
  const renameProject = () => {
    const name = window.prompt('Новое название проекта', project.name)
    if (name?.trim()) { setProject(p=>({...p,name:name.trim()})); setStatus('НАЗВАНИЕ ПРОЕКТА ИЗМЕНЕНО') }
  }
  const deleteProject = () => {
    if (projectStore.projects.length <= 1) { setStatus('НЕЛЬЗЯ УДАЛИТЬ ПОСЛЕДНИЙ ПРОЕКТ'); return }
    if (!window.confirm(`Удалить проект «${project.name}»?`)) return
    const remaining = projectStore.projects.filter(p=>p.id!==project.id)
    setProjectStore({activeId:remaining[0].id,projects:remaining}); setSelectedId(remaining[0].architecture[0]?.id || ''); setStatus('ПРОЕКТ УДАЛЁН')
  }
  const startDrag = (e:React.MouseEvent, node:NetNode) => {
    if(mode==='player' || linkMode) return
    e.stopPropagation()
    const rect=canvasRef.current?.getBoundingClientRect()
    if(!rect) return
    const scale=zoom/100
    dragOriginRef.current={left:rect.left,top:rect.top,scale}
    dragRef.current={id:node.id,dx:(e.clientX-rect.left)/scale-node.x,dy:(e.clientY-rect.top)/scale-node.y}
    setSelectedId(node.id)
  }
  const startPan = (e:React.MouseEvent) => {
    if (e.button !== 0 || !canvasScrollRef.current) return
    const target = e.target as HTMLElement
    if (target.closest('.node-card, .link-path, .link-hit-area')) return
    const viewport=canvasScrollRef.current
    panRef.current={x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop}
  }
  const onCanvasMove = (e:React.MouseEvent | MouseEvent) => {
    if (dragRef.current && dragOriginRef.current) {
      const origin=dragOriginRef.current, scale=origin.scale
      updateNode(dragRef.current.id,{x:Math.max(12,(e.clientX-origin.left)/scale-dragRef.current.dx),y:Math.max(12,(e.clientY-origin.top)/scale-dragRef.current.dy)})
    } else if (panRef.current && canvasScrollRef.current) {
      canvasScrollRef.current.scrollLeft=panRef.current.left-(e.clientX-panRef.current.x)
      canvasScrollRef.current.scrollTop=panRef.current.top-(e.clientY-panRef.current.y)
    }
  }
  const endDrag = () => { dragRef.current=null; panRef.current=null; dragOriginRef.current=null }
  useEffect(() => {
    const move=(e:MouseEvent)=>{ if(dragRef.current||panRef.current) onCanvasMove(e) }
    const up=()=>endDrag()
    window.addEventListener('mousemove',move); window.addEventListener('mouseup',up)
    return ()=>{window.removeEventListener('mousemove',move);window.removeEventListener('mouseup',up)}
  })
  const handleNodeClick = (node:NetNode) => {
    setSelectedId(node.id)
    setSelectedLinkIndex(null)
    if (!linkMode || mode !== 'gm') return
    if (!linkStartId) { setLinkStartId(node.id); setStatus('ВЫБЕРИТЕ ВТОРОЙ УЗЕЛ ДЛЯ СВЯЗИ'); return }
    if (linkStartId === node.id) { setStatus('ВЫБЕРИТЕ ДРУГОЙ УЗЕЛ'); return }
    const exists=project.links.some(([a,b])=>(a===linkStartId&&b===node.id)||(a===node.id&&b===linkStartId))
    if (exists) setStatus('ТАКАЯ СВЯЗЬ УЖЕ СУЩЕСТВУЕТ')
    else { setProject(p=>({...p,links:[...p.links,[linkStartId,node.id]]})); setSelectedLinkIndex(null); setStatus('СВЯЗЬ СОЗДАНА') }
    setLinkMode(false); setLinkStartId(null)
  }
  const addLink = () => {
    if (mode !== 'gm') return
    setSelectedLinkIndex(null)
    setLinkStartId(null)
    setLinkMode(v=>!v)
    setStatus(linkMode ? 'РЕЖИМ СОЕДИНЕНИЯ ОТМЕНЁН' : 'РЕЖИМ СОЕДИНЕНИЯ: ВЫБЕРИТЕ ПЕРВЫЙ УЗЕЛ')
  }
  const deleteSelectedLink = () => {
    if (selectedLinkIndex === null) return
    setProject(p=>({...p,links:p.links.filter((_,i)=>i!==selectedLinkIndex)}))
    setSelectedLinkIndex(null); setStatus('СВЯЗЬ УДАЛЕНА')
  }
  const changeZoom = (next:number, anchor?:{x:number;y:number}) => {
    const viewport=canvasScrollRef.current
    if (!viewport) { setZoom(next); return }
    const oldScale=zoom/100, newScale=next/100
    const ax=anchor?.x ?? viewport.clientWidth/2, ay=anchor?.y ?? viewport.clientHeight/2
    const worldX=(viewport.scrollLeft+ax)/oldScale, worldY=(viewport.scrollTop+ay)/oldScale
    setZoom(next)
    requestAnimationFrame(()=>{ if(canvasScrollRef.current){canvasScrollRef.current.scrollLeft=worldX*newScale-ax;canvasScrollRef.current.scrollTop=worldY*newScale-ay} })
  }
  const playerMapNodes = mode==='player' ? (freeView ? project.architecture : project.architecture.filter(n=>discoveredNodeIds.includes(n.id) || (currentNodeId && project.links.some(([a,b])=>(a===currentNodeId&&b===n.id)||(b===currentNodeId&&a===n.id))))) : project.architecture
  const shownNodeName = (n:NetNode) => mode==='player' && n.hidden && !discoveredNodeIds.includes(n.id) ? 'НЕИЗВЕСТНЫЙ УЗЕЛ' : n.name
  const rootProjectId = (candidate:Project) => {
    let current=candidate, guard=0
    while(current.parentProjectId && guard++<30) {
      const parent=projectStore.projects.find(p=>p.id===current.parentProjectId)
      if(!parent) break
      current=parent
    }
    return current.id
  }
  const relatedProjects = projectStore.projects.filter(p=>rootProjectId(p)===rootProjectId(project))
  const knownNetworkIds = mode==='player' ? new Set([project.id,...visitedProjectIds,...project.architecture.filter(n=>discoveredNodeIds.includes(n.id)&&n.targetProjectId).map(n=>n.targetProjectId as string)]) : new Set(relatedProjects.map(p=>p.id))
  const visibleNetworkTabs = relatedProjects.filter(p=>knownNetworkIds.has(p.id))
  const activateNetworkTab = (target:Project) => {
    if(target.id===project.id) return
    if(mode==='gm') {
      setProjectStore(store=>({...store,activeId:target.id})); setSelectedId(target.architecture[0]?.id||''); setSelectedLinkIndex(null); setStatus(`ВКЛАДКА ОТКРЫТА: ${target.name}`); return
    }
    setStatus(`СЕТЬ «${target.name}» УЖЕ ИЗВЕСТНА. Для перемещения используйте сам узел перехода на схеме; вкладка не переносит нетраннера.`)
  }
  const iconFor = (kind:NodeKind) => kinds.find(k=>k.kind===kind)?.icon || Network
  const labelFor = (kind:NodeKind) => kinds.find(k=>k.kind===kind)?.label || kind

  return <div className={`app-shell ${showForcedDisconnect ? 'forced-disconnect' : ''}`}>
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark"><Network size={22}/><span className="brand-dot"/></div>
        <div><div className="brand-name">NET<span>-</span>RRUN</div><div className="brand-sub">CYBERPUNK RED TOOLKIT <i>v0.9.22</i></div></div>
      </div>
      {mode==='gm' ? <div className="project-title"><span className="live-dot"/><div><small>ПРОЕКТ ВЕДУЩЕГО</small><select aria-label="Выбрать проект" value={project.id} onChange={e=>switchProject(e.target.value)}>{projectStore.projects.filter(p=>p.workspace!=='player' && !/— Погружение$/.test(p.name)).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div><button className="project-rename" title="Переименовать проект" onClick={renameProject}><Settings2 size={14}/></button></div> : <div className="project-title player-project-title"><span className="live-dot"/><div><small>ОТДЕЛЬНОЕ ПОГРУЖЕНИЕ</small><strong>{project.name}</strong></div></div>}
      <div className="top-actions">
        <button className="icon-button" title="Управление программами кибердеки" onClick={()=>setShowDeckManager(true)}><Database size={16}/></button>
        {mode==='gm' ? <><button className="icon-button" title="Создать отдельный проект" onClick={resetProject}><FilePlus2 size={16}/></button><button className="icon-button" title="Удалить текущий проект" onClick={deleteProject}><Trash2 size={15}/></button>
        <label className="icon-button" title="Импортировать JSON как новый проект ведущего"><FolderOpen size={16}/><input type="file" accept=".json,application/json" hidden onChange={e=>{loadProject(e.target.files?.[0],'gm');e.currentTarget.value=''}}/></label>
        <button className="icon-button" title="Экспорт проекта ведущего (JSON)" onClick={saveProject}><Save size={16}/></button><button className="icon-button" title="Экспорт всей сети для отдельного погружения" onClick={exportPlayerView}><ScanEye size={16}/></button></> : <label className="icon-button" title="Загрузить JSON как отдельное погружение нетраннера"><ScanEye size={16}/><input type="file" accept=".json,application/json" hidden onChange={e=>{loadProject(e.target.files?.[0],'player');e.currentTarget.value=''}}/></label>}
        <span className="top-separator"/><button className="icon-button help-button" title="Справка" onClick={()=>setShowHelp(v=>!v)}><CircleHelp size={17}/></button>
      </div>
    </header>

    <div className="mode-strip">
      <div className="breadcrumb"><span>ПРОЕКТЫ</span><ChevronRight size={13}/><span>АРХИТЕКТУРА СЕТИ</span><ChevronRight size={13}/><b>РЕДАКТОР</b></div>
      <div className="mode-switch">
        {isIsolatedPlayerProject ? <><span className="mode-label">РЕЖИМ:</span><button className={mode==='player'?'active player':''} disabled><ScanEye size={14}/> НЕТРАННЕР</button><button onClick={()=>{setFreeView(false);setShowForcedDisconnect(false);setShowSuccessfulDisconnect(false);setRunDisconnected(false);setMode('gm');setNetrunStartedProjectId(null);if(returnToGmProjectId){const back=projectStore.projects.find(p=>p.id===returnToGmProjectId);if(back){setProjectStore(store=>({...store,activeId:back.id}));setSelectedId(back.architecture[0]?.id||'')}}else{setProjectStore(store=>({...store,projects:store.projects.map(p=>p.id===project.id?{...p,workspace:'gm',name:p.name.replace(/\s+—\s+Погружение$/,' — Импорт')}:p)}))}setStatus('РЕЖИМ РЕДАКТОРА')}}><Eye size={14}/> РЕДАКТОР</button>{mode==='player'&&<button onClick={runDisconnected?startNetrun:finishNetrun}><ScanEye size={14}/> {runDisconnected?'НОВОЕ ПОГРУЖЕНИЕ':'ЗАВЕРШИТЬ ПОГРУЖЕНИЕ'}</button>}</> : <><span className="mode-label">РЕЖИМ:</span>
        <button className={mode==='gm'?'active':''} disabled={mode==='gm'} onClick={()=>{setFreeView(false);setMode('gm');setStatus('РЕЖИМ ВЕДУЩЕГО')}}><Eye size={14}/> РЕДАКТОР</button>
        <label className="mode-load-json" title="Загрузить JSON сети для отдельного погружения"><ScanEye size={14}/> ЗАГРУЗИТЬ JSON ПОГРУЖЕНИЯ<input type="file" accept=".json,application/json" hidden onChange={e=>{loadProject(e.target.files?.[0],'player');e.currentTarget.value=''}}/></label></>}
      </div>
    </div>

    {visibleNetworkTabs.length>1&&<nav className={`network-tabs ${mode==='player'?'run-tabs':''}`} aria-label="Вкладки сетей">
      <span className="network-tabs-label"><Network size={12}/> {mode==='player'?'СЕТИ ПОГРУЖЕНИЯ':'СЕТИ / ПОДСЕТИ'}</span>
      {visibleNetworkTabs.map((network,index)=><button key={network.id} className={network.id===project.id?'active':''} onClick={()=>activateNetworkTab(network)} title={mode==='player'&&network.id!==project.id?'Переход возможен через связанный узел перехода':network.name}><span className="tab-index">{String(index+1).padStart(2,'0')}</span>{network.name}{network.parentProjectId&&<small>SUBNET</small>}</button>)}
      {mode==='gm'&&<button className="network-tab-add" onClick={()=>{const created=makeProject(`НОВАЯ СЕТЬ ${projectStore.projects.length+1}`,[],[]);setProjectStore(store=>({...store,activeId:created.id,projects:[...store.projects,created]}));setSelectedId('');setSelectedLinkIndex(null);setGeneratorPurpose('architecture');setStatus('СОЗДАНА ОТДЕЛЬНАЯ ПУСТАЯ СЕТЬ')}}><Plus size={13}/> НОВАЯ СЕТЬ</button>}
    </nav>}
    <main className={`workspace ${mode==='player'?'player-workspace':''}`}>
      {mode==='gm'&&<aside className="left-panel panel">
        <div className="panel-heading"><div className="heading-icon"><Layers3 size={16}/></div><div><strong>АРХИТЕКТУРА</strong><small>КОНСТРУКТОР СЕТИ</small></div><button className="mini-icon" title="Очистить поиск" onClick={()=>setSearch('')}><Search size={15}/></button></div>
        <div className="search-wrap"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Найти элемент..."/><kbd>⌘ K</kbd></div>
        <div className="section-label">ЭЛЕМЕНТЫ СЕТИ <span>{visibleNodes.length.toString().padStart(2,'0')}</span></div>
        <div className="element-list">
          {visibleNodes.map(n=>{const Icon=iconFor(n.kind);return <button key={n.id} className={`element-row ${selectedId===n.id?'selected':''}`} onClick={()=>setSelectedId(n.id)}>
            <span className={`element-icon ${n.kind}`}><Icon size={15}/></span><span className="element-text"><b>{n.name}</b><small>{n.subtitle}</small></span>{n.hidden&&mode==='gm'&&<EyeOff size={13} className="hidden-eye"/>}
          </button>})}
          {visibleNodes.length===0&&<div className="empty-search">Ничего не найдено</div>}
        </div>
        {mode==='gm'&&<><div className="section-label add-label">ДОБАВИТЬ ЭЛЕМЕНТ</div><div className="add-grid">
          {kinds.map(k=>{const Icon=k.icon;return <button key={k.kind} onClick={()=>addNode(k.kind)}><span className={`add-icon ${k.kind}`}><Icon size={15}/></span><span>{k.label}</span><Plus size={12}/></button>})}
        </div><button className="catalog-launch" onClick={()=>{setCatalogFilter('all');setCatalogSearch('');setShowCatalog(true)}}><Database size={14}/> КАТАЛОГ ICE / ДЕМОНОВ <ChevronRight size={13}/></button></>}
        <div className="left-footer"><div className="connection-status"><span className="status-dot"/><span>ЛОКАЛЬНЫЙ ПРОЕКТ</span></div><div className="storage-label"><HardDrive size={13}/> JSON / OFFLINE</div></div>
      </aside>}

      <section className="canvas-panel">
        {mode==='gm'&&<div className="canvas-toolbar">
          <div className="canvas-heading"><Network size={16}/><strong>NET-RRUN ARCHITECTURE</strong><span className="canvas-tag">ВЕРТИКАЛЬНАЯ СХЕМА</span></div>
          <div className="canvas-tools">
            {mode==='gm'&&<button title="Автоматически сгенерировать дерево сети" onClick={()=>{setGeneratorPurpose('architecture');setShowGenerator(true)}}><WandSparkles size={15}/></button>}
            <button title="Уменьшить" onClick={()=>changeZoom(Math.max(60,zoom-10))}><ZoomOut size={15}/></button><span className="zoom-value">{zoom}%</span><button title="Увеличить" onClick={()=>changeZoom(Math.min(140,zoom+10))}><ZoomIn size={15}/></button><button title="Показать всю схему" onClick={fitArchitecture}><Maximize2 size={14}/></button><i/><button title="Отменить (Ctrl+Z)" onClick={undoProject}><Undo2 size={14}/></button><button title="Повторить (Ctrl+Y)" onClick={redoProject}><Redo2 size={14}/></button><i/>
            <button className={linkMode?'tool-active':''} title="Создать связь: выбрать два узла" onClick={addLink}><Cable size={15}/></button>{selectedLinkIndex!==null&&<button title="Удалить выбранную связь" onClick={deleteSelectedLink}><Trash2 size={15}/></button>}
            <button title="Переместить выбранный узел на уровень выше" onClick={()=>changeSelectedLevel(-1)}><ArrowUp size={15}/></button>
            <button title="Переместить выбранный узел на уровень ниже" onClick={()=>changeSelectedLevel(1)}><ArrowDown size={15}/></button>
          </div>
        </div>}
        {mode==='gm'&&<div className="canvas-legend"><span><i className="legend-red"/> ЭЛЕМЕНТ СЕТИ</span><span><i className="legend-hidden"/> СКРЫТО ОТ ИГРОКА</span><span><i className="legend-line"/> СОЕДИНЕНИЕ</span></div>}
        {mode==='player'&&<div className="runner-console">
          <div className={`runner-location ${freeView?'free-view-active':''}`}><Footprints size={16}/><div><small>ТЕКУЩИЙ УЗЕЛ</small><strong>{project.architecture.find(n=>n.id===currentNodeId)?.name||'Забег не начат'}</strong></div><span className="runner-actions">{netActions}/3 NET-ДЕЙСТВИЯ</span><button onClick={nextNetTurn} disabled={combat.active||freeView} title="Обновить действия"><RotateCcw size={14}/> НОВЫЙ ХОД</button></div>
          <div className="runner-profile-panel">
            <div className="runner-profile-heading"><Fingerprint size={15}/><strong>ПАРАМЕТРЫ НЕТРАННЕРА</strong><span>ИЗМЕНЯЮТСЯ ВО ВРЕМЯ ПОГРУЖЕНИЯ</span></div>
            <div className="runner-profile-fields">
              <label>ИМЯ НЕТРАННЕРА<input value={runnerName} maxLength={48} onChange={e=>{const name=e.target.value;setRunnerName(name);setCombat(c=>({...c,participants:c.participants.map(p=>p.id==='runner'?{...p,name:name.trim()||'Нетраннер'}:p)}))}} placeholder="Имя персонажа"/></label>
              <label>ТЕКУЩИЕ HP<input type="number" min="0" max={runnerMaxHp} value={runnerHp} onChange={e=>{const hp=Math.max(0,Math.min(runnerMaxHp,Number(e.target.value)||0));setRunnerHp(hp);setCombat(c=>({...c,participants:c.participants.map(p=>p.id==='runner'?{...p,hp}:p)}));if(hp===0){setShowForcedDisconnect(true);setRunDisconnected(true);setCombat(c=>({...c,active:false}));setCurrentNodeId('');setNetActions(0);setNetrunStartedProjectId(null);setStatus('HP ДОСТИГЛО НУЛЯ — ПРИНУДИТЕЛЬНОЕ ОТКЛЮЧЕНИЕ')}else setShowForcedDisconnect(false)}}/></label>
              <label>МАКС. HP<input type="number" min="1" max="999" value={runnerMaxHp} onChange={e=>{const maxHp=Math.max(1,Math.min(999,Number(e.target.value)||1));setRunnerMaxHp(maxHp);setRunnerHp(hp=>Math.min(hp,maxHp));setCombat(c=>({...c,participants:c.participants.map(p=>p.id==='runner'?{...p,maxHp,hp:Math.min(p.hp,maxHp)}:p)}))}}/></label>
            </div>
          </div>
          <div className="runner-encyclopedia-bar"><button className="catalog-launch" onClick={()=>{setCatalogFilter('ice');setCatalogSearch('');setShowCatalog(true)}}><BookOpen size={14}/> ЭНЦИКЛОПЕДИЯ ЧЁРНОГО ЛЬДА <ChevronRight size={13}/></button></div>
          <section className="cyberdeck-panel">
            <div className="cyberdeck-heading"><div><strong><Database size={15}/> КИБЕРДЕКА / ПРОГРАММЫ</strong><small>КНИГА ПРАВИЛ · СТР. 201–202 · DATA POOL</small></div><span>{installedSlotCount}/{deckSlots} СЛОТОВ</span></div>
            <div className="cyberdeck-config"><label>МОДЕЛЬ ДЕКИ<select value={cyberdeckType} onChange={e=>{const next=e.target.value as 'poor'|'standard'|'excellent';const slots=next==='poor'?5:next==='excellent'?9:7;if(installedPrograms.length>slots&&!window.confirm(`Установлено ${installedPrograms.length} программ, а у деки ${slots} слотов. Оставить первые ${slots} программ?`))return;setCyberdeckType(next);if(installedPrograms.length>slots)setInstalledPrograms(items=>items.slice(0,slots));setStatus('МОДЕЛЬ КИБЕРДЕКИ ИЗМЕНЕНА')}}><option value="poor">Плохого качества · 5 слотов · 100 eb</option><option value="standard">Стандартная · 7 слотов · 500 eb</option><option value="excellent">Отличного качества · 9 слотов · 1000 eb</option></select></label><label>ПОИСК ПРОГРАММ<input value={programSearch} onChange={e=>setProgramSearch(e.target.value)} placeholder="Название / класс"/></label></div>
            <div className="cyberdeck-installed"><div className="cyberdeck-subhead">УСТАНОВЛЕНО ({installedSlotCount})</div>
              {installedPrograms.length===0&&<div className="cyberdeck-empty">В деке нет программ. Установите их из каталога ниже.</div>}
              {installedPrograms.map(item=>{const pr=cyberdeckPrograms.find(p=>p.id===item.id);if(!pr)return null;return <article key={item.id} className={`program-card installed ${item.active?'program-active':''}`}><div className="program-card-top"><span className="program-role">{pr.role}</span><b>{pr.name}</b><span className="program-rez">REZ {pr.rez}</span></div><p>{pr.effect}</p>{item.active&&<small className="program-active-modifier">МОДИФИКАТОР ПРИМЕНЯЕТСЯ: {pr.id==='eraser'?'+2 к «Плащу»':pr.id==='see-ya'?'+2 к «Первопроходцу»':pr.id==='worm'?'+2 к взлому через «Бэкдор»':pr.id==='speedy-gonzalvez'?'+2 к Скорости':pr.id==='armor'?'−4 к урону мозгу':pr.id==='flak'?'обычные программы не наносят урон':pr.id==='shield'?'защита от первого подходящего эффекта':'активный эффект'}</small>}<small>{item.active?'АКТИВНА':item.activatedThisRound?'АКТИВАЦИЯ ИСПОЛЬЗОВАНА В ЭТОМ РАУНДЕ':'ГОТОВА К АКТИВАЦИИ'} · 1 СЛОТ</small><div className="program-actions"><button onClick={()=>toggleCyberdeckProgram(pr.id)} disabled={netActions<1||(!item.active&&item.activatedThisRound)||mode!=='player'}>{item.active?'ДЕАКТИВИРОВАТЬ':'АКТИВИРОВАТЬ'} · 1 NET-ДЕЙСТВИЕ</button><button className="program-remove" onClick={()=>uninstallCyberdeckProgram(pr.id)} >СНЯТЬ</button></div></article>})}
            </div>
            <div className="cyberdeck-subhead">КАТАЛОГ ДОСТУПНЫХ ПРОГРАММ</div><div className="program-catalog-grid">
              {cyberdeckPrograms.filter(pr=>!installedPrograms.some(i=>i.id===pr.id)&&`${pr.name} ${pr.role} ${pr.effect}`.toLowerCase().includes(programSearch.toLowerCase())).map(pr=><article key={pr.id} className="program-card"><div className="program-card-top"><span className="program-role">{pr.role}</span><b>{pr.name}</b><span className="program-rez">REZ {pr.rez}</span></div><p>{pr.effect}</p><small>{pr.cost} eb · 1 СЛОТ</small><button className="program-install" onClick={()=>installCyberdeckProgram(pr.id)} disabled={installedSlotCount>=deckSlots}>УСТАНОВИТЬ</button></article>)}
              {cyberdeckPrograms.filter(pr=>!installedPrograms.some(i=>i.id===pr.id)&&`${pr.name} ${pr.role} ${pr.effect}`.toLowerCase().includes(programSearch.toLowerCase())).length===0&&<div className="cyberdeck-empty">Нет программ по этому запросу.</div>}
            </div>
            <div className="cyberdeck-rule-note">Установка и снятие занимают 1 час игрового времени. Активация/деактивация — 1 NET-действие. Состав деки можно менять из менеджера; если забег активен, ведущему следует учесть часовую паузу по правилам.</div>
          </section>
          <div className="combat-panel">
            <div className="combat-head"><strong><ShieldAlert size={15}/> БОЕВАЯ СИСТЕМА СЕТИ</strong><span>{combat.active?`БОЙ · РАУНД ${combat.round}`:'БОЙ НЕ ИДЁТ'}</span></div>
            {!combat.active ? <div className="combat-setup"><label>ИМЯ ВРАЖЕСКОГО НЕТРАННЕРА<input value={enemyName} onChange={e=>setEnemyName(e.target.value)}/></label><div className="combat-setup-grid"><label>REF / ИНИЦИАТИВА<input type="number" value={enemyInit} onChange={e=>setEnemyInit(Math.max(0,Math.min(10,Number(e.target.value)||0)))}/></label><label>HP ПРОТИВНИКА<input type="number" value={enemyHp} onChange={e=>setEnemyHp(Math.max(1,Math.min(100,Number(e.target.value)||1)))}/></label><label>REF НЕТРАННЕРА<input type="number" value={runnerReflex} onChange={e=>setRunnerReflex(Math.max(0,Math.min(10,Number(e.target.value)||0)))}/></label></div><div className="combat-buttons"><button onClick={()=>startCombat(null,true)}><ShieldAlert size={13}/> БОЙ С НЕТРАННЕРОМ</button>{project.architecture.find(n=>n.id===currentNodeId&&['ice','demon'].includes(n.kind))&&!defeatedHostiles.includes(currentNodeId)&&<button onClick={()=>startCombat(project.architecture.find(n=>n.id===currentNodeId)||null,false)}>БОЙ С ТЕКУЩИМ ICE / ДЕМОНОМ</button>}</div></div> : <><div className="combat-roster">{combat.participants.map((p,i)=><div key={p.id} className={`combatant ${i===combat.turnIndex?'turn-active':''} ${p.defeated?'is-defeated':''}`}><span>{p.kind==='runner'?'NETRUNNER':p.kind==='netrunner'?'ВРАЖЕСКИЙ НЕТРАННЕР':p.kind.toUpperCase()}</span><b>{p.name}</b><small>Инициатива: {p.initiative??'—'} · HP {p.hp}/{p.maxHp}{p.kind==='netrunner'?'':' · Атака +'+p.attackBonus+' · DV защиты '+p.defenseDV}</small>{p.kind==='ice'&&<small className="ice-effect-detail">ПРОФИЛЬ: {p.name} · ЭФФЕКТ: {p.effect||'Нет описания профиля'}</small>}</div>)}</div><div className="combat-buttons"><button onClick={rollInitiative}>БРОСИТЬ ИНИЦИАТИВУ</button><label className="combat-damage-input">УРОН АТАКИ НЕТРАННЕРА<input type="number" min="0" max="999" value={manualCombatDamage} onChange={e=>setManualCombatDamage(Math.max(0,Math.min(999,Number(e.target.value)||0)))}/></label><button onClick={attackInCombat} disabled={currentCombatant?.id!=='runner'||netActions<1}>АТАКА</button><button onClick={hostileAction} disabled={!currentCombatant||currentCombatant.id==='runner'}>{currentCombatant?.kind==='netrunner'?'АТАКА ВРАЖЕСКОГО НЕТРАННЕРА (ВВЕСТИ УРОН)':'ХОД ПРОТИВНИКА'}</button><button onClick={fleeCombat} disabled={netActions<1}>ПОБЕГ</button><button onClick={()=>{setNetActions(maxNetActions);setStatus(`NET-ДЕЙСТВИЯ СБРОШЕНЫ: ${maxNetActions}/${maxNetActions}`)}}>СБРОС NET-ДЕЙСТВИЙ</button><button onClick={advanceCombatTurn}>СЛЕДУЮЩИЙ УЧАСТНИК</button><button onClick={()=>setCombat(c=>({...c,active:false,log:['Бой завершён вручную ведущим.',...c.log].slice(0,12)}))}>ЗАВЕРШИТЬ БОЙ</button></div></>}
            {combat.log.length>0&&<div className="combat-log">{combat.log.map((line,i)=><div key={`${line}-${i}`}>{line}</div>)}</div>}
            <div className="combat-footnote">Инициатива: 1d10 + REF. Базовые атаки/HP противников настраиваемые значения прототипа; уточняйте по карточкам книги и Data Pool. Защита от атак пока задаётся DV.</div>
          </div>
          {(cloakDV!==null||controlledNodeIds.length>0||identifiedFileIds.length>0||scannerResult)&&<div className="security-help">{cloakDV!==null&&<span>«Плащ»: DV обнаружения следов {cloakDV}. </span>}{controlledNodeIds.length>0&&<span>Управляемые узлы: {controlledNodeIds.map(id=>project.architecture.find(n=>n.id===id)?.name||id).join(', ')}. </span>}{identifiedFileIds.length>0&&<span>Идентифицированные файлы: {identifiedFileIds.map(id=>project.architecture.find(n=>n.id===id)?.name||id).join(', ')}. </span>}{scannerResult&&<span>{scannerResult}</span>}{controlledDevices.length>0&&<span>Устройства под контролем: {controlledDevices.join('; ')}. </span>}{copiedFileIds.length>0&&<span>Сохранённые файлы: {copiedFileIds.map(id=>project.architecture.find(n=>n.id===id)?.name||id).join(', ')}.</span>}</div>}
          <div className="runner-rolls"><div className="runner-roll-title"><Dices size={15}/> ПРОВЕРКА ИНТЕРФЕЙСА</div>{interfacePenalty>0&&<small className="security-help">АКТИВНЫЙ ШТРАФ К ИНТЕРФЕЙСУ: −{interfacePenalty}</small>}<label>ТИП ПРОВЕРКИ<select value={interfaceAbility} onChange={e=>setInterfaceAbility(e.target.value as typeof interfaceAbility)}><option value="general">Общая проверка</option><option value="cloak">Плащ</option><option value="pathfinder">Первопроходец</option><option value="backdoor">Бэкдор (текущий парольный узел)</option><option value="control">Контроль</option><option value="eyedee">Идентификация файла</option><option value="virus">Вирус</option></select></label><label>ИНТЕРФЕЙС<input type="number" min="0" max="10" value={interfaceBonus} onChange={e=>setInterfaceBonus(Math.max(0,Math.min(10,Number(e.target.value)||0)))}/></label><label>ЦЕЛЕВОЙ DV<input type="number" min="1" max="30" value={rollDV} onChange={e=>setRollDV(Math.max(1,Math.min(30,Number(e.target.value)||1)))}/></label>{controlledNodeIds.includes(currentNodeId)&&<><label>УСТРОЙСТВО ДЛЯ УПРАВЛЕНИЯ<input value={controlDeviceName} onChange={e=>setControlDeviceName(e.target.value)} /></label><button onClick={controlDeviceAction} disabled={netActions<1}>УПРАВЛЯТЬ УСТРОЙСТВОМ · 1 NET-ДЕЙСТВИЕ</button></>}{project.architecture.find(n=>n.id===currentNodeId)?.kind==='file'&&<button onClick={copyCurrentFile}>СОХРАНИТЬ КОПИЮ ФАЙЛА · БЕСПЛАТНО</button>}{interfaceAbility==='virus'&&<label>МОЩНОСТЬ ВИРУСА (NET-ДЕЙСТВИЯ)<input type="number" min={1} max={5} value={virusPower} onChange={e=>setVirusPower(Math.max(1,Math.min(5,Number(e.target.value)||1)))}/></label>}{interfaceAbility==='virus'&&<label>ИЗМЕНЕНИЕ ВИРУСА<input value={virusNote} onChange={e=>setVirusNote(e.target.value)}/></label>}<button onClick={rollInterface} disabled={netActions<1&&interfaceAbility!=='backdoor'}><Dices size={14}/> ВЫПОЛНИТЬ ДЕЙСТВИЕ</button><button onClick={scanAccessPoints} className="free-roll">СКАНЕР · МЯСНОЕ ДЕЙСТВИЕ</button>{combat.active&&<><button onClick={zapAction} disabled={netActions<1}>РАЗРЯД · 1 NET-ДЕЙСТВИЕ</button><button onClick={slideAction} disabled={netActions<1}>УСКОЛЬЗНУТЬ · 1 NET-ДЕЙСТВИЕ</button></>}<label>СВОЙ КУБИК<select value={diceSides} onChange={e=>setDiceSides(Number(e.target.value))}><option value={4}>d4</option><option value={6}>d6</option><option value={10}>d10</option><option value={20}>d20</option><option value={100}>d100</option></select></label><button className="free-roll" onClick={rollFreeDice}>БРОСИТЬ</button></div>
          <details className="net-action-guide"><summary><BookOpen size={15}/> СПРАВКА ПО NET-ДЕЙСТВИЯМ И ИНТЕРФЕЙСУ</summary><div className="net-action-grid">
            <article><b>Backdoor / «Бэкдор»</b><span>Проверка Интерфейса против DV пароля или преграды. При успехе пароль обходится; если пароль уже известен, проверка не нужна.</span><small>1 NET-действие</small></article>
            <article><b>Cloak / «Плащ»</b><span>Скрывает следы присутствия нетраннера и оставленные вирусы. Результат проверки становится DV для обнаружения следов через Pathfinder.</span><small>1 NET-действие</small></article>
            <article><b>Control / «Контроль»</b><span>Позволяет получить контроль над устройствами, подключёнными к узлу управления: например, камерой, дверью или турелью. Управление каждым устройством требует отдельного действия.</span><small>Проверка + действие на устройство</small></article>
            <article><b>Eye-Dee / «Идентификация»</b><span>Определяет, что представляет собой найденный файл, и помогает оценить его ценность. Для защищённых файлов ведущий может назначить DV.</span><small>1 NET-действие</small></article>
            <article><b>Pathfinder / «Первопроходец»</b><span>Раскрывает сведения о структуре архитектуры и содержимом уровней до преграды, которую проверка не смогла преодолеть. Не показывает DV преград.</span><small>1 NET-действие</small></article>
            <article><b>Scanner / «Сканер»</b><span>Находит точки доступа к NET в физическом окружении. Это действие в реальном мире, а не NET-действие внутри архитектуры.</span><small>Действие в реальном мире</small></article>
            <article><b>Slide / «Ускользнуть»</b><span>Попытка уйти от преследующего Чёрного ЛЬДА и перейти на соседний уровень. Не проходит через пароли и другие препятствия; обычно не более одной попытки за ход.</span><small>1 NET-действие</small></article>
            <article><b>Virus / «Вирус»</b><span>На нижнем уровне позволяет оставить программу, которая выполняет заданные ведущим изменения архитектуры и может сохраниться после отключения.</span><small>1 или больше NET-действий</small></article>
            <article><b>Zap / «Разряд»</b><span>Базовая атака против программы или вражеского нетраннера. При успехе наносит 1d6 урона REZ программы либо мозгу цели соответственно.</span><small>1 NET-действие</small></article>
            <article><b>Активировать / деактивировать программу</b><span>Запускает установленную программу или останавливает её. Атака-программы обычно деактивируются после применения; защита и усилители могут оставаться активными.</span><small>1 NET-действие</small></article>
            <article><b>Подключиться / отключиться</b><span>Вход в архитектуру или безопасный выход рядом с точкой доступа. Принудительное отключение опасно и может активировать эффекты встреченного Чёрного ЛЬДА.</span><small>1 NET-действие</small></article>
            <article><b>Перемещение / копирование файла</b><span>Перемещение по доступным уровням и сохранение копии найденного файла в кибердеку не требуют NET-действия. Пароли и другие преграды всё равно блокируют продвижение.</span><small>Не расходует NET-действие</small></article>
            <article><b>«Найдёмся!» / See Ya — программа</b><span>Это не сетевое действие и не способность Интерфейса. Установленная и активная программа даёт +2 к проверкам Pathfinder («Первопроходец»).</span><small>Усилитель · занимает слот</small></article>
          </div><p className="net-action-footnote">Проверки способностей Интерфейса обычно: Интерфейс + 1d10 против DV или встречной проверки. Это краткая памятка для игры; конкретную ситуацию и нестандартные эффекты определяет книга правил и ведущий.</p></details>
          {rollLog.length>0&&<div className="runner-log">{rollLog.map((entry,i)=><div key={`${entry}-${i}`}>{entry}</div>)}</div>}
          <div className="runner-hint">Нажмите на соединённый узел, чтобы перейти туда. Неисследованный узел раскрывается при входе. Перемещение и копирование файлов не расходуют NET-действия; проверка способности Интерфейса обычно расходует 1 действие. Число действий за ход зависит от ранга Интерфейса.</div>
        </div>}
        <div className="canvas-scroll" ref={canvasScrollRef} onMouseDown={startPan} onWheel={e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();const rect=canvasScrollRef.current?.getBoundingClientRect();if(rect)changeZoom(Math.max(60,Math.min(140,zoom+(e.deltaY<0?10:-10)),),{x:e.clientX-rect.left,y:e.clientY-rect.top})}}}>
          <div className="canvas" ref={canvasRef} style={{zoom:zoom/100,width:Math.max(760,...project.architecture.map(n=>n.x+210)),height:Math.max(760,...project.architecture.map(n=>n.y+130))}}>
            <div className="canvas-grid"/>
            <div className="canvas-watermark">NET<br/>RUNNING<span>///</span></div>
            <div className="level-ruler">{Array.from({length:Math.max(5,...project.architecture.map(n=>n.level))},(_,i)=><div key={i} className={`level-tick ${netrunnerLevel===i+1?'current':''}`}><span>{String(i+1).padStart(2,'0')}</span><i/><small>LVL</small></div>)}</div>
            <svg className="link-layer" width={Math.max(760,...project.architecture.map(n=>n.x+190))} height={Math.max(760,...project.architecture.map(n=>n.y+120))}>
              {project.links.map(([a,b],i)=>{
                const na=project.architecture.find(n=>n.id===a),nb=project.architecture.find(n=>n.id===b)
                if(!na||!nb||(mode==='player'&&(!playerMapNodes.some(n=>n.id===na.id)||!playerMapNodes.some(n=>n.id===nb.id))))return null
                const x1=na.x+75,y1=na.y+44,x2=nb.x+75,y2=nb.y+44,mid=(y1+y2)/2
                return <g key={`${a}-${b}-${i}`} className={selectedLinkIndex===i?'selected-link':''} onClick={e=>{if(mode==='gm'){e.stopPropagation();setSelectedLinkIndex(i);setTab('properties');setLinkMode(false);setLinkStartId(null)}}}><path d={`M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`} className="link-hit-area"/><path d={`M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`} className="link-path"/><circle cx={x2} cy={y2} r="3" className="link-point"/></g>
              })}
            </svg>
            {playerMapNodes.map(n=>{
              const unknownInPlayerMode=mode==='player'&&n.hidden&&!discoveredNodeIds.includes(n.id)
              const Icon=unknownInPlayerMode?Network:iconFor(n.kind)
              return <button key={n.id} className={`node-card ${unknownInPlayerMode?'unknown-node':n.kind} ${selectedId===n.id?'focused':''} ${pendingMoveNodeId===n.id?'move-pending':''} ${n.hidden && (mode==='gm'||!discoveredNodeIds.includes(n.id))?'concealed':''} ${mode==='player'&&n.id===currentNodeId?'runner-current':''} ${linkMode?'link-pick':''} ${linkStartId===n.id?'link-start':''}`} style={{left:n.x,top:n.y}} onMouseDown={e=>startDrag(e,n)} onClick={()=>mode==='player'?moveNetrunner(n):handleNodeClick(n)}>
                <span className="node-topline"><span className="node-kind">{unknownInPlayerMode?'НЕИЗВЕСТНЫЙ УЗЕЛ':labelFor(n.kind).toUpperCase()}</span><span className="node-number">#{n.id.slice(-3).toUpperCase()}</span></span>
                <span className={`node-symbol ${unknownInPlayerMode?'unknown-node':n.kind}`}><Icon size={18}/></span><span className="node-name">{shownNodeName(n)}</span><span className="node-subtitle">{unknownInPlayerMode?'Не исследован · нажмите для перехода':n.subtitle}</span>
                {n.hidden&&mode==='gm'&&<span className="concealed-mark"><EyeOff size={10}/> GM ONLY</span>}
                <span className="node-port port-top"/><span className="node-port port-bottom"/>
              </button>
            })}
            {linkMode&&<div className="link-mode-hint">{linkStartId?'ВЫБЕРИТЕ ВТОРОЙ УЗЕЛ':'ВЫБЕРИТЕ ПЕРВЫЙ УЗЕЛ'} <button onClick={()=>{setLinkMode(false);setLinkStartId(null);setStatus('РЕЖИМ СОЕДИНЕНИЯ ОТМЕНЁН')}}>ОТМЕНА</button></div>}
            {project.architecture.length===0&&<div className="canvas-empty"><Network size={36}/><strong>СЕТЬ ПОКА ПУСТА</strong><span>Добавьте первый элемент из панели слева.</span></div>}
            <div className="canvas-coordinates">X: 034.82 / Y: 09.14 <span>SECURE CONNECTION <i/></span></div>
          </div>
        </div>
        <div className="canvas-footer"><div><span className="footer-dot red"/>{project.architecture.length} ЭЛЕМЕНТОВ <span className="footer-divider">/</span>{project.links.length} СВЯЗЕЙ <span className="footer-divider">/</span>{Math.max(0,...project.architecture.map(n=>n.level))} УРОВНЕЙ</div><div className="canvas-footer-right"><span><MousePointer2 size={13}/> ПЕРЕТАСКИВАНИЕ УЗЛОВ</span><span><Activity size={13}/> {mode==='gm'?'РЕЖИМ ВЕДУЩЕГО':'РЕЖИМ НЕТРАННЕРА'}</span></div></div>
      </section>

      {mode==='gm'&&<aside className="right-panel panel">
        <div className="inspector-tabs"><button className={tab==='properties'?'active':''} onClick={()=>setTab('properties')}><Settings2 size={15}/> СВОЙСТВА</button><button className={tab==='visibility'?'active':''} onClick={()=>setTab('visibility')}><Eye size={15}/> ВИДИМОСТЬ</button></div>
        {tab==='properties'&&<div className="inspector-content">
          {selectedLink&&selectedLinkDetails ? <><div className="selected-type"><span className="large-type-icon branch"><Cable size={20}/></span><div><small>ВЫБРАННОЕ СОЕДИНЕНИЕ</small><strong>СВЯЗЬ УЗЛОВ</strong></div><button className="delete-button" title="Удалить связь" onClick={deleteSelectedLink}><Trash2 size={15}/></button></div><div className="property-line"><span>ОТ</span><code>{project.architecture.find(n=>n.id===selectedLink[0])?.name || selectedLink[0]}</code></div><div className="property-line"><span>К</span><code>{project.architecture.find(n=>n.id===selectedLink[1])?.name || selectedLink[1]}</code></div><label className="field-label">НАЗВАНИЕ СВЯЗИ<input value={selectedLinkDetails.label} onChange={e=>setProject(p=>({...p,linkDetails:{...(p.linkDetails||{}),[selectedLinkKey]:{...(p.linkDetails?.[selectedLinkKey]||{label:'',notes:''}),label:e.target.value}}}))} placeholder="Например: доступ / переход"/></label><label className="field-label">ЗАМЕТКИ О СВЯЗИ<textarea value={selectedLinkDetails.notes} onChange={e=>setProject(p=>({...p,linkDetails:{...(p.linkDetails||{}),[selectedLinkKey]:{...(p.linkDetails?.[selectedLinkKey]||{label:'',notes:''}),notes:e.target.value}}}))} placeholder="Условия перехода, требования, заметки ведущего..."/></label><button className="visibility-toggle" onClick={()=>{setSelectedLinkIndex(null);setStatus('ВЫБОР СВЯЗИ СНЯТ')}}>ВЕРНУТЬСЯ К УЗЛУ</button></> : selected? <><div className="selected-type"><span className={`large-type-icon ${selected.kind}`}>{React.createElement(iconFor(selected.kind),{size:20})}</span><div><small>ВЫБРАННЫЙ ЭЛЕМЕНТ</small><strong>{labelFor(selected.kind).toUpperCase()}</strong></div><button className="delete-button duplicate-button" title="Дублировать элемент" onClick={duplicateSelected}><Copy size={14}/></button><button className="delete-button" title="Удалить элемент" onClick={removeSelected}><Trash2 size={15}/></button></div>
          <label className="field-label">НАЗВАНИЕ ЭЛЕМЕНТА<input value={selected.name} onChange={e=>updateNode(selected.id,{name:e.target.value})}/></label>
          <div className="field-row"><label className="field-label">УРОВЕНЬ<input type="number" min="1" value={selected.level} onChange={e=>updateNode(selected.id,{level:Math.max(1,Number(e.target.value)||1),subtitle:`Уровень ${Math.max(1,Number(e.target.value)||1)} · ${labelFor(selected.kind)}`})}/></label><label className="field-label">СЛОЖНОСТЬ<input value={selected.difficulty} onChange={e=>updateNode(selected.id,{difficulty:e.target.value})} placeholder="Не задана"/></label></div>
          {(selected.kind==='password'||selected.kind==='file')&&<div className="security-options">{selected.kind==='file'&&<label className="security-check"><input type="checkbox" checked={!!selected.passwordProtected} onChange={e=>updateNode(selected.id,{passwordProtected:e.target.checked})}/> ФАЙЛ ЗАЩИЩЁН ПАРОЛЕМ</label>}<label className="field-label">DV ПРОВЕРКИ ДОСТУПА<input type="number" min="1" max="30" value={selected.passwordDV??(Number(selected.difficulty.match(/DV\s*(\d+)/i)?.[1])||8)} onChange={e=>updateNode(selected.id,{passwordDV:Math.max(1,Math.min(30,Number(e.target.value)||8))})}/></label><small className="security-help">В режиме нетраннера переход потребует проверку Интерфейса. При провале доступ не открывается, NET-действие тратится.</small></div>}
          {selected.kind==='ice'&&<label className="field-label">ПРОФИЛЬ ЧЁРНОГО ЛЬДА<select className="ice-profile-select" value={selected.iceProfileId||'ice-asp'} onChange={e=>{const profile=catalogEntries.find(entry=>entry.id===e.target.value);if(profile)updateNode(selected.id,{iceProfileId:profile.id,name:profile.name,subtitle:`Уровень ${selected.level} · Чёрный ЛЁД: ${profile.name}`,difficulty:profile.stats,notes:`ЭФФЕКТ: ${profile.effect}\n\nИСТОЧНИК: ${profile.source}`})}}>{catalogEntries.filter(entry=>entry.kind==='ice').map(entry=><option key={entry.id} value={entry.id}>{entry.name}</option>)}</select><small className="security-help">Этот профиль определяет название, РЕЗ и уникальный эффект ICE в бою.</small></label>}
          <label className="field-label">ПОДЗАГОЛОВОК<input value={selected.subtitle} onChange={e=>updateNode(selected.id,{subtitle:e.target.value})}/></label>
          {mode==='gm'&&<label className="field-label">ЗАМЕТКИ ВЕДУЩЕГО<textarea value={selected.notes} onChange={e=>updateNode(selected.id,{notes:e.target.value})} placeholder="Заметки, эффекты, детали..."/></label>}
          <div className="inspector-divider"/>
          <div className="property-line"><span><Fingerprint size={14}/> ID ЭЛЕМЕНТА</span><code>{selected.id}</code></div>
          <div className="property-line"><span><GitBranch size={14}/> СОЕДИНЕНИЯ</span><code>{project.links.filter(l=>l.includes(selected.id)).length}</code></div>
          {selected.kind==='branch'&&!selected.targetProjectId&&<button className="visibility-toggle subnet-from-node" onClick={()=>{setGenNodeCount(12);setGenDepth(5);setGenTransitions(14);setGenBranchCount(2);setGeneratorPurpose('subnet');setShowGenerator(true);setStatus('НОВАЯ ПОДСЕТЬ БУДЕТ СОЗДАНА ОТ ВЫБРАННОГО УЗЛА ПЕРЕХОДА; ОСНОВНАЯ СЕТЬ НЕ ИЗМЕНИТСЯ')}}><Plus size={14}/> СОЗДАТЬ ВКЛАДКУ ИЗ ЭТОГО ПЕРЕХОДА</button>}
          {selected.kind==='branch'&&selected.targetProjectId&&<div className="notice"><Network size={14}/><span>Этот переход связан с вкладкой: {projectStore.projects.find(p=>p.id===selected.targetProjectId)?.name||'целевая сеть не найдена'}.</span></div>}
          <div className="unlink-list">{project.links.map((link,i)=>({link,i})).filter(({link})=>link.includes(selected.id)).map(({link,i})=>{const otherId=link[0]===selected.id?link[1]:link[0];const other=project.architecture.find(n=>n.id===otherId);return <div className="unlink-row" key={`${link[0]}-${link[1]}-${i}`}><span>{other?.name||'Неизвестный узел'}</span><button title="Открепить этот узел" onClick={()=>{setProject(p=>({...p,links:p.links.filter((_,j)=>j!==i)}));setSelectedLinkIndex(null);setStatus('УЗЛЫ ОТКРЕПЛЕНЫ')}}><X size={13}/></button></div>})}</div>
          {mode==='gm'&&<button className={`visibility-toggle ${selected.hidden?'is-hidden':''}`} onClick={()=>updateNode(selected.id,{hidden:!selected.hidden})}>{selected.hidden?<><Eye size={15}/> ПОКАЗАТЬ ИГРОКУ</>:<><EyeOff size={15}/> СКРЫТЬ ОТ ИГРОКА</>}</button>}
          {mode==='player'&&<div className="notice warning"><ShieldCheck size={15}/><span>Это режим отображения, а не граница безопасности: исходные данные остаются в приложении. Для передачи игрокам экспортируйте PLAYER VIEW — он исключает скрытые узлы и заметки ведущего.</span></div>}
          </>:<div className="no-selection"><MousePointer2 size={28}/><strong>ЭЛЕМЕНТ НЕ ВЫБРАН</strong><span>Выберите узел на схеме или добавьте новый.</span></div>}
        </div>}
        {tab==='visibility'&&<div className="inspector-content">
          <div className="visibility-header"><ScanEye size={18}/><div><strong>КОНТРОЛЬ ВИДИМОСТИ</strong><small>УПРАВЛЕНИЕ РАСКРЫТИЕМ СЕТИ</small></div></div>
          {mode==='gm' ? <><div className="notice warning"><ShieldCheck size={15}/><span>Режим игрока в этом окне — только представление. Передавайте игрокам экспорт PLAYER VIEW: он исключает скрытые узлы, заметки ведущего и связи к скрытым узлам.</span></div>
          <button className="visibility-toggle" onClick={revealNextLevel}><Eye size={15}/> ОТКРЫТЬ СЛЕДУЮЩИЙ УРОВЕНЬ</button>
          {project.architecture.map(n=><div className="visibility-row" key={n.id}><span className={`tiny-node ${n.kind}`}/><div><b>{n.name}</b><small>Уровень {n.level} · {n.hidden?'СКРЫТО':'ВИДНО ИГРОКУ'}</small></div><button title={n.hidden?'Показать':'Скрыть'} onClick={()=>updateNode(n.id,{hidden:!n.hidden})}>{n.hidden?<EyeOff size={15}/>:<Eye size={15}/>}</button></div>)}
          <div className="visibility-summary"><span>СКРЫТО</span><b>{project.architecture.filter(n=>n.hidden).length}</b><i/> <span>ВИДНО</span><b>{project.architecture.filter(n=>!n.hidden).length}</b></div></> : <><div className="notice warning"><ShieldCheck size={15}/><span>Здесь отображаются только открытые элементы. Чтобы менять видимость, вернитесь в режим ведущего. Для передачи игрокам используйте отдельный экспорт PLAYER VIEW.</span></div>
          {visibleNodes.map(n=><div className="visibility-row" key={n.id}><span className={`tiny-node ${n.kind}`}/><div><b>{n.name}</b><small>Уровень {n.level}</small></div><Eye size={15}/></div>)}</>}
        </div>}
        <div className="right-footer"><div className="status-line"><span className="status-dot"/>{status}</div><div className="version-line">NET-RRUN <span>·</span> LOCAL BUILD 014</div></div>
      </aside>}
    </main>

    <footer className="bottom-bar"><div className="bottom-left"><span className="red-square"/> NIGHT CITY NETWORK SERVICES <span className="bottom-muted">/ ВНУТРЕННЯЯ СИСТЕМА</span></div><div className="bottom-center"><span className="keyboard-hint">CTRL</span> + <span className="keyboard-hint">S</span> СОХРАНИТЬ <span className="bottom-sep">|</span> <span className="keyboard-hint">DEL</span> УДАЛИТЬ УЗЕЛ</div><div className="bottom-right"><span className="pulse"/> СИСТЕМА ГОТОВА <span className="bottom-muted">v0.9.22</span></div></footer>
    {showSuccessfulDisconnect&&mode==='player'&&<div className="disconnect-backdrop success-disconnect" role="alertdialog" aria-modal="true" aria-labelledby="success-disconnect-title"><div className="disconnect-modal"><div className="disconnect-noise"/><div className="disconnect-kicker"><span className="disconnect-dot"/> NET-RRUN / NEURAL LINK STABLE</div><div className="disconnect-code">SESSION_CLOSED_0x00</div><h2 id="success-disconnect-title">ПОГРУЖЕНИЕ ЗАВЕРШЕНО</h2><p>Сеанс завершён штатно. Нейросвязь отключена безопасно, а состояние текущего забега очищено. Можно начать новое погружение, когда будете готовы.</p><div className="disconnect-readout"><span>RUNNER</span><b>{runnerName.trim()||'Нетраннер'}</b><span>VITAL STATUS</span><b className="success-value">{runnerHp} / {runnerMaxHp} HP</b><span>SESSION</span><b className="success-value">SUCCESSFULLY CLOSED</b></div><button onClick={()=>{setShowSuccessfulDisconnect(false);setStatus('ГОТОВ К НОВОМУ ПОГРУЖЕНИЮ')}}>ПОДТВЕРДИТЬ ЗАВЕРШЕНИЕ</button></div></div>}
    {showForcedDisconnect&&mode==='player'&&<div className="disconnect-backdrop" role="alertdialog" aria-modal="true" aria-labelledby="disconnect-title"><div className="disconnect-modal"><div className="disconnect-noise"/><div className="disconnect-kicker"><span className="disconnect-dot"/> NET-RRUN / NEURAL LINK FAILURE</div><div className="disconnect-code">ERR_NEURO_LINK_0x7F31</div><h2 id="disconnect-title">ПРИНУДИТЕЛЬНОЕ ОТКЛЮЧЕНИЕ</h2><p>Связь с нейроинтерфейсом потеряна. Текущий забег остановлен.</p><div className="disconnect-readout"><span>RUNNER</span><b>{runnerName.trim()||'Нетраннер'}</b><span>VITAL STATUS</span><b className="critical">0 / {runnerMaxHp} HP</b><span>SESSION</span><b>TERMINATED</b></div><button onClick={()=>{setShowForcedDisconnect(false);setCombat(c=>({...c,active:false,log:['Погружение прервано: принудительное отключение.',...c.log].slice(0,12)}));setStatus('ПОГРУЖЕНИЕ ПРЕРВАНО — ПРИНУДИТЕЛЬНОЕ ОТКЛЮЧЕНИЕ');setDiscoveredNodeIds([]);setCurrentNodeId('');setNetActions(0)}}>ПОДТВЕРДИТЬ ОТКЛЮЧЕНИЕ</button></div></div>}
    {showDeckManager&&<div className="modal-backdrop" onClick={()=>setShowDeckManager(false)}><div className="catalog-modal deck-manager-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowDeckManager(false)}><X size={18}/></button><div className="modal-kicker">NET-RRUN / CYBERDECK LOADOUT</div><h2>ПОДГОТОВКА КИБЕРДЕКИ</h2><p className="catalog-intro">Устанавливайте и снимайте программы до начала погружения. Установка и снятие занимают 1 час игрового времени. Во время активного забега состав деки заблокирован.</p><div className="cyberdeck-config"><label>МОДЕЛЬ ДЕКИ<select value={cyberdeckType} onChange={e=>{const next=e.target.value as 'poor'|'standard'|'excellent';const slots=next==='poor'?5:next==='excellent'?9:7;if(installedPrograms.length>slots){setStatus(`СНАЧАЛА ОСВОБОДИТЕ СЛОТЫ: УСТАНОВЛЕНО ${installedPrograms.length}, ЛИМИТ ${slots}`);return}setCyberdeckType(next);setStatus('МОДЕЛЬ КИБЕРДЕКИ ИЗМЕНЕНА')}}><option value="poor">Плохого качества · 5 слотов · 100 eb</option><option value="standard">Стандартная · 7 слотов · 500 eb</option><option value="excellent">Отличного качества · 9 слотов · 1000 eb</option></select></label><label>ПОИСК ПРОГРАММ<input value={programSearch} onChange={e=>setProgramSearch(e.target.value)} placeholder="Название / класс"/></label></div><div className="deck-manager-status">СЛОТЫ: {installedSlotCount}/{deckSlots} · {mode==='player'&&netrunStartedProjectId!==null&&!runDisconnected?'ЗАБЕГ АКТИВЕН — ИЗМЕНЕНИЯ ЗАБЛОКИРОВАНЫ':'РЕЖИМ ПОДГОТОВКИ — МОЖНО ИЗМЕНЯТЬ СОСТАВ ДЕКИ'}</div><div className="catalog-list deck-manager-list"><div className="cyberdeck-subhead">УСТАНОВЛЕНО</div>{installedPrograms.map(item=>{const pr=cyberdeckPrograms.find(p=>p.id===item.id);if(!pr)return null;return <article className="catalog-entry" key={item.id}><div className="catalog-entry-icon">{item.active?<Activity size={18}/>:<Database size={18}/>}</div><div className="catalog-entry-body"><div className="catalog-entry-title">{pr.name}<span className="source-badge">{item.active?'АКТИВНА':'ДЕАКТИВИРОВАНА'}</span></div><div className="catalog-entry-stats">{pr.role} · REZ {pr.rez} · {pr.cost} eb · 1 слот</div><p>{pr.effect}</p><small>{pr.source}</small></div><button className="catalog-add deck-remove"  title="Снять программу" onClick={()=>uninstallCyberdeckProgram(pr.id)}><Trash2 size={17}/></button></article>})}{installedPrograms.length===0&&<div className="cyberdeck-empty">В деке нет установленных программ.</div>}<div className="cyberdeck-subhead">КАТАЛОГ</div>{cyberdeckPrograms.filter(pr=>!installedPrograms.some(i=>i.id===pr.id)&&`${pr.name} ${pr.role} ${pr.effect}`.toLowerCase().includes(programSearch.toLowerCase())).map(pr=><article className="catalog-entry" key={pr.id}><div className="catalog-entry-icon"><Database size={18}/></div><div className="catalog-entry-body"><div className="catalog-entry-title">{pr.name}<span className="source-badge">{pr.role}</span></div><div className="catalog-entry-stats">REZ {pr.rez} · {pr.cost} eb · 1 слот</div><p>{pr.effect}</p><small>{pr.source}</small></div><button className="catalog-add" disabled={installedSlotCount>=deckSlots} title="Установить программу" onClick={()=>installCyberdeckProgram(pr.id)}><PlusCircle size={17}/></button></article>)}{cyberdeckPrograms.filter(pr=>!installedPrograms.some(i=>i.id===pr.id)&&`${pr.name} ${pr.role} ${pr.effect}`.toLowerCase().includes(programSearch.toLowerCase())).length===0&&<div className="cyberdeck-empty">Нет программ по этому запросу.</div>}</div><button className="primary-button" onClick={()=>setShowDeckManager(false)}>ГОТОВО</button></div></div>}
    {showGenerator&&<div className="modal-backdrop" onClick={()=>setShowGenerator(false)}><div className="generator-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowGenerator(false)}><X size={18}/></button><div className="modal-kicker">NET-RRUN / PROCEDURAL ARCHITECTURE · v0.9.22</div><h2>{generatorPurpose==='subnet'?'ГЕНЕРАТОР ПОДСЕТИ':'ГЕНЕРАТОР СЕТИ'}</h2><p className="catalog-intro">{generatorPurpose==='subnet'?'Создаёт отдельную вкладку-подсеть и связывает её с выбранным узлом перехода. Исходная архитектура сохраняется.':'Создаёт связанную сеть с входным узлом, заданной глубиной, количеством узлов и переходов. Генерация заменит текущую архитектуру активного проекта.'}</p><div className="generator-fields"><label>КОЛИЧЕСТВО УЗЛОВ<input type="number" min="2" max="60" value={genNodeCount} onChange={e=>{const v=Math.max(2,Math.min(60,Number(e.target.value)||2));setGenNodeCount(v);setGenDepth(d=>Math.min(d,v));setGenTransitions(t=>Math.max(v-1,Math.min(t,v*(v-1)/2)))}}/><small>От 2 до 60</small></label><label>ГЛУБИНА СЕТИ<input type="number" min="2" max={genNodeCount} value={genDepth} onChange={e=>setGenDepth(Math.max(2,Math.min(genNodeCount,Number(e.target.value)||2)))}/><small>Число уровней</small></label><label>КОЛИЧЕСТВО СВЯЗЕЙ<input type="number" min={genNodeCount-1} max={genNodeCount*(genNodeCount-1)/2} value={genTransitions} onChange={e=>setGenTransitions(Math.max(genNodeCount-1,Math.min(genNodeCount*(genNodeCount-1)/2,Number(e.target.value)||genNodeCount-1)))}/><small>Минимум {genNodeCount-1} для связной сети</small></label><label>ПЕРЕХОДНЫЕ УЗЛЫ<input type="number" min="0" max={genNodeCount-1} value={genBranchCount} onChange={e=>setGenBranchCount(Math.max(0,Math.min(genNodeCount-1,Number(e.target.value)||0)))}/><small>Точное количество узлов типа «Переход / ветка»</small></label><label>СЛОЖНОСТЬ<select value={genDifficulty} onChange={e=>setGenDifficulty(e.target.value as typeof genDifficulty)}><option value="easy">Низкая — DV 6</option><option value="normal">Стандартная — DV 8</option><option value="hard">Высокая — DV 10</option><option value="deadly">Критическая — DV 13</option></select><small>Влияет на DV и частоту ICE/демонов</small></label></div><div className="generator-summary"><WandSparkles size={17}/><span>Будет создано <b>{genNodeCount}</b> узлов, <b>{Math.max(genNodeCount-1,Math.min(genTransitions,genNodeCount*(genNodeCount-1)/2))}</b> связей, <b>{Math.min(genBranchCount,genNodeCount-1)}</b> переходных узлов и <b>{Math.min(genDepth,genNodeCount)}</b> уровней. Входной узел гарантирован; сеть будет связной.</span></div><button className="primary-button" onClick={()=>generatorPurpose==='subnet'?generateSubnet():generateArchitecture()}>{generatorPurpose==='subnet'?'СОЗДАТЬ ПОДСЕТЬ':'СГЕНЕРИРОВАТЬ СЕТЬ'}</button><button className="secondary-button" onClick={()=>setShowGenerator(false)}>ОТМЕНА</button></div></div>}
    {showCatalog&&<div className="modal-backdrop" onClick={()=>setShowCatalog(false)}><div className="catalog-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowCatalog(false)}><X size={18}/></button><div className="modal-kicker">NET-RRUN / SOURCE LIBRARY</div><h2>{mode==='player'?'ЭНЦИКЛОПЕДИЯ ЧЁРНОГО ЛЬДА':'БИБЛИОТЕКА ICE И ДЕМОНОВ'}</h2><p className="catalog-intro">{mode==='player'?'Справочник эффектов Чёрного ЛЬДА для справки во время погружения. Просмотр не изменяет архитектуру.':'Выбери сущность, чтобы добавить её как отдельный узел архитектуры. Параметры и источник сохраняются в свойствах узла.'}</p><div className="catalog-controls"><input value={catalogSearch} onChange={e=>setCatalogSearch(e.target.value)} placeholder="Поиск по имени или эффекту…"/><div className="catalog-filters">{mode==='gm'&&<button className={catalogFilter==='all'?'active':''} onClick={()=>setCatalogFilter('all')}>ВСЁ</button>}<button className={catalogFilter==='ice'?'active':''} onClick={()=>setCatalogFilter('ice')}>ЧЁРНЫЙ ЛЁД</button>{mode==='gm'&&<button className={catalogFilter==='demon'?'active':''} onClick={()=>setCatalogFilter('demon')}>ДЕМОНЫ</button>}</div></div><div className="catalog-list">{filteredCatalog.filter(entry=>mode==='gm'||entry.kind==='ice').map(entry=><article className="catalog-entry" key={entry.id}><div className={`catalog-entry-icon ${entry.kind}`}>{entry.kind==='ice'?<ShieldAlert size={18}/>:<Bot size={18}/>}</div><div className="catalog-entry-body"><div className="catalog-entry-title">{entry.name}<span className={entry.verified?'source-badge verified':'source-badge'}>{entry.verified?'DATAPOOL':'ТРЕБУЕТ СВЕРКИ'}</span></div><div className="catalog-entry-stats">{entry.stats}</div><p>{entry.effect}</p><small>{entry.source}</small></div>{mode==='gm'&&<button className="catalog-add" title={`Добавить ${entry.name}`} onClick={()=>addCatalogEntry(entry)}><PlusCircle size={17}/></button>}</article>)}{filteredCatalog.length===0&&<div className="empty-search">По запросу ничего не найдено.</div>}</div>{mode==='gm'&&<div className="catalog-footnote"><BookOpen size={14}/><span>Каталог Data Pool содержит готовые параметры Чёрного ЛЬДА. Для демонов оставлен шаблон без выдуманных числовых значений: конкретные профили будут внесены после проверки страниц книги правил.</span></div>}<button className="primary-button" onClick={()=>setShowCatalog(false)}>ЗАКРЫТЬ КАТАЛОГ</button></div></div>}
    {showHelp&&<div className="modal-backdrop" onClick={()=>setShowHelp(false)}><div className="help-modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowHelp(false)}><X size={18}/></button><div className="modal-kicker">NET-RRUN QUICK GUIDE</div><h2>БЫСТРЫЙ СТАРТ</h2><p>Это первый интерактивный прототип редактора архитектуры NET. Сейчас он хранит проект локально и не подключается к сети.</p><ul><li>Перетаскивайте узлы по рабочему полю в режиме ведущего.</li><li>Добавляйте элементы через левую панель и редактируйте свойства справа.</li><li>Кнопка генератора создаёт сеть по заданным количеству узлов, переходов, глубине и сложности.</li><li>В режиме нетраннера перемещайтесь по соединённым узлам; каждый переход расходует одно NET-действие. Проверки Интерфейса также расходуют действие.</li><li>Вкладка «Видимость» позволяет открывать узлы по одному или раскрыть следующий уровень.</li><li>Кнопка со значком сканирования экспортирует отдельный JSON для игроков без скрытых узлов и заметок ведущего.</li><li>Экспортируйте проект в JSON и загружайте его позже.</li></ul><div className="notice warning"><ShieldAlert size={16}/><span>Числовые значения и примеры в демонстрационной схеме не являются подтверждённой автоматизацией правил. Перед игровой логикой сверяем каждый пункт с книгой Cyberpunk RED.</span></div><button className="primary-button" onClick={()=>setShowHelp(false)}>ПОНЯТНО</button></div></div>}
  </div>
}
